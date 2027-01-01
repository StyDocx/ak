import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  QUIZ_PILLARS,
  QUIZ_QUESTIONS,
  evaluateBusinessHealth,
} from '../../config/businessHealthQuiz';
import './BusinessHealthQuiz.css';

const easeLuxury = [0.22, 1, 0.36, 1];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function AnimatedScoreRing({ score }) {
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    let raf;
    const duration = 1100;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  return (
    <div className="bhq-ring" aria-label={`Business Health Score: ${score} out of 100`}>
      <svg viewBox="0 0 184 184" className="bhq-ring__svg">
        <circle
          cx="92"
          cy="92"
          r={radius}
          className="bhq-ring__track"
          strokeWidth="10"
          fill="none"
        />
        <motion.circle
          cx="92"
          cy="92"
          r={radius}
          className="bhq-ring__fill"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.15, ease: easeLuxury }}
          transform="rotate(-90 92 92)"
        />
      </svg>
      <div className="bhq-ring__center">
        <span className="bhq-ring__num">{displayScore}</span>
        <span className="bhq-ring__denom">/ 100</span>
      </div>
    </div>
  );
}

export default function BusinessHealthQuiz({ onBackHome, onOpenEnquiry }) {
  const [stage, setStage] = useState('intro'); // 'intro' | 'questions' | 'results'
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [copied, setCopied] = useState(false);

  const total = QUIZ_QUESTIONS.length;
  const currentQuestion = QUIZ_QUESTIONS[currentIdx];
  const currentPillar = QUIZ_PILLARS.find((p) => p.id === currentQuestion?.pillar);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage]);

  const result = useMemo(() => {
    if (stage !== 'results') return null;
    return evaluateBusinessHealth(answers);
  }, [stage, answers]);

  const handleSelectOption = (score) => {
    const qId = currentQuestion.id;
    const nextAnswers = { ...answers, [qId]: score };
    setAnswers(nextAnswers);

    if (currentIdx < total - 1) {
      window.setTimeout(() => {
        setCurrentIdx((idx) => Math.min(idx + 1, total - 1));
      }, 170);
    } else {
      window.setTimeout(() => {
        setStage('results');
      }, 220);
    }
  };

  const handleBack = () => {
    if (currentIdx > 0) {
      setCurrentIdx((idx) => idx - 1);
    } else {
      setStage('intro');
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentIdx(0);
    setCopied(false);
    setStage('questions');
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const lines = [
      `AK — THE GAMECHANGER | Business Health Score`,
      `Overall Score: ${result.overallScore}/100 (${result.tier.label})`,
      ...result.pillarScores.map((p) => `- ${p.name}: ${p.percent}% (${p.statusLabel})`),
      `Top Priorities: ${result.weakestPillars.map((p) => p.name).join(' & ')}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const progressPct = Math.round(((currentIdx + 1) / total) * 100);

  return (
    <section className="bhq-page" aria-label="Business Health Diagnostic Quiz">
      {/* STAGE 1: EXECUTIVE INTRO */}
      {stage === 'intro' && (
        <div className="bhq-intro">
          <div className="wrap bhq-container">
            <button type="button" className="bhq-back-link" onClick={onBackHome}>
              <ArrowLeft size={15} />
              <span>Back to Home</span>
            </button>

            <motion.div
              className="bhq-intro__card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: easeLuxury }}
            >
              <div className="bhq-eyebrow-row">
                <span className="bhq-gold-line" />
                <span className="bhq-eyebrow">FREE FOUNDER DIAGNOSTIC · 15 QUESTIONS</span>
              </div>

              <h1 className="bhq-intro__title">
                How Healthy Is Your Business <span className="bhq-gold-text">Really?</span>
              </h1>

              <p className="bhq-intro__lead">
                Answer 15 sharp, honest questions across the 5 pillars of a scalable business. Get
                your instant Business Health Score (0–100), uncover your #1 hidden bottleneck, and
                walk into a 1:1 Strategy Call with a clear fix plan.
              </p>

              <div className="bhq-meta-pills">
                <span className="bhq-meta-pill">
                  <Activity size={14} /> 15 Targeted Questions
                </span>
                <span className="bhq-meta-pill">
                  <Clock size={14} /> Takes Under 3 Minutes
                </span>
                <span className="bhq-meta-pill">
                  <ShieldCheck size={14} /> Instant 5-Pillar Scorecard
                </span>
              </div>

              <div className="bhq-pillars-preview">
                {QUIZ_PILLARS.map((p, idx) => (
                  <div key={p.id} className="bhq-pillar-chip">
                    <span className="bhq-pillar-chip__num">0{idx + 1}</span>
                    <span className="bhq-pillar-chip__name">{p.name}</span>
                  </div>
                ))}
              </div>

              <div className="bhq-intro__actions">
                <button
                  type="button"
                  className="bhq-btn-gold bhq-btn-lg"
                  onClick={() => setStage('questions')}
                >
                  <span>Start Business Health Quiz</span>
                  <ArrowRight size={17} strokeWidth={2.2} />
                </button>
                <span className="bhq-intro__note">
                  No sign-up needed to view your score. Book a 1:1 call at the end with your
                  report.
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* STAGE 2: 15-QUESTION INTERACTIVE FLOW */}
      {stage === 'questions' && currentQuestion && (
        <div className="bhq-flow">
          <div className="wrap bhq-container bhq-container--narrow">
            <div className="bhq-flow__top">
              <button type="button" className="bhq-back-btn" onClick={handleBack}>
                <ArrowLeft size={15} />
                <span>{currentIdx === 0 ? 'Overview' : 'Previous'}</span>
              </button>
              <span className="bhq-flow__counter">
                Question <strong>{String(currentIdx + 1).padStart(2, '0')}</strong> / {total}
              </span>
            </div>

            <div className="bhq-progress" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
              <motion.div
                className="bhq-progress__bar"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.35, ease: easeLuxury }}
              />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion.id}
                className="bhq-q-card"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.28, ease: easeLuxury }}
              >
                <span className="bhq-q-card__pillar">
                  Pillar · {currentPillar?.name}
                </span>

                <h2 className="bhq-q-card__question">{currentQuestion.question}</h2>

                <div className="bhq-options" role="radiogroup" aria-label={currentQuestion.question}>
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = answers[currentQuestion.id] === opt.score;
                    return (
                      <button
                        key={opt.score}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`bhq-option ${isSelected ? 'bhq-option--selected' : ''}`}
                        onClick={() => handleSelectOption(opt.score)}
                      >
                        <span className="bhq-option__letter">{OPTION_LETTERS[idx]}</span>
                        <span className="bhq-option__text">{opt.label}</span>
                        <span className="bhq-option__check" aria-hidden="true">
                          {isSelected && <Check size={15} strokeWidth={2.5} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* STAGE 3: PERSONALIZED BUSINESS HEALTH REPORT + STRATEGY CALL CONVERSION */}
      {stage === 'results' && result && (
        <div className="bhq-results">
          <div className="bhq-results__hero">
            <div className="wrap bhq-container">
              <div className="bhq-results__top-row">
                <button type="button" className="bhq-back-link bhq-back-link--light" onClick={onBackHome}>
                  <ArrowLeft size={15} />
                  <span>Back to Home</span>
                </button>
                <button type="button" className="bhq-retake-btn" onClick={handleRetake}>
                  <RotateCcw size={14} />
                  <span>Retake Assessment</span>
                </button>
              </div>

              <motion.div
                className="bhq-score-hero"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: easeLuxury }}
              >
                <AnimatedScoreRing score={result.overallScore} />

                <div className="bhq-score-hero__copy">
                  <span className="bhq-tier-badge">{result.tier.badge}</span>
                  <h1 className="bhq-score-hero__title">
                    {result.tier.label}
                  </h1>
                  <p className="bhq-score-hero__headline">{result.tier.headline}</p>
                  <p className="bhq-score-hero__summary">{result.tier.summary}</p>

                  <div className="bhq-score-hero__actions">
                    <button
                      type="button"
                      className="bhq-btn-gold bhq-btn-lg"
                      onClick={() => onOpenEnquiry?.(result.enquiryContext)}
                    >
                      <PhoneCall size={16} strokeWidth={2.2} />
                      <span>{result.tier.ctaLabel}</span>
                      <ArrowRight size={16} strokeWidth={2.2} />
                    </button>

                    <button type="button" className="bhq-btn-outline-light" onClick={handleCopySummary}>
                      <Copy size={14} />
                      <span>{copied ? 'Score Copied' : 'Copy Score Summary'}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* 5-Pillar Diagnostic Breakdown + Call Agenda */}
          <div className="wrap bhq-container bhq-results__body">
            <div className="bhq-results__grid">
              {/* Left: 5-Pillar Scorecard */}
              <div className="bhq-panel">
                <div className="bhq-panel__head">
                  <span className="bhq-eyebrow">5-PILLAR DIAGNOSTIC BREAKDOWN</span>
                  <h2 className="bhq-panel__title">Where Your Business Stands Today</h2>
                </div>

                <div className="bhq-pillar-list">
                  {result.pillarScores.map((p) => {
                    const isPriority = result.weakestPillars.some((w) => w.id === p.id);
                    return (
                      <div key={p.id} className={`bhq-pillar-row ${isPriority ? 'is-priority' : ''}`}>
                        <div className="bhq-pillar-row__top">
                          <div className="bhq-pillar-row__name-wrap">
                            <strong>{p.name}</strong>
                            {isPriority && (
                              <span className="bhq-priority-tag">
                                <AlertTriangle size={11} /> Priority Fix
                              </span>
                            )}
                          </div>
                          <div className="bhq-pillar-row__score">
                            <span className="bhq-status-pill">{p.statusLabel}</span>
                            <strong>{p.percent}%</strong>
                          </div>
                        </div>

                        <div className="bhq-bar">
                          <motion.div
                            className={`bhq-bar__fill ${p.percent < 50 ? 'bhq-bar__fill--low' : ''}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(p.percent, 4)}%` }}
                            transition={{ duration: 0.9, ease: easeLuxury }}
                          />
                        </div>

                        <p className="bhq-pillar-row__insight">{p.insight}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: High-Conversion 1:1 Strategy Call Card */}
              <aside className="bhq-call-card">
                <div className="bhq-call-card__head">
                  <span className="bhq-call-card__eyebrow">YOUR RECOMMENDED NEXT STEP</span>
                  <h2 className="bhq-call-card__title">
                    Fix Your Top Bottlenecks on a 1:1 Strategy Call
                  </h2>
                  <p className="bhq-call-card__sub">
                    Don&apos;t let another quarter slip away with the same hidden leaks. When you
                    book your call now, your <strong>{result.overallScore}/100</strong> diagnostic
                    score is sent directly to our advisory team so we start immediately with
                    solutions tailored to your business.
                  </p>
                </div>

                <div className="bhq-call-card__agenda">
                  <span className="bhq-call-card__agenda-label">
                    What we will map out on your call:
                  </span>
                  <ul>
                    {result.weakestPillars.map((wp) => (
                      <li key={wp.id}>
                        <CheckCircle2 size={16} className="bhq-gold-text" />
                        <span>
                          <strong>{wp.name} ({wp.percent}%):</strong> {wp.callFocus}
                        </span>
                      </li>
                    ))}
                    <li>
                      <TrendingUp size={16} className="bhq-gold-text" />
                      <span>
                        <strong>Your 90-Day Action Plan:</strong> Exact next steps to unlock 10X
                        profit, systems, and founder freedom.
                      </span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="bhq-btn-gold bhq-btn-full bhq-btn-lg"
                  onClick={() => onOpenEnquiry?.(result.enquiryContext)}
                >
                  <PhoneCall size={16} strokeWidth={2.2} />
                  <span>Join Your 1:1 Strategy Call Now</span>
                  <ArrowRight size={16} strokeWidth={2.2} />
                </button>

                <p className="bhq-call-card__footnote">
                  Your score ({result.overallScore}/100) and top priority areas are automatically
                  attached to your call request.
                </p>
              </aside>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
