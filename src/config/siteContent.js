/**
 * AK — THE GAMECHANGER
 * Centralized Content Configuration aligned to the 7-Section Conversion Blueprint
 */

export const siteContent = {
  brand: {
    name: 'AK — THE GAMECHANGER',
    founder: 'Ajith Kumar',
    vision: 'Create 1,000 Tamil Entrepreneur Millionaires Globally.',
    philosophy: 'Zero-cost thinking. 10X profit. Systems. Scale. Freedom.',
    coreMessage: "I Don't Just Teach Business. I Build Business Owners.",
    tagline: 'Learn. Implement. Scale.',
    copyright: '© 2026 AK — THE GAMECHANGER. All Rights Reserved.',
    logoDark: '/images/ak-logo.png',
    logoLight: '/images/ak-logo-light.png',
    whatsappUrl: 'https://wa.me/919342908343',
    whatsappNumber: '919342908343',
    youtubeChannelUrl: 'https://www.youtube.com/results?search_query=AK+The+Game+Changer+Ajith+Kumar',
  },

  navigation: [
    { label: 'About', href: '#about' },
    { label: 'Health Quiz', href: '#quiz' },
    { label: 'Programmes', href: '#programmes' },
    { label: 'Success Stories', href: '#success-stories' },
    { label: 'Contact', href: '#contact' },
  ],

  hero: {
    headlineLine1: 'Build a Business',
    headlineLine2: 'That Grows Beyond You.',
    tagline: 'Learn. Implement. Scale.',
    primaryCta: 'Book a Call',
    featureCards: [
      {
        id: 'empower-club',
        title: 'Empower Club',
        ctaHint: 'Join Empower Club',
        imageSrc: '/images/banner-empower-club.jpg',
        imageAlt: 'Empower Club — Learn. Connect. Scale. Exclusive Business Growth Community by AK The Gamechanger',
        actionType: 'enquiry',
        enquiryContext: 'Join Empower Club',
      },
      {
        id: 'chennai-live-event',
        title: 'Chennai Live Event',
        ctaHint: 'View Event Details',
        imageSrc: '/images/banner-chennai-event.jpg',
        imageAlt: 'Chennai Live Event — The New Premium Sales Secret Limited Edition, 26 Jan 2027, 9:30 AM to 6:30 PM, Tamil, Hotel Green Park Chennai',
        actionType: 'event-modal',
        enquiryContext: 'Chennai Live Event — 26 Jan 2027',
      },
    ],
  },

  trustMetrics: [
    { id: 'consulted', value: 60, suffix: '+', label: 'Businesses Consulted' },
    { id: 'trained', value: 1000, suffix: '+', label: 'Entrepreneurs Trained' },
    { id: 'events', value: 100, suffix: '+', label: 'Events & Sessions' },
    { id: 'franchises', value: 50, suffix: '+', label: 'Franchises Guided' },
  ],

  about: {
    eyebrow: 'ABOUT THE FOUNDER',
    buttonLabel: 'Business Expansion Expert',
    headlinePrefix: 'Great businesses begin with ',
    headlineAccent: 'great thinking.',
    credentials: 'Ajith Kumar · B.Pharm, MBA · CEO & Founder — Orange Surgicals',
    roles: 'Global Tamil Business Coach · Business Expansion Expert · Franchise Consultant',
    lead:
      "Beginning his career as a humble Medical Representative, Ajith Kumar planted his entrepreneurial dream inside a 150 sq ft shop — transforming it into India's First Surgical Franchise.",
    story: [
      'What began with four initial branches grew through disciplined systems, customer conviction, and scalable unit economics into Orange Surgicals — expanding across 60+ franchise outlets, 250+ team members, and four international ventures alongside brands including Orange Ortho Care, Orange Diabetic Care, and I WALK.',
      'Today, Ajith Kumar translates decades of real-world expansion into decisive mentorship for ambitious entrepreneurs. Guided by zero-cost thinking, 10X profit discipline, structured systems, scale, and freedom, he has coached over 1,000 business owners across Tamil Nadu and the global Tamil business diaspora.',
      'His singular mission stands clear: to create 1,000 Tamil Entrepreneur Millionaires globally — not merely by teaching theory, but by building resilient, self-propelled business owners.',
    ],
    quote: 'Your business can only grow as far as your thinking allows.',
    quoteAttribution: 'Ajith Kumar',
    portraitSrc: '/images/ajith-kumar-portrait.jpg',
    portraitAlt: 'Ajith Kumar — Founder of Orange Surgicals and AK The Gamechanger',
    heroPortraitSrc: '/images/ajith-kumar-hero.jpg',
    chessImageSrc: '/images/chess-king.jpg',
  },

  freeSessions: {
    heading: 'Unlock Your Free Business Growth Session!',
    ctaLabel: 'Register Now',
    watchLabel: 'Watch on YouTube',
    enquiryContext: 'Free Business Growth Session Registration',
    items: [
      {
        id: 'premium-sales-secrets',
        title: 'Premium Sales Secrets',
        duration: 'Free Video Session',
        summary:
          'Close high-margin deals with calm authority without discounting or chasing price-sensitive buyers.',
        thumbnail: 'https://img.youtube.com/vi/Kwr22dscBwY/hqdefault.jpg',
        fallbackThumbnail: '/images/keynote-stage.jpg',
        youtubeId: 'Kwr22dscBwY',
        youtubeUrl: 'https://youtu.be/Kwr22dscBwY',
      },
      {
        id: 'business-expansion-mastery',
        title: 'Business Expansion Mastery',
        duration: 'Free Video Session',
        summary:
          'Turn a single profitable outlet into a replicable multi-branch or franchise network.',
        thumbnail: '/images/architecture-tower.jpg',
        youtubeUrl:
          'https://www.youtube.com/results?search_query=AK+The+Game+Changer+Business+Expansion',
      },
      {
        id: 'employee-management-secrets',
        title: 'Employee Management Secrets',
        duration: 'Free Video Session',
        summary:
          'Build accountable teams and second-line leaders so daily execution runs without founder bottlenecks.',
        thumbnail: 'https://img.youtube.com/vi/NDGP0pF-hFg/hqdefault.jpg',
        fallbackThumbnail: '/images/ajith-kumar-hero.jpg',
        youtubeId: 'NDGP0pF-hFg',
        youtubeUrl: 'https://youtu.be/NDGP0pF-hFg',
      },
      {
        id: 'bos',
        title: 'Business Operating System (BOS)',
        duration: 'Free Video Session',
        summary:
          'Install documented SOPs, scorecards, and weekly review rhythms for predictable, scalable freedom.',
        thumbnail: '/images/chess-king.jpg',
        youtubeUrl:
          'https://www.youtube.com/results?search_query=AK+The+Game+Changer+Business+Operating+System',
      },
    ],
  },

  consultationBanner: {
    headline: 'Your Next Level Starts With One Conversation.',
    ctaLabel: 'BOOK YOUR 1:1 CONSULTATION',
    enquiryContext: '1:1 Business Consulting',
  },

  programmes: {
    eyebrow: 'OUR PROGRAMMES',
    items: [
      {
        id: 'free-training-webinar',
        icon: 'graduation',
        title: 'Free Training Session / Webinar',
        description:
          'Practical foundational frameworks on profitable sales, systems, and business clarity.',
        ctaLabel: 'Enquire Now',
        enquiryContext: 'Free Training Session / Webinar',
      },
      {
        id: 'join-empower-club',
        icon: 'users',
        title: 'Join Empower Club',
        description:
          'Active business owner community focused on implementation, peer review, and compounding growth.',
        ctaLabel: 'Join Now',
        enquiryContext: 'Join Empower Club',
      },
      {
        id: 'one-on-one-consulting',
        icon: 'growth',
        title: '1:1 Business Consulting',
        description:
          'Direct strategic advisory tailored to your revenue model, team structure, and scale roadmap.',
        ctaLabel: 'Book Now',
        enquiryContext: '1:1 Business Consulting',
      },
      {
        id: 'franchise-consulting',
        icon: 'handshake',
        title: 'Franchise Consulting',
        description:
          'End-to-end franchise readiness, unit economics, and multi-city expansion blueprint.',
        ctaLabel: 'Enquire Now',
        enquiryContext: 'Franchise Consulting',
      },
    ],
  },

  successStories: {
    eyebrow: 'VERIFIED CLIENT VOICES',
    heading: 'Real Businesses. Real Growth. Real Results.',
    subtitle: 'Hear directly from business owners who implemented AK — The Gamechanger systems.',
    videos: [
      {
        id: 'testimonial-1',
        number: '01',
        title: 'Premium Sales Secrets Experience',
        tag: 'Premium Sales Secrets',
        duration: '01:11',
        orientation: 'portrait',
        videoSrc: '/testimonials/WhatsApp%20Video%202026-12-27%20at%2018.36.32.mp4',
        previewTime: 2,
        highlight:
          'Business owner sharing real-world breakthroughs after applying Premium Sales Secrets.',
      },
      {
        id: 'testimonial-2',
        number: '02',
        title: 'Founder Growth Journey',
        tag: 'Client Story',
        duration: '01:32',
        orientation: 'portrait',
        videoSrc: '/testimonials/TESTIMONIAL%2012.mp4',
        previewTime: 3,
        highlight:
          'Direct feedback on mindset clarity, structured execution, and business transformation.',
      },
      {
        id: 'testimonial-3',
        number: '03',
        title: 'Scaling Beyond Daily Chaos',
        tag: 'Client Story',
        duration: '01:32',
        orientation: 'portrait',
        videoSrc: '/testimonials/TESTIMONIAL%2013.mp4',
        previewTime: 3,
        highlight:
          'How structured coaching and actionable systems unlocked stronger margins and growth.',
      },
      {
        id: 'testimonial-4',
        number: '04',
        title: 'Sales & Mindset Breakthrough',
        tag: 'Client Story',
        duration: '00:52',
        orientation: 'portrait',
        videoSrc: '/testimonials/TESTIMONIALS%2014.mp4',
        previewTime: 2,
        highlight:
          'Turning practical workshop frameworks into immediate confidence on client conversations.',
      },
      {
        id: 'testimonial-5',
        number: '05',
        title: 'Building Repeatable Revenue',
        tag: 'Client Story',
        duration: '00:58',
        orientation: 'portrait',
        videoSrc: '/testimonials/TESTIMONIALS%2015.mp4',
        previewTime: 2,
        highlight:
          'Entrepreneur reflection on value-led selling and disciplined business systems.',
      },
      {
        id: 'testimonial-6',
        number: '06',
        title: 'Executive Perspective on Business Systems',
        tag: 'Founder Review',
        duration: '01:10',
        orientation: 'landscape',
        videoSrc: '/testimonials/WhatsApp%20Video%202026-12-27%20at%2018.36.39.mp4',
        previewTime: 2,
        highlight:
          'Senior business owner sharing measurable business clarity gained through Ajith Kumar’s mentorship.',
      },
    ],
    quotes: [
      {
        id: 'q1',
        number: '01',
        title: 'One Session Changed Everything!',
        text: 'I’ve attended so many business sessions before, but one session with AK Sir completely changed my business perspective. The way I think, plan and make decisions has changed. Honestly, I wish I had joined earlier!',
        author: 'Ravanan R.',
        role: 'Founder – QRS MOTORS',
        initials: 'RR',
      },
      {
        id: 'q2',
        number: '02',
        title: 'No Time? I Thought So Too!',
        text: 'எனக்கு Business பார்க்கவே நேரம் இல்லை, அதுல எப்படி இந்த Sessions-க்கு நேரம் ஒதுக்குறதுன்னு நினைச்சேன். But இங்கே வந்த பிறகுதான் Time Management-ஓட value புரிஞ்சது. இப்போ என் Growth-க்காகவும் நேரம் ஒதுக்குறேன். Thank you, AK Sir!',
        author: 'Priya S.',
        role: 'Founder – PS Business Solutions',
        initials: 'PS',
      },
      {
        id: 'q3',
        number: '03',
        title: 'Three Sessions, ₹20 Lakh Deal!',
        text: 'Just three sessions and I successfully closed a ₹20 lakh deal by implementing what I learned! I never expected such practical results so quickly. Thank you, AK Sir!',
        author: 'Arun Kumar',
        role: 'Founder – AKS Enterprises',
        initials: 'AK',
      },
      {
        id: 'q4',
        number: '04',
        title: 'My Problem Today, My Solution Tomorrow!',
        text: 'சில நேரங்களில் இரவு ஒரு Business Problem-ஐ நினைச்சு கவலையா இருக்கும். But மறுநாள் AK Sir-ஓட Session-ல அதுக்கான Solution கிடைச்சிடும்! இது வெறும் Class கிடையாது, நம்ம Business-ஐ அடுத்த Level-க்கு கொண்டு போற ஒரு வழிகாட்டுதல்!',
        author: 'Suresh M.',
        role: 'Founder – SM Trading Company',
        initials: 'SM',
      },
      {
        id: 'q5',
        number: '05',
        title: 'Best Investment in Myself!',
        text: 'Join பண்ணலாமா வேண்டாமான்னு ஆரம்பத்துல Money-யை நினைச்சு தயங்கினேன். But இப்போ புரியுது, நம்ம Knowledge-க்கும் Growth-க்கும் பணம் செலவு பண்றது Expense இல்லை, Investment! I’m truly happy I made this decision.',
        author: 'Divya R.',
        role: 'Founder – DR Creations',
        initials: 'DR',
      },
      {
        id: 'q6',
        number: '06',
        title: 'More Than Just a Mentor!',
        text: 'இந்த Community-ல Business Knowledge மட்டும் கிடைக்கல. Confidence, New Ideas, Practical Solutions, நல்ல நண்பர்கள் எல்லாமே கிடைச்சிருக்கு. என் Thinking-ஐயும் Business Approach-ஐயும் மாற்றிய AK Sir-க்கும் Empower Club Family-க்கும் மனமார்ந்த நன்றிகள்!',
        author: 'Karthikeyan P.',
        role: 'Founder – KP Ventures',
        initials: 'KP',
      },
    ],
  },

  finalCta: {
    headlinePrefix: 'Ready to Take Your Business to the ',
    headlineAccent: 'Next Level?',
    ctaLabel: "LET'S TALK",
    enquiryContext: 'General Business Consultation',
  },

  liveEvent: {
    eyebrow: 'LIMITED EDITION LIVE EVENT',
    title: 'The New Premium Sales Secret',
    edition: 'Limited Edition',
    dateDisplay: '26 Jan 2027',
    timeDisplay: '9:30 AM – 6:30 PM',
    language: 'Tamil',
    venue: 'Hotel Green Park, Chennai',
    isoDate: '2027-01-26',
    description:
      'A full-day live strategic business immersion led by Ajith Kumar in Chennai — crafted for Tamil founders and business owners seeking sharper clarity on premium sales, profitable systems, and scalable expansion.',
    badgeImageSrc: '/images/premium-sales-secret-badge.jpg',
    badgeImageAlt: 'The New Premium Sales Secret — Limited Edition emblem',
    ctaLabel: 'Register for Chennai Live Event',
    enquiryContext: 'Chennai Live Event — 26 Jan 2027',
  },

  enquiryForm: {
    title: 'POPUP ENQUIRY FORM',
    submitLabel: 'Submit',
    crmBadge: 'Lead captured in CRM',
    endpoint: import.meta.env.VITE_CONTACT_ENDPOINT || '',
    businessTypes: [
      'Retail & Franchise',
      'Healthcare / Medical',
      'Manufacturing',
      'Services & Consulting',
      'Trading & Distribution',
      'Real Estate & Construction',
      'Food & Hospitality',
      'IT / Digital / Agency',
      'Other',
    ],
    businessAreas: [
      'Chennai',
      'Coimbatore',
      'Madurai',
      'Trichy',
      'Other Cities in Tamil Nadu',
      'Bengaluru / South India',
      'Rest of India',
      'International / Global Tamil',
    ],
    monthlyTurnovers: [
      'Below ₹5 Lakhs',
      '₹5 Lakhs – ₹15 Lakhs',
      '₹15 Lakhs – ₹50 Lakhs',
      '₹50 Lakhs – ₹1 Crore',
      '₹1 Crore – ₹5 Crores',
      'Above ₹5 Crores',
    ],
  },
};
