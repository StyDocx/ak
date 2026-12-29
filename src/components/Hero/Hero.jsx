import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  fetchBanners,
  getDefaultBanners,
  getDefaultHeroMeta,
} from '../../admin/api';
import { sanitizeSafeUrl } from '../../admin/security';
import './Hero.css';

const SLIDE_DURATION_MS = 5500;
const easeCinema = [0.22, 1, 0.36, 1];

const slideVariants = {
  enter: (direction) => ({
    x: direction >= 0 ? '6%' : '-6%',
    opacity: 0,
    scale: 1.05,
  }),
  center: {
    x: '0%',
    opacity: 1,
    scale: 1,
    transition: {
      x: { duration: 0.9, ease: easeCinema },
      opacity: { duration: 0.75, ease: easeCinema },
      scale: { duration: 5.5, ease: 'linear' },
    },
  },
  exit: (direction) => ({
    x: direction >= 0 ? '-6%' : '6%',
    opacity: 0,
    scale: 0.985,
    transition: {
      duration: 0.7,
      ease: easeCinema,
    },
  }),
};

export default function Hero({
  heroContent,
  onOpenEnquiry,
  onOpenEventModal,
  onNavigateUrl,
}) {
  const heroMeta = { ...getDefaultHeroMeta(), ...(heroContent || {}) };

  const { data: slides = getDefaultBanners() } = useQuery({
    queryKey: ['public-banners'],
    queryFn: () => fetchBanners({ activeOnly: true }),
    staleTime: 30_000,
    placeholderData: getDefaultBanners,
  });

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const heroRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const backdropY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const overlayOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);
  const overlayY = useTransform(scrollYProgress, [0, 1], ['0%', '-6%']);

  const [[activeIndex, direction], setSlideState] = useState([0, 1]);

  const effectiveSlides = slides.length > 0 ? slides : getDefaultBanners();
  const safeIndex = activeIndex % effectiveSlides.length;
  const activeSlide = effectiveSlides[safeIndex] || effectiveSlides[0];
  const activeImageSrc =
    isMobile && activeSlide.mobileImageSrc
      ? activeSlide.mobileImageSrc
      : activeSlide.imageSrc;

  const goNext = useCallback(() => {
    setSlideState(([prev]) => [(prev + 1) % effectiveSlides.length, 1]);
  }, [effectiveSlides.length]);

  const goPrev = useCallback(() => {
    setSlideState(([prev]) => [
      prev === 0 ? effectiveSlides.length - 1 : prev - 1,
      -1,
    ]);
  }, [effectiveSlides.length]);

  const goToSlide = (targetIdx) => {
    if (targetIdx === safeIndex) return;
    setSlideState([targetIdx, targetIdx > safeIndex ? 1 : -1]);
  };

  useEffect(() => {
    if (effectiveSlides.length <= 1) return undefined;
    const timer = window.setInterval(goNext, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [goNext, effectiveSlides.length, safeIndex]);

  const handleSlideAction = (slide) => {
    if (slide.actionType === 'event' || slide.actionType === 'event-modal') {
      onOpenEventModal?.();
    } else if (
      (slide.actionType === 'external' || slide.actionType === 'external-link') &&
      slide.externalUrl
    ) {
      const safeUrl = sanitizeSafeUrl(slide.externalUrl, { allowRelative: true });
      if (!safeUrl) return;
      if (safeUrl.startsWith('/') && onNavigateUrl) {
        onNavigateUrl(safeUrl);
      } else {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      onOpenEnquiry?.(slide.enquiryContext || slide.title);
    }
  };

  return (
    <section
      id="home"
      ref={heroRef}
      className="hero"
      aria-label="Featured Banners and Hero Carousel"
    >
      <motion.div
        className="hero__backdrop"
        style={{ y: backdropY }}
        aria-hidden="true"
      >
        <AnimatePresence initial={false} custom={direction} mode="sync">
          <motion.div
            key={`ambient-${activeSlide.id}`}
            className="hero__ambient-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: easeCinema }}
          >
            <img
              src={activeImageSrc}
              alt=""
              className="hero__ambient-img"
              loading="eager"
              decoding="async"
            />
          </motion.div>
        </AnimatePresence>

        <div className="hero__stage-frame">
          <AnimatePresence initial={false} custom={direction} mode="sync">
            <motion.div
              key={activeSlide.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="hero__slide-layer"
            >
              <img
                src={activeImageSrc}
                alt={activeSlide.imageAlt || activeSlide.title}
                className="hero__slide-img"
                loading="eager"
                decoding="async"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="hero__vignette-top" />
        <div className="hero__vignette-bottom" />
      </motion.div>

      <motion.div
        className="hero__overlay"
        style={{ opacity: overlayOpacity, y: overlayY }}
      >
        <motion.div
          className="wrap hero__top-bar"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: easeCinema }}
        >
          <h1 className="hero__title">
            <span>{heroMeta.headlineLine1}</span>{' '}
            <span className="hero__title-accent">{heroMeta.headlineLine2}</span>
          </h1>
          <p className="hero__tagline">{heroMeta.tagline}</p>
        </motion.div>

        <div className="hero__middle">
          <button
            type="button"
            className="hero__arrow hero__arrow--prev"
            onClick={goPrev}
            aria-label="Previous banner poster"
          >
            <ChevronLeft size={22} strokeWidth={2} />
          </button>

          <button
            type="button"
            className="hero__poster-hitbox"
            onClick={() => handleSlideAction(activeSlide)}
            aria-label={`${activeSlide.title} — ${activeSlide.ctaHint}`}
          />

          <button
            type="button"
            className="hero__arrow hero__arrow--next"
            onClick={goNext}
            aria-label="Next banner poster"
          >
            <ChevronRight size={22} strokeWidth={2} />
          </button>
        </div>

        <div className="wrap hero__bottom-dock">
          <div className="hero__actions">
            <button
              type="button"
              className="hero__cta-primary"
              onClick={() => onOpenEnquiry?.('Book a Call')}
            >
              {heroMeta.primaryCta}
            </button>

            <button
              type="button"
              className="hero__cta-secondary"
              onClick={() => handleSlideAction(activeSlide)}
            >
              <span>{activeSlide.ctaHint}</span>
              <ArrowRight size={15} strokeWidth={2.2} className="hero__cta-arrow" />
            </button>
          </div>

          <div className="hero__dots" role="tablist" aria-label="Featured banners">
            {effectiveSlides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View ${slide.title} banner`}
                  className={`hero__dot ${isActive ? 'hero__dot--active' : ''}`}
                  onClick={() => goToSlide(idx)}
                />
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
