import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Programmes.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function Programmes({ onSelectInterest }) {
  const { programs } = siteContent;
  const [activeIndex, setActiveIndex] = useState(0);

  const activeProgram = programs.items[activeIndex];

  const handleEnquire = (interestKey) => {
    onSelectInterest?.(interestKey);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="programs" className="programs" aria-labelledby="programs-heading">
      <div className="wrap">
        <motion.div
          className="programs__header"
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: easeLuxury }}
        >
          <span className="eyebrow">{programs.eyebrow}</span>
          <h2 id="programs-heading" className="programs__heading display-title">
            {programs.headlinePrefix}
            <span className="gold-italic">{programs.headlineAccent}</span>
          </h2>
          <p className="programs__subtitle">{programs.subtitle}</p>
        </motion.div>

        {/* Image-Led Editorial Programme Showcase */}
        <div className="programs__showcase">
          {/* Left Sticky Editorial Visual Stage */}
          <div className="programs__stage">
            <div className="programs__frame">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeProgram.id}
                  src={activeProgram.image}
                  alt={activeProgram.imageAlt}
                  className="programs__image"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.65, ease: easeLuxury }}
                />
              </AnimatePresence>
              <div className="programs__frame-scrim" aria-hidden="true" />
              <span className="programs__watermark" aria-hidden="true">
                {activeProgram.number}
              </span>
              <span className="programs__frame-caption">{activeProgram.title}</span>
            </div>
          </div>

          {/* Right Open Editorial Programme Chapters */}
          <div className="programs__chapters">
            {programs.items.map((item, idx) => {
              const isOpen = idx === activeIndex;
              return (
                <article
                  key={item.id}
                  className={`program-chapter ${isOpen ? 'program-chapter--active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                >
                  <button
                    type="button"
                    className="program-chapter__head"
                    onClick={() => setActiveIndex(idx)}
                    aria-expanded={isOpen}
                    aria-controls={`program-panel-${item.id}`}
                  >
                    <span className="program-chapter__num">{item.number}</span>
                    <span className="program-chapter__title">{item.title}</span>
                    <span className="program-chapter__toggle" aria-hidden="true">
                      {isOpen ? (
                        <Minus size={17} strokeWidth={1.3} />
                      ) : (
                        <Plus size={17} strokeWidth={1.3} />
                      )}
                    </span>
                  </button>

                  <p className="program-chapter__summary">{item.summary}</p>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`program-panel-${item.id}`}
                        className="program-chapter__detail"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease: easeLuxury }}
                      >
                        <p className="program-chapter__overview">{item.overview}</p>

                        <ul className="program-chapter__pillars">
                          {item.pillars.map((pillar) => (
                            <li key={pillar} className="program-chapter__pillar">
                              <span className="program-chapter__dash" aria-hidden="true">
                                —
                              </span>
                              <span>{pillar}</span>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          className="action-link program-chapter__cta"
                          onClick={() => handleEnquire(item.interestKey)}
                        >
                          <span>Enquire About This Program</span>
                          <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
