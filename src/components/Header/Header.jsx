import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import './Header.css';

export default function Header({ currentPage, onNavigate, onOpenEnquiry }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (currentPage === 'about') {
      setActiveHref('#about');
      return;
    }
    if (currentPage === 'quiz') {
      setActiveHref('#quiz');
      return;
    }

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
      { rootMargin: '-28% 0px -56% 0px', threshold: [0.1, 0.35] }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [currentPage]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const navigateTo = (event, href) => {
    event.preventDefault();
    setMobileOpen(false);

    if (href === '#about') {
      onNavigate?.('about');
      setActiveHref('#about');
      return;
    }

    if (href === '#quiz') {
      onNavigate?.('quiz');
      setActiveHref('#quiz');
      return;
    }

    if (href === '#home') {
      onNavigate?.('home');
      setActiveHref('#home');
      return;
    }

    onNavigate?.('home', href.slice(1));
    setActiveHref(href);
  };

  const handleBookCall = () => {
    setMobileOpen(false);
    onOpenEnquiry?.('Book a Call');
  };

  return (
    <>
      <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
        <div className="site-header__inner wrap">
          <a
            href="#home"
            onClick={(e) => navigateTo(e, '#home')}
            className="site-header__logo"
            aria-label="AK — The Gamechanger Home"
          >
            <BrandMark variant="light" compact />
          </a>

          <div className="site-header__right">
            <nav className="site-header__nav" aria-label="Primary Navigation">
              <ul className="site-header__list">
                {siteContent.navigation.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => navigateTo(e, item.href)}
                      className={`site-header__link ${
                        activeHref === item.href ? 'site-header__link--active' : ''
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <button
              type="button"
              className="site-header__cta"
              onClick={handleBookCall}
            >
              {siteContent.hero.primaryCta}
            </button>

            <button
              type="button"
              className="site-header__burger"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X size={24} strokeWidth={1.8} /> : <Menu size={24} strokeWidth={1.8} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            className="nav-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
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
                <X size={20} strokeWidth={1.6} />
              </button>
            </div>

            <div className="nav-overlay__body wrap">
              <nav aria-label="Mobile Menu Links">
                <ul className="nav-overlay__list">
                  {siteContent.navigation.map((item, idx) => (
                    <motion.li
                      key={item.href}
                      className="nav-overlay__item"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.04 + idx * 0.05,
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
                <button
                  type="button"
                  className="site-header__cta site-header__cta--full"
                  onClick={handleBookCall}
                >
                  {siteContent.hero.primaryCta}
                </button>
                <p className="nav-overlay__philosophy">{siteContent.brand.philosophy}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
