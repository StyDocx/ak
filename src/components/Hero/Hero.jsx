import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Globe, MapPin, Star } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Hero.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function Hero({ onSelectInterest }) {
  const { hero, events } = siteContent;

  const eventCards = [
    {
      id: 'date',
      label: 'Date',
      value: events.dateDisplay,
      Icon: Calendar,
    },
    {
      id: 'time',
      label: 'Time',
      value: events.timeDisplay,
      Icon: Clock,
    },
    {
      id: 'language',
      label: 'Language',
      value: events.language,
      Icon: Globe,
    },
    {
      id: 'venue',
      label: 'Venue',
      value: events.venue,
      Icon: MapPin,
    },
  ];

  const handleReserveClick = () => {
    onSelectInterest?.(hero.eventInterestKey);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="home" className="hero" aria-label="Introduction and Live Event">
      {/* Main Top Funnel Zone with Subtle Grid Background */}
      <div className="hero__top-zone">
        <div className="hero__grid-bg" aria-hidden="true" />

        {/* Flush Top-Edge Centered Trust Banner Tab */}
        <motion.div
          className="hero__trust-wrap"
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: easeLuxury }}
        >
          <div className="hero__trust-tab">{hero.trustBanner}</div>
        </motion.div>

        <div className="wrap hero__inner">
          {/* Centered Headline Lockup */}
          <div className="hero__header">
            <motion.p
              className="hero__live-line"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: easeLuxury }}
            >
              <span>{hero.liveBadgePrefix}</span>{' '}
              <span className="hero__live-word">{hero.liveBadgeTag}</span>{' '}
              <span>{hero.liveBadgeSuffix}</span>
            </motion.p>

            <motion.h1
              className="hero__title"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: easeLuxury }}
            >
              <span className="hero__title-line">
                <span className="hero__title-accent">{hero.headlineLine1Accent}</span>{' '}
                <span>{hero.headlineLine1Rest}</span>
              </span>
              <span className="hero__title-line">
                <span>{hero.headlineLine2Prefix}</span>{' '}
                <span className="hero__title-underline">{hero.headlineLine2Underline}</span>
              </span>
            </motion.h1>

            <motion.p
              className="hero__subtitle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.18, ease: easeLuxury }}
            >
              {hero.supportingText}
            </motion.p>
          </div>

          {/* Two-Column Centerpiece Stage */}
          <div className="hero__stage">
            {/* Left Column: Circular Portrait Halo + Overlapping Floating Speaker Card */}
            <motion.div
              className="hero__speaker"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.22, ease: easeLuxury }}
            >
              <div className="hero__portrait-halo">
                <div className="hero__portrait-circle">
                  <img
                    src={hero.portraitSrc}
                    alt={hero.portraitAlt}
                    className="hero__portrait-img"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </div>

              <div className="hero__speaker-card">
                <h2 className="hero__speaker-name">{hero.speakerName}</h2>
                <p className="hero__speaker-role">{hero.speakerRole}</p>

                <div className="hero__proof-box">
                  <div className="hero__stars" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill="#C5A15B"
                        color="#C5A15B"
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <div className="hero__proof-text">
                    <span>
                      {hero.speakerProofLine1Prefix}{' '}
                      <strong>{hero.speakerProofLine1Bold}</strong>
                    </span>
                    <span>
                      <strong>{hero.speakerProofLine2Bold}</strong>{' '}
                      {hero.speakerProofLine2Suffix}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: 2x2 Event Details Cards + Prominent Gold CTA */}
            <motion.div
              className="hero__event-panel"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.26, ease: easeLuxury }}
            >
              <div className="hero__details-grid" role="list" aria-label="Live event details">
                {eventCards.map(({ id, label, value, Icon }) => (
                  <div key={id} className="hero__detail-card" role="listitem">
                    <span className="hero__detail-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.9} />
                    </span>
                    <div className="hero__detail-text">
                      <span className="hero__detail-label">{label}</span>
                      <span className="hero__detail-value">{value}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hero__cta-wrap">
                <div className="hero__cta-badge">
                  <span className="hero__cta-dot" aria-hidden="true" />
                  <span>{hero.ctaBadge}</span>
                </div>

                <button
                  type="button"
                  className="hero__cta-button"
                  onClick={handleReserveClick}
                >
                  <span className="hero__cta-sheen" aria-hidden="true" />
                  <span className="hero__cta-main">{hero.ctaTitle}</span>
                  <span className="hero__cta-sub">{hero.ctaSubtitle}</span>
                </button>

                <p className="hero__cta-footnote">
                  <span>{hero.ctaFootnotePrefix}</span>{' '}
                  <span className="hero__chip">{hero.ctaFootnoteTag1}</span>{' '}
                  <span>+</span>{' '}
                  <span className="hero__chip">{hero.ctaFootnoteTag2}</span>
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Pure White Bottom Transition Band (matching reference viewport rhythm) */}
      <div className="hero__transition-band">
        <div className="wrap hero__transition">
          <h2 className="hero__transition-title">
            {hero.transitionPrefix}
            <span className="hero__title-accent">{hero.transitionAccent}</span>
            {hero.transitionSuffix}
          </h2>
          <span className="hero__transition-bar" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
