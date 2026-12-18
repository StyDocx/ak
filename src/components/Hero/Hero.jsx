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
      {/* Full-bleed integrated editorial portrait canvas (desktop + right-side mobile blend) */}
      <motion.div
        className="hero__media"
        initial={{ opacity: 0, scale: 1.03 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.15, ease: easeLuxury }}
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
        <div className="hero__bottom-feather" aria-hidden="true" />
      </motion.div>

      {/* Architectural razor-thin champagne-gold diagonal lines */}
      <div className="hero__diagonal hero__diagonal--primary" aria-hidden="true" />
      <div className="hero__diagonal hero__diagonal--secondary" aria-hidden="true" />

      {/* Main Editorial Composition */}
      <div className="hero__body wrap">
        <div className="hero__copy">
          <motion.span
            className="eyebrow hero__eyebrow"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.16, ease: easeLuxury }}
          >
            {hero.eyebrow}
          </motion.span>

          <h1 className="hero__title display-title">
            <span className="hero__line-mask">
              <motion.span
                className="hero__line"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.9, delay: 0.24, ease: easeLuxury }}
              >
                {hero.headlineLine1}
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span
                className="hero__line"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.9, delay: 0.34, ease: easeLuxury }}
              >
                {hero.headlineLine2}
              </motion.span>
            </span>
            <span className="hero__line-mask">
              <motion.span
                className="hero__line hero__line--gold"
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.9, delay: 0.44, ease: easeLuxury }}
              >
                {hero.headlineAccent}
              </motion.span>
            </span>
          </h1>

          <motion.p
            className="hero__support"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.56, ease: easeLuxury }}
          >
            {hero.supportingText}
          </motion.p>

          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.66, ease: easeLuxury }}
          >
            <a
              href={hero.primaryCta.href}
              onClick={(e) => scrollTo(e, hero.primaryCta.href)}
              className="action-solid hero__btn-primary"
            >
              <span>{hero.primaryCta.label}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </a>

            <a
              href={hero.secondaryCta.href}
              onClick={(e) => scrollTo(e, hero.secondaryCta.href)}
              className="action-link hero__btn-story"
            >
              <span>{hero.secondaryCta.label}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </a>
          </motion.div>
        </div>

        {/* Desktop floating signature note */}
        <motion.aside
          className="hero__caption"
          aria-label="Founder Identity"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8, ease: easeLuxury }}
        >
          <span className="hero__caption-name">{brand.founder}</span>
          <span className="hero__caption-role">Business Expansion Expert</span>
          <span className="hero__caption-line" aria-hidden="true" />
        </motion.aside>
      </div>

      {/* Mobile Two-Column Editorial Identity Bar + Centered Scroll Cue (matching mobile mockup) */}
      <motion.div
        className="hero__mobile-meta wrap"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.72, ease: easeLuxury }}
      >
        <div className="hero__mobile-identity">
          <div className="hero__mobile-id-left">
            <span className="hero__mobile-name">{brand.founder}</span>
            <span className="hero__mobile-role">BUSINESS EXPANSION EXPERT</span>
            <span className="hero__mobile-gold-dash" aria-hidden="true" />
          </div>

          <span className="hero__mobile-vrule" aria-hidden="true" />

          <div className="hero__mobile-id-right">
            <span>GLOBAL TAMIL BUSINESS COACH ·</span>
            <span>BUSINESS EXPANSION EXPERT</span>
          </div>
        </div>

        <a
          href="#statistics"
          onClick={(e) => scrollTo(e, '#statistics')}
          className="hero__mobile-scroll"
          aria-label="Scroll to explore"
        >
          <span className="hero__mouse-icon" aria-hidden="true">
            <span className="hero__mouse-dot" />
          </span>
          <span className="hero__mobile-scroll-label">SCROLL TO EXPLORE</span>
          <span className="hero__mobile-scroll-stem" aria-hidden="true" />
        </a>
      </motion.div>

      {/* Desktop Bottom Architectural Micro-Bar */}
      <motion.div
        className="hero__footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.85, ease: easeLuxury }}
      >
        <div className="wrap hero__footer-inner">
          <span className="hero__footer-left">{hero.positioning}</span>
          <span className="hero__footer-right">{brand.philosophy}</span>
        </div>
      </motion.div>
    </section>
  );
}
