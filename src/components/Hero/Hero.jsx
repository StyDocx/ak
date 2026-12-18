import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Hero.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function Hero() {
  const { hero, brand } = siteContent;

  const scrollTo = (event, href) => {
    event.preventDefault();
    const el = document.getElementById(href.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="home" className="hero" aria-label="Introduction">
      {/* Full-bleed integrated editorial portrait canvas */}
      <motion.div
        className="hero__media"
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.25, ease: easeLuxury }}
      >
        <img
          src={hero.portraitSrc}
          alt={hero.portraitAlt}
          className="hero__portrait"
          data-parallax="hero"
          loading="eager"
          decoding="async"
        />
        <div className="hero__veil" aria-hidden="true" />
      </motion.div>

      {/* Architectural razor-thin champagne-gold diagonal line */}
      <div className="hero__diagonal" aria-hidden="true" />

      {/* Mobile Portrait Lead (seamless, unboxed) */}
      <div className="hero__mobile-stage">
        <img
          src={hero.portraitSrc}
          alt={hero.portraitAlt}
          className="hero__mobile-img"
          loading="eager"
          decoding="async"
        />
        <div className="hero__mobile-fade" aria-hidden="true" />
      </div>

      {/* Main Editorial Composition */}
      <div className="hero__body wrap">
        <div className="hero__copy">
          <motion.span
            className="eyebrow hero__eyebrow"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.18, ease: easeLuxury }}
          >
            {hero.eyebrow}
          </motion.span>

          <h1 className="hero__title display-title">
            <span className="hero__line-mask">
              <motion.span
                className="hero__line"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.95, delay: 0.28, ease: easeLuxury }}
              >
                {hero.headlineLine1}
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span
                className="hero__line"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.95, delay: 0.38, ease: easeLuxury }}
              >
                {hero.headlineLine2}
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span
                className="hero__line hero__line--gold"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.95, delay: 0.48, ease: easeLuxury }}
              >
                {hero.headlineAccent}
              </motion.span>
            </span>
          </h1>

          <motion.p
            className="hero__support"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.62, ease: easeLuxury }}
          >
            {hero.supportingText}
          </motion.p>

          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.72, ease: easeLuxury }}
          >
            <a
              href={hero.primaryCta.href}
              onClick={(e) => scrollTo(e, hero.primaryCta.href)}
              className="action-solid"
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </a>

            <a
              href={hero.secondaryCta.href}
              onClick={(e) => scrollTo(e, hero.secondaryCta.href)}
              className="action-link"
            >
              <span>{hero.secondaryCta.label}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </a>
          </motion.div>
        </div>

        {/* Quiet Floating Signature Note over airy right daylight */}
        <motion.aside
          className="hero__caption"
          aria-label="Founder Identity"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.82, ease: easeLuxury }}
        >
          <span className="hero__caption-name">{brand.founder}</span>
          <span className="hero__caption-role">Business Expansion Expert</span>
          <span className="hero__caption-line" aria-hidden="true" />
        </motion.aside>
      </div>

      {/* Bottom Full-Width Editorial Meta Bar */}
      <motion.div
        className="hero__footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.88, ease: easeLuxury }}
      >
        <div className="wrap hero__footer-inner">
          <span className="hero__footer-left">{hero.positioning}</span>
          <span className="hero__footer-right">{brand.philosophy}</span>
        </div>
      </motion.div>
    </section>
  );
}
