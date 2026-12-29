import React from 'react';
import { motion } from 'framer-motion';
import { siteContent } from '../../config/siteContent';
import './ConsultationBanner.css';

export default function ConsultationBanner({ sectionContent, onOpenEnquiry }) {
  const { consultationBanner } = siteContent;
  const headline = sectionContent?.headline || consultationBanner.headline;
  const ctaLabel = sectionContent?.ctaLabel || consultationBanner.ctaLabel;

  return (
    <section id="consultation" className="consult-banner" aria-label="Book 1:1 Business Consultation">
      <div className="wrap consult-banner__inner">
        <motion.h2
          className="consult-banner__heading"
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {headline}
        </motion.h2>

        <motion.button
          type="button"
          className="consult-banner__cta"
          onClick={() => onOpenEnquiry?.(consultationBanner.enquiryContext)}
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          {ctaLabel}
        </motion.button>
      </div>
    </section>
  );
}

