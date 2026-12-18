import React from 'react';
import { motion } from 'framer-motion';
import { siteContent } from '../../config/siteContent';
import './Team.css';

export default function Team() {
  const { team } = siteContent;
  const hasMultipleMembers = team.members.length > 1;

  return (
    <section id="team" className="team" aria-labelledby="team-heading">
      <div className="editorial-container">
        <motion.div
          className="team__header"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="section-eyebrow">{team.eyebrow}</span>
          <h2 id="team-heading" className="team__heading editorial-heading">
            {team.headline}
          </h2>
          <p className="team__subtitle">{team.subtitle}</p>
        </motion.div>

        <div className={`team__grid ${hasMultipleMembers ? 'team__grid--multi' : ''}`}>
          {team.members.map((member, index) => (
            <motion.article
              key={member.id}
              className={`team-card ${member.isFounder ? 'team-card--founder' : ''}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.72,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="team-card__photo-frame">
                {member.photoSrc ? (
                  <img
                    src={member.photoSrc}
                    alt={member.photoAlt || member.name}
                    className="team-card__photo"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="team-card__monogram-plate" aria-label={member.name}>
                    <svg
                      className="team-card__crown"
                      viewBox="0 0 42 18"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 15L8.5 5L15.5 10.5L21 2.5L26.5 10.5L33.5 5L38 15H4Z"
                        stroke="currentColor"
                        strokeWidth="1.15"
                      />
                      <line x1="4" y1="17" x2="38" y2="17" stroke="currentColor" strokeWidth="1" />
                    </svg>
                    <span className="team-card__monogram">
                      {member.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </span>
                    <span className="team-card__plate-label">THE GAMECHANGER</span>
                  </div>
                )}
              </div>

              <div className="team-card__body">
                {member.isFounder && (
                  <span className="team-card__founder-tag">FOUNDER · AK THE GAMECHANGER</span>
                )}
                <h3 className="team-card__name">{member.name}</h3>
                <p className="team-card__designation">{member.designation}</p>
                {member.credentials && (
                  <p className="team-card__credentials">{member.credentials}</p>
                )}
                <span className="team-card__rule" aria-hidden="true" />
                <p className="team-card__bio">{member.bio}</p>
              </div>
            </motion.article>
          ))}

          {!hasMultipleMembers && (
            <motion.aside
              className="team-directory-note"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.72, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="team-directory-note__eyebrow">ORGANISATIONAL LEADERSHIP</span>
              <h3 className="team-directory-note__title">
                Franchise Advisory &amp; Coaching Collective
              </h3>
              <span className="team-directory-note__rule" aria-hidden="true" />
              <p className="team-directory-note__copy">
                Behind every live programme, franchise blueprint, and EmpowerClub review stands a dedicated executive team focused on practical execution, founder accountability, and measurable business growth.
              </p>
              <div className="team-directory-note__meta">
                <span>FRANCHISE ADVISORY</span>
                <span>·</span>
                <span>COACHING FACULTY</span>
                <span>·</span>
                <span>OPERATIONS</span>
              </div>
            </motion.aside>
          )}
        </div>
      </div>
    </section>
  );
}
