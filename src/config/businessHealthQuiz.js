/**
 * AK — THE GAMECHANGER
 * 15-Question Business Health Diagnostic Engine (5 Core Pillars × 3 Questions)
 * Engineered to diagnose founder bottlenecks and convert into a 1:1 Strategy Call.
 */

export const QUIZ_PILLARS = [
  {
    id: 'sales',
    name: 'Premium Sales & Pricing',
    shortName: 'Sales',
    callFocus: 'Installing a value-led Premium Sales system so you close high-margin deals without discounting.',
    weakInsight:
      'Price negotiations and inconsistent closing are silently draining your margins and forcing you to chase leads.',
    strongInsight:
      'Your sales positioning is strong — optimizing high-ticket conversion can multiply net revenue quickly.',
  },
  {
    id: 'profit',
    name: 'Profit & Cash Clarity',
    shortName: 'Profit',
    callFocus: 'Designing a weekly profit & cash-flow scorecard built around 10X profit discipline.',
    weakInsight:
      'Revenue is moving, but lack of weekly margin visibility and hidden cost leaks are squeezing real take-home profit.',
    strongInsight:
      'You track profit cleanly — structuring capital allocation will accelerate expansion safely.',
  },
  {
    id: 'team',
    name: 'Team & Second-Line Leaders',
    shortName: 'Team',
    callFocus: 'Building accountable second-line leaders and weekly KPI scorecards so staff own outcomes.',
    weakInsight:
      'Your team depends heavily on your daily instructions — creating a ceiling on how big your company can grow.',
    strongInsight:
      'Your team shows solid ownership — sharper leadership rhythms will unlock higher output per employee.',
  },
  {
    id: 'systems',
    name: 'Business Operating System (BOS)',
    shortName: 'Systems',
    callFocus: 'Replacing daily firefighting with documented SOPs and a self-running Business Operating System.',
    weakInsight:
      'Too many daily operations live inside your head, trapping you in firefighting instead of strategic growth.',
    strongInsight:
      'Your operational backbone is solid — tightening review cadences will free up even more founder time.',
  },
  {
    id: 'scale',
    name: 'Scale, Expansion & Freedom',
    shortName: 'Scale',
    callFocus: 'Mapping a repeatable 12-month multi-branch, franchise, or 10X scale blueprint beyond founder hours.',
    weakInsight:
      'Growth still depends on your personal hours rather than a repeatable expansion model that scales beyond you.',
    strongInsight:
      'Your business has real expansion momentum — a structured scale roadmap will turn momentum into market dominance.',
  },
];

