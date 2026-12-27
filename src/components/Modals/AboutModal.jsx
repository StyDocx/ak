import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Modals.css';

export default function AboutModal({ open, onClose, onBookCall }) {
  const { about } = siteContent;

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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-modal-title"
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
                <span className="modal-card__eyebrow">{about.eyebrow}</span>
                <h2 id="about-modal-title" className="modal-card__obsidian-title">
                  {about.headlinePrefix}
                  <span className="modal-gold-text">{about.headlineAccent}</span>
                </h2>
              </div>
              <button
                type="button"
                className="modal-card__close modal-card__close--light"
                onClick={onClose}
                aria-label="Close about Ajith Kumar"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <div className="modal-card__body modal-card__body--scroll">
              <div className="about-modal__grid">
                <div className="about-modal__media">
                  <img
                    src={about.portraitSrc}
                    alt={about.portraitAlt}
                    className="about-modal__photo"
                  />
                  <blockquote className="about-modal__quote">
                    <p>&ldquo;{about.quote}&rdquo;</p>
                    <footer>— {about.quoteAttribution}</footer>
                  </blockquote>
                </div>

                <div className="about-modal__copy">
                  <p className="about-modal__creds">{about.credentials}</p>
                  <p className="about-modal__roles">{about.roles}</p>
                  <p className="about-modal__lead">{about.lead}</p>
                  {about.story.map((para, i) => (
                    <p key={i} className="about-modal__para">
                      {para}
                    </p>
                  ))}

                  <div className="about-modal__foot">
                    <button
                      type="button"
                      className="modal-gold-btn"
                      onClick={() => {
                        onClose?.();
                        onBookCall?.('Book a Call — About Ajith Kumar');
                      }}
                    >
                      <span>Book a Call With Ajith Kumar</span>
                      <ArrowRight size={15} strokeWidth={2.2} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

