import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import './Header.css';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 140);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids = siteContent.navigation.map((n) => n.href.slice(1));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit?.target?.id) setActiveHref(`#${hit.target.id}`);
      },
      { rootMargin: '-32% 0px -54% 0px', threshold: [0.1, 0.35] }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const navigateTo = (event, href) => {
    event.preventDefault();
    setMobileOpen(false);
    const el = document.getElementById(href.slice(1));
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveHref(href);
    }
  };

  return (
    <>
      <header className={`nav-bar ${scrolled ? 'nav-bar--scrolled' : ''}`}>
        <div className="nav-bar__inner wrap">
          <a
            href="#home"
            onClick={(e) => navigateTo(e, '#home')}
            className="nav-bar__logo"
            aria-label="AK — The Gamechanger Home"
          >
            <BrandMark variant="dark" compact={scrolled} />
          </a>

          <nav className="nav-bar__nav" aria-label="Primary Navigation">
            <ul className="nav-bar__list">
              {siteContent.navigation.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(e) => navigateTo(e, item.href)}
                    className={`nav-bar__link ${activeHref === item.href ? 'nav-bar__link--active' : ''}`}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            className="nav-bar__burger"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="editorial-mobile-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            <span className="nav-bar__burger-label">{mobileOpen ? 'Close' : 'Menu'}</span>
            {mobileOpen ? <X size={24} strokeWidth={1.4} /> : <Menu size={26} strokeWidth={1.4} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="editorial-mobile-nav"
            className="nav-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="nav-overlay__top wrap">
              <BrandMark variant="light" compact />
              <button
                type="button"
                className="nav-overlay__close"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
              >
                <span>Close</span>
                <X size={18} strokeWidth={1.3} />
              </button>
            </div>

            <div className="nav-overlay__body wrap">
              <nav aria-label="Mobile Menu Links">
                <ul className="nav-overlay__list">
                  {siteContent.navigation.map((item, idx) => (
                    <motion.li
                      key={item.href}
                      className="nav-overlay__item"
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.45,
                        delay: 0.05 + idx * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <a
                        href={item.href}
                        onClick={(e) => navigateTo(e, item.href)}
                        className={`nav-overlay__link ${
                          activeHref === item.href ? 'nav-overlay__link--active' : ''
                        }`}
                      >
                        <span className="nav-overlay__num">0{idx + 1}</span>
                        <span className="nav-overlay__text">{item.label}</span>
                      </a>
                    </motion.li>
                  ))}
                </ul>
              </nav>

              <div className="nav-overlay__foot">
                <p className="nav-overlay__philosophy">{siteContent.brand.philosophy}</p>
                <p className="nav-overlay__vision">{siteContent.brand.vision}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
