import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import BusinessHealthBanner from './components/BusinessHealthBanner/BusinessHealthBanner';
import BusinessHealthQuiz from './components/BusinessHealthQuiz/BusinessHealthQuiz';
import DynamicPage from './components/DynamicPage/DynamicPage';
const AdminApp = lazy(() => import('./admin/AdminApp'));
import EnquiryModal from './components/Modals/EnquiryModal';
import EventModal from './components/Modals/EventModal';
import VideoModal from './components/Modals/VideoModal';
import WhatsAppFloat from './components/WhatsAppFloat/WhatsAppFloat';
import BrandMark from './components/BrandMark/BrandMark';
import { siteContent } from './config/siteContent';
import { supabase } from './lib/supabase';
import {
  fetchSiteSetting,
  fetchWebsitePages,
  fetchWebsiteSections,
  getDefaultGeneralSettings,
  getDefaultHomepageSections,
} from './admin/api';
import { sanitizeSafeUrl } from './admin/security';
import './App.css';

function getRouteFromPath() {
  if (typeof window === 'undefined') return { page: 'home', slug: '' };
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/about') return { page: 'about', slug: '' };
  if (path === '/quiz') return { page: 'quiz', slug: '' };
  if (path === '/admin') return { page: 'admin', slug: '' };
  if (path.startsWith('/p/')) {
    return { page: 'page', slug: path.slice(3) };
  }
  // If Supabase OAuth redirected back to Site URL "/" instead of "/admin", resume into /admin
  const hasOAuthCallback =
    window.location.search.includes('code=') ||
    window.location.hash.includes('access_token=');
  let wantsAdmin = false;
  try {
    wantsAdmin = window.sessionStorage.getItem('ak_oauth_return') === '/admin';
  } catch {
    wantsAdmin = false;
  }
  if (hasOAuthCallback || wantsAdmin) {
    return { page: 'admin', slug: '' };
  }
  return { page: 'home', slug: '' };
}

