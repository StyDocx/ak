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

  const metaItems = [
    { id: 'date', label: 'Date', value: events.dateDisplay },
    { id: 'time', label: 'Time', value: events.timeDisplay },
    { id: 'language', label: 'Language', value: events.language },
    { id: 'venue', label: 'Venue', value: events.venue },
  ];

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
          transition={{ duration: 0.85, ease: easeLuxury }}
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
          className="event-stage__showcase"
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, delay: 0.1, ease: easeLuxury }}
        >
          {/* Limited Edition Crest Artwork */}
          <div className="event-stage__emblem-wrap">
            <div className="event-stage__emblem-frame">
              <img
                src={events.badgeImageSrc}
                alt={events.badgeImageAlt}
                className="event-stage__emblem-img"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>

          {/* Open Architectural Schedule & Enquiry */}
          <div className="event-stage__details">
            <div className="event-stage__event-head">
              <div className="event-stage__edition-row">
                <span className="thin-gold-line" aria-hidden="true" />
                <span className="eyebrow eyebrow--gold">{events.edition}</span>
              </div>
              <h3 className="event-stage__title">{events.title}</h3>
              <p className="event-stage__desc">{events.description}</p>
            </div>

            <dl className="event-stage__meta-grid" aria-label="Chennai live event schedule">
              {metaItems.map(({ id, label, value }) => (
                <div key={id} className="event-stage__meta-item">
                  <dt className="event-stage__meta-label">{label}</dt>
                  <dd className="event-stage__meta-value">{value}</dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              className="action-solid action-solid--ivory event-stage__cta"
              onClick={handleEnquire}
            >
              <span>{events.ctaLabel}</span>
              <ArrowRight size={14} strokeWidth={1.6} className="arrow-icon" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
