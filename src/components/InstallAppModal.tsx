import { useEffect } from 'react';
import { Download, Laptop, Share, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  canPromptInstall: boolean;
  onTriggerNativeInstall: () => void;
  onClose: () => void;
}

export function InstallAppModal({
  canPromptInstall,
  onTriggerNativeInstall,
  onClose,
}: InstallAppModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="paper-panel modal-card"
        style={{ width: 'min(540px, 100%)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Install Wanderbook Atlas App"
      >
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: 9 }}>
            <Download size={22} color="var(--mariner)" /> Install Wanderbook Atlas
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.92rem', color: 'var(--ink-soft)', fontWeight: 600, lineHeight: 1.5, marginBottom: 14 }}>
          Install Wanderbook Atlas to open full-screen like a native app (no browser bars!) with
          automatic updates and offline support.
        </p>

        {canPromptInstall && (
          <button
            type="button"
            className="btn btn-terracotta btn-lg"
            style={{ width: '100%', marginBottom: 14 }}
            onClick={onTriggerNativeInstall}
          >
            <Download size={19} /> Install App Now
          </button>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="paper-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <Share size={16} color="var(--mariner)" /> iPhone & iPad (Safari)
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', fontWeight: 600, lineHeight: 1.45 }}>
              Tap the <strong>Share</strong> button in Safari, then choose{' '}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>

          <div className="paper-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <Smartphone size={16} color="var(--sage-dark)" /> Android Phone or Tablet (Chrome / Edge)
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', fontWeight: 600, lineHeight: 1.45 }}>
              Tap the browser menu (<strong>⋮</strong>) → <strong>Add to Home screen</strong> →{' '}
              <strong>Install</strong>.
            </p>
          </div>

          <div className="paper-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <Laptop size={16} color="var(--ochre-dark)" /> Mac & Windows Laptops
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', fontWeight: 600, lineHeight: 1.45 }}>
              <strong>Mac Safari:</strong> Choose <strong>File → Add to Dock</strong>.
              <br />
              <strong>Chrome or Edge:</strong> Click the <strong>Install</strong> icon in the
              address bar (or menu → <strong>Save and share → Install</strong>).
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
