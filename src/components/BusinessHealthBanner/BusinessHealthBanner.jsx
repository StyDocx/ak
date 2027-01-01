import React from 'react';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { QUIZ_PILLARS } from '../../config/businessHealthQuiz';
import './BusinessHealthBanner.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function BusinessHealthBanner({ onOpenQuiz }) {
  return (
    <section
      id="business-health-quiz"
      className="bh-banner"
      aria-labelledby="bh-banner-heading"
    >
      <div className="wrap">
        <motion.div
          className="bh-banner__card"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: easeLuxury }}
        >
          <div className="bh-banner__copy">
            <div className="bh-banner__eyebrow-row">
              <span className="bh-banner__gold-line" aria-hidden="true" />
              <span className="bh-banner__eyebrow">FREE BUSINESS HEALTH DIAGNOSTIC</span>
            </div>

            <h2 id="bh-banner-heading" className="bh-banner__heading">
              Discover Your Business Health Score in{' '}
              <span className="bh-banner__accent">15 Questions.</span>
            </h2>

            <p className="bh-banner__sub">
              Pinpoint what is silently capping your profit, team accountability, and founder
              freedom — get your instant 0–100 diagnostic score and a personalized 1:1 Strategy
              Call roadmap.
            </p>

            <div className="bh-banner__pillars">
              {QUIZ_PILLARS.map((p) => (
                <span key={p.id} className="bh-banner__pill">
                  <CheckCircle2 size={13} />
                  <span>{p.shortName}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="bh-banner__action-col">
            <div className="bh-banner__meta">
              <span>
                <Activity size={14} /> 15 Questions
              </span>
              <span>
                <Clock size={14} /> 3 Minutes
              </span>
            </div>

            <button
              type="button"
              className="bh-banner__cta"
              onClick={() => onOpenQuiz?.()}
            >
              <span>Check My Business Health</span>
              <ArrowRight size={16} strokeWidth={2.2} />
            </button>

            <span className="bh-banner__note">Instant Score · Free 1:1 Call Roadmap Included</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