export const QUIZ_QUESTIONS = [
  // PILLAR 1: PREMIUM SALES & PRICING (Q1–Q3)
  {
    id: 1,
    pillar: 'sales',
    question: 'How often do customers push you to give discounts before closing a deal?',
    options: [
      { label: 'Almost every deal — we compete mainly on price', score: 1 },
      { label: 'Frequently — we often drop margins to win clients', score: 2 },
      { label: 'Sometimes — mostly with new or cold prospects', score: 3 },
      { label: 'Rarely — clients pay our price for the value we deliver', score: 4 },
    ],
  },
  {
    id: 2,
    pillar: 'sales',
    question: 'How predictable is your monthly revenue and incoming lead pipeline?',
    options: [
      { label: 'Unpredictable — some months are great, others are stressful', score: 1 },
      { label: 'Mostly dependent on referrals and repeat customers', score: 2 },
      { label: 'Fairly steady, though we lack a reliable way to double it', score: 3 },
      { label: 'Highly predictable with tracked lead-to-close metrics', score: 4 },
    ],
  },
  {
    id: 3,
    pillar: 'sales',
    question: 'Can your sales team consistently close high-value deals without your personal involvement?',
    options: [
      { label: 'No — almost all big deals require me personally', score: 1 },
      { label: 'They handle enquiries, but I have to step in to close', score: 2 },
      { label: 'They close routine deals, but struggle with premium tickets', score: 3 },
      { label: 'Yes — we have a proven sales script & process they execute', score: 4 },
    ],
  },

  // PILLAR 2: PROFIT & CASH CLARITY (Q4–Q6)
  {
    id: 4,
    pillar: 'profit',
    question: 'How clearly do you know your exact net profit and cash-flow position right now?',
    options: [
      { label: 'Only once a year when my CA finalizes accounts', score: 1 },
      { label: 'Rough idea based on bank balance, not exact numbers', score: 2 },
      { label: 'Monthly P&L review, though some cost leaks stay unclear', score: 3 },
      { label: 'Weekly dashboard with exact margins, receivables & cash flow', score: 4 },
    ],
  },
  {
    id: 5,
    pillar: 'profit',
    question: 'If your sales revenue doubled in the next 6 months, what would happen to your net profit?',
    options: [
      { label: 'Chaos, errors, and expenses would eat most of the profit', score: 1 },
      { label: 'Profit would rise slightly, but stress and overhead would spike', score: 2 },
      { label: 'Profit would grow decently with a few operational bottlenecks', score: 3 },
      { label: 'Profit would scale faster than costs thanks to clean unit economics', score: 4 },
    ],
  },
  {
    id: 6,
    pillar: 'profit',
    question: 'How healthy are your profit margins compared to the effort you invest each month?',
    options: [
      { label: 'Thin margins — high turnover, very little cash left over', score: 1 },
      { label: 'Average margins — constantly under pressure from rising costs', score: 2 },
      { label: 'Healthy margins, but we have not engineered 10X profit offers', score: 3 },
      { label: 'Strong premium margins with consistent cash reserves', score: 4 },
    ],
  },

  // PILLAR 3: TEAM & SECOND-LINE LEADERS (Q7–Q9)
  {
    id: 7,
    pillar: 'team',
    question: 'How often do employees come to you for approval on routine daily decisions?',
    options: [
      { label: 'Constantly — my phone rings all day for small issues', score: 1 },
      { label: 'Several times a day — work slows down if I am busy', score: 2 },
      { label: 'Occasionally — mostly on exceptions or customer complaints', score: 3 },
      { label: 'Rarely — clear decision boundaries empower my team', score: 4 },
    ],
  },
  {
    id: 8,
    pillar: 'team',
    question: 'Do you have capable second-line leaders who take full ownership of targets?',
    options: [
      { label: 'None — every department reports directly to me', score: 1 },
      { label: '1–2 senior staff, but they still need constant follow-up', score: 2 },
      { label: 'We have managers, though accountability is inconsistent', score: 3 },
      { label: 'Yes — strong department heads own KPIs independently', score: 4 },
    ],
  },
  {
    id: 9,
    pillar: 'team',
    question: 'How structured are employee KPIs, appraisals, and weekly accountability reviews?',
    options: [
      { label: 'No formal KPIs — performance is judged by gut feeling', score: 1 },
      { label: 'Verbal targets, rarely reviewed on a fixed schedule', score: 2 },
      { label: 'Monthly reviews exist, but not tied to clear weekly metrics', score: 3 },
      { label: 'Every role has written KPIs reviewed every single week', score: 4 },
    ],
  },

  // PILLAR 4: BUSINESS OPERATING SYSTEM (BOS) (Q10–Q12)
  {
    id: 10,
    pillar: 'systems',
    question: 'If you stepped away completely for 15 days without checking your phone, what would happen?',
    options: [
      { label: 'Sales and operations would stall or collapse quickly', score: 1 },
      { label: 'Major delays, angry customers, and fires waiting on my return', score: 2 },
      { label: 'Business would survive, though growth and quality would dip', score: 3 },
      { label: 'Operations, sales, and reporting would continue smoothly', score: 4 },
    ],
  },
  {
    id: 11,
    pillar: 'systems',
    question: 'Are your core workflows (sales, delivery, billing, follow-ups) documented as SOPs?',
    options: [
      { label: 'No SOPs — everything lives in my head or key staff memory', score: 1 },
      { label: 'A few checklists, mostly outdated or ignored by the team', score: 2 },
      { label: 'Partially documented for some departments', score: 3 },
      { label: 'Fully documented SOPs used to train and audit every role', score: 4 },
    ],
  },
  {
    id: 12,
    pillar: 'systems',
    question: 'How much of your typical workday is spent firefighting urgent problems instead of strategic growth?',
    options: [
      { label: 'Over 75% — I am exhausted putting out daily fires', score: 1 },
      { label: 'Around 50% — half my week disappears into operational issues', score: 2 },
      { label: 'Around 25% — manageable, though it still pulls my focus', score: 3 },
      { label: 'Under 10% — my time goes to vision, partnerships, and scale', score: 4 },
    ],
  },

  // PILLAR 5: SCALE, EXPANSION & FREEDOM (Q13–Q15)
  {
    id: 13,
    pillar: 'scale',
    question: 'How ready is your business model to expand into multiple branches, cities, or franchises?',
    options: [
      { label: 'Not ready — even our current setup feels stretched', score: 1 },
      { label: 'We have the ambition, but no replicable blueprint yet', score: 2 },
      { label: 'Concept is proven, but systems & unit economics need tightening', score: 3 },
      { label: 'Blueprint, systems, and unit economics are expansion-ready', score: 4 },
    ],
  },
  {
    id: 14,
    pillar: 'scale',
    question: 'Do you have a clear 12-month growth roadmap with quarterly milestones reviewed monthly?',
    options: [
      { label: 'No written plan — we react month by month', score: 1 },
      { label: 'A rough revenue goal in my head, no step-by-step roadmap', score: 2 },
      { label: 'Annual plan exists, but execution drifts during busy months', score: 3 },
      { label: 'Written 12-month roadmap tracked tightly every month', score: 4 },
    ],
  },
  {
    id: 15,
    pillar: 'scale',
    question: 'Over the past 12 months, has your business grown faster than your personal workload?',
    options: [
      { label: 'No — I am working harder than ever for stagnant returns', score: 1 },
      { label: 'Revenue grew slightly, but my personal stress grew faster', score: 2 },
      { label: 'Good progress, yet I still feel like the main bottleneck', score: 3 },
      { label: 'Yes — revenue, profit, and founder freedom all expanded together', score: 4 },
    ],
  },
];

