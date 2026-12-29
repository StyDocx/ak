import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Eye, Mail, Phone, Search, X } from 'lucide-react';
import { CUSTOMER_STATUSES, canPerform } from '../permissions';
import { exportCustomersCsv, updateCustomer } from '../api';

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function CustomersView({ role, customers, bookings, onInspectBooking, onToast }) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'customers.write');
  const canExport = canPerform(role, 'customers.export');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState('Active');
  const [saving, setSaving] = useState(false);

  const bookingStatsMap = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      const key = b.customerId;
      if (!key) return;
      const cur = map.get(key) || { count: 0, lastDate: '', items: [] };
      cur.count += 1;
      if (!cur.lastDate || b.createdAt > cur.lastDate) cur.lastDate = b.createdAt;
      cur.items.push(b);
      map.set(key, cur);
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.customerCode, c.fullName, c.email, c.phone, c.businessName, c.businessArea]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customers, search, statusFilter]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) || null,
    [customers, selectedId]
  );

  React.useEffect(() => {
    if (selectedCustomer) {
      setNotesDraft(selectedCustomer.notes || '');
      setStatusDraft(selectedCustomer.status || 'Active');
    }
  }, [selectedCustomer]);

  const handleSaveCustomer = async () => {
    if (!canWrite || !selectedCustomer) return;
    setSaving(true);
    try {
      await updateCustomer(
        selectedCustomer.id,
        { status: statusDraft, notes: notesDraft },
        { status: selectedCustomer.status, notes: selectedCustomer.notes }
      );
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      onToast(`Updated customer ${selectedCustomer.fullName}`);
    } catch (err) {
      onToast(err?.message || 'Failed to update customer', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-card">
      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={15} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer ID, name, email, phone, or business..."
          />
        </div>

        <div className="adm-toolbar__filters">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="adm-select"
          >
            <option value="All">Status: All</option>
            {CUSTOMER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="adm-toolbar__actions">
          {canExport && (
            <button
              type="button"
              className="adm-btn adm-btn--outline"
              onClick={() => exportCustomersCsv(filtered, bookingStatsMap)}
              disabled={filtered.length === 0}
            >
              <Download size={14} />
              <span>Export Customers CSV</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="adm-empty">
          <strong>No customer records yet</strong>
          <p>Customers are created automatically whenever someone submits a booking.</p>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Registered</th>
                <th>Total Bookings</th>
                <th>Last Booking</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const stats = bookingStatsMap.get(c.id) || { count: 0, lastDate: '' };
                return (
                  <tr key={c.id} onClick={() => setSelectedId(c.id)}>
                    <td>
                      <strong className="adm-mono-id">{c.customerCode}</strong>
                    </td>
                    <td>
                      <strong>{c.fullName}</strong>
                      <span className="adm-sub-cell">{c.businessName || c.businessArea}</span>
                    </td>
                    <td>{c.email || '—'}</td>
                    <td>{c.phone}</td>
                    <td>{formatDate(c.createdAt)}</td>
                    <td>
                      <strong>{stats.count}</strong>
                    </td>
                    <td>{stats.lastDate ? formatDate(stats.lastDate) : '—'}</td>
                    <td>
                      <span className={`adm-badge adm-badge--${c.status.toLowerCase()}`}>
                        {c.status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="adm-icon-btn"
                        onClick={() => setSelectedId(c.id)}
                        title="View customer profile"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Customer Profile Drawer */}
      {selectedCustomer && (
        <div
          className="adm-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          <aside className="adm-drawer">
            <div className="adm-drawer__head">
              <div>
                <span className="adm-mono-id">{selectedCustomer.customerCode}</span>
                <h3>{selectedCustomer.fullName}</h3>
                <p>{selectedCustomer.businessName || selectedCustomer.businessArea}</p>
              </div>
              <button type="button" className="adm-drawer__close" onClick={() => setSelectedId(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="adm-drawer__body">
              <div className="adm-quick-bar">
                <a href={`tel:${selectedCustomer.phone}`} className="adm-quick-btn">
                  <Phone size={14} /> Call
                </a>
                <a href={`mailto:${selectedCustomer.email}`} className="adm-quick-btn">
                  <Mail size={14} /> Email
                </a>
              </div>

              <dl className="adm-dl">
                <div>
                  <dt>Email</dt>
                  <dd>{selectedCustomer.email || '—'}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{selectedCustomer.phone}</dd>
                </div>
                <div>
                  <dt>Industry / Area</dt>
                  <dd>
                    {selectedCustomer.businessType} · {selectedCustomer.businessArea}
                  </dd>
                </div>
                <div>
                  <dt>Monthly Turnover</dt>
                  <dd>{selectedCustomer.monthlyTurnover}</dd>
                </div>
                <div>
                  <dt>Registered</dt>
                  <dd>{formatDate(selectedCustomer.createdAt)}</dd>
                </div>
              </dl>

              <div className="adm-subcard">
                <div className="adm-field">
                  <label className="adm-label">Customer Status</label>
                  <select
                    disabled={!canWrite}
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    className="adm-input"
                  >
                    {CUSTOMER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Internal Notes</label>
                  <textarea
                    rows="3"
                    disabled={!canWrite}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="adm-input adm-textarea"
                  />
                </div>

                {canWrite && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--gold adm-btn--full"
                    disabled={saving}
                    onClick={handleSaveCustomer}
                  >
                    {saving ? 'Saving...' : 'Save Customer Profile'}
                  </button>
                )}
              </div>

              <div className="adm-subcard">
                <span className="adm-label">Booking History</span>
                {(bookingStatsMap.get(selectedCustomer.id)?.items || []).length === 0 ? (
                  <p className="adm-muted-xs">No bookings linked yet.</p>
                ) : (
                  <div className="adm-list">
                    {(bookingStatsMap.get(selectedCustomer.id)?.items || []).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className="adm-list__row"
                        onClick={() => {
                          setSelectedId(null);
                          onInspectBooking(b.id);
                        }}
                      >
                        <div>
                          <strong className="adm-list__title">{b.refCode}</strong>
                          <span className="adm-list__sub">{b.serviceBooked}</span>
                        </div>
                        <span className={`adm-badge adm-badge--${b.status.toLowerCase()}`}>
                          {b.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
