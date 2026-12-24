import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import './PageLoader.css';

const easeCinema = [0.76, 0, 0.24, 1];
const easeReveal = [0.22, 1, 0.36, 1];

export default function PageLoader({ onComplete }) {
  const [visible, setVisible] = useState(() => {
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return !reduced;
    }
    return true;
  });

  const [phase, setPhase] = useState('kinetic'); // 'kinetic' -> 'emblem' -> 'exit'
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!visible) {
      onComplete?.();
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Smooth cinematic telemetry counter 00 -> 100 over 3.25s
    let rafId;
    const counterDuration = 3250;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / counterDuration, 1);
      // Weighted cubic ease-in-out so progression feels deliberate and measured
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setPercent(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    // Beat 2: Switch from kinetic manifesto to AK emblem reveal
    const emblemTimer = window.setTimeout(() => {
      setPhase('emblem');
    }, 1850);

    // Beat 3: Unlock scroll & part obsidian architectural shutters
    const exitTimer = window.setTimeout(() => {
      setPhase('exit');
      document.body.style.overflow = prevOverflow;
    }, 3550);

    // Unmount cleanly after shutter exit finishes
    const unmountTimer = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, 4750);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(emblemTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <div
          className={`page-loader ${phase === 'exit' ? 'page-loader--exiting' : ''}`}
          aria-hidden="true"
        >
          {/* Top & Bottom Obsidian Architectural Shutters */}
          <motion.div
            className="page-loader__shutter page-loader__shutter--top"
            initial={{ y: '0%' }}
            animate={{ y: phase === 'exit' ? '-100%' : '0%' }}
            transition={{ duration: 1.15, ease: easeCinema }}
          />
          <motion.div
            className="page-loader__shutter page-loader__shutter--bottom"
            initial={{ y: '0%' }}
            animate={{ y: phase === 'exit' ? '100%' : '0%' }}
            transition={{ duration: 1.15, ease: easeCinema }}
          />

          {/* Subtle Ambient Gold Spotlight & Architectural Diagonal Beam */}
          <motion.div
            className="page-loader__ambient"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{
              opacity: phase === 'exit' ? 0 : 1,
              scale: phase === 'emblem' ? 1.08 : 1,
            }}
            transition={{ duration: 1.25, ease: easeReveal }}
          />

          <motion.div
            className="page-loader__beam"
            initial={{ x: '-120%', opacity: 0 }}
            animate={{ x: '160%', opacity: [0, 0.55, 0] }}
            transition={{ duration: 2.3, delay: 0.25, ease: easeCinema }}
          />

          {/* Razor-Thin Horizon Seam that draws across before shutters split */}
          <motion.div
            className="page-loader__horizon"
            initial={{ scaleX: 0, opacity: 0.7 }}
            animate={{
              scaleX: phase === 'exit' ? 1 : phase === 'emblem' ? 1 : 0.35,
              opacity: phase === 'exit' ? 0 : 0.45,
            }}
            transition={{ duration: 0.95, ease: easeCinema }}
          />

          {/* 4-Corner Editorial Framing Marks */}
          <motion.div
            className="page-loader__frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'exit' ? 0 : 1 }}
            transition={{ duration: 0.45, ease: easeReveal }}
          >
            <span className="page-loader__corner page-loader__corner--tl" />
            <span className="page-loader__corner page-loader__corner--tr" />
            <span className="page-loader__corner page-loader__corner--bl" />
            <span className="page-loader__corner page-loader__corner--br" />

            <div className="page-loader__top-meta">
              <span className="page-loader__meta-label">CHENNAI · 26 JAN 2027</span>
              <span className="page-loader__meta-label">LIMITED EDITION</span>
            </div>

            <div className="page-loader__bottom-meta">
              <span className="page-loader__meta-label">{siteContent.brand.philosophy}</span>
              <span className="page-loader__counter">
                {String(percent).padStart(2, '0')}
                <span className="page-loader__counter-unit">%</span>
              </span>
            </div>
          </motion.div>

          {/* Center Animatic Stage */}
          <motion.div
            className="page-loader__stage"
            animate={{
              opacity: phase === 'exit' ? 0 : 1,
              scale: phase === 'exit' ? 0.96 : 1,
            }}
            transition={{ duration: 0.55, ease: easeReveal }}
          >
            <AnimatePresence mode="wait">
              {phase === 'kinetic' && (
                <motion.div
                  key="kinetic-beat"
                  className="page-loader__kinetic"
                  exit={{
                    opacity: 0,
                    y: -20,
                    transition: { duration: 0.48, ease: easeCinema },
                  }}
                >
                  <div className="page-loader__word-mask">
                    <motion.span
                      className="page-loader__word"
                      initial={{ y: '110%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.85, delay: 0.18, ease: easeReveal }}
                    >
                      THINK BIGGER.
                    </motion.span>
                  </div>
                  <div className="page-loader__word-mask">
                    <motion.span
                      className="page-loader__word page-loader__word--gold"
                      initial={{ y: '110%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.9, delay: 0.55, ease: easeReveal }}
                    >
                      BUILD BEYOND LIMITS.
                    </motion.span>
                  </div>
                </motion.div>
              )}

              {phase !== 'kinetic' && (
                <motion.div
                  key="emblem-beat"
                  className="page-loader__emblem-stage"
                  initial={{ opacity: 0, scale: 1.07 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.9, ease: easeReveal }}
                >
                  <div className="page-loader__logo-wrap">
                    <BrandMark variant="light" />
                    <motion.span
                      className="page-loader__logo-sheen"
                      initial={{ x: '-130%' }}
                      animate={{ x: '220%' }}
                      transition={{ duration: 1.25, delay: 0.22, ease: easeCinema }}
                    />
                  </div>

                  <div className="page-loader__rule-row">
                    <motion.span
                      className="page-loader__hairline"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.8, delay: 0.18, ease: easeReveal }}
                    />
                    <motion.span
                      className="page-loader__diamond"
                      initial={{ scale: 0, rotate: 45 }}
                      animate={{ scale: 1, rotate: 45 }}
                      transition={{ duration: 0.55, delay: 0.28, ease: easeReveal }}
                    />
                    <motion.span
                      className="page-loader__hairline"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.8, delay: 0.18, ease: easeReveal }}
                    />
                  </div>

                  <motion.p
                    className="page-loader__signature"
                    initial={{ opacity: 0, letterSpacing: '0.42em', y: 8 }}
                    animate={{ opacity: 1, letterSpacing: '0.26em', y: 0 }}
                    transition={{ duration: 0.85, delay: 0.26, ease: easeReveal }}
                  >
                    AJITH KUMAR · THE GAMECHANGER
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Bottom Edge Hairline Progress Track */}
          <motion.div
            className="page-loader__progress-track"
            animate={{ opacity: phase === 'exit' ? 0 : 1 }}
            transition={{ duration: 0.25 }}
          >
            <div
              className="page-loader__progress-bar"
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
