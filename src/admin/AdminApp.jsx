import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarCheck2,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import BrandMark from '../components/BrandMark/BrandMark';
import { supabase } from '../lib/supabase';
import { canPerform, getRoleLabel } from './permissions';
import {
  fetchAdminUsers,
  fetchAuditLogs,
  fetchBanners,
  fetchBookings,
  fetchCustomers,
  fetchMediaAssets,
  fetchNotifications,
  fetchSiteSetting,
  fetchWebsitePages,
  fetchWebsiteSections,
  getAdminSession,
  getDefaultGeneralSettings,
  getDefaultLiveEvent,
  markNotificationRead,
  signOutAdmin,
  subscribeAuthState,
} from './api';
import AdminAuthGate from './AdminAuthGate';
import OverviewView from './views/OverviewView';
import BookingsView from './views/BookingsView';
import CustomersView from './views/CustomersView';
import BannersView from './views/BannersView';
import WebsiteCmsView from './views/WebsiteCmsView';
import PagesView from './views/PagesView';
import MediaLibraryView from './views/MediaLibraryView';
import AnalyticsView from './views/AnalyticsView';
import NotificationsView from './views/NotificationsView';
import AuditLogsView from './views/AuditLogsView';
import SettingsView from './views/SettingsView';
import './admin.css';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, perm: 'analytics.read' },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2, perm: 'bookings.read' },
  { id: 'customers', label: 'Customers', icon: Users, perm: 'customers.read' },
  { id: 'website', label: 'Website Management', icon: LayoutTemplate, perm: 'cms.read' },
  { id: 'banners', label: 'Banners', icon: ImageIcon, perm: 'cms.read' },
  { id: 'pages', label: 'Pages', icon: FileText, perm: 'cms.read' },
  { id: 'media', label: 'Media Library', icon: FolderKanban, perm: 'cms.read' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, perm: 'analytics.read' },
  { id: 'notifications', label: 'Notifications', icon: Bell, perm: 'notifications.read' },
  { id: 'audit', label: 'Activity Logs', icon: Activity, perm: 'audit.read' },
  { id: 'settings', label: 'Settings', icon: Settings, perm: 'cms.read' },
];

