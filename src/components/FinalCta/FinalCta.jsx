import React from 'react';
import { motion } from 'framer-motion';
import { siteContent } from '../../config/siteContent';
import './FinalCta.css';

export default function FinalCta({ onOpenEnquiry }) {
  const { finalCta } = siteContent;

  return (
    <section id="contact" className="final-cta" aria-label="Final Call to Action">
      <div className="wrap final-cta__inner">
        <motion.h2
          className="final-cta__heading"
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span>{finalCta.headlinePrefix}</span>
          <span className="final-cta__accent">{finalCta.headlineAccent}</span>
        </motion.h2>

        <motion.button
          type="button"
          className="final-cta__btn"
          onClick={() => onOpenEnquiry?.(finalCta.enquiryContext)}
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {finalCta.ctaLabel}
        </motion.button>
      </div>
    </section>
  );
}

