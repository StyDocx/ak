import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { siteContent } from '../../config/siteContent';
import './Statistics.css';

function formatCount(n) {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

function MetricFigure({ value, suffix, label, active }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setCount(value);
      return;
    }

    let raf;
    const duration = 1400;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(value * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setCount(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, value]);

  return (
    <div className="manifesto__figure">
      <div className="manifesto__number" aria-label={`${formatCount(value)}${suffix}`}>
        <span>{formatCount(count)}</span>
        <span className="manifesto__suffix">{suffix}</span>
      </div>
      <p className="manifesto__label">{label}</p>
    </div>
  );
}

export default function Statistics() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      id="statistics"
      ref={sectionRef}
      className="manifesto"
      aria-label="Philosophy and Impact"
    >
      <div className="wrap manifesto__grid">
        <motion.div
          className="manifesto__statement"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow eyebrow--gold">THE PHILOSOPHY</span>
          <span className="thin-gold-line manifesto__top-rule" aria-hidden="true" />
          <p className="manifesto__quote display-title display-title--light">
            &ldquo;I Don&rsquo;t Just Teach Business.{' '}
            <span className="gold-italic">I Build Business Owners.&rdquo;</span>
          </p>
          <div className="manifesto__vision-row">
            <span className="thin-gold-line" aria-hidden="true" />
            <p className="manifesto__vision">{siteContent.brand.vision}</p>
          </div>
        </motion.div>

        <div className="manifesto__metrics">
          {siteContent.impact.map((item) => (
            <MetricFigure
              key={item.id}
              value={item.value}
              suffix={item.suffix}
              label={item.label}
              active={inView}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
