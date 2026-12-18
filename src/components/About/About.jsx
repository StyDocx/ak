import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './About.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function About() {
  const [expanded, setExpanded] = useState(false);
  const { about } = siteContent;

  return (
    <section id="about" className="founder" aria-labelledby="about-heading">
      <div className="founder__spread">
        {/* Left Asymmetric Photographic Collage with Diagonal Transition & Overlapping Portrait */}
        <motion.div
          className="founder__visuals"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.95, ease: easeLuxury }}
        >
          <div className="founder__backdrop-photo">
            <img
              src={about.chessImageSrc}
              alt={about.chessImageAlt}
              className="founder__chess"
              data-parallax="subtle"
              loading="lazy"
              decoding="async"
            />
            <div className="founder__diagonal-cut" aria-hidden="true" />
          </div>

          <figure className="founder__inset-portrait">
            <img
              src={about.portraitSrc}
              alt={about.portraitAlt}
              className="founder__portrait-img"
              loading="lazy"
              decoding="async"
            />
            <figcaption className="founder__portrait-caption">
              Ajith Kumar · Founder
            </figcaption>
          </figure>
        </motion.div>

        {/* Right Generous Whitespace Editorial Monograph */}
        <motion.div
          className="founder__editorial"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, delay: 0.08, ease: easeLuxury }}
        >
          <span className="eyebrow">{about.eyebrow}</span>

          <h2 id="about-heading" className="founder__heading display-title">
            {about.headlinePrefix}
            <span className="gold-italic">{about.headlineAccent}</span>
          </h2>

          <p className="founder__credentials">{about.credentials}</p>
          <p className="founder__roles">{about.roles}</p>

          <p className="founder__lead">{about.lead}</p>

          <p className="founder__body">{about.story[0]}</p>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                id="founder-extended-story"
                className="founder__more"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.55, ease: easeLuxury }}
              >
                {about.story.slice(1).map((paragraph, i) => (
                  <p key={i} className="founder__body founder__body--extra">
                    {paragraph}
                  </p>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            className="action-link founder__toggle"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls="founder-extended-story"
          >
            <span>{expanded ? 'Show Less' : 'Read Full Story'}</span>
            {expanded ? (
              <Minus size={14} strokeWidth={1.4} />
            ) : (
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            )}
          </button>

          {/* Editorial Pull-Quote separated by a single razor-thin vertical gold line */}
          <blockquote className="founder__quote">
            <p className="founder__quote-text">&ldquo;{about.quote}&rdquo;</p>
            <footer className="founder__quote-author">— {about.quoteAttribution}</footer>
          </blockquote>
        </motion.div>
      </div>
    </section>
  );
}
