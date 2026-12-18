import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Expertise.css';

const easeLuxury = [0.22, 1, 0.36, 1];

export default function Expertise({ onSelectInterest }) {
  const { services } = siteContent;

  const handleSelect = (interestKey) => {
    onSelectInterest?.(interestKey);
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="what-we-do" className="services" aria-labelledby="services-heading">
      <div className="wrap">
        <div className="services__header">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.85, ease: easeLuxury }}
          >
            <span className="eyebrow">{services.eyebrow}</span>
            <h2 id="services-heading" className="services__heading display-title">
              {services.headlinePrefix}
              <span className="gold-italic">{services.headlineAccent}</span>
            </h2>
          </motion.div>

          <motion.p
            className="services__intro"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.85, delay: 0.1, ease: easeLuxury }}
          >
            {services.intro}
          </motion.p>
        </div>

        {/* Open Swiss Editorial Index — zero cards, zero icon boxes */}
        <ol className="services__list">
          {services.items.map((service, index) => (
            <motion.li
              key={service.number}
              className="services__row"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: index * 0.05, ease: easeLuxury }}
            >
              <button
                type="button"
                className="services__trigger"
                onClick={() => handleSelect(service.interestKey)}
              >
                <span className="services__meta">
                  <span className="services__num">{service.number}</span>
                  <span className="services__symbol" aria-hidden="true">
                    {service.symbol}
                  </span>
                </span>

                <span className="services__title">{service.title}</span>

                <span className="services__detail">{service.detail}</span>

                <span className="services__arrow" aria-hidden="true">
                  <ArrowRight size={18} strokeWidth={1.25} />
                </span>
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
