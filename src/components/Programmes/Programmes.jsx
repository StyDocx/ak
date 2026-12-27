import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  GraduationCap,
  Handshake,
  TrendingUp,
  Users,
} from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Programmes.css';

const ICON_MAP = {
  graduation: GraduationCap,
  users: Users,
  growth: TrendingUp,
  handshake: Handshake,
};

export default function Programmes({ onOpenEnquiry }) {
  const { programmes } = siteContent;

  return (
    <section id="programmes" className="programmes-section" aria-label="Our Programmes">
      <div className="wrap">
        <div className="programmes-grid">
          {programmes.items.map((item, idx) => {
            const Icon = ICON_MAP[item.icon] || GraduationCap;

            return (
              <motion.article
                key={item.id}
                className="programme-card"
                initial={{ opacity: 0, y: 32, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="programme-card__top">
                  <span className="programme-card__icon" aria-hidden="true">
                    <Icon size={34} strokeWidth={1.7} />
                  </span>
                  <h3 className="programme-card__title">{item.title}</h3>
                  <p className="programme-card__desc">{item.description}</p>
                </div>

                <button
                  type="button"
                  className="programme-card__cta"
                  onClick={() => onOpenEnquiry?.(item.enquiryContext)}
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight size={15} strokeWidth={2.2} className="programme-card__arrow" />
                </button>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
