import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import BrandMark from '../BrandMark/BrandMark';
import { siteContent } from '../../config/siteContent';
import {
  LEAD_STATUSES,
  addBooking,
  authenticateAdmin,
  checkAdminSession,
  compressBannerFile,
  deleteBooking,
  exportBookingsCsv,
  getBanners,
  getBookings,
  getHeroMeta,
  getLiveEventSettings,
  resetBannersToDefault,
  saveBanners,
  saveHeroMeta,
  saveLiveEventSettings,
  signOutAdmin,
  subscribeAdminStore,
  updateBooking,
} from '../../utils/adminStore';
import './AdminDashboard.css';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings & Leads', Icon: Users },
  { id: 'banners', label: 'Hero Banners', Icon: ImageIcon },
  { id: 'settings', label: 'Event & Settings', Icon: Settings },
];

const EMPTY_MANUAL_BOOKING = {
  fullName: '',
  mobile: '',
  email: '',
  businessName: '',
  businessType: siteContent.enquiryForm.businessTypes[0],
  businessArea: siteContent.enquiryForm.businessAreas[0],
  monthlyTurnover: siteContent.enquiryForm.monthlyTurnovers[1],
  source: 'Chennai Live Event — 26 Jan 2027',
  status: 'Booked',
  notes: '',
};

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function cleanPhoneForWhatsApp(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function AdminDashboard({ onExitAdmin }) {
  const [authed, setAuthed] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [serverConfigured, setServerConfigured] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Store state
  const [bookings, setBookings] = useState(getBookings);
  const [banners, setBanners] = useState(getBanners);
  const [heroMeta, setHeroMeta] = useState(getHeroMeta);
  const [liveEvent, setLiveEvent] = useState(getLiveEventSettings);

  // Bookings filter & drawer state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [leadNotesDraft, setLeadNotesDraft] = useState('');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualForm, setManualForm] = useState(EMPTY_MANUAL_BOOKING);

  const [uploadingBannerId, setUploadingBannerId] = useState(null);

  const fileInputRefs = useRef({});
  const toastTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    checkAdminSession().then(({ authenticated, configured }) => {
      if (!mounted) return;
      setAuthed(authenticated);
      setServerConfigured(configured);
      setCheckingSession(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    const refresh = () => {
      setBookings(getBookings());
      setBanners(getBanners());
      setHeroMeta(getHeroMeta());
      setLiveEvent(getLiveEventSettings());
    };
    return subscribeAdminStore(refresh);
  }, []);

  const selectedLead = useMemo(
    () => bookings.find((b) => b.id === selectedLeadId) || null,
    [bookings, selectedLeadId]
  );

  useEffect(() => {
    if (selectedLead) {
      setLeadNotesDraft(selectedLead.notes || '');
    }
  }, [selectedLead]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const hay = [
        b.id,
        b.fullName,
        b.mobile,
        b.email,
        b.businessName,
        b.businessType,
        b.businessArea,
        b.source,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [bookings, searchQuery, statusFilter]);

  const metrics = useMemo(() => {
    const total = bookings.length;
    const newCount = bookings.filter((b) => b.status === 'New').length;
    const bookedCount = bookings.filter((b) => b.status === 'Booked').length;
    const activeBanners = banners.filter((b) => b.active !== false).length;

    const sourceMap = {};
    bookings.forEach((b) => {
      const key = b.source || 'Book a Call';
      sourceMap[key] = (sourceMap[key] || 0) + 1;
    });
    const sourceBreakdown = Object.entries(sourceMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return { total, newCount, bookedCount, activeBanners, sourceBreakdown };
  }, [bookings, banners]);

  /* ========================================================================
     HANDLERS
     ======================================================================== */

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!passcodeInput.trim()) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setSigningIn(true);
    setAuthError('');
    const result = await authenticateAdmin(passcodeInput);
    setSigningIn(false);

    if (result.ok) {
      setAuthed(true);
      setServerConfigured(true);
      setPasscodeInput('');
    } else {
      if (result.configured === false) setServerConfigured(false);
      setAuthError(result.error);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setAuthed(false);
    setSelectedLeadId(null);
  };

  const handleStatusChange = (id, status) => {
    updateBooking(id, { status });
    showToast(`Booking ${id} marked as ${status}`);
  };

  const handleSaveNotes = () => {
    if (!selectedLead) return;
    updateBooking(selectedLead.id, { notes: leadNotesDraft });
    showToast('Lead notes saved');
  };

  const handleDeleteLead = (id) => {
    if (!window.confirm(`Delete booking ${id}? This cannot be undone.`)) return;
    deleteBooking(id);
    if (selectedLeadId === id) setSelectedLeadId(null);
    showToast(`Deleted ${id}`);
  };

  const handleCreateManualBooking = (e) => {
    e.preventDefault();
    if (!manualForm.fullName.trim() || !manualForm.mobile.trim()) return;
    const created = addBooking(manualForm);
    setManualForm(EMPTY_MANUAL_BOOKING);
    setManualModalOpen(false);
    showToast(`Added booking ${created.id}`);
  };

  /* Banner Studio Handlers */
  const handleBannerField = (id, field, value) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  const handleSaveAllBanners = () => {
    saveBanners(banners);
    showToast('Hero banners published live');
  };

  const handleToggleBanner = (id) => {
    const next = banners.map((b) =>
      b.id === id ? { ...b, active: b.active === false } : b
    );
    setBanners(next);
    saveBanners(next);
    showToast('Banner visibility updated');
  };

  const handleMoveBanner = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setBanners(next);
    saveBanners(next);
    showToast('Banner order updated');
  };

  const handleBannerImageUpload = async (bannerId, file) => {
    if (!file) return;
    setUploadingBannerId(bannerId);
    try {
      const dataUrl = await compressBannerFile(file);
      const next = banners.map((b) =>
        b.id === bannerId ? { ...b, imageSrc: dataUrl } : b
      );
      setBanners(next);
      saveBanners(next);
      showToast('Banner image uploaded & published live');
    } catch (err) {
      showToast(err?.message || 'Image upload failed');
    } finally {
      setUploadingBannerId(null);
    }
  };

  const handleAddBanner = () => {
    const newBanner = {
      id: `banner-${Date.now()}`,
      title: 'New Promotional Banner',
      ctaHint: 'Book Your Seat',
      imageSrc: '/images/banner-chennai-event.jpg',
      imageAlt: 'AK The Gamechanger promotional banner',
      actionType: 'enquiry',
      enquiryContext: 'Featured Banner Enquiry',
      externalUrl: '',
      active: true,
    };
    const next = [...banners, newBanner];
    setBanners(next);
    saveBanners(next);
    showToast('New banner added — upload an image and customize it');
  };

  const handleDeleteBanner = (id) => {
    if (banners.length <= 1) {
      showToast('Keep at least one active hero banner');
      return;
    }
    if (!window.confirm('Remove this banner from the hero carousel?')) return;
    const next = banners.filter((b) => b.id !== id);
    setBanners(next);
    saveBanners(next);
    showToast('Banner removed');
  };

  const handleResetBanners = () => {
    if (!window.confirm('Restore the default Empower Club & Chennai Live Event banners?')) return;
    const defaults = resetBannersToDefault();
    setBanners(defaults);
    showToast('Restored default hero banners');
  };

  /* Settings Handlers */
  const handleSaveHeroSettings = (e) => {
    e.preventDefault();
    saveHeroMeta(heroMeta);
    showToast('Hero headline & CTA updated live');
  };

  const handleSaveEventSettings = (e) => {
    e.preventDefault();
    saveLiveEventSettings(liveEvent);
    showToast('Chennai Live Event details updated live');
  };

  /* ========================================================================
     LOGIN GATE
     ======================================================================== */

  if (checkingSession) {
    return (
      <div className="admin-auth">
        <div className="admin-auth__card">
          <div className="admin-auth__head">
            <BrandMark variant="light" compact />
            <span className="admin-auth__eyebrow">EXECUTIVE ADMIN CONSOLE</span>
          </div>
          <div className="admin-auth__body">
            <p className="admin-auth__sub">Verifying secure admin session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="admin-auth">
        <div className="admin-auth__card">
          <div className="admin-auth__head">
            <BrandMark variant="light" compact />
            <span className="admin-auth__eyebrow">EXECUTIVE ADMIN CONSOLE</span>
          </div>

          <div className="admin-auth__body">
            <h1 className="admin-auth__title">Sign In to Dashboard</h1>
            <p className="admin-auth__sub">
              Manage hero carousel banners, live event details, and client bookings for{' '}
              <strong>AK — The Gamechanger</strong>.
            </p>

            {!serverConfigured && (
              <div className="admin-auth__notice">
                <strong>Server setup required:</strong> Add <code>ADMIN_PASSWORD</code> in{' '}
                <strong>Vercel Project Settings → Environment Variables</strong> (or local{' '}
                <code>.env.local</code>) and redeploy.
              </div>
            )}

            <form className="admin-auth__form" onSubmit={handleLogin}>
              <label htmlFor="admin-passcode" className="admin-field-label">
                Admin Password
              </label>
              <div className="admin-auth__input-wrap">
                <Lock size={16} className="admin-auth__lock" />
                <input
                  id="admin-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Enter server admin password"
                  className="admin-auth__input"
                  autoComplete="current-password"
                  autoFocus
                />
                <button
                  type="button"
                  className="admin-auth__eye"
                  onClick={() => setShowPasscode((v) => !v)}
                  aria-label={showPasscode ? 'Hide password' : 'Show password'}
                >
                  {showPasscode ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {authError && <p className="admin-auth__err">{authError}</p>}

              <button
                type="submit"
                className="admin-btn admin-btn--gold admin-btn--full"
                disabled={signingIn}
              >
                {signingIn ? 'Verifying...' : 'Access Dashboard'}
              </button>
            </form>

            <button
              type="button"
              className="admin-auth__back"
              onClick={onExitAdmin}
            >
              <ArrowLeft size={14} strokeWidth={2} />
              <span>Return to Live Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ========================================================================
     MAIN EXECUTIVE DASHBOARD
     ======================================================================== */

  return (
    <div className="admin-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Obsidian Executive Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar--open' : ''}`}>
        <div className="admin-sidebar__top">
          <div className="admin-sidebar__brand">
            <BrandMark variant="light" compact />
            <span className="admin-sidebar__tag">ADMIN CONSOLE</span>
          </div>
          <button
            type="button"
            className="admin-sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-sidebar__nav" aria-label="Admin sections">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            const badge = id === 'bookings' && metrics.newCount > 0 ? metrics.newCount : null;
            return (
              <button
                key={id}
                type="button"
                className={`admin-nav-btn ${isActive ? 'admin-nav-btn--active' : ''}`}
                onClick={() => {
                  setActiveTab(id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span className="admin-nav-btn__label">{label}</span>
                {badge !== null && <span className="admin-nav-btn__badge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="admin-sidebar__foot">
          <button
            type="button"
            className="admin-sidebar__link"
            onClick={onExitAdmin}
          >
            <span>View Live Site</span>
            <ArrowUpRight size={15} />
          </button>

          <button
            type="button"
            className="admin-sidebar__signout"
            onClick={handleSignOut}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="admin-main">
        {/* Top Command Header */}
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-topbar__menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="admin-topbar__title">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="admin-topbar__sub">
                AK — The Gamechanger · Real-Time Banner &amp; Booking Management
              </p>
            </div>
          </div>

          <div className="admin-topbar__actions">
            <button
              type="button"
              className="admin-btn admin-btn--outline"
              onClick={() => setManualModalOpen(true)}
            >
              <Plus size={15} strokeWidth={2.2} />
              <span>Add Booking</span>
            </button>

            <button
              type="button"
              className="admin-btn admin-btn--obsidian"
              onClick={onExitAdmin}
            >
              <span>View Site</span>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </header>

        {/* Live Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              className="admin-toast"
              role="status"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <CheckCircle2 size={16} />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab Views */}
        <div className="admin-content">
          {/* ==============================================================
              TAB 1: EXECUTIVE OVERVIEW
              ============================================================== */}
          {activeTab === 'overview' && (
            <div className="admin-stack">
              <div className="admin-kpi-grid">
                <div className="admin-kpi">
                  <span className="admin-kpi__label">Total Bookings</span>
                  <strong className="admin-kpi__value">{metrics.total}</strong>
                  <span className="admin-kpi__meta">All captured website &amp; manual leads</span>
                </div>
                <div className="admin-kpi">
                  <span className="admin-kpi__label">New Enquiries</span>
                  <strong className="admin-kpi__value admin-kpi__value--gold">
                    {metrics.newCount}
                  </strong>
                  <span className="admin-kpi__meta">Awaiting first follow-up call</span>
                </div>
                <div className="admin-kpi">
                  <span className="admin-kpi__label">Confirmed / Booked</span>
                  <strong className="admin-kpi__value">{metrics.bookedCount}</strong>
                  <span className="admin-kpi__meta">Seats &amp; consultations confirmed</span>
                </div>
                <div className="admin-kpi">
                  <span className="admin-kpi__label">Active Hero Banners</span>
                  <strong className="admin-kpi__value">
                    {metrics.activeBanners}
                    <span className="admin-kpi__denom">/{banners.length}</span>
                  </strong>
                  <span className="admin-kpi__meta">Cycling live on homepage carousel</span>
                </div>
              </div>

              <div className="admin-overview-grid">
                {/* Recent Bookings Panel */}
                <div className="admin-panel">
                  <div className="admin-panel__head">
                    <div>
                      <h2 className="admin-panel__title">Recent Bookings</h2>
                      <p className="admin-panel__sub">Latest leads captured across your funnels</p>
                    </div>
                    <button
                      type="button"
                      className="admin-link-btn"
                      onClick={() => setActiveTab('bookings')}
                    >
                      View All →
                    </button>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="admin-empty">
                      <p className="admin-empty__title">No bookings recorded yet</p>
                      <p className="admin-empty__sub">
                        Every submission from the website&rsquo;s Popup Enquiry Form appears here
                        automatically, or you can log a walk-in / phone booking manually.
                      </p>
                      <button
                        type="button"
                        className="admin-btn admin-btn--gold"
                        onClick={() => setManualModalOpen(true)}
                      >
                        <Plus size={15} />
                        <span>Add First Booking</span>
                      </button>
                    </div>
                  ) : (
                    <div className="admin-mini-list">
                      {bookings.slice(0, 5).map((lead) => (
                        <button
                          key={lead.id}
                          type="button"
                          className="admin-mini-row"
                          onClick={() => {
                            setActiveTab('bookings');
                            setSelectedLeadId(lead.id);
                          }}
                        >
                          <div className="admin-mini-row__left">
                            <strong className="admin-mini-row__name">{lead.fullName}</strong>
                            <span className="admin-mini-row__meta">
                              {lead.businessName} · {lead.source}
                            </span>
                          </div>
                          <div className="admin-mini-row__right">
                            <span className={`status-tag status-tag--${lead.status.toLowerCase()}`}>
                              {lead.status}
                            </span>
                            <span className="admin-mini-row__date">
                              {formatDateTime(lead.createdAt)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Source Breakdown + Quick Banner Preview */}
                <div className="admin-stack">
                  <div className="admin-panel">
                    <div className="admin-panel__head">
                      <div>
                        <h2 className="admin-panel__title">Bookings by Source</h2>
                        <p className="admin-panel__sub">Top performing funnels &amp; CTAs</p>
                      </div>
                    </div>

                    {metrics.sourceBreakdown.length === 0 ? (
                      <p className="admin-muted-note">
                        Source analytics populate automatically as bookings arrive.
                      </p>
                    ) : (
                      <div className="admin-bars">
                        {metrics.sourceBreakdown.map(([source, count]) => {
                          const pct = Math.round((count / metrics.total) * 100);
                          return (
                            <div key={source} className="admin-bar-row">
                              <div className="admin-bar-row__top">
                                <span className="admin-bar-row__label">{source}</span>
                                <span className="admin-bar-row__val">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className="admin-bar-row__track">
                                <div
                                  className="admin-bar-row__fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="admin-panel">
                    <div className="admin-panel__head">
                      <div>
                        <h2 className="admin-panel__title">Live Hero Banners</h2>
                        <p className="admin-panel__sub">Currently active on homepage carousel</p>
                      </div>
                      <button
                        type="button"
                        className="admin-link-btn"
                        onClick={() => setActiveTab('banners')}
                      >
                        Manage →
                      </button>
                    </div>

                    <div className="admin-banner-strip">
                      {banners.map((b, i) => (
                        <div key={b.id} className="admin-banner-thumb">
                          <img src={b.imageSrc} alt={b.title} />
                          <div className="admin-banner-thumb__meta">
                            <span>0{i + 1} · {b.title}</span>
                            <span className={b.active !== false ? 'dot-live' : 'dot-off'}>
                              {b.active !== false ? 'Live' : 'Hidden'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 2: BOOKINGS & LEADS CRM
              ============================================================== */}
          {activeTab === 'bookings' && (
            <div className="admin-panel">
              <div className="admin-crm-toolbar">
                <div className="admin-search">
                  <Search size={16} />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, mobile, email, business, city, or ID..."
                  />
                </div>

                <div className="admin-crm-toolbar__right">
                  <button
                    type="button"
                    className="admin-btn admin-btn--outline"
                    onClick={() => exportBookingsCsv(filteredBookings)}
                    disabled={filteredBookings.length === 0}
                  >
                    <Download size={15} />
                    <span>Export CSV</span>
                  </button>

                  <button
                    type="button"
                    className="admin-btn admin-btn--gold"
                    onClick={() => setManualModalOpen(true)}
                  >
                    <Plus size={15} />
                    <span>Add Booking</span>
                  </button>
                </div>
              </div>

              <div className="admin-filter-tabs" role="tablist" aria-label="Filter bookings by status">
                {['All', ...LEAD_STATUSES].map((status) => {
                  const count =
                    status === 'All'
                      ? bookings.length
                      : bookings.filter((b) => b.status === status).length;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === status}
                      className={`admin-filter-tab ${
                        statusFilter === status ? 'admin-filter-tab--active' : ''
                      }`}
                      onClick={() => setStatusFilter(status)}
                    >
                      <span>{status}</span>
                      <span className="admin-filter-tab__count">{count}</span>
                    </button>
                  );
                })}
              </div>

              {filteredBookings.length === 0 ? (
                <div className="admin-empty">
                  <p className="admin-empty__title">
                    {bookings.length === 0
                      ? 'No bookings captured yet'
                      : 'No bookings match your current filter'}
                  </p>
                  <p className="admin-empty__sub">
                    {bookings.length === 0
                      ? 'Submit the Book a Call / Register form on the live site, or click Add Booking above.'
                      : 'Try clearing the search query or switching status filter.'}
                  </p>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Ref &amp; Date</th>
                        <th>Client &amp; Business</th>
                        <th>Contact</th>
                        <th>Business Profile</th>
                        <th>Enquiry Source</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((lead) => (
                        <tr
                          key={lead.id}
                          className={selectedLeadId === lead.id ? 'admin-table__row--active' : ''}
                          onClick={() => setSelectedLeadId(lead.id)}
                        >
                          <td>
                            <strong className="admin-table__id">{lead.id}</strong>
                            <span className="admin-table__sub">
                              {formatDateTime(lead.createdAt)}
                            </span>
                          </td>
                          <td>
                            <strong className="admin-table__primary">{lead.fullName}</strong>
                            <span className="admin-table__sub">{lead.businessName}</span>
                          </td>
                          <td>
                            <span className="admin-table__primary">{lead.mobile}</span>
                            <span className="admin-table__sub">{lead.email}</span>
                          </td>
                          <td>
                            <span className="admin-table__primary">{lead.businessType}</span>
                            <span className="admin-table__sub">
                              {lead.businessArea} · {lead.monthlyTurnover}
                            </span>
                          </td>
                          <td>
                            <span className="admin-source-label">{lead.source}</span>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <select
                              value={lead.status}
                              onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                              className={`admin-status-select admin-status-select--${lead.status.toLowerCase()}`}
                              aria-label={`Change status for ${lead.fullName}`}
                            >
                              {LEAD_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => setSelectedLeadId(lead.id)}
                                title="Inspect lead details"
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => handleDeleteLead(lead.id)}
                                title="Delete lead"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==============================================================
              TAB 3: HERO BANNER STUDIO
              ============================================================== */}
          {activeTab === 'banners' && (
            <div className="admin-stack">
              <div className="admin-banner-header">
                <div>
                  <h2 className="admin-panel__title">Hero Carousel Banner Studio</h2>
                  <p className="admin-panel__sub">
                    Upload new 16:9 posters, edit titles/CTAs, reorder slides, or toggle
                    visibility. Changes publish immediately to the homepage carousel.
                  </p>
                </div>

                <div className="admin-banner-header__actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--outline"
                    onClick={handleResetBanners}
                  >
                    <RotateCcw size={15} />
                    <span>Reset Defaults</span>
                  </button>

                  <button
                    type="button"
                    className="admin-btn admin-btn--obsidian"
                    onClick={handleAddBanner}
                  >
                    <Plus size={15} />
                    <span>Add Banner</span>
                  </button>

                  <button
                    type="button"
                    className="admin-btn admin-btn--gold"
                    onClick={handleSaveAllBanners}
                  >
                    <Check size={15} strokeWidth={2.4} />
                    <span>Publish Changes</span>
                  </button>
                </div>
              </div>

              <div className="admin-banner-list">
                {banners.map((banner, index) => (
                  <div
                    key={banner.id}
                    className={`admin-banner-editor ${
                      banner.active === false ? 'admin-banner-editor--hidden' : ''
                    }`}
                  >
                    {/* Left Visual Preview & Upload */}
                    <div className="admin-banner-editor__visual">
                      <div className="admin-banner-editor__preview">
                        <img src={banner.imageSrc} alt={banner.title} />
                        <span className="admin-banner-editor__order">
                          SLIDE 0{index + 1}
                        </span>
                        <span
                          className={`admin-banner-editor__state ${
                            banner.active !== false ? 'is-live' : 'is-hidden'
                          }`}
                        >
                          {banner.active !== false ? 'LIVE' : 'HIDDEN'}
                        </span>
                      </div>

                      <div className="admin-banner-editor__visual-bar">
                        <input
                          ref={(el) => {
                            fileInputRefs.current[banner.id] = el;
                          }}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="admin-file-hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleBannerImageUpload(banner.id, file);
                            e.target.value = '';
                          }}
                        />

                        <button
                          type="button"
                          className="admin-btn admin-btn--obsidian admin-btn--sm"
                          onClick={() => fileInputRefs.current[banner.id]?.click()}
                          disabled={uploadingBannerId === banner.id}
                        >
                          <Upload size={14} />
                          <span>
                            {uploadingBannerId === banner.id
                              ? 'Optimizing...'
                              : 'Upload New Banner'}
                          </span>
                        </button>

                        <div className="admin-banner-editor__controls">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => handleMoveBanner(index, -1)}
                            disabled={index === 0}
                            title="Move up"
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => handleMoveBanner(index, 1)}
                            disabled={index === banners.length - 1}
                            title="Move down"
                          >
                            <ArrowDown size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => handleToggleBanner(banner.id)}
                            title={banner.active !== false ? 'Hide banner' : 'Show banner'}
                          >
                            {banner.active !== false ? <Eye size={15} /> : <EyeOff size={15} />}
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => handleDeleteBanner(banner.id)}
                            title="Delete banner"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Configuration Fields */}
                    <div className="admin-banner-editor__fields">
                      <div className="admin-field-row">
                        <div className="admin-field">
                          <label className="admin-field-label">Banner Title</label>
                          <input
                            type="text"
                            value={banner.title}
                            onChange={(e) =>
                              handleBannerField(banner.id, 'title', e.target.value)
                            }
                            className="admin-input"
                          />
                        </div>

                        <div className="admin-field">
                          <label className="admin-field-label">CTA Button Label</label>
                          <input
                            type="text"
                            value={banner.ctaHint || ''}
                            onChange={(e) =>
                              handleBannerField(banner.id, 'ctaHint', e.target.value)
                            }
                            className="admin-input"
                          />
                        </div>
                      </div>

                      <div className="admin-field-row">
                        <div className="admin-field">
                          <label className="admin-field-label">On Click Action</label>
                          <select
                            value={banner.actionType || 'enquiry'}
                            onChange={(e) =>
                              handleBannerField(banner.id, 'actionType', e.target.value)
                            }
                            className="admin-input"
                          >
                            <option value="enquiry">Open Popup Enquiry Form</option>
                            <option value="event-modal">Open Chennai Live Event Modal</option>
                            <option value="external-link">Open External URL</option>
                          </select>
                        </div>

                        {banner.actionType === 'external-link' ? (
                          <div className="admin-field">
                            <label className="admin-field-label">External Destination URL</label>
                            <input
                              type="url"
                              value={banner.externalUrl || ''}
                              onChange={(e) =>
                                handleBannerField(banner.id, 'externalUrl', e.target.value)
                              }
                              placeholder="https://..."
                              className="admin-input"
                            />
                          </div>
                        ) : (
                          <div className="admin-field">
                            <label className="admin-field-label">CRM Lead Source Tag</label>
                            <input
                              type="text"
                              value={banner.enquiryContext || ''}
                              onChange={(e) =>
                                handleBannerField(banner.id, 'enquiryContext', e.target.value)
                              }
                              className="admin-input"
                            />
                          </div>
                        )}
                      </div>

                      <div className="admin-field">
                        <label className="admin-field-label">
                          Image URL (or use Upload New Banner on the left)
                        </label>
                        <input
                          type="text"
                          value={
                            banner.imageSrc?.startsWith('data:')
                              ? '[Uploaded Custom Image — Saved Locally]'
                              : banner.imageSrc || ''
                          }
                          onChange={(e) =>
                            handleBannerField(banner.id, 'imageSrc', e.target.value)
                          }
                          className="admin-input"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 4: EVENT & SITE SETTINGS
              ============================================================== */}
          {activeTab === 'settings' && (
            <div className="admin-settings-grid">
              {/* Hero Copy Settings */}
              <form className="admin-panel admin-form-card" onSubmit={handleSaveHeroSettings}>
                <div className="admin-panel__head">
                  <div>
                    <h2 className="admin-panel__title">Hero Banner Copy</h2>
                    <p className="admin-panel__sub">Updates the live headline &amp; primary CTA</p>
                  </div>
                </div>

                <div className="admin-field">
                  <label className="admin-field-label">Headline Line 1 (White)</label>
                  <input
                    type="text"
                    value={heroMeta.headlineLine1}
                    onChange={(e) =>
                      setHeroMeta((p) => ({ ...p, headlineLine1: e.target.value }))
                    }
                    className="admin-input"
                  />
                </div>

                <div className="admin-field">
                  <label className="admin-field-label">Headline Line 2 (Champagne Gold)</label>
                  <input
                    type="text"
                    value={heroMeta.headlineLine2}
                    onChange={(e) =>
                      setHeroMeta((p) => ({ ...p, headlineLine2: e.target.value }))
                    }
                    className="admin-input"
                  />
                </div>

                <div className="admin-field-row">
                  <div className="admin-field">
                    <label className="admin-field-label">Tagline</label>
                    <input
                      type="text"
                      value={heroMeta.tagline}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, tagline: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-field-label">Primary Button Text</label>
                    <input
                      type="text"
                      value={heroMeta.primaryCta}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, primaryCta: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                </div>

                <button type="submit" className="admin-btn admin-btn--gold">
                  Save Hero Copy
                </button>
              </form>

              {/* Live Event Schedule Settings */}
              <form className="admin-panel admin-form-card" onSubmit={handleSaveEventSettings}>
                <div className="admin-panel__head">
                  <div>
                    <h2 className="admin-panel__title">Chennai Live Event Details</h2>
                    <p className="admin-panel__sub">Synced with the Event Details modal</p>
                  </div>
                  <Calendar size={18} className="admin-gold-icon" />
                </div>

                <div className="admin-field-row">
                  <div className="admin-field">
                    <label className="admin-field-label">Event Title</label>
                    <input
                      type="text"
                      value={liveEvent.title}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, title: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-field-label">Edition</label>
                    <input
                      type="text"
                      value={liveEvent.edition}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, edition: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                </div>

                <div className="admin-field-row">
                  <div className="admin-field">
                    <label className="admin-field-label">Date</label>
                    <input
                      type="text"
                      value={liveEvent.dateDisplay}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, dateDisplay: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-field-label">Time</label>
                    <input
                      type="text"
                      value={liveEvent.timeDisplay}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, timeDisplay: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                </div>

                <div className="admin-field-row">
                  <div className="admin-field">
                    <label className="admin-field-label">Language</label>
                    <input
                      type="text"
                      value={liveEvent.language}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, language: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-field-label">Venue</label>
                    <input
                      type="text"
                      value={liveEvent.venue}
                      onChange={(e) =>
                        setLiveEvent((p) => ({ ...p, venue: e.target.value }))
                      }
                      className="admin-input"
                    />
                  </div>
                </div>

                <div className="admin-field">
                  <label className="admin-field-label">Event Summary</label>
                  <textarea
                    rows="3"
                    value={liveEvent.description}
                    onChange={(e) =>
                      setLiveEvent((p) => ({ ...p, description: e.target.value }))
                    }
                    className="admin-input admin-textarea"
                  />
                </div>

                <button type="submit" className="admin-btn admin-btn--gold">
                  Save Event Details
                </button>
              </form>

              {/* Server-Side Security Status */}
              <div className="admin-panel admin-form-card">
                <div className="admin-panel__head">
                  <div>
                    <h2 className="admin-panel__title">Server-Side Authentication</h2>
                    <p className="admin-panel__sub">
                      Zero hardcoded passwords — verified via Vercel Serverless Function
                    </p>
                  </div>
                  <Lock size={18} className="admin-gold-icon" />
                </div>

                <div className="admin-security-info">
                  <p>
                    Admin sign-in is validated server-side at <code>/api/admin-auth</code> against
                    your private <code>ADMIN_PASSWORD</code> environment variable using
                    constant-time comparison and signed <code>HttpOnly</code> session cookies.
                  </p>
                  <p>
                    To rotate your password at any time, update <code>ADMIN_PASSWORD</code> in{' '}
                    <strong>Vercel → Project Settings → Environment Variables</strong> and redeploy.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          SLIDE-OVER LEAD DETAIL DRAWER
          ==================================================================== */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            className="admin-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedLeadId(null);
            }}
          >
            <motion.aside
              className="admin-drawer"
              initial={{ x: '100%' }}
              animate={{ x: '0%' }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="admin-drawer__head">
                <div>
                  <span className="admin-drawer__id">{selectedLead.id}</span>
                  <h3 className="admin-drawer__name">{selectedLead.fullName}</h3>
                  <p className="admin-drawer__biz">{selectedLead.businessName}</p>
                </div>
                <button
                  type="button"
                  className="admin-drawer__close"
                  onClick={() => setSelectedLeadId(null)}
                  aria-label="Close lead details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-drawer__body">
                {/* 1-Click Executive Contact Actions */}
                <div className="admin-drawer__quick">
                  <a href={`tel:${selectedLead.mobile}`} className="admin-quick-btn">
                    <Phone size={15} />
                    <span>Call</span>
                  </a>
                  <a
                    href={`https://wa.me/${cleanPhoneForWhatsApp(selectedLead.mobile)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-quick-btn admin-quick-btn--gold"
                  >
                    <MessageSquare size={15} />
                    <span>WhatsApp</span>
                  </a>
                  <a href={`mailto:${selectedLead.email}`} className="admin-quick-btn">
                    <Mail size={15} />
                    <span>Email</span>
                  </a>
                </div>

                <div className="admin-field">
                  <label className="admin-field-label">Lead Pipeline Status</label>
                  <select
                    value={selectedLead.status}
                    onChange={(e) => handleStatusChange(selectedLead.id, e.target.value)}
                    className="admin-input"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <dl className="admin-drawer__specs">
                  <div>
                    <dt>Mobile Number</dt>
                    <dd>{selectedLead.mobile}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{selectedLead.email}</dd>
                  </div>
                  <div>
                    <dt>Type of Business</dt>
                    <dd>{selectedLead.businessType}</dd>
                  </div>
                  <div>
                    <dt>Business Area</dt>
                    <dd>{selectedLead.businessArea}</dd>
                  </div>
                  <div>
                    <dt>Monthly Turnover</dt>
                    <dd>{selectedLead.monthlyTurnover}</dd>
                  </div>
                  <div>
                    <dt>Enquiry Source</dt>
                    <dd>{selectedLead.source}</dd>
                  </div>
                  <div>
                    <dt>Captured On</dt>
                    <dd>{formatDateTime(selectedLead.createdAt)}</dd>
                  </div>
                </dl>

                <div className="admin-field">
                  <label className="admin-field-label">Internal Follow-Up Notes</label>
                  <textarea
                    rows="4"
                    value={leadNotesDraft}
                    onChange={(e) => setLeadNotesDraft(e.target.value)}
                    placeholder="Add call notes, seat confirmation, or follow-up date..."
                    className="admin-input admin-textarea"
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn--gold admin-btn--full"
                    onClick={handleSaveNotes}
                  >
                    Save Notes
                  </button>
                </div>

                <button
                  type="button"
                  className="admin-btn admin-btn--danger admin-btn--full"
                  onClick={() => handleDeleteLead(selectedLead.id)}
                >
                  <Trash2 size={15} />
                  <span>Delete Lead</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MANUAL BOOKING MODAL
          ==================================================================== */}
      <AnimatePresence>
        {manualModalOpen && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setManualModalOpen(false);
            }}
          >
            <motion.div
              className="modal-card modal-card--enquiry"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
            >
              <div className="modal-card__gold-bar">
                <h2 className="modal-card__gold-title">ADD MANUAL BOOKING</h2>
                <button
                  type="button"
                  className="modal-card__close"
                  onClick={() => setManualModalOpen(false)}
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="modal-card__body">
                <form className="enquiry-form" onSubmit={handleCreateManualBooking}>
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={manualForm.fullName}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="enquiry-input"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number *"
                    value={manualForm.mobile}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, mobile: e.target.value }))
                    }
                    className="enquiry-input"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={manualForm.email}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="enquiry-input"
                  />
                  <input
                    type="text"
                    placeholder="Business Name"
                    value={manualForm.businessName}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, businessName: e.target.value }))
                    }
                    className="enquiry-input"
                  />
                  <select
                    value={manualForm.businessType}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, businessType: e.target.value }))
                    }
                    className="enquiry-input"
                  >
                    {siteContent.enquiryForm.businessTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={manualForm.businessArea}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, businessArea: e.target.value }))
                    }
                    className="enquiry-input"
                  >
                    {siteContent.enquiryForm.businessAreas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                  <select
                    value={manualForm.monthlyTurnover}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, monthlyTurnover: e.target.value }))
                    }
                    className="enquiry-input"
                  >
                    {siteContent.enquiryForm.monthlyTurnovers.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Enquiry / Booking Source"
                    value={manualForm.source}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, source: e.target.value }))
                    }
                    className="enquiry-input"
                  />
                  <select
                    value={manualForm.status}
                    onChange={(e) =>
                      setManualForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="enquiry-input"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        Status: {s}
                      </option>
                    ))}
                  </select>

                  <button type="submit" className="modal-gold-btn">
                    Save Booking to CRM
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