export default function AdminApp({ onExitAdmin }) {
  const queryClient = useQueryClient();

  // Auth state
  const [auth, setAuth] = useState({
    checking: true,
    configured: true,
    user: null,
    profile: null,
    role: null,
    error: '',
  });

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('ak_admin_theme') || 'light';
  });
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showArchivedBookings, setShowArchivedBookings] = useState(false);
  const [showArchivedBanners, setShowArchivedBanners] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem('ak_admin_theme', next);
    } catch {
      // Ignore storage error
    }
  };

  const refreshSession = useCallback(async () => {
    const res = await getAdminSession();
    setAuth({ checking: false, ...res });
    if (res.user && typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem('ak_oauth_return');
      } catch {
        // Ignore
      }
      // Clean OAuth ?code= or #access_token= from URL once session is established
      if (
        window.location.search.includes('code=') ||
        window.location.hash.includes('access_token=')
      ) {
        window.history.replaceState({}, '', '/admin');
      }
    }
  }, []);

  useEffect(() => {
    const hasOAuthParams =
      typeof window !== 'undefined' &&
      (window.location.search.includes('code=') ||
        window.location.hash.includes('access_token='));

    const unsub = subscribeAuthState(() => {
      refreshSession();
    });

    // If not actively exchanging an OAuth callback code, check immediately;
    // otherwise let Supabase finish the exchange (with a safety fallback timeout)
    if (!hasOAuthParams) {
      refreshSession();
    } else {
      const fallback = window.setTimeout(() => {
        refreshSession();
      }, 1500);
      return () => {
        window.clearTimeout(fallback);
        unsub();
      };
    }

    return unsub;
  }, [refreshSession]);

  const isAuthorized = Boolean(auth.user && auth.profile && auth.role);
  const role = auth.role;

  // TanStack Query live Supabase data
  const { data: bookings = [], isFetching: fetchingBookings } = useQuery({
    queryKey: ['admin-bookings', showArchivedBookings],
    queryFn: () => fetchBookings({ includeArchived: showArchivedBookings }),
    enabled: isAuthorized && canPerform(role, 'bookings.read'),
    staleTime: 20_000,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: fetchCustomers,
    enabled: isAuthorized && canPerform(role, 'customers.read'),
    staleTime: 30_000,
  });

  const { data: banners = [] } = useQuery({
    queryKey: ['admin-banners', showArchivedBanners],
    queryFn: () => fetchBanners({ includeArchived: showArchivedBanners }),
    enabled: isAuthorized && canPerform(role, 'cms.read'),
    staleTime: 20_000,
  });

  const { data: sections = [] } = useQuery({
    queryKey: ['admin-sections'],
    queryFn: fetchWebsiteSections,
    enabled: isAuthorized && canPerform(role, 'cms.read'),
    staleTime: 30_000,
  });

  const { data: pages = [] } = useQuery({
    queryKey: ['admin-pages'],
    queryFn: () => fetchWebsitePages({ publishedOnly: false }),
    enabled: isAuthorized && canPerform(role, 'cms.read'),
    staleTime: 30_000,
  });

  const { data: mediaAssets = [] } = useQuery({
    queryKey: ['admin-media'],
    queryFn: fetchMediaAssets,
    enabled: isAuthorized && canPerform(role, 'cms.read'),
    staleTime: 30_000,
  });

  const { data: generalSettings = getDefaultGeneralSettings() } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => fetchSiteSetting('general_settings', getDefaultGeneralSettings()),
    enabled: isAuthorized,
    staleTime: 30_000,
  });

  const { data: liveEvent = getDefaultLiveEvent() } = useQuery({
    queryKey: ['admin-live-event'],
    queryFn: () => fetchSiteSetting('live_event', getDefaultLiveEvent()),
    enabled: isAuthorized,
    staleTime: 30_000,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: fetchNotifications,
    enabled: isAuthorized && canPerform(role, 'notifications.read'),
    staleTime: 15_000,
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: fetchAuditLogs,
    enabled: isAuthorized && canPerform(role, 'audit.read'),
    staleTime: 20_000,
  });

  const { data: adminUsers = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAdminUsers,
    enabled: isAuthorized,
    staleTime: 60_000,
  });

  // Supabase Realtime cache invalidation
  useEffect(() => {
    if (!isAuthorized || !supabase) return undefined;
    const channel = supabase
      .channel('ak-admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
        queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_notifications' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hero_banners' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-banners'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
        queryClient.invalidateQueries({ queryKey: ['admin-live-event'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthorized, queryClient]);

  const allowedNav = useMemo(
    () => NAV_ITEMS.filter((item) => canPerform(role, item.perm)),
    [role]
  );

  // Ensure activeTab is permitted for the user's role
  useEffect(() => {
    if (!isAuthorized) return;
    const valid = allowedNav.some((n) => n.id === activeTab);
    if (!valid && allowedNav[0]) {
      setActiveTab(allowedNav[0].id);
    }
  }, [isAuthorized, allowedNav, activeTab]);

  const unreadNotifs = useMemo(
    () => notifications.filter((n) => !n.is_read),
    [notifications]
  );

  const pendingBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Pending' && !b.archivedAt).length,
    [bookings]
  );

  // Quick Global Search across bookings, customers, pages & banners
  const quickSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const results = [];
    if (canPerform(role, 'bookings.read')) {
      bookings
        .filter((b) =>
          [b.refCode, b.fullName, b.mobile, b.email, b.serviceBooked]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 4)
        .forEach((b) =>
          results.push({
            key: `b-${b.id}`,
            type: 'Booking',
            label: `${b.fullName} (${b.refCode})`,
            sub: `${b.serviceBooked} · ${b.status}`,
            onSelect: () => {
              setSelectedBookingId(b.id);
              setActiveTab('bookings');
              setGlobalSearch('');
            },
          })
        );
    }
    if (canPerform(role, 'customers.read')) {
      customers
        .filter((c) =>
          [c.customerCode, c.fullName, c.phone, c.email, c.businessName]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 3)
        .forEach((c) =>
          results.push({
            key: `c-${c.id}`,
            type: 'Customer',
            label: c.fullName,
            sub: `${c.customerCode} · ${c.phone}`,
            onSelect: () => {
              setActiveTab('customers');
              setGlobalSearch('');
            },
          })
        );
    }
    pages
      .filter((p) => `${p.title} ${p.slug}`.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((p) =>
        results.push({
          key: `p-${p.id}`,
          type: 'Page',
          label: p.title,
          sub: `/p/${p.slug}`,
          onSelect: () => {
            setActiveTab('pages');
            setGlobalSearch('');
          },
        })
      );
    return results;
  }, [globalSearch, bookings, customers, pages, role]);

  const handleInspectBooking = useCallback((bookingId) => {
    setSelectedBookingId(bookingId);
    setActiveTab('bookings');
  }, []);

  const handleNavigateEntity = useCallback((entityType, entityId) => {
    if (entityType === 'booking') {
      setSelectedBookingId(entityId || null);
      setActiveTab('bookings');
    } else if (entityType === 'customer') {
      setActiveTab('customers');
    } else if (entityType === 'hero_banner') {
      setActiveTab('banners');
    } else if (entityType === 'website_page') {
      setActiveTab('pages');
    } else if (entityType === 'website_section') {
      setActiveTab('website');
    } else if (entityType === 'site_settings') {
      setActiveTab('settings');
    }
  }, []);

  const handleLogout = async () => {
    await signOutAdmin();
    queryClient.clear();
    await refreshSession();
  };

  const handleManualRefresh = () => {
    queryClient.invalidateQueries();
    showToast('Dashboard synced with Supabase.');
  };

  if (!isAuthorized) {
    return (
      <div className="adm-root" data-admin-theme={theme}>
        <AdminAuthGate
          checking={auth.checking}
          configured={auth.configured}
          user={auth.user}
          profile={auth.profile}
          authError={auth.error}
          onRefreshSession={refreshSession}
          onExitAdmin={onExitAdmin}
        />
      </div>
    );
  }

  const currentNavObj = allowedNav.find((n) => n.id === activeTab) || allowedNav[0];

  return (
    <div className="adm-root adm-shell" data-admin-theme={theme}>
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="adm-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Obsidian Sidebar */}
      <aside className={`adm-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}>
        <div className="adm-sidebar__head">
          <div className="adm-sidebar__brand">
            <BrandMark variant="light" compact />
            <span className="adm-sidebar__tag">ADMIN CONSOLE</span>
          </div>
          <button
            type="button"
            className="adm-sidebar__close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'bookings' && pendingBookingsCount > 0
                ? pendingBookingsCount
                : item.id === 'notifications' && unreadNotifs.length > 0
                ? unreadNotifs.length
                : null;
            return (
              <button
                key={item.id}
                type="button"
                className={`adm-nav__item ${isActive ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {badge !== null && <span className="adm-nav__badge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="adm-sidebar__foot">
          <button type="button" className="adm-nav__item" onClick={onExitAdmin}>
            <ExternalLink size={16} />
            <span>View Public Website</span>
          </button>
          <button type="button" className="adm-nav__item adm-nav__item--logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="adm-main">
        {/* Top Navigation Bar */}
        <header className="adm-topbar">
          <div className="adm-topbar__left">
            <button
              type="button"
              className="adm-topbar__menu"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="adm-topbar__title">{currentNavObj?.label || 'Dashboard'}</h1>
              <span className="adm-topbar__sub">AK — THE GAMECHANGER · Live Supabase Sync</span>
            </div>
          </div>

          <div className="adm-topbar__right">
            {/* Global Quick Search */}
            <div className="adm-global-search">
              <Search size={14} />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick search bookings, customers, pages..."
              />
              {quickSearchResults.length > 0 && (
                <div className="adm-search-dropdown">
                  {quickSearchResults.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      className="adm-search-dropdown__item"
                      onClick={r.onSelect}
                    >
                      <div>
                        <strong>{r.label}</strong>
                        <span>{r.sub}</span>
                      </div>
                      <span className="adm-pill-subtle">{r.type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="adm-icon-btn"
              onClick={handleManualRefresh}
              title="Refresh data from Supabase"
            >
              <RefreshCw size={16} className={fetchingBookings ? 'adm-spin' : ''} />
            </button>

            <button
              type="button"
              className="adm-icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notifications Bell Popover */}
            <div className="adm-notif-wrap">
              <button
                type="button"
                className="adm-icon-btn"
                onClick={() => setNotifPopoverOpen((o) => !o)}
                aria-label="Notifications"
              >
                <Bell size={16} />
                {unreadNotifs.length > 0 && (
                  <span className="adm-bell-count">{unreadNotifs.length}</span>
                )}
              </button>

              {notifPopoverOpen && (
                <div className="adm-notif-popover">
                  <div className="adm-notif-popover__head">
                    <strong>Notifications</strong>
                    <button
                      type="button"
                      className="adm-link-btn"
                      onClick={() => {
                        setNotifPopoverOpen(false);
                        setActiveTab('notifications');
                      }}
                    >
                      View all
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="adm-empty-compact">No notifications yet.</p>
                  ) : (
                    <div className="adm-notif-popover__list">
                      {notifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={`adm-notif-popover__item ${!n.is_read ? 'is-unread' : ''}`}
                          onClick={async () => {
                            if (!n.is_read) {
                              await markNotificationRead(n.id);
                              queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
                            }
                            setNotifPopoverOpen(false);
                            handleNavigateEntity(n.entity_type, n.entity_id);
                          }}
                        >
                          <strong>{n.title}</strong>
                          <span>{n.message}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Admin Profile Chip */}
            <div className="adm-profile-chip">
              {auth.profile.avatarUrl ? (
                <img
                  src={auth.profile.avatarUrl}
                  alt=""
                  className="adm-profile-chip__avatar adm-profile-chip__avatar--img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="adm-profile-chip__avatar">
                  {(auth.profile.fullName || auth.profile.email || 'A').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="adm-profile-chip__info">
                <strong>{auth.profile.fullName}</strong>
                <span>{getRoleLabel(role)}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Active View Surface */}
        <main className="adm-content">
          {activeTab === 'overview' && (
            <OverviewView
              bookings={bookings}
              customers={customers}
              banners={banners}
              auditLogs={auditLogs}
              onNavigateTab={setActiveTab}
              onInspectBooking={handleInspectBooking}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsView
              role={role}
              bookings={bookings}
              showArchived={showArchivedBookings}
              onToggleArchived={() => setShowArchivedBookings((p) => !p)}
              selectedId={selectedBookingId}
              onSelectId={setSelectedBookingId}
              onToast={showToast}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              role={role}
              customers={customers}
              bookings={bookings}
              onInspectBooking={handleInspectBooking}
              onToast={showToast}
            />
          )}

          {activeTab === 'website' && (
            <WebsiteCmsView role={role} sections={sections} onToast={showToast} />
          )}

          {activeTab === 'banners' && (
            <BannersView
              role={role}
              banners={banners}
              showArchived={showArchivedBanners}
              onToggleArchived={() => setShowArchivedBanners((p) => !p)}
              onToast={showToast}
            />
          )}

          {activeTab === 'pages' && (
            <PagesView role={role} pages={pages} onToast={showToast} />
          )}

          {activeTab === 'media' && (
            <MediaLibraryView role={role} assets={mediaAssets} onToast={showToast} />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView bookings={bookings} customers={customers} />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              onNavigateEntity={handleNavigateEntity}
              onToast={showToast}
            />
          )}

          {activeTab === 'audit' && <AuditLogsView auditLogs={auditLogs} />}

          {activeTab === 'settings' && (
            <SettingsView
              role={role}
              currentUserEmail={auth.profile.email}
              generalSettings={generalSettings}
              liveEvent={liveEvent}
              adminUsers={adminUsers}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Live Feedback Toast */}
      {toast && (
        <div
          className={`adm-toast ${toast.isError ? 'adm-toast--error' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