export default function App() {
  const queryClient = useQueryClient();
  const [route, setRoute] = useState(getRouteFromPath);
  const [pendingSection, setPendingSection] = useState(null);
  const [enquiryModal, setEnquiryModal] = useState({ open: false, context: '' });
  const [eventOpen, setEventOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [testimonialIndex, setTestimonialIndex] = useState(null);

  const currentPage = route.page;
  const testimonialsList = siteContent.successStories.videos;

  // Dynamic CMS queries for the public website
  const { data: generalSettings = getDefaultGeneralSettings() } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => fetchSiteSetting('general_settings', getDefaultGeneralSettings()),
    staleTime: 60_000,
    placeholderData: getDefaultGeneralSettings,
  });

  const { data: websiteSections = getDefaultHomepageSections() } = useQuery({
    queryKey: ['public-sections'],
    queryFn: fetchWebsiteSections,
    staleTime: 60_000,
    placeholderData: getDefaultHomepageSections,
  });

  const { data: publishedPages = [] } = useQuery({
    queryKey: ['public-pages'],
    queryFn: () => fetchWebsitePages({ publishedOnly: true }),
    staleTime: 60_000,
  });

  // Live Supabase Realtime invalidation so CMS edits appear immediately on the public site
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase
      .channel('ak-public-cms-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hero_banners' }, () => {
        queryClient.invalidateQueries({ queryKey: ['public-banners'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'website_sections' }, () => {
        queryClient.invalidateQueries({ queryKey: ['public-sections'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'website_pages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['public-pages'] });
        queryClient.invalidateQueries({ queryKey: ['public-page'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => {
        queryClient.invalidateQueries({ queryKey: ['public-settings'] });
        queryClient.invalidateQueries({ queryKey: ['public-live-event'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Apply dynamic favicon when set in Website Settings (strictly sanitized URL)
  useEffect(() => {
    const safeFavicon = sanitizeSafeUrl(generalSettings?.faviconUrl, { allowRelative: true });
    if (!safeFavicon) return;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = safeFavicon;
  }, [generalSettings?.faviconUrl]);

  const sectionsMap = useMemo(() => {
    const map = new Map();
    (websiteSections || []).forEach((s) => map.set(s.sectionKey, s));
    return map;
  }, [websiteSections]);

  // Sync with browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Scroll to section after navigating back to home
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
    (page, param = null) => {
      const targetPath =
        page === 'about'
          ? '/about'
          : page === 'quiz'
          ? '/quiz'
          : page === 'admin'
          ? '/admin'
          : page === 'page' && param
          ? `/p/${param}`
          : '/';

      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }

      if (page === 'about' || page === 'quiz' || page === 'admin' || page === 'page') {
        setRoute({ page, slug: page === 'page' ? param || '' : '' });
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (currentPage !== 'home') {
        setPendingSection(param);
        setRoute({ page: 'home', slug: '' });
        if (!param) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (param) {
        const el = document.getElementById(param);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPage]
  );

  const handleNavigateUrl = useCallback(
    (url) => {
      if (url === '/about') {
        navigate('about');
      } else if (url === '/quiz') {
        navigate('quiz');
      } else if (url === '/admin') {
        navigate('admin');
      } else if (url.startsWith('/p/')) {
        navigate('page', url.slice(3));
      } else {
        navigate('home');
      }
    },
    [navigate]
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

  // Admin panel is always reachable, even during Maintenance Mode
  if (currentPage === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="maintenance-screen">
              <div className="maintenance-screen__card">
                <BrandMark variant="light" />
                <p>Loading Admin Console...</p>
              </div>
            </div>
          }
        >
          <AdminApp onExitAdmin={() => navigate('home')} />
        </Suspense>
      </MotionConfig>
    );
  }

  // Public Maintenance Mode screen when toggled in Admin Settings
  if (generalSettings?.maintenanceMode) {
    return (
      <div className="maintenance-screen">
        <div className="maintenance-screen__card">
          <BrandMark variant="light" />
          <h1>Scheduled Website Upgrade</h1>
          <p>{generalSettings.maintenanceMessage}</p>
          <button
            type="button"
            className="maintenance-screen__admin-link"
            onClick={() => navigate('admin')}
          >
            Admin Login
          </button>
        </div>
      </div>
    );
  }

  const isPublished = (key) => sectionsMap.get(key)?.published !== false;

  return (
    <MotionConfig reducedMotion="user">
      <div className="site-canvas">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <PageLoader />
        <ScrollProgress />

        {generalSettings?.announcementEnabled && generalSettings?.announcementText && (
          <div className="announcement-bar" role="region" aria-label="Announcement">
            <div className="wrap announcement-bar__inner">
              <span>{generalSettings.announcementText}</span>
            </div>
          </div>
        )}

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
          ) : currentPage === 'quiz' ? (
            <BusinessHealthQuiz
              onBackHome={() => navigate('home')}
              onOpenEnquiry={openEnquiry}
            />
          ) : currentPage === 'page' ? (
            <DynamicPage
              slug={route.slug}
              onBackHome={() => navigate('home')}
              onOpenEnquiry={openEnquiry}
            />
          ) : (
            <>
              {/* 01 — HERO BANNER */}
              {isPublished('hero') && (
                <Hero
                  heroContent={sectionsMap.get('hero')?.content}
                  onOpenEnquiry={openEnquiry}
                  onOpenEventModal={() => setEventOpen(true)}
                  onNavigateUrl={handleNavigateUrl}
                />
              )}

              {/* 02 — TRUST & ABOUT THE FOUNDER */}
              {isPublished('trust_metrics') && (
                <TrustFounder
                  sectionContent={sectionsMap.get('trust_metrics')?.content}
                  onOpenAbout={() => navigate('about')}
                />
              )}

              {/* 03 — FREE BUSINESS GROWTH SESSIONS */}
              {isPublished('free_sessions') && (
                <FreeSessions
                  sectionContent={sectionsMap.get('free_sessions')?.content}
                  onOpenEnquiry={openEnquiry}
                  onOpenVideo={(video) => {
                    setTestimonialIndex(null);
                    setActiveVideo(video);
                  }}
                />
              )}

              {/* 03B — 15-QUESTION BUSINESS HEALTH QUIZ DIAGNOSTIC */}
              <BusinessHealthBanner onOpenQuiz={() => navigate('quiz')} />

              {/* 04 — BOOK YOUR 1:1 BUSINESS CONSULTATION */}
              {isPublished('consultation_banner') && (
                <ConsultationBanner
                  sectionContent={sectionsMap.get('consultation_banner')?.content}
                  onOpenEnquiry={openEnquiry}
                />
              )}

              {/* 05 — OUR PROGRAMMES */}
              <Programmes onOpenEnquiry={openEnquiry} />

              {/* 06 — SUCCESS STORIES */}
              <Testimonials onOpenTestimonial={openTestimonial} />

              {/* 07 — FINAL CTA */}
              {isPublished('final_cta') && (
                <FinalCta
                  sectionContent={sectionsMap.get('final_cta')?.content}
                  onOpenEnquiry={openEnquiry}
                />
              )}
            </>
          )}
        </main>

        <Footer
          generalSettings={generalSettings}
          publishedPages={publishedPages}
          onNavigate={navigate}
        />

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

        <WhatsAppFloat />
      </div>
    </MotionConfig>
  );
}
