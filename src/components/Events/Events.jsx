import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Events.css';

const easeLuxury = [0.22, 1, 0.36, 1];

function isEventInFuture(isoDate) {
  if (!isoDate) return false;
  const target = new Date(`${isoDate}T23:59:59`);
  if (Number.isNaN(target.getTime())) return false;
  return target.getTime() > Date.now();
}

export default function Events({ onSelectInterest }) {
  const { events } = siteContent;
  const isUpcoming = isEventInFuture(events.isoDate);

  const handleEnquire = () => {
    onSelectInterest?.(events.interestKey);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="events" className="event-stage" aria-labelledby="events-heading">
      {/* Full-bleed atmospheric keynote auditorium photograph */}
      <div className="event-stage__backdrop" aria-hidden="true">
        <img
          src={events.imageSrc}
          alt={events.imageAlt}
          className="event-stage__img"
          data-parallax="subtle"
          loading="lazy"
          decoding="async"
        />
        <div className="event-stage__scrim" />
      </div>

      <div className="wrap event-stage__content">
        <motion.div
          className="event-stage__top"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.9, ease: easeLuxury }}
        >
          <span className="eyebrow eyebrow--gold">
            {isUpcoming ? 'UPCOMING LIVE EVENT' : events.eyebrow}
          </span>

          <h2 id="events-heading" className="event-stage__heading display-title display-title--light">
            {events.headlinePrefix}
            <span className="gold-italic">{events.headlineAccent}</span>
          </h2>
        </motion.div>

        <motion.div
          className="event-stage__announcement"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.95, delay: 0.12, ease: easeLuxury }}
        >
          <div className="event-stage__lockup">
            <span className="event-stage__city">{events.city}</span>
            <span className="event-stage__dash" aria-hidden="true">
              —
            </span>
            <span className="event-stage__date">{events.dateDisplay}</span>
          </div>

          <div className="event-stage__details">
            <p className="event-stage__desc">{events.description}</p>

            <button
              type="button"
              className="action-link action-link--light event-stage__cta"
              onClick={handleEnquire}
            >
              <span>{events.ctaLabel}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
