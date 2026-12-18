import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './EmpowerClub.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function EmpowerClub({ onSelectInterest }) {
  const { empowerClub, brand } = siteContent;

  const handleExplore = () => {
    onSelectInterest?.(empowerClub.interestKey);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="empowerclub" className="club" aria-labelledby="club-heading">
      {/* Full-bleed architectural glass tower bleeding into obsidian */}
      <div className="club__backdrop" aria-hidden="true">
        <img
          src={empowerClub.imageSrc}
          alt={empowerClub.imageAlt}
          className="club__backdrop-img"
          data-parallax="subtle"
          loading="lazy"
          decoding="async"
        />
        <div className="club__backdrop-fade" />
      </div>

      <div className="wrap club__inner">
        <motion.div
          className="club__top"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: easeLuxury }}
        >
          <span className="eyebrow eyebrow--gold">{empowerClub.eyebrow}</span>

          <h2 id="club-heading" className="club__heading display-title display-title--light">
            <span>{empowerClub.headlineLines[0]}</span>{' '}
            <span>{empowerClub.headlineLines[1]}</span>{' '}
            <span className="gold-italic">{empowerClub.headlineLines[2]}</span>
          </h2>

          <p className="club__intro">{empowerClub.intro}</p>
        </motion.div>

        {/* Spacious Unboxed Editorial Pillars */}
        <ol className="club__pillars">
          {empowerClub.pillars.map((pillar, idx) => (
            <motion.li
              key={pillar.index}
              className="club__pillar"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: idx * 0.06, ease: easeLuxury }}
            >
              <span className="club__pillar-index">{pillar.index}</span>
              <h3 className="club__pillar-name">{pillar.name}</h3>
              <p className="club__pillar-note">{pillar.note}</p>
            </motion.li>
          ))}
        </ol>

        <motion.div
          className="club__foot"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: easeLuxury }}
        >
          <div className="club__vision-block">
            <span className="eyebrow eyebrow--light">GLOBAL MISSION</span>
            <p className="club__vision">{brand.vision}</p>
          </div>

          <button type="button" className="action-solid action-solid--ivory" onClick={handleExplore}>
            <span>{empowerClub.ctaLabel}</span>
            <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
