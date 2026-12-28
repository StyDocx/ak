import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import PageLoader from './components/PageLoader/PageLoader';
import ScrollProgress from './components/ScrollProgress/ScrollProgress';
import Header from './components/Header/Header';
import Hero from './components/Hero/Hero';
import TrustFounder from './components/TrustFounder/TrustFounder';
import FreeSessions from './components/FreeSessions/FreeSessions';
import ConsultationBanner from './components/ConsultationBanner/ConsultationBanner';
import Programmes from './components/Programmes/Programmes';
import Testimonials from './components/Testimonials/Testimonials';
import FinalCta from './components/FinalCta/FinalCta';
import Footer from './components/Footer/Footer';
import AboutPage from './components/AboutPage/AboutPage';
import AdminDashboard from './components/Admin/AdminDashboard';
import EnquiryModal from './components/Modals/EnquiryModal';
import EventModal from './components/Modals/EventModal';
import VideoModal from './components/Modals/VideoModal';
import { siteContent } from './config/siteContent';
import './App.css';

function getPageFromPath() {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/about') return 'about';
  if (path === '/admin') return 'admin';
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState(getPageFromPath);
  const [pendingSection, setPendingSection] = useState(null);
  const [enquiryModal, setEnquiryModal] = useState({ open: false, context: '' });
  const [eventOpen, setEventOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [testimonialIndex, setTestimonialIndex] = useState(null);

  const testimonialsList = siteContent.successStories.videos;

  // Sync with browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getPageFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Scroll to section after navigating back to home from /about
  useEffect(() => {
    if (currentPage === 'home' && pendingSection) {
      const id = pendingSection;
      setPendingSection(null);
      window.requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [currentPage, pendingSection]);

  const navigate = useCallback(
    (page, sectionId = null) => {
      const targetPath =
        page === 'about' ? '/about' : page === 'admin' ? '/admin' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }

      if (page === 'about' || page === 'admin') {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (currentPage !== 'home') {
        setPendingSection(sectionId);
        setCurrentPage('home');
        if (!sectionId) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPage]
  );

  const openEnquiry = (context = 'Book a Call') => {
    setEnquiryModal({ open: true, context });
  };

  const closeEnquiry = () => {
    setEnquiryModal((prev) => ({ ...prev, open: false }));
  };

  const openTestimonial = (index) => {
    setActiveVideo(null);
    setTestimonialIndex(index);
  };

  const closeVideoModal = () => {
    setActiveVideo(null);
    setTestimonialIndex(null);
  };

  const modalVideo =
    testimonialIndex !== null && testimonialsList[testimonialIndex]
      ? {
          eyebrow: testimonialsList[testimonialIndex].tag,
          title: testimonialsList[testimonialIndex].title,
          subtitle: testimonialsList[testimonialIndex].highlight,
          videoSrc: testimonialsList[testimonialIndex].videoSrc,
          orientation: testimonialsList[testimonialIndex].orientation,
          actionLabel: 'Book Your Strategy Call',
          enquiryContext: `Client Testimonial ${testimonialsList[testimonialIndex].number} — Book a Call`,
        }
      : activeVideo;

  const isViewingTestimonial = testimonialIndex !== null;

  const handlePrevTestimonial = isViewingTestimonial
    ? () =>
        setTestimonialIndex((prev) =>
          prev === 0 ? testimonialsList.length - 1 : prev - 1
        )
    : undefined;

  const handleNextTestimonial = isViewingTestimonial
    ? () => setTestimonialIndex((prev) => (prev + 1) % testimonialsList.length)
    : undefined;

  const counterText = isViewingTestimonial
    ? `${String(testimonialIndex + 1).padStart(2, '0')} / ${String(
        testimonialsList.length
      ).padStart(2, '0')}`
    : '';

  if (currentPage === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard onExitAdmin={() => navigate('home')} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="site-canvas">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <PageLoader />
        <ScrollProgress />
        <Header
          currentPage={currentPage}
          onNavigate={navigate}
          onOpenEnquiry={openEnquiry}
        />

        <main id="main-content" className="site-main">
          {currentPage === 'about' ? (
            <AboutPage
              onBackHome={() => navigate('home')}
              onOpenEnquiry={openEnquiry}
              onOpenEventModal={() => setEventOpen(true)}
            />
          ) : (
            <>
              {/* 01 — HERO BANNER */}
              <Hero
                onOpenEnquiry={openEnquiry}
                onOpenEventModal={() => setEventOpen(true)}
              />

              {/* 02 — TRUST & ABOUT THE FOUNDER */}
              <TrustFounder onOpenAbout={() => navigate('about')} />

              {/* 03 — FREE BUSINESS GROWTH SESSIONS */}
              <FreeSessions
                onOpenEnquiry={openEnquiry}
                onOpenVideo={(video) => {
                  setTestimonialIndex(null);
                  setActiveVideo(video);
                }}
              />

              {/* 04 — BOOK YOUR 1:1 BUSINESS CONSULTATION */}
              <ConsultationBanner onOpenEnquiry={openEnquiry} />

              {/* 05 — OUR PROGRAMMES */}
              <Programmes onOpenEnquiry={openEnquiry} />

              {/* 06 — SUCCESS STORIES */}
              <Testimonials onOpenTestimonial={openTestimonial} />

              {/* 07 — FINAL CTA */}
              <FinalCta onOpenEnquiry={openEnquiry} />
            </>
          )}
        </main>

        <Footer onNavigate={navigate} />

        {/* Interactive Conversion & Info Modals */}
        <EnquiryModal
          open={enquiryModal.open}
          context={enquiryModal.context}
          onClose={closeEnquiry}
        />

        <EventModal
          open={eventOpen}
          onClose={() => setEventOpen(false)}
          onRegister={openEnquiry}
        />

        <VideoModal
          video={modalVideo}
          onClose={closeVideoModal}
          onOpenEnquiry={openEnquiry}
          onPrev={handlePrevTestimonial}
          onNext={handleNextTestimonial}
          counterText={counterText}
        />
      </div>
    </MotionConfig>
  );
}
