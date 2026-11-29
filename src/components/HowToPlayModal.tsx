import { useEffect } from 'react';
import { BookOpen, Compass, HelpCircle, MapPin, ShieldCheck, X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const steps = [
    {
      num: '1',
      icon: <Compass size={20} color="var(--terracotta)" />,
      title: 'Pick Your Mission Scope & Crew',
      body: 'Add 1 or more players—each player gets quiz questions tailored to their own skill level! Slide the Mission Difficulty from Level 1 (All 50 US States) up to Level 4 (Time-Warp Chase across historical eras).',
    },
    {
      num: '2',
      icon: <MapPin size={20} color="var(--mariner)" />,
      title: 'Investigate 5 Real Landmarks in Each City',
      body: 'Tap any real landmark on the illustrated City Map and confirm your answer to interview a local witness. Every correct answer reveals a geographic clue to the next city—and traits of the culprit!',
    },
    {
      num: '3',
      icon: <BookOpen size={20} color="var(--sage-dark)" />,
      title: 'Deduce the Next Stop with the Free Field Guide',
      body: 'Open the Departure Board to see 5 spread-out candidate destinations. Use the always-free Field Guide to compare flags, waterways, currencies, and history before launching your hot-air balloon!',
    },
    {
      num: '4',
      icon: <ShieldCheck size={20} color="var(--ochre-dark)" />,
      title: 'Corner the Culprit & Issue the Warrant',
      body: 'Track the thief to the final hideout before the Travel Clock hits zero, match their 4 profile traits in your Detective Dossier, and issue the Case Warrant to win!',
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="paper-panel modal-card"
        style={{ width: 'min(620px, 100%)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="How to Play Wanderbook Atlas"
      >
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 9 }}>
            <HelpCircle size={23} color="var(--mariner)" /> How to Play (10-Second Guide)
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {steps.map((s) => (
            <div
              key={s.num}
              className="paper-card"
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                background: 'var(--parchment-bright)',
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: 'var(--parchment-deep)',
                  border: '1.5px solid rgba(43,35,29,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {s.icon}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.02rem' }}>
                  {s.num}. {s.title}
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', fontWeight: 600, lineHeight: 1.45, marginTop: 3 }}>
                  {s.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '10px 13px',
            borderRadius: 12,
            background: 'var(--mariner-soft)',
            fontSize: '0.84rem',
            fontWeight: 700,
            color: 'var(--mariner-dark)',
            lineHeight: 1.45,
          }}
        >
          <strong>Tip:</strong> Play solo or pass-and-play on any phone, tablet, or laptop—or pair
          with a TV or second screen anytime from the Home Hub! Everything saves locally on your
          device with zero accounts or tracking.
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got It — Let’s Explore!
          </button>
        </div>
      </div>
    </div>
  );
}
