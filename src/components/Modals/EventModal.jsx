import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { fetchSiteSetting, getDefaultLiveEvent } from '../../admin/api';
import './Modals.css';

export default function EventModal({ open, onClose, onRegister }) {
  const { data: liveEvent = getDefaultLiveEvent() } = useQuery({
    queryKey: ['public-live-event'],
    queryFn: () => fetchSiteSetting('live_event', getDefaultLiveEvent()),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const schedule = [
    { label: 'Date', value: liveEvent.dateDisplay },
    { label: 'Time', value: liveEvent.timeDisplay },
    { label: 'Language', value: liveEvent.language },
    { label: 'Venue', value: liveEvent.venue },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
        >
          <motion.div
            className="modal-card modal-card--wide"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-card__obsidian-bar">
              <div>
                <span className="modal-card__eyebrow">{liveEvent.eyebrow}</span>
                <h2 id="event-modal-title" className="modal-card__obsidian-title">
                  {liveEvent.title}{' '}
                  <span className="modal-gold-text">— {liveEvent.edition}</span>
                </h2>
              </div>
              <button
                type="button"
                className="modal-card__close modal-card__close--light"
                onClick={onClose}
                aria-label="Close Chennai live event details"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="modal-card__body modal-card__body--scroll">
              <div className="event-modal__grid">
                <div className="event-modal__artwork">
                  <img
                    src={liveEvent.badgeImageSrc}
                    alt={liveEvent.badgeImageAlt}
                    className="event-modal__img"
                  />
                </div>

                <div className="event-modal__info">
                  <p className="event-modal__desc">{liveEvent.description}</p>

                  <dl className="event-modal__schedule">
                    {schedule.map((row) => (
                      <div key={row.label} className="event-modal__row">
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <button
                    type="button"
                    className="modal-gold-btn"
                    onClick={() => {
                      onClose?.();
                      onRegister?.(liveEvent.enquiryContext);
                    }}
                  >
                    <span>{liveEvent.ctaLabel}</span>
                    <ArrowRight size={15} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
