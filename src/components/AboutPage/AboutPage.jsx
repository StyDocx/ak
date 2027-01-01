import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, Calendar } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import FinalCta from '../FinalCta/FinalCta';
import './AboutPage.css';

const easeLuxury = [0.22, 1, 0.36, 1];

const JOURNEY_CHAPTERS = [
  {
    index: '01',
    title: "From 150 sq ft to India's First Surgical Franchise",
    body: 'Starting his professional journey as a humble Medical Representative, Ajith Kumar planted his entrepreneurial vision inside a modest 150 sq ft shop — turning ground-level grit into a disciplined, repeatable business blueprint.',
  },
  {
    index: '02',
    title: 'Multi-Brand & International Expansion',
    body: 'Growing from four initial branches into Orange Surgicals across 60+ franchise outlets, 250+ team members, and four international ventures alongside Orange Ortho Care, Orange Diabetic Care, and I WALK.',
  },
  {
    index: '03',
    title: 'Mission: 1,000 Tamil Entrepreneur Millionaires',
    body: 'Dedicated to building resilient, system-driven founders across Tamil Nadu and the global Tamil diaspora — mentoring over 1,000 business owners to scale sustainably without chaos.',
  },
];

const PHILOSOPHY_PILLARS = [
  { num: '01', title: 'Zero-Cost Thinking', note: 'Resourceful strategy before heavy capital burn.' },
  { num: '02', title: '10X Profit Focus', note: 'Protecting healthy margins through value authority.' },
  { num: '03', title: 'Structured Systems', note: 'Documented SOPs and weekly executive scorecards.' },
  { num: '04', title: 'Scalable Growth', note: 'Multi-branch and franchise-ready unit economics.' },
  { num: '05', title: 'True Freedom', note: 'Building an enterprise that thrives beyond daily firefighting.' },
];

const VENTURE_BRANDS = [
  'Orange Surgicals',
  'Orange Ortho Care',
  'Orange Diabetic Care',
  'I WALK',
];

