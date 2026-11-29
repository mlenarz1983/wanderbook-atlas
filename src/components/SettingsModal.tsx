import { useEffect, useRef, useState } from 'react';
import { Download, Shield, Tv, Upload, X } from 'lucide-react';
import type { SavedAtlasState } from '../types/game';
import { validateImportedState } from '../utils/storage';

interface SettingsModalProps {
  state: SavedAtlasState;
  onImportState: (next: SavedAtlasState) => void;
  onClose: () => void;
}

export function SettingsModal({
  state,
  onImportState,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wanderbook-atlas-save.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const validated = validateImportedState(text);
      if (validated) {
        onImportState(validated);
        setImportMsg('Passport & saved cases restored!');
      } else {
        setImportMsg('That file did not look like a Wanderbook Atlas save.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="paper-panel modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Save File and Big Screen Tips"
      >
        <div className="section-header" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: '1.45rem' }}>Save Data & Big Screen Tips</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Local Save Info & Backup */}
          <div className="paper-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
              Local Save File (Stored on This Device)
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-soft)', lineHeight: 1.45 }}>
              Your explorers, active cases, and all {state.discoveredDestIds.length} collected
              postcards save automatically in this browser’s local storage—and sync live to a
              paired Big Screen whenever connected. Export a backup anytime to move your Passport to
              another phone, tablet, or laptop.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
                <Download size={16} /> Export Save File
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={16} /> Restore Save File
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>
            {importMsg && (
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--mariner)' }}>
                {importMsg}
              </div>
            )}
          </div>

          {/* Device-Agnostic Big Screen & Multi-Device Guide */}
          <div className="paper-card" style={{ padding: 16, background: 'var(--mariner-soft)' }}>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
              <Tv size={18} color="var(--mariner)" /> Playing on a TV or Second Screen
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
              <strong>Two easy ways to share the map on a big screen:</strong>
              <br />
              1. <strong>Two-Screen Live Sync:</strong> Open this URL on any smart TV browser,
              laptop, or external monitor and select <em>Open Big Screen Mode</em>. Then link your
              phone, tablet, or second laptop using the 6-character pairing code or QR code (works
              in either direction!).
              <br />
              2. <strong>Screen Mirroring / Cable:</strong> Use AirPlay (iPhone/iPad/Mac), Screen
              Cast (Android/Chrome), or HDMI to mirror Single-Screen mode directly to any TV—great
              on corporate or guest Wi-Fi where peer-to-peer relays may be blocked.
            </p>
          </div>

          {/* Privacy Note */}
          <div className="paper-card" style={{ padding: '12px 14px', background: 'var(--parchment)' }}>
            <div style={{ fontWeight: 800, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 7, color: 'var(--sage-dark)' }}>
              <Shield size={16} /> 100% Client-Side & Private
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', lineHeight: 1.45, marginTop: 4 }}>
              No accounts, no cookies, and no analytics. All progress stays strictly on your own
              device.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
