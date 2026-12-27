import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './TrustFounder.css';

function MetricCounter({ value, suffix, label, active }) {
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
    const duration = 1200;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(value * eased));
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
    <div className="trust-strip__metric">
      <div className="trust-strip__value" aria-label={`${value}${suffix}`}>
        <span>{count}</span>
        <span>{suffix}</span>
      </div>
      <p className="trust-strip__label">{label}</p>
    </div>
  );
}

export default function TrustFounder({ onOpenAbout }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const { trustMetrics, about } = siteContent;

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
    <section id="about" ref={sectionRef} className="trust-strip" aria-label="Trust and About the Founder">
      <div className="wrap trust-strip__grid">
        <div className="trust-strip__metrics" role="list">
          {trustMetrics.map((item, idx) => (
            <motion.div
              key={item.id}
              className="trust-strip__cell"
              role="listitem"
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.65,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <MetricCounter
                value={item.value}
                suffix={item.suffix}
                label={item.label}
                active={inView}
              />
            </motion.div>
          ))}
        </div>

        <motion.div
          className="trust-strip__founder"
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="trust-strip__photo-box">
            <img
              src={about.portraitSrc}
              alt={about.portraitAlt}
              className="trust-strip__photo"
              loading="lazy"
              decoding="async"
            />
          </div>

          <button
            type="button"
            className="trust-strip__about-btn"
            onClick={onOpenAbout}
          >
            <span>{about.buttonLabel}</span>
            <ArrowRight size={15} strokeWidth={2} className="trust-strip__btn-arrow" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