export const HEALTH_TIERS = [
  {
    id: 'critical',
    min: 0,
    max: 39,
    label: 'Critical Survival Zone',
    badge: 'URGENT INTERVENTION NEEDED',
    headline: 'Your business is running you — not the other way around.',
    summary:
      'Heavy founder dependency, margin leaks, and daily firefighting are putting your growth and energy at high risk. Working harder inside the same structure will only multiply stress. One focused 1:1 strategy conversation can immediately show you what to stop, fix, and systemize first.',
    ctaLabel: 'Book Your Urgent 1:1 Turnaround Call',
  },
  {
    id: 'trapped',
    min: 40,
    max: 59,
    label: 'Founder-Trapped Growth',
    badge: 'HIGH BOTTLENECK ALERT',
    headline: 'Your business has real potential — but invisible bottlenecks are capping your profit.',
    summary:
      'You have built genuine momentum, yet discounting pressure, missing SOPs, or team dependency are silently costing you lakhs in unrealized profit and freedom. On a 1:1 Strategy Call, our advisory team will pinpoint your fastest 90-day leverage points.',
    ctaLabel: 'Book Your 1:1 Breakthrough Strategy Call',
  },
  {
    id: 'plateau',
    min: 60,
    max: 79,
    label: 'Scaling Plateau',
    badge: 'READY FOR SYSTEMIZED SCALE',
    headline: 'Strong foundation — now install the leadership & BOS to scale beyond you.',
    summary:
      'Your core business works, and you have crossed the early survival hurdles. To break into multi-crore scale, 10X profit margins, or multi-branch expansion without burning out, you need tighter second-line leadership and a documented Business Operating System.',
    ctaLabel: 'Book Your 1:1 Scale Roadmap Call',
  },
  {
    id: 'ready',
    min: 80,
    max: 100,
    label: 'Expansion-Ready Enterprise',
    badge: 'MULTI-BRANCH & 10X READY',
    headline: 'Impressive operational strength — you are positioned for exponential expansion.',
    summary:
      'You outperform the vast majority of business owners on systems, clarity, and execution. The next leap is multiplying your footprint through premium positioning, franchise modeling, or high-leverage expansion strategy with Ajith Kumar’s advisory.',
    ctaLabel: 'Book Your 1:1 Expansion & Franchise Call',
  },
];

export function evaluateBusinessHealth(answersMap) {
  const totalQuestions = QUIZ_QUESTIONS.length;
  const rawTotal = QUIZ_QUESTIONS.reduce(
    (sum, q) => sum + Number(answersMap[q.id] || 1),
    0
  );
  // Normalize 15..60 -> 0..100 cleanly so minimum realistic score isn't artificially inflated
  const minRaw = totalQuestions * 1;
  const maxRaw = totalQuestions * 4;
  const overallScore = Math.round(((rawTotal - minRaw) / (maxRaw - minRaw)) * 100);

  const pillarScores = QUIZ_PILLARS.map((pillar) => {
    const qs = QUIZ_QUESTIONS.filter((q) => q.pillar === pillar.id);
    const pRaw = qs.reduce((s, q) => s + Number(answersMap[q.id] || 1), 0);
    const pMin = qs.length * 1;
    const pMax = qs.length * 4;
    const percent = Math.round(((pRaw - pMin) / (pMax - pMin)) * 100);

    let statusLabel = 'Strong';
    if (percent < 40) statusLabel = 'Critical';
    else if (percent < 65) statusLabel = 'Needs Focus';
    else if (percent < 85) statusLabel = 'Developing';

    return {
      ...pillar,
      percent,
      statusLabel,
      insight: percent < 65 ? pillar.weakInsight : pillar.strongInsight,
    };
  });

  const sortedByWeakest = [...pillarScores].sort((a, b) => a.percent - b.percent);
  const weakestPillars = sortedByWeakest.slice(0, 2);
  const strongestPillar = sortedByWeakest[sortedByWeakest.length - 1];

  const tier =
    HEALTH_TIERS.find((t) => overallScore >= t.min && overallScore <= t.max) ||
    HEALTH_TIERS[1];

  const priorityNames = weakestPillars.map((p) => p.shortName).join(' & ');
  const enquiryContext = `Business Health Quiz — ${overallScore}/100 (${tier.label} · Priority: ${priorityNames})`;

  return {
    overallScore,
    tier,
    pillarScores,
    weakestPillars,
    strongestPillar,
    enquiryContext,
  };
}
