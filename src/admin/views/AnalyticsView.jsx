import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_COLORS = {
  Pending: '#C5A15B',
  Confirmed: '#111111',
  Completed: '#2E7D32',
  Cancelled: '#7A7A7A',
  Rejected: '#9E3A3A',
};

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export default function AnalyticsView({ bookings, customers }) {
  const analytics = useMemo(() => {
    const total = bookings.length;
    const confirmedOrDone = bookings.filter(
      (b) => b.status === 'Confirmed' || b.status === 'Completed'
    ).length;
    const conversionRate = total > 0 ? Math.round((confirmedOrDone / total) * 100) : 0;

    const paidRevenue = bookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);

    const pendingRevenue = bookings
      .filter((b) => b.paymentStatus === 'Pending' || b.paymentStatus === 'Unpaid')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);

    // Last 30 days daily trend
    const dailyMap = new Map();
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        bookings: 0,
        revenue: 0,
      });
    }
    bookings.forEach((b) => {
      const key = (b.createdAt || '').slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.bookings += 1;
        if (b.paymentStatus === 'Paid') {
          entry.revenue += Number(b.amount || 0);
        }
      }
    });
    const dailySeries = Array.from(dailyMap.values());

    // Last 6 months monthly statistics
    const monthMap = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, {
        month: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        total: 0,
        confirmed: 0,
        revenue: 0,
      });
    }
    bookings.forEach((b) => {
      const key = (b.createdAt || '').slice(0, 7);
      if (monthMap.has(key)) {
        const entry = monthMap.get(key);
        entry.total += 1;
        if (b.status === 'Confirmed' || b.status === 'Completed') {
          entry.confirmed += 1;
        }
        if (b.paymentStatus === 'Paid') {
          entry.revenue += Number(b.amount || 0);
        }
      }
    });
    const monthlySeries = Array.from(monthMap.values());

    // Status distribution
    const statusSeries = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected']
      .map((name) => ({
        name,
        value: bookings.filter((b) => b.status === name).length,
      }))
      .filter((item) => item.value > 0);

    // Service breakdown
    const serviceMap = new Map();
    bookings.forEach((b) => {
      const svc = b.serviceBooked || b.source || 'General Enquiry';
      const cur = serviceMap.get(svc) || {
        service: svc,
        total: 0,
        confirmed: 0,
        revenue: 0,
      };
      cur.total += 1;
      if (b.status === 'Confirmed' || b.status === 'Completed') cur.confirmed += 1;
      if (b.paymentStatus === 'Paid') cur.revenue += Number(b.amount || 0);
      serviceMap.set(svc, cur);
    });
    const serviceBreakdown = Array.from(serviceMap.values()).sort(
      (a, b) => b.total - a.total
    );

    const hasRevenue = bookings.some((b) => Number(b.amount || 0) > 0);

    return {
      total,
      conversionRate,
      paidRevenue,
      pendingRevenue,
      hasRevenue,
      dailySeries,
      monthlySeries,
      statusSeries,
      serviceBreakdown,
    };
  }, [bookings]);

  return (
    <div className="adm-stack">
      {/* Top Analytics KPI Strip */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi">
          <span className="adm-kpi__label">Total Bookings</span>
          <strong className="adm-kpi__val">{analytics.total}</strong>
          <span className="adm-kpi__meta">All-time active records</span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi__label">Confirmation Rate</span>
          <strong className="adm-kpi__val adm-kpi__val--gold">
            {analytics.conversionRate}%
          </strong>
          <span className="adm-kpi__meta">Confirmed + Completed share</span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi__label">Paid Revenue</span>
          <strong className="adm-kpi__val">{formatINR(analytics.paidRevenue)}</strong>
          <span className="adm-kpi__meta">
            Pending/Unpaid: {formatINR(analytics.pendingRevenue)}
          </span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi__label">Unique Customers</span>
          <strong className="adm-kpi__val">{customers.length}</strong>
          <span className="adm-kpi__meta">Synced from Supabase CRM</span>
        </div>
      </div>

      {/* Row 1: Monthly Stats + Bookings Over Time */}
      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">Monthly Booking Statistics (6 Months)</h2>
              <p className="adm-card__sub">Total bookings vs Confirmed &amp; Completed</p>
            </div>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={analytics.monthlySeries}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" name="Total Bookings" fill="#111111" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="confirmed"
                  name="Confirmed / Done"
                  fill="#C5A15B"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">Bookings Over Time (Last 30 Days)</h2>
              <p className="adm-card__sub">Daily booking volume from PostgreSQL</p>
            </div>
          </div>
          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart
                data={analytics.dailySeries}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="akAnalyticsGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A15B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#C5A15B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={4} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  name="Bookings"
                  stroke="#C5A15B"
                  strokeWidth={2.2}
                  fill="url(#akAnalyticsGold)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Status Breakdown + Revenue or Service Chart */}
      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">Booking Status Distribution</h2>
              <p className="adm-card__sub">Live count across all workflow states</p>
            </div>
          </div>
          {analytics.statusSeries.length === 0 ? (
            <div className="adm-empty-compact">No bookings in database yet.</div>
          ) : (
            <div className="adm-donut-wrap">
              <div className="adm-chart-box" style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.statusSeries}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={2}
                    >
                      {analytics.statusSeries.map((entry) => (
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
                {analytics.statusSeries.map((d) => (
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

        <div className="adm-card">
          <div className="adm-card__head">
            <div>
              <h2 className="adm-card__title">
                {analytics.hasRevenue ? 'Monthly Paid Revenue (INR)' : 'Programme & Service Demand'}
              </h2>
              <p className="adm-card__sub">
                {analytics.hasRevenue
                  ? 'Collected revenue recorded on paid bookings'
                  : 'Bookings grouped by selected programme or event'}
              </p>
            </div>
          </div>
          {analytics.hasRevenue ? (
            <div className="adm-chart-box">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={analytics.monthlySeries}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Bar dataKey="revenue" name="Paid Revenue" fill="#C5A15B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : analytics.serviceBreakdown.length === 0 ? (
            <div className="adm-empty-compact">No booking demand data yet.</div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Programme / Service</th>
                    <th>Bookings</th>
                    <th>Confirmed</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.serviceBreakdown.slice(0, 6).map((row) => (
                    <tr key={row.service}>
                      <td>
                        <strong>{row.service}</strong>
                      </td>
                      <td>{row.total}</td>
                      <td>{row.confirmed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Full Service Performance Table */}
      <div className="adm-card">
        <div className="adm-card__head">
          <div>
            <h2 className="adm-card__title">Performance by Programme / Event</h2>
            <p className="adm-card__sub">Real-time aggregation across all active booking rows</p>
          </div>
        </div>
        {analytics.serviceBreakdown.length === 0 ? (
          <div className="adm-empty-compact">No booking records available.</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Service / Event</th>
                  <th>Total Bookings</th>
                  <th>Confirmed / Completed</th>
                  <th>Conversion</th>
                  <th>Paid Revenue</th>
                </tr>
              </thead>
              <tbody>
                {analytics.serviceBreakdown.map((row) => (
                  <tr key={row.service}>
                    <td>
                      <strong>{row.service}</strong>
                    </td>
                    <td>{row.total}</td>
                    <td>{row.confirmed}</td>
                    <td>
                      {row.total > 0 ? `${Math.round((row.confirmed / row.total) * 100)}%` : '0%'}
                    </td>
                    <td>{formatINR(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
