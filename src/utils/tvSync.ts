import Peer, { type DataConnection } from 'peerjs';
import type { LiveSessionState, TurnPhase } from '../types/game';

const ROOM_PREFIX = 'wanderbook-atlas-v2-';
// Unambiguous 32-character alphabet (no 0/O/1/I): 32^6 = >1.07 billion room codes
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

const VALID_SCREENS = new Set(['home', 'expedition', 'passport']);
const VALID_PHASES = new Set<TurnPhase>([
  'town-hub',
  'spot-challenge',
  'departure-board',
  'flying',
  'cold-trail',
  'time-slip',
  'postcard',
  'finale-warrant',
  'case-complete',
]);

const RELAY_FALLBACK_MSG =
  'Could not reach the free pairing relay (0.peerjs.com). Corporate/school Wi-Fi or strict firewalls sometimes block peer-to-peer pairing—single-screen play, AirPlay, Cast, or HDMI always works!';

export function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z2-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function formatRoomCode(code: string): string {
  const clean = normalizeRoomCode(code);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3)}`;
}

/**
 * Defensive runtime validator for untrusted peer messages so malformed payloads
 * can never crash or poison the Big Screen display.
 */
function isValidLiveSessionState(raw: unknown): raw is LiveSessionState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  if (typeof s.screen !== 'string' || !VALID_SCREENS.has(s.screen)) return false;
  if (typeof s.turnPhase !== 'string' || !VALID_PHASES.has(s.turnPhase as TurnPhase)) {
    return false;
  }
  if (!Array.isArray(s.players)) return false;
  if (!Array.isArray(s.discoveredDestIds)) return false;
  if (!Array.isArray(s.flippedHistoryIds)) return false;
  if (!Array.isArray(s.triedChoiceIndices)) return false;
  if (s.activeMission !== null && typeof s.activeMission !== 'object') return false;
  return true;
}

export interface TvReceiverHandle {
  roomCode: string;
  destroy: () => void;
}

/**
 * DIRECTION 1 (Big Screen hosts code -> Controller device enters code):
 * Rejects second connections while an active controller is already paired.
 */
export function startTvHost(
  roomCode: string,
  callbacks: {
    onReady: () => void;
    onControllerConnected: () => void;
    onControllerDisconnected: () => void;
    onStateReceived: (state: LiveSessionState) => void;
    onError: (msg: string) => void;
  }
): TvReceiverHandle {
  const cleanCode = normalizeRoomCode(roomCode);
  let peer: Peer | null = null;
  let activeConn: DataConnection | null = null;
  let bc: BroadcastChannel | null = null;
  let destroyed = false;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`${ROOM_PREFIX}${cleanCode}`);
      bc.onmessage = (ev) => {
        if (destroyed) return;
        const msg = ev.data as { type?: string; state?: unknown } | null;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'hello') {
          callbacks.onControllerConnected();
          bc?.postMessage({ type: 'ack' });
        } else if (msg.type === 'state' && isValidLiveSessionState(msg.state)) {
          callbacks.onControllerConnected();
          callbacks.onStateReceived(msg.state);
        } else if (msg.type === 'bye') {
          callbacks.onControllerDisconnected();
        }
      };
    } catch {
      // ignore
    }
  }

  try {
    peer = new Peer(`${ROOM_PREFIX}${cleanCode}`, { debug: 0 });
    peer.on('open', () => {
      if (!destroyed) callbacks.onReady();
    });
    peer.on('connection', (conn) => {
      if (destroyed) return;
      // Prevent silent session hijacking: reject newcomers while a controller is already connected!
      if (activeConn && activeConn.open) {
        conn.on('open', () => {
          try {
            conn.send({ type: 'room-busy' });
          } catch {
            // ignore
          }
          conn.close();
        });
        return;
      }

      activeConn = conn;
      conn.on('open', () => {
        if (!destroyed) callbacks.onControllerConnected();
      });
      conn.on('data', (raw) => {
        if (destroyed || conn !== activeConn) return;
        const msg = raw as { type?: string; state?: unknown } | null;
        if (msg?.type === 'state' && isValidLiveSessionState(msg.state)) {
          callbacks.onStateReceived(msg.state);
        }
      });
      conn.on('close', () => {
        if (conn === activeConn) {
          activeConn = null;
          if (!destroyed) callbacks.onControllerDisconnected();
        }
      });
    });
    peer.on('error', (err) => {
      if (destroyed) return;
      if (err.type === 'unavailable-id') {
        callbacks.onError('That room code is already in use. Tap "New Code" to generate a fresh one.');
      } else {
        callbacks.onError(RELAY_FALLBACK_MSG);
      }
    });
  } catch {
    callbacks.onError(RELAY_FALLBACK_MSG);
  }

  return {
    roomCode: cleanCode,
    destroy: () => {
      destroyed = true;
      try {
        activeConn?.close();
        peer?.destroy();
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}

/**
 * DIRECTION 2 (Controller device hosts code -> Big Screen enters Controller's code):
 */
export function connectTvToTablet(
  roomCode: string,
  callbacks: {
    onConnected: () => void;
    onDisconnected: () => void;
    onStateReceived: (state: LiveSessionState) => void;
    onError: (msg: string) => void;
  }
): TvReceiverHandle {
  const cleanCode = normalizeRoomCode(roomCode);
  let peer: Peer | null = null;
  let conn: DataConnection | null = null;
  let bc: BroadcastChannel | null = null;
  let connected = false;
  let destroyed = false;
  let timeoutId: number | null = null;

  const clearTimer = () => {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  const markConnected = () => {
    clearTimer();
    if (!connected && !destroyed) {
      connected = true;
      callbacks.onConnected();
    }
  };

  if (typeof window !== 'undefined') {
    timeoutId = window.setTimeout(() => {
      if (!connected && !destroyed) {
        callbacks.onError(RELAY_FALLBACK_MSG);
      }
    }, 10000);
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`${ROOM_PREFIX}${cleanCode}`);
      bc.onmessage = (ev) => {
        if (destroyed) return;
        const msg = ev.data as { type?: string; state?: unknown } | null;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'state' && isValidLiveSessionState(msg.state)) {
          markConnected();
          callbacks.onStateReceived(msg.state);
        } else if (msg.type === 'tablet-ack') {
          markConnected();
        } else if (msg.type === 'bye') {
          connected = false;
          callbacks.onDisconnected();
        }
      };
      bc.postMessage({ type: 'tv-hello' });
    } catch {
      // ignore
    }
  }

  try {
    peer = new Peer({ debug: 0 });
    peer.on('open', () => {
      if (destroyed || !peer) return;
      conn = peer.connect(`${ROOM_PREFIX}${cleanCode}`, { reliable: true });
      conn.on('open', () => {
        conn?.send({ type: 'tv-hello' });
      });
      conn.on('data', (raw) => {
        if (destroyed) return;
        const msg = raw as { type?: string; state?: unknown } | null;
        if (msg?.type === 'room-busy') {
          clearTimer();
          connected = false;
          callbacks.onError(
            'That room is already paired with another screen. Ask the host to unlink or generate a new code.'
          );
          conn?.close();
          return;
        }
        if (msg?.type === 'state' && isValidLiveSessionState(msg.state)) {
          markConnected();
          callbacks.onStateReceived(msg.state);
        }
      });
      conn.on('close', () => {
        if (!destroyed && connected) {
          connected = false;
          callbacks.onDisconnected();
        }
      });
      conn.on('error', () => {
        if (!destroyed && !connected) {
          clearTimer();
          callbacks.onError(RELAY_FALLBACK_MSG);
        }
      });
    });
    peer.on('error', (err) => {
      if (!destroyed && !connected) {
        clearTimer();
        if (err.type === 'peer-unavailable') {
          callbacks.onError(
            'Could not find that pairing code. Double-check the 6 characters shown on the controller device.'
          );
        } else {
          callbacks.onError(RELAY_FALLBACK_MSG);
        }
      }
    });
  } catch {
    clearTimer();
    callbacks.onError(RELAY_FALLBACK_MSG);
  }

  return {
    roomCode: cleanCode,
    destroy: () => {
      destroyed = true;
      clearTimer();
      try {
        bc?.postMessage({ type: 'tv-bye' });
        conn?.close();
        peer?.destroy();
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}

export interface TabletControllerHandle {
  roomCode: string;
  sendState: (state: LiveSessionState) => void;
  disconnect: () => void;
}

/**
 * Controller device joins a Big-Screen-hosted room code (Direction 1).
 */
export function connectTabletToTv(
  roomCode: string,
  callbacks: {
    onConnected: () => void;
    onDisconnected: () => void;
    onError: (msg: string) => void;
  }
): TabletControllerHandle {
  const cleanCode = normalizeRoomCode(roomCode);
  let peer: Peer | null = null;
  let conn: DataConnection | null = null;
  let bc: BroadcastChannel | null = null;
  let isConnected = false;
  let destroyed = false;
  let timeoutId: number | null = null;

  const clearTimer = () => {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  const markConnected = () => {
    clearTimer();
    if (!isConnected && !destroyed) {
      isConnected = true;
      callbacks.onConnected();
    }
  };

  if (typeof window !== 'undefined') {
    timeoutId = window.setTimeout(() => {
      if (!isConnected && !destroyed) {
        callbacks.onError(RELAY_FALLBACK_MSG);
      }
    }, 10000);
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`${ROOM_PREFIX}${cleanCode}`);
      bc.onmessage = (ev) => {
        if (destroyed) return;
        const msg = ev.data as { type?: string } | null;
        if (msg?.type === 'ack') markConnected();
      };
      bc.postMessage({ type: 'hello' });
    } catch {
      // ignore
    }
  }

  try {
    peer = new Peer({ debug: 0 });
    peer.on('open', () => {
      if (destroyed || !peer) return;
      conn = peer.connect(`${ROOM_PREFIX}${cleanCode}`, { reliable: true });
      conn.on('open', () => markConnected());
      conn.on('data', (raw) => {
        if (destroyed) return;
        const msg = raw as { type?: string } | null;
        if (msg?.type === 'room-busy') {
          clearTimer();
          isConnected = false;
          callbacks.onError(
            'That Big Screen is already linked to another controller. Ask the host to tap "New Code" first.'
          );
          conn?.close();
        }
      });
      conn.on('close', () => {
        if (!destroyed && isConnected) {
          isConnected = false;
          callbacks.onDisconnected();
        }
      });
      conn.on('error', () => {
        if (!destroyed && !isConnected) {
          clearTimer();
          callbacks.onError(RELAY_FALLBACK_MSG);
        }
      });
    });
    peer.on('error', (err) => {
      if (!destroyed && !isConnected) {
        clearTimer();
        if (err.type === 'peer-unavailable') {
          callbacks.onError(
            'Could not find that Big Screen code. Double-check the 6 characters on the screen.'
          );
        } else {
          callbacks.onError(RELAY_FALLBACK_MSG);
        }
      }
    });
  } catch {
    clearTimer();
    callbacks.onError(RELAY_FALLBACK_MSG);
  }

  return {
    roomCode: cleanCode,
    sendState: (state: LiveSessionState) => {
      if (destroyed) return;
      try {
        if (conn && conn.open) conn.send({ type: 'state', state });
      } catch {
        // ignore
      }
      try {
        bc?.postMessage({ type: 'state', state });
      } catch {
        // ignore
      }
    },
    disconnect: () => {
      destroyed = true;
      clearTimer();
      try {
        bc?.postMessage({ type: 'bye' });
        conn?.close();
        peer?.destroy();
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}

/**
 * Controller device hosts its OWN 6-character code so a Big Screen can enter it (Direction 2).
 * Rejects second connections while a Big Screen is already linked.
 */
export function startTabletHost(
  roomCode: string,
  callbacks: {
    onReady: () => void;
    onTvConnected: () => void;
    onTvDisconnected: () => void;
    onError: (msg: string) => void;
  }
): TabletControllerHandle {
  const cleanCode = normalizeRoomCode(roomCode);
  let peer: Peer | null = null;
  let activeConn: DataConnection | null = null;
  let bc: BroadcastChannel | null = null;
  let lastState: LiveSessionState | null = null;
  let destroyed = false;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`${ROOM_PREFIX}${cleanCode}`);
      bc.onmessage = (ev) => {
        if (destroyed) return;
        const msg = ev.data as { type?: string } | null;
        if (msg?.type === 'tv-hello') {
          callbacks.onTvConnected();
          bc?.postMessage({ type: 'tablet-ack' });
          if (lastState) bc?.postMessage({ type: 'state', state: lastState });
        } else if (msg?.type === 'tv-bye') {
          callbacks.onTvDisconnected();
        }
      };
    } catch {
      // ignore
    }
  }

  try {
    peer = new Peer(`${ROOM_PREFIX}${cleanCode}`, { debug: 0 });
    peer.on('open', () => {
      if (!destroyed) callbacks.onReady();
    });
    peer.on('connection', (conn) => {
      if (destroyed) return;
      // Prevent silent session hijacking: reject a second display if one is already connected!
      if (activeConn && activeConn.open) {
        conn.on('open', () => {
          try {
            conn.send({ type: 'room-busy' });
          } catch {
            // ignore
          }
          conn.close();
        });
        return;
      }

      activeConn = conn;
      conn.on('open', () => {
        if (destroyed) return;
        callbacks.onTvConnected();
        if (lastState) {
          conn.send({ type: 'state', state: lastState });
        }
      });
      conn.on('data', (raw) => {
        if (destroyed || conn !== activeConn) return;
        const msg = raw as { type?: string } | null;
        if (msg?.type === 'tv-hello' && lastState && conn.open) {
          conn.send({ type: 'state', state: lastState });
        }
      });
      conn.on('close', () => {
        if (conn === activeConn) {
          activeConn = null;
          if (!destroyed) callbacks.onTvDisconnected();
        }
      });
    });
    peer.on('error', (err) => {
      if (destroyed) return;
      if (err.type === 'unavailable-id') {
        callbacks.onError('Code already in use—tap "New Code" to generate a fresh one.');
      } else {
        callbacks.onError(RELAY_FALLBACK_MSG);
      }
    });
  } catch {
    callbacks.onError(RELAY_FALLBACK_MSG);
  }

  return {
    roomCode: cleanCode,
    sendState: (state: LiveSessionState) => {
      lastState = state;
      if (destroyed) return;
      try {
        if (activeConn && activeConn.open) {
          activeConn.send({ type: 'state', state });
        }
      } catch {
        // ignore
      }
      try {
        bc?.postMessage({ type: 'state', state });
      } catch {
        // ignore
      }
    },
    disconnect: () => {
      destroyed = true;
      try {
        bc?.postMessage({ type: 'bye' });
        activeConn?.close();
        peer?.destroy();
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}