export default function AboutPage({ onBackHome, onOpenEnquiry, onOpenEventModal }) {
  const { about, brand, trustMetrics, liveEvent } = siteContent;
  const chessRef = useRef(null);

  const { scrollYProgress: chessProgress } = useScroll({
    target: chessRef,
    offset: ['start end', 'end start'],
  });
  const chessY = useTransform(chessProgress, [0, 1], ['-6%', '6%']);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="about-page">
      {/* Top Founder Monograph Hero */}
      <section className="about-hero" aria-labelledby="about-page-heading">
        <div className="wrap">
          <button
            type="button"
            className="about-hero__back"
            onClick={() => onBackHome?.()}
          >
            <ArrowLeft size={15} strokeWidth={2} />
            <span>Back to Home</span>
          </button>

          <div className="about-hero__grid">
            <motion.div
              className="about-hero__copy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: easeLuxury }}
            >
              <div className="about-hero__eyebrow-row">
                <span className="thin-gold-line" aria-hidden="true" />
                <span className="eyebrow eyebrow--gold">{about.eyebrow}</span>
              </div>

              <h1 id="about-page-heading" className="about-hero__heading">
                {about.headlinePrefix}
                <span className="about-hero__accent">{about.headlineAccent}</span>
              </h1>

              <div className="about-hero__identity">
                <p className="about-hero__creds">{about.credentials}</p>
                <p className="about-hero__roles">{about.roles}</p>
              </div>

              <p className="about-hero__lead">{about.lead}</p>

              <div className="about-hero__actions">
                <button
                  type="button"
                  className="about-hero__cta-primary"
                  onClick={() => onOpenEnquiry?.('Book a Call — Business Expansion Expert')}
                >
                  <span>Book a Call With Ajith Kumar</span>
                  <ArrowRight size={15} strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  className="about-hero__cta-secondary"
                  onClick={onOpenEventModal}
                >
                  <Calendar size={15} strokeWidth={2} />
                  <span>Chennai Live Event · {liveEvent.dateDisplay}</span>
                </button>
              </div>
            </motion.div>

            <motion.div
              className="about-hero__visual"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: easeLuxury }}
            >
              <div className="about-hero__portrait-frame">
                <img
                  src={about.portraitSrc}
                  alt={about.portraitAlt}
                  className="about-hero__portrait"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="about-hero__caption">
                <strong>{brand.founder}</strong>
                <span>Founder — {brand.name} &amp; Orange Surgicals</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Obsidian Metrics Strip */}
      <section className="about-metrics" aria-label="Founder Track Record">
        <div className="wrap about-metrics__grid">
          {trustMetrics.map((m, idx) => (
            <motion.div
              key={m.id}
              className="about-metrics__item"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: idx * 0.08, ease: easeLuxury }}
            >
              <span className="about-metrics__val">
                {m.value}
                {m.suffix}
              </span>
              <span className="about-metrics__label">{m.label}</span>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Editorial Biography & Milestone Chapters */}
      <section className="about-story" aria-labelledby="about-story-heading">
        <div className="wrap about-story__grid">
          <motion.div
            className="about-story__left"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: easeLuxury }}
          >
            <div ref={chessRef} className="about-story__image-box">
              <motion.img
                src={about.chessImageSrc}
                alt="Strategic business leadership represented by a gold chess king"
                className="about-story__image"
                style={{ y: chessY, scale: 1.12 }}
                loading="lazy"
                decoding="async"
              />
            </div>

            <blockquote className="about-story__quote">
              <p className="about-story__quote-text">&ldquo;{about.quote}&rdquo;</p>
              <footer className="about-story__quote-author">— {about.quoteAttribution}</footer>
            </blockquote>

            <div className="about-story__ventures">
              <span className="eyebrow">VENTURES &amp; BRANDS BUILT</span>
              <ul className="about-story__venture-list">
                {VENTURE_BRANDS.map((v) => (
                  <li key={v} className="about-story__venture-item">
                    {v}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div
            className="about-story__right"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.08, ease: easeLuxury }}
          >
            <span className="eyebrow eyebrow--gold">THE ENTREPRENEURIAL JOURNEY</span>
            <h2 id="about-story-heading" className="about-story__heading">
              Built From Ground-Level Execution, Not Theory.
            </h2>

            <div className="about-story__paragraphs">
              {about.story.map((paragraph, i) => (
                <p key={i} className="about-story__p">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="about-story__chapters">
              {JOURNEY_CHAPTERS.map((chapter, idx) => (
                <motion.div
                  key={chapter.index}
                  className="about-chapter"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, delay: idx * 0.08, ease: easeLuxury }}
                >
                  <span className="about-chapter__num">{chapter.index}</span>
                  <div className="about-chapter__content">
                    <h3 className="about-chapter__title">{chapter.title}</h3>
                    <p className="about-chapter__body">{chapter.body}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Philosophy & Vision Band */}
      <section className="about-philosophy" aria-labelledby="about-philosophy-heading">
        <div className="wrap">
          <div className="about-philosophy__head">
            <div className="about-hero__eyebrow-row">
              <span className="thin-gold-line" aria-hidden="true" />
              <span className="eyebrow eyebrow--gold">CORE PHILOSOPHY</span>
            </div>
            <h2 id="about-philosophy-heading" className="about-philosophy__heading">
              &ldquo;I Don&rsquo;t Just Teach Business.{' '}
              <span className="about-hero__accent">I Build Business Owners.&rdquo;</span>
            </h2>
            <p className="about-philosophy__vision">{brand.vision}</p>
          </div>

          <div className="about-philosophy__pillars">
            {PHILOSOPHY_PILLARS.map((pillar, idx) => (
              <motion.div
                key={pillar.num}
                className="about-pillar"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.07, ease: easeLuxury }}
              >
                <span className="about-pillar__num">{pillar.num}</span>
                <h3 className="about-pillar__title">{pillar.title}</h3>
                <p className="about-pillar__note">{pillar.note}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Conversion CTA */}
      <FinalCta onOpenEnquiry={onOpenEnquiry} />
    </div>
  );
}

