import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Testimonials.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function Testimonials({ onSelectInterest }) {
  const { stories, about } = siteContent;
  const items = stories.verifiedTestimonials;
  const [current, setCurrent] = useState(0);

  const hasVerified = items.length > 0;
  const activeStory = hasVerified ? items[current] : null;

  const handlePrev = () => {
    setCurrent((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrent((prev) => (prev === items.length - 1 ? 0 : prev + 1));
  };

  const handleSubmitStory = () => {
    onSelectInterest?.('General Executive Enquiry');
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="success-stories" className="stories" aria-labelledby="stories-heading">
      <div className="wrap">
        <motion.div
          className="stories__header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: easeLuxury }}
        >
          <span className="eyebrow">{stories.eyebrow}</span>
          <h2 id="stories-heading" className="stories__heading display-title">
            {stories.headlinePrefix}
            <span className="gold-italic">{stories.headlineAccent}</span>
          </h2>
        </motion.div>

        {hasVerified ? (
          <div className="stories__feature">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStory.id}
                className="stories__stage"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.55, ease: easeLuxury }}
              >
                {activeStory.portraitSrc && (
                  <div className="stories__portrait-col">
                    <img
                      src={activeStory.portraitSrc}
                      alt={activeStory.author}
                      className="stories__portrait"
                      loading="lazy"
                    />
                  </div>
                )}

                <div className="stories__quote-col">
                  <span className="stories__open-mark" aria-hidden="true">
                    &ldquo;
                  </span>
                  <blockquote className="stories__big-quote">
                    {activeStory.quote}
                  </blockquote>
                  <div className="stories__byline">
                    <span className="thin-gold-line" aria-hidden="true" />
                    <div>
                      <p className="stories__author">{activeStory.author}</p>
                      {activeStory.company && (
                        <p className="stories__company">{activeStory.company}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {items.length > 1 && (
              <div className="stories__controls">
                <span className="stories__counter">
                  0{current + 1} / 0{items.length}
                </span>
                <div className="stories__arrows">
                  <button
                    type="button"
                    className="stories__arrow-btn"
                    onClick={handlePrev}
                    aria-label="Previous story"
                  >
                    <ArrowLeft size={18} strokeWidth={1.3} />
                  </button>
                  <button
                    type="button"
                    className="stories__arrow-btn"
                    onClick={handleNext}
                    aria-label="Next story"
                  >
                    <ArrowRight size={18} strokeWidth={1.3} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Editorial Monograph Spread when verified client testimonials are awaiting publication */
          <div className="stories__monograph">
            <motion.div
              className="stories__monograph-quote"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9, ease: easeLuxury }}
            >
              <span className="stories__open-mark" aria-hidden="true">
                &ldquo;
              </span>
              <blockquote className="stories__big-quote">
                {stories.founderOriginQuote}
              </blockquote>
              <div className="stories__byline">
                <span className="thin-gold-line" aria-hidden="true" />
                <p className="stories__author">{stories.founderOriginAttribution}</p>
              </div>
            </motion.div>

            <motion.div
              className="stories__monograph-side"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9, delay: 0.1, ease: easeLuxury }}
            >
              <div className="stories__origin-photo">
                <img
                  src={about.portraitSrc}
                  alt={about.portraitAlt}
                  className="stories__portrait"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="stories__archive-note">
                <span className="eyebrow eyebrow--gold">VERIFIED CLIENT STORIES</span>
                <p className="stories__archive-text">
                  Every business transformation shared under AK — THE GAMECHANGER and EmpowerClub is published exclusively from verified founder accounts — written reflections, recorded conversations, and real expansion milestones.
                </p>
                <button
                  type="button"
                  className="action-link stories__archive-cta"
                  onClick={handleSubmitStory}
                >
                  <span>Share Your Transformation</span>
                  <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
}
