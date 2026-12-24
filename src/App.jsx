import React, { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import PageLoader from './components/PageLoader/PageLoader';
import Header from './components/Header/Header';
import Hero from './components/Hero/Hero';
import Statistics from './components/Statistics/Statistics';
import About from './components/About/About';
import Expertise from './components/Expertise/Expertise';
import Programmes from './components/Programmes/Programmes';
import EmpowerClub from './components/EmpowerClub/EmpowerClub';
import Testimonials from './components/Testimonials/Testimonials';
import Events from './components/Events/Events';
import Contact from './components/Contact/Contact';
import Footer from './components/Footer/Footer';
import './App.css';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const rootRef = useRef(null);
  const [selectedInterest, setSelectedInterest] = useState('');

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Restrained cinematic parallax on desktop editorial photography
      if (window.innerWidth > 900) {
        gsap.utils.toArray('[data-parallax="hero"]').forEach((img) => {
          gsap.to(img, {
            yPercent: 7,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('section'),
              start: 'top top',
              end: 'bottom top',
              scrub: 1.1,
            },
          });
        });
      }

      gsap.utils.toArray('[data-parallax="subtle"]').forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('section'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="site-canvas">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <PageLoader />
        <Header />

        <main id="main-content" className="site-main">
          <Hero onSelectInterest={setSelectedInterest} />
          <Statistics />
          <About />
          <Expertise onSelectInterest={setSelectedInterest} />
          <Programmes onSelectInterest={setSelectedInterest} />
          <EmpowerClub onSelectInterest={setSelectedInterest} />
          <Testimonials onSelectInterest={setSelectedInterest} />
          <Events onSelectInterest={setSelectedInterest} />
          <Contact selectedInterest={selectedInterest} />
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}
