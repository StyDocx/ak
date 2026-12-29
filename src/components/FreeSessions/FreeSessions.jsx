import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ExternalLink, Play } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './FreeSessions.css';

export default function FreeSessions({ sectionContent, onOpenEnquiry, onOpenVideo }) {
  const { freeSessions } = siteContent;
  const headingText = sectionContent?.heading || freeSessions.heading;
  const ctaText = sectionContent?.ctaLabel || freeSessions.ctaLabel;
  const [activeId, setActiveId] = useState(freeSessions.items[0].id);

  const activeSession =
    freeSessions.items.find((item) => item.id === activeId) || freeSessions.items[0];

  const openSessionVideo = (session) => {
    onOpenVideo?.({
      eyebrow: 'FREE BUSINESS GROWTH SESSION',
      title: session.title,
      subtitle: session.summary,
      thumbnail: session.thumbnail,
      youtubeId: session.youtubeId || null,
      youtubeUrl: session.youtubeUrl,
      actionLabel: 'Register for Live Session',
      enquiryContext: `Free Session: ${session.title}`,
    });
  };

  const handleCardClick = (session) => {
    setActiveId(session.id);
    openSessionVideo(session);
  };

  const handlePlayPreview = () => {
    openSessionVideo(activeSession);
  };

  return (
    <section id="sessions" className="free-sessions" aria-labelledby="free-sessions-heading">
      <div className="wrap">
        <motion.h2
          id="free-sessions-heading"
          className="free-sessions__heading"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {headingText}
        </motion.h2>

        <div className="free-sessions__row">
          {/* 4 Interactive Warm Ivory Session Cards */}
          <div className="free-sessions__cards" role="tablist" aria-label="Free growth session topics">
            {freeSessions.items.map((session, idx) => {
              const isSelected = session.id === activeSession.id;
              return (
                <motion.button
                  key={session.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`session-tile ${isSelected ? 'session-tile--active' : ''}`}
                  onClick={() => handleCardClick(session)}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.6,
                    delay: idx * 0.075,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <span className="session-tile__play" aria-hidden="true">
                    <Play size={14} fill="currentColor" strokeWidth={0} />
                  </span>
                  <span className="session-tile__title">{session.title}</span>
                </motion.button>
              );
            })}
          </div>

          {/* Right YouTube Preview Card */}
          <motion.div
            className="free-sessions__player"
            initial={{ opacity: 0, x: 26 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              className="yt-preview"
              onClick={handlePlayPreview}
              aria-label={`Play ${activeSession.title} on YouTube`}
            >
              <img
                src={activeSession.thumbnail}
                alt={activeSession.title}
                className="yt-preview__img"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  if (activeSession.fallbackThumbnail && e.currentTarget.src !== activeSession.fallbackThumbnail) {
                    e.currentTarget.src = activeSession.fallbackThumbnail;
                  }
                }}
              />
              <div className="yt-preview__scrim" aria-hidden="true" />
              <span className="yt-preview__play-circle" aria-hidden="true">
                <Play size={22} fill="currentColor" strokeWidth={0} />
              </span>
              <span className="yt-preview__badge" aria-hidden="true">
                <span className="yt-preview__badge-dot" />
                <span>YouTube</span>
              </span>
              <span className="yt-preview__caption">{activeSession.title}</span>
            </button>

            <a
              href={activeSession.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="free-sessions__yt-link"
            >
              <span>{freeSessions.watchLabel}</span>
              <ExternalLink size={13} strokeWidth={2} />
            </a>
          </motion.div>
        </div>

        <motion.div
          className="free-sessions__cta-wrap"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <button
            type="button"
            className="free-sessions__cta"
            onClick={() => onOpenEnquiry?.(freeSessions.enquiryContext)}
          >
            <span>{ctaText}</span>
            <ArrowRight size={16} strokeWidth={2.2} className="free-sessions__cta-arrow" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

