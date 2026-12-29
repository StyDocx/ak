import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  IndianRupee,
  Users,
  XCircle,
} from 'lucide-react';

const STATUS_COLORS = {
  Pending: '#C5A15B',
  Confirmed: '#111111',
  Completed: '#2E7D32',
  Cancelled: '#7A7A7A',
  Rejected: '#9E3A3A',
};

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export default function OverviewView({
  bookings,
  customers,
  banners,
  auditLogs,
  onNavigateTab,
  onInspectBooking,
}) {
  const stats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const totalBookings = bookings.length;
    const todayBookings = bookings.filter(
      (b) => (b.createdAt || '').slice(0, 10) === todayStr
    ).length;
    const pending = bookings.filter((b) => b.status === 'Pending').length;
    const confirmed = bookings.filter((b) => b.status === 'Confirmed').length;
    const completed = bookings.filter((b) => b.status === 'Completed').length;
    const cancelled = bookings.filter(
      (b) => b.status === 'Cancelled' || b.status === 'Rejected'
    ).length;

    const totalCustomers = customers.length;
    const newCustomers = customers.filter(
      (c) => new Date(c.createdAt).getTime() >= thirtyDaysAgo
    ).length;

    const paidRevenue = bookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);

    const hasRevenue = bookings.some((b) => Number(b.amount || 0) > 0);

    // Last 14 days bookings trend (from real DB records)
    const dailyMap = new Map();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        bookings: 0,
      });
    }
    bookings.forEach((b) => {
      const key = (b.createdAt || '').slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.get(key).bookings += 1;
      }
    });
    const trendData = Array.from(dailyMap.values());

    // Status distribution
    const statusData = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected']
      .map((name) => ({
        name,
        value: bookings.filter((b) => b.status === name).length,
      }))
      .filter((d) => d.value > 0);

    // Upcoming bookings (with bookingDate >= today and active status)
    const upcoming = bookings
      .filter(
        (b) =>
          b.bookingDate &&
          b.bookingDate >= todayStr &&
          (b.status === 'Pending' || b.status === 'Confirmed')
      )
      .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
      .slice(0, 5);

    const cmsUpdates = auditLogs
      .filter((l) =>
        ['hero_banner', 'website_section', 'website_page', 'site_settings', 'media_asset'].includes(
          l.entity_type
        )
      )
      .slice(0, 5);

    return {
      totalBookings,
      todayBookings,
      pending,
      confirmed,
      completed,
      cancelled,
      totalCustomers,
      newCustomers,
      paidRevenue,
      hasRevenue,
      trendData,
      statusData,
      upcoming,
      cmsUpdates,
    };
  }, [bookings, customers, auditLogs]);

  return (
    <div className="adm-stack">
      {/* Primary KPI Grid */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi">
          <div className="adm-kpi__top">
            <span className="adm-kpi__label">Total Bookings</span>
            <CalendarClock size={16} className="adm-gold-icon" />
          </div>
          <strong className="adm-kpi__val">{stats.totalBookings}</strong>
          <span className="adm-kpi__meta">Today: {stats.todayBookings} new</span>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi__top">
            <span className="adm-kpi__label">Pending Review</span>
            <Clock size={16} className="adm-gold-icon" />
          </div>
          <strong className="adm-kpi__val adm-kpi__val--gold">{stats.pending}</strong>
          <span className="adm-kpi__meta">Confirmed: {stats.confirmed}</span>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi__top">
            <span className="adm-kpi__label">Completed / Cancelled</span>
            <CheckCircle2 size={16} className="adm-gold-icon" />
          </div>
          <strong className="adm-kpi__val">
            {stats.completed}
            <span className="adm-kpi__subval"> / {stats.cancelled}</span>
          </strong>
          <span className="adm-kpi__meta">
            <XCircle size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> Cancelled &amp;
            rejected
          </span>
        </div>

        <div className="adm-kpi">
          <div className="adm-kpi__top">
            <span className="adm-kpi__label">
              {stats.hasRevenue ? 'Paid Revenue' : 'Total Customers'}
            </span>
            {stats.hasRevenue ? (
              <IndianRupee size={16} className="adm-gold-icon" />
            ) : (
              <Users size={16} className="adm-gold-icon" />
            )}
          </div>
          <strong className="adm-kpi__val">
            {stats.hasRevenue ? formatINR(stats.paidRevenue) : stats.totalCustomers}
          </strong>
          <span className="adm-kpi__meta">
            {stats.totalCustomers} customers · {stats.newCustomers} in last 30d
          </span>
        </div>
      </div>

      {/* Live Recharts Row */}
      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">Bookings Over Time (Last 14 Days)</h2>
              <p className="adm-card__sub">Live count from Supabase bookings table</p>
            </div>
            <button
              type="button"
              className="adm-link-btn"
              onClick={() => onNavigateTab('analytics')}
            >
              Full Analytics <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={stats.trendData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="akGoldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A15B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C5A15B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  stroke="#C5A15B"
                  strokeWidth={2.2}
                  fill="url(#akGoldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">Booking Status Distribution</h2>
              <p className="adm-card__sub">Current pipeline breakdown</p>
            </div>
          </div>

          {stats.statusData.length === 0 ? (
            <div className="adm-empty-compact">
              No booking records in Supabase yet. Charts populate automatically on the first
              booking.
            </div>
          ) : (
            <div className="adm-donut-wrap">
              <div className="adm-chart-box" style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={2}
                    >
                      {stats.statusData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name] || '#888888'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="adm-legend">
                {stats.statusData.map((d) => (
                  <div key={d.name} className="adm-legend__row">
                    <span
                      className="adm-legend__dot"
                      style={{ backgroundColor: STATUS_COLORS[d.name] || '#888' }}
                    />
                    <span className="adm-legend__name">{d.name}</span>
                    <strong className="adm-legend__val">{d.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="adm-grid-3">
        {/* Recent Booking Activities */}
        <div className="adm-card">
          <div className="adm-card__head">
            <h2 className="adm-card__title">Recent Bookings</h2>
            <button
              type="button"
              className="adm-link-btn"
              onClick={() => onNavigateTab('bookings')}
            >
              View All
            </button>
          </div>
          {bookings.length === 0 ? (
            <p className="adm-empty-compact">No bookings recorded yet.</p>
          ) : (
            <div className="adm-list">
              {bookings.slice(0, 5).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="adm-list__row"
                  onClick={() => onInspectBooking(b.id)}
                >
                  <div>
                    <strong className="adm-list__title">{b.fullName}</strong>
                    <span className="adm-list__sub">
                      {b.refCode} · {b.serviceBooked}
                    </span>
                  </div>
                  <div className="adm-list__right">
                    <span className={`adm-badge adm-badge--${b.status.toLowerCase()}`}>
                      {b.status}
                    </span>
                    <span className="adm-list__sub">{formatDateShort(b.createdAt)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Scheduled Bookings */}
        <div className="adm-card">
          <div className="adm-card__head">
            <h2 className="adm-card__title">Upcoming Bookings</h2>
            <span className="adm-muted-xs">{stats.upcoming.length} scheduled</span>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="adm-empty-compact">
              No future dated bookings yet. Assign booking dates inside any booking detail drawer.
            </p>
          ) : (
            <div className="adm-list">
              {stats.upcoming.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="adm-list__row"
                  onClick={() => onInspectBooking(b.id)}
                >
                  <div>
                    <strong className="adm-list__title">{b.fullName}</strong>
                    <span className="adm-list__sub">{b.serviceBooked}</span>
                  </div>
                  <div className="adm-list__right">
                    <strong className="adm-list__title">{b.bookingDate}</strong>
                    <span className="adm-list__sub">{b.bookingTime || 'Time TBD'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Website & CMS Updates */}
        <div className="adm-card">
          <div className="adm-card__head">
            <h2 className="adm-card__title">Recent Website Updates</h2>
            <span className="adm-muted-xs">
              {banners.filter((b) => b.active).length} active banners
            </span>
          </div>
          {stats.cmsUpdates.length === 0 ? (
            <p className="adm-empty-compact">
              Banner, page, and settings updates will log here automatically.
            </p>
          ) : (
            <div className="adm-list">
              {stats.cmsUpdates.map((log) => (
                <div key={log.id} className="adm-list__row adm-list__row--static">
                  <div>
                    <strong className="adm-list__title">{log.action}</strong>
                    <span className="adm-list__sub">{log.admin_email}</span>
                  </div>
                  <span className="adm-list__sub">{formatDateTime(log.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
