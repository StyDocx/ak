import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCheck, ChevronLeft, ChevronRight, Play, Volume2 } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Testimonials.css';

const AUTO_INTERVAL_MS = 3000;
const TRANSITION_MS = 650;
const SWIPE_THRESHOLD_PX = 50;

function ReelCard({ story, realIndex, onPlay, onHoverChange, shouldBlockClick }) {
  const videoRef = useRef(null);
  const [hovering, setHovering] = useState(false);

  const handleMouseEnter = () => {
    setHovering(true);
    onHoverChange?.(true);
    const el = videoRef.current;
    if (!el) return;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setHovering(false);
    onHoverChange?.(false);
    const el = videoRef.current;
    if (!el) return;
    el.pause();
    try {
      el.currentTime = story.previewTime || 2;
    } catch {
      // Ignore if metadata is not yet loaded
    }
  };

  const handleClick = (e) => {
    if (shouldBlockClick?.()) {
      e.preventDefault();
      return;
    }
    onPlay(realIndex);
  };

  return (
    <button
      type="button"
      className={`reel-card ${hovering ? 'reel-card--previewing' : ''}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onDragStart={(e) => e.preventDefault()}
      aria-label={`Play testimonial ${story.number}: ${story.title}`}
    >
      <div className="reel-card__media">
        <video
          ref={videoRef}
          src={`${story.videoSrc}#t=${story.previewTime || 2}`}
          className={`reel-card__video ${
            story.orientation === 'landscape' ? 'reel-card__video--landscape' : ''
          }`}
          muted
          loop
          playsInline
          preload="metadata"
        />

        <div className="reel-card__scrim" aria-hidden="true" />

        <div className="reel-card__top">
          <span className="reel-card__num">{story.number}</span>
          <span className="reel-card__duration">{story.duration}</span>
        </div>

        <span className="reel-card__play" aria-hidden="true">
          <Play size={20} fill="currentColor" strokeWidth={0} />
        </span>

        <div className="reel-card__bottom">
          <span className="reel-card__tag">{story.tag}</span>
          <h3 className="reel-card__title">{story.title}</h3>
          <span className="reel-card__watch">
            <Volume2 size={13} strokeWidth={2} />
            <span>Watch with sound</span>
          </span>
        </div>
      </div>
    </button>
  );
}

const WA_TIMESTAMPS = ['9:42 AM', '11:15 AM', '2:08 PM', '6:34 PM', '8:19 PM', '9:05 PM'];

function WhatsAppBubble({ quote, time, variant = 'incoming' }) {
  return (
    <article
      className={`wa-bubble ${
        variant === 'outgoing' ? 'wa-bubble--outgoing' : 'wa-bubble--incoming'
      }`}
    >
      <div className="wa-bubble__header">
        <span className="wa-bubble__avatar" aria-hidden="true">
          {quote.initials}
        </span>
        <div className="wa-bubble__sender">
          <strong className="wa-bubble__name">{quote.author}</strong>
          <span className="wa-bubble__role">{quote.role}</span>
        </div>
      </div>

      <h3 className="wa-bubble__title">{quote.title}</h3>
      <p className="wa-bubble__text">{quote.text}</p>

      <div className="wa-bubble__meta">
        <span className="wa-bubble__time">{time}</span>
        <CheckCheck size={14} strokeWidth={2.2} className="wa-bubble__ticks" aria-hidden="true" />
      </div>
    </article>
  );
}

export default function Testimonials({ onOpenTestimonial }) {
  const { successStories } = siteContent;
  const videos = successStories.videos;
  const total = videos.length;

  // Clone first 3 slides at the end for a seamless infinite forward loop
  const trackItems = [...videos, ...videos.slice(0, 3)];

  const [slideIndex, setSlideIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lockedHorizontal: false,
    didMove: false,
  });
  const blockClickUntilRef = useRef(0);
  const wheelCooldownRef = useRef(0);

  const activeRealIndex = ((slideIndex % total) + total) % total;

  const handleNext = useCallback(() => {
    setAnimate(true);
    setSlideIndex((prev) => (prev >= total ? 1 : prev + 1));
  }, [total]);

  const handlePrev = useCallback(() => {
    if (slideIndex <= 0) {
      setAnimate(false);
      setSlideIndex(total);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setAnimate(true);
          setSlideIndex(total - 1);
        });
      });
    } else {
      setAnimate(true);
      setSlideIndex((prev) => prev - 1);
    }
  }, [slideIndex, total]);

  // Seamless reset after sliding onto the cloned first slide
  useEffect(() => {
    if (slideIndex !== total || isDragging) return;
    const resetTimer = window.setTimeout(() => {
      setAnimate(false);
      setSlideIndex(0);
    }, TRANSITION_MS + 20);
    return () => window.clearTimeout(resetTimer);
  }, [slideIndex, total, isDragging]);

  // Re-enable smooth animation after silent jump
  useEffect(() => {
    if (animate || isDragging) return;
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setAnimate(true));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [animate, isDragging]);

  // Automatic 3-second continuous carousel movement (pauses while dragging/hovering)
  useEffect(() => {
    if (paused || isDragging || total <= 1) return;
    const timer = window.setInterval(handleNext, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, isDragging, handleNext, total]);

  // Pointer / Touch 1:1 Hand-Tracking Drag Handlers
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedHorizontal: false,
      didMove: false,
    };
  };

  const onPointerMove = (e) => {
    const state = dragStateRef.current;
    if (!state.active || e.pointerId !== state.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.lockedHorizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        // User is scrolling vertically; release drag
        state.active = false;
        return;
      }
      state.lockedHorizontal = true;
      state.didMove = true;
      setIsDragging(true);
      setAnimate(false);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
    }

    setDragX(dx);
  };

  const finishDrag = (e) => {
    const state = dragStateRef.current;
    if (!state.active) return;

    const dx = e ? e.clientX - state.startX : dragX;
    const wasHorizontal = state.lockedHorizontal;

    state.active = false;
    state.lockedHorizontal = false;

    if (wasHorizontal) {
      blockClickUntilRef.current = Date.now() + 260;
      setIsDragging(false);
      setDragX(0);
      setAnimate(true);

      if (dx <= -SWIPE_THRESHOLD_PX) {
        handleNext();
      } else if (dx >= SWIPE_THRESHOLD_PX) {
        handlePrev();
      }
    }
  };

  // Horizontal two-finger trackpad swipe support
  const onWheel = (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 24) return;
    const now = Date.now();
    if (now < wheelCooldownRef.current) return;
    wheelCooldownRef.current = now + 450;
    if (e.deltaX > 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  const shouldBlockClick = () => Date.now() < blockClickUntilRef.current;

  const jumpTo = (idx) => {
    setAnimate(true);
    setSlideIndex(idx);
  };

  return (
    <section
      id="success-stories"
      className="stories-section"
      aria-labelledby="stories-heading"
    >
      <div className="wrap">
        {/* Clean Editorial Section Header */}
        <div className="stories-section__head">
          <div className="stories-section__eyebrow-row">
            <motion.span
              className="thin-gold-line"
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
            />
            <span className="eyebrow eyebrow--gold">{successStories.eyebrow}</span>
          </div>
          <motion.h2
            id="stories-heading"
            className="stories-section__heading"
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {successStories.heading}
          </motion.h2>
          <motion.p
            className="stories-section__subtitle"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            {successStories.subtitle}
          </motion.p>
        </div>

        {/* Continuous 3-Second & Hand-Draggable Video Carousel */}
        <motion.div
          className="reel-carousel"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <button
            type="button"
            className="reel-carousel__arrow reel-carousel__arrow--prev"
            onClick={handlePrev}
            aria-label="Previous testimonial video"
          >
            <ChevronLeft size={20} strokeWidth={2.2} />
          </button>

          <div
            className={`reel-carousel__viewport ${
              isDragging ? 'reel-carousel__viewport--dragging' : ''
            }`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onWheel={onWheel}
          >
            <div
              className={`reel-carousel__track ${
                animate && !isDragging ? 'reel-carousel__track--animated' : ''
              }`}
              style={{
                '--slide-index': slideIndex,
                '--drag-x': `${dragX}px`,
              }}
            >
              {trackItems.map((story, idx) => (
                <div key={`${story.id}-${idx}`} className="reel-carousel__slide">
                  <ReelCard
                    story={story}
                    realIndex={idx % total}
                    onPlay={(videoIdx) => onOpenTestimonial?.(videoIdx)}
                    onHoverChange={setPaused}
                    shouldBlockClick={shouldBlockClick}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="reel-carousel__arrow reel-carousel__arrow--next"
            onClick={handleNext}
            aria-label="Next testimonial video"
          >
            <ChevronRight size={20} strokeWidth={2.2} />
          </button>
        </motion.div>

        {/* Circular Indicator Dots */}
        <div className="stories-segments" role="tablist" aria-label="Select testimonial slide">
          {videos.map((v, idx) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={idx === activeRealIndex}
              aria-label={`View testimonial ${v.number}`}
              className={`stories-segment ${
                idx === activeRealIndex ? 'stories-segment--active' : ''
              }`}
              onClick={() => jumpTo(idx)}
            />
          ))}
        </div>

        {/* WhatsApp-Style Moving Chat Reflections (Row 1: Left→Right, Row 2: Right→Left) */}
        <div className="stories-written">
          <div className="stories-written__bar">
            <div className="stories-written__head">
              <span className="thin-gold-line" aria-hidden="true" />
              <span className="eyebrow eyebrow--gold">FOUNDER REFLECTIONS · COMMUNITY CHAT</span>
            </div>
            <a
              href={siteContent.brand.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="wa-join-link"
            >
              <span>Message us on WhatsApp</span>
              <ArrowUpRight size={14} strokeWidth={2.2} />
            </a>
          </div>

          <div className="wa-marquee" aria-label="Founder testimonials chat feed">
            {/* Row 1: Moving Left to Right */}
            <div className="wa-marquee__row">
              <div className="wa-marquee__track wa-marquee__track--ltr">
                {[0, 1].map((dup) => (
                  <div
                    key={`ltr-${dup}`}
                    className="wa-marquee__group"
                    aria-hidden={dup === 1}
                  >
                    {successStories.quotes.slice(0, 3).map((quote, idx) => (
                      <WhatsAppBubble
                        key={`r1-${dup}-${quote.id}`}
                        quote={quote}
                        time={WA_TIMESTAMPS[idx]}
                        variant="incoming"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Row 2: Moving Right to Left */}
            <div className="wa-marquee__row">
              <div className="wa-marquee__track wa-marquee__track--rtl">
                {[0, 1].map((dup) => (
                  <div
                    key={`rtl-${dup}`}
                    className="wa-marquee__group"
                    aria-hidden={dup === 1}
                  >
                    {successStories.quotes.slice(3, 6).map((quote, idx) => (
                      <WhatsAppBubble
                        key={`r2-${dup}-${quote.id}`}
                        quote={quote}
                        time={WA_TIMESTAMPS[idx + 3]}
                        variant="outgoing"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
