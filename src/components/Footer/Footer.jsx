import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import './Footer.css';

export default function Footer({ generalSettings, publishedPages = [], onNavigate }) {
  const { brand, navigation } = siteContent;

  const tagline = generalSettings?.footerTagline || brand.tagline;
  const vision = generalSettings?.footerVision || brand.vision;
  const copyright = generalSettings?.copyright || brand.copyright;
  const contactEmail = generalSettings?.contactEmail || '';
  const contactPhone = generalSettings?.contactPhone || '';
  const businessAddress = generalSettings?.businessAddress || '';

  const scrollTo = (event, href) => {
    event.preventDefault();
    if (href === '#about') {
      onNavigate?.('about');
      return;
    }
    if (href === '#quiz') {
      onNavigate?.('quiz');
      return;
    }
    onNavigate?.('home', href.slice(1));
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
            <p className="editorial-footer__tagline">{tagline}</p>
            <p className="editorial-footer__vision">{vision}</p>
            {(contactEmail || contactPhone || businessAddress) && (
              <p className="editorial-footer__vision" style={{ marginTop: 8, opacity: 0.85 }}>
                {[contactPhone, contactEmail, businessAddress].filter(Boolean).join(' · ')}
              </p>
            )}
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
              <li>
                <a
                  href={brand.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-footer__link"
                >
                  WhatsApp
                </a>
              </li>
              {publishedPages.slice(0, 4).map((page) => (
                <li key={page.id}>
                  <a
                    href={`/p/${page.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate?.('page', page.slug);
                    }}
                    className="editorial-footer__link"
                  >
                    {page.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="editorial-footer__bottom">
          <p className="editorial-footer__copy">{copyright}</p>
          <div className="editorial-footer__bottom-actions">
            <button
              type="button"
              className="editorial-footer__admin-btn"
              onClick={() => onNavigate?.('admin')}
            >
              Admin
            </button>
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
      </div>
    </motion.footer>
  );
}
