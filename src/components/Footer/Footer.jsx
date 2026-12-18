import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import './Footer.css';

export default function Footer() {
  const { brand, navigation, contact } = siteContent;

  const scrollTo = (event, href) => {
    event.preventDefault();
    const el = document.getElementById(href.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <motion.footer
      className="editorial-footer"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="wrap">
        <div className="editorial-footer__top">
          <div className="editorial-footer__brand">
            <BrandMark variant="light" />
            <p className="editorial-footer__tagline">{brand.tagline}</p>
            <p className="editorial-footer__vision">{brand.vision}</p>
          </div>

          <nav className="editorial-footer__nav" aria-label="Footer Navigation">
            <ul className="editorial-footer__links">
              {navigation.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(e) => scrollTo(e, item.href)}
                    className="editorial-footer__link"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            {contact.socials.length > 0 && (
              <div className="editorial-footer__socials">
                {contact.socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-footer__social"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </nav>
        </div>

        <div className="editorial-footer__bottom">
          <p className="editorial-footer__copy">{brand.copyright}</p>
          <button
            type="button"
            className="editorial-footer__top-btn"
            onClick={scrollTop}
            aria-label="Scroll back to top"
          >
            <span>Top</span>
            <ArrowUp size={14} strokeWidth={1.4} />
          </button>
        </div>
      </div>
    </motion.footer>
  );
}
