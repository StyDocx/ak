import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import {
  ALLOWED_BOOKING_TRANSITIONS,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  canPerform,
} from '../permissions';
import {
  createAdminBooking,
  exportBookingsCsv,
  fetchBookingHistory,
  transitionBookingStatus,
  updateBookingDetails,
} from '../api';
import { escapeHtml } from '../security';

const manualBookingSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  mobile: z.string().trim().min(7, 'Valid phone number is required.'),
  email: z.string().trim().email('Valid email required.').or(z.literal('')),
  businessName: z.string().trim().optional(),
  businessType: z.string().optional(),
  businessArea: z.string().optional(),
  monthlyTurnover: z.string().optional(),
  serviceBooked: z.string().trim().min(2, 'Service / event is required.'),
  bookingDate: z.string().optional(),
  bookingTime: z.string().optional(),
  partySize: z.coerce.number().int().min(1).default(1),
  amount: z.coerce.number().min(0).default(0),
  paymentStatus: z.enum(['Unpaid', 'Pending', 'Paid', 'Refunded', 'Failed']).default('Unpaid'),
  status: z.enum(['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected']).default('Pending'),
  notes: z.string().optional(),
});

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function cleanWhatsApp(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  return d.length === 10 ? `91${d}` : d;
}

function printBookingSlip(booking) {
  const w = window.open('', '_blank', 'width=720,height=820,noopener,noreferrer');
  if (!w) return;
  w.opener = null;
  const e = escapeHtml;
  const amountFormatted = Number(booking.amount || 0).toLocaleString('en-IN');
  w.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Booking ${e(booking.refCode)} — AK The Gamechanger</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 36px; color: #111; }
          h1 { margin: 0 0 6px; font-size: 22px; }
          .sub { color: #666; font-size: 13px; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          td { padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-size: 14px; }
          td:first-child { color: #666; width: 38%; font-weight: 600; }
          .badge { display: inline-block; padding: 4px 10px; background: #111; color: #C5A15B; font-weight: 700; font-size: 12px; }
        </style>
      </head>
      <body>
        <h1>AK — THE GAMECHANGER | Booking Record</h1>
        <p class="sub">Reference: <strong>${e(booking.refCode)}</strong> &nbsp;·&nbsp; Status: <span class="badge">${e(booking.status)}</span></p>
        <table>
          <tr><td>Customer Name</td><td>${e(booking.fullName)}</td></tr>
          <tr><td>Email</td><td>${e(booking.email || '—')}</td></tr>
          <tr><td>Phone</td><td>${e(booking.mobile)}</td></tr>
          <tr><td>Business</td><td>${e(booking.businessName || '—')} (${e(booking.businessType)})</td></tr>
          <tr><td>Location / Turnover</td><td>${e(booking.businessArea)} · ${e(booking.monthlyTurnover)}</td></tr>
          <tr><td>Service / Event Booked</td><td>${e(booking.serviceBooked)}</td></tr>
          <tr><td>Booking Date &amp; Time</td><td>${e(booking.bookingDate || 'TBD')} ${e(booking.bookingTime || '')}</td></tr>
          <tr><td>Number of Seats / Qty</td><td>${e(booking.partySize)}</td></tr>
          <tr><td>Amount &amp; Payment Status</td><td>₹${e(amountFormatted)} (${e(booking.paymentStatus)})</td></tr>
          <tr><td>Created Date</td><td>${e(formatDateTime(booking.createdAt))}</td></tr>
          <tr><td>Internal Notes</td><td>${e(booking.notes || '—')}</td></tr>
        </table>
      </body>
    </html>
  `);
  w.document.close();
  w.focus();
  w.print();
}

export default function BookingsView({
  role,
  bookings,
  showArchived,
  onToggleArchived,
  selectedId,
  onSelectId,
  onToast,
}) {
  const queryClient = useQueryClient();
  const canWrite = canPerform(role, 'bookings.write');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_desc');

  const [manualOpen, setManualOpen] = useState(false);
  const [transitionNote, setTransitionNote] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedId) || null,
    [bookings, selectedId]
  );

  // Detail form local state synced when selection changes
  const [detailDraft, setDetailDraft] = useState(null);
  React.useEffect(() => {
    if (selectedBooking) {
      setDetailDraft({
        paymentStatus: selectedBooking.paymentStatus,
        amount: selectedBooking.amount,
        bookingDate: selectedBooking.bookingDate || '',
        bookingTime: selectedBooking.bookingTime || '',
        partySize: selectedBooking.partySize || 1,
        notes: selectedBooking.notes || '',
      });
      setTransitionNote('');
    } else {
      setDetailDraft(null);
    }
  }, [selectedBooking]);

  const { data: statusHistory = [] } = useQuery({
    queryKey: ['booking-history', selectedId],
    queryFn: () => fetchBookingHistory(selectedId),
    enabled: Boolean(selectedId),
  });

  const manualForm = useForm({
    resolver: zodResolver(manualBookingSchema),
    defaultValues: {
      fullName: '',
      mobile: '',
      email: '',
      businessName: '',
      businessType: siteContent.enquiryForm.businessTypes[0],
      businessArea: siteContent.enquiryForm.businessAreas[0],
      monthlyTurnover: siteContent.enquiryForm.monthlyTurnovers[1],
      serviceBooked: 'Chennai Live Event — 26 Jan 2027',
      bookingDate: '2027-01-26',
      bookingTime: '09:30 AM',
      partySize: 1,
      amount: 0,
      paymentStatus: 'Unpaid',
      status: 'Confirmed',
      notes: '',
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (paymentFilter !== 'All' && b.paymentStatus !== paymentFilter) return false;
      if (dateFilter && b.bookingDate !== dateFilter && (b.createdAt || '').slice(0, 10) !== dateFilter) {
        return false;
      }
      if (!q) return true;
      return [
        b.refCode,
        b.fullName,
        b.email,
        b.mobile,
        b.businessName,
        b.serviceBooked,
        b.businessArea,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'created_asc') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'amount_desc') return Number(b.amount || 0) - Number(a.amount || 0);
      if (sortBy === 'date_asc') return (a.bookingDate || '9999').localeCompare(b.bookingDate || '9999');
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [bookings, search, statusFilter, paymentFilter, dateFilter, sortBy]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    if (selectedId) {
      queryClient.invalidateQueries({ queryKey: ['booking-history', selectedId] });
    }
  };

  const handleStatusTransition = async (booking, nextStatus) => {
    if (!canWrite) return;
    setSavingAction(true);
    try {
      await transitionBookingStatus(booking.id, nextStatus, transitionNote);
      setTransitionNote('');
      invalidateAll();
      onToast(`Booking ${booking.refCode} moved to ${nextStatus}`);
    } catch (err) {
      onToast(err?.message || 'Status transition failed', true);
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!canWrite || !selectedBooking || !detailDraft) return;
    setSavingAction(true);
    try {
      await updateBookingDetails(selectedBooking.id, detailDraft, {
        paymentStatus: selectedBooking.paymentStatus,
        amount: selectedBooking.amount,
        notes: selectedBooking.notes,
      });
      invalidateAll();
      onToast(`Saved details for ${selectedBooking.refCode}`);
    } catch (err) {
      onToast(err?.message || 'Failed to update booking', true);
    } finally {
      setSavingAction(false);
    }
  };

  const handleArchiveToggle = async (booking) => {
    if (!canWrite) return;
    const archiving = !booking.archivedAt;
    if (archiving && !window.confirm(`Archive booking ${booking.refCode}? (Soft archive, never permanently deleted)`)) {
      return;
    }
    setSavingAction(true);
    try {
      await updateBookingDetails(booking.id, {
        archivedAt: archiving ? new Date().toISOString() : null,
      });
      invalidateAll();
      if (archiving && selectedId === booking.id) onSelectId(null);
      onToast(archiving ? `Archived ${booking.refCode}` : `Restored ${booking.refCode}`);
    } catch (err) {
      onToast(err?.message || 'Failed to archive booking', true);
    } finally {
      setSavingAction(false);
    }
  };

  const onCreateManual = async (values) => {
    try {
      const res = await createAdminBooking({
        ...values,
        source: values.serviceBooked,
      });
      manualForm.reset();
      setManualOpen(false);
      invalidateAll();
      onToast(`Created booking ${res.refCode}`);
    } catch (err) {
      onToast(err?.message || 'Could not create booking', true);
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-card">
        {/* Toolbar */}
        <div className="adm-toolbar">
          <div className="adm-search">
            <Search size={15} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking ID, customer, email, phone, or service..."
            />
          </div>

          <div className="adm-toolbar__filters">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="adm-select"
              aria-label="Filter by booking status"
            >
              <option value="All">Status: All</option>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="adm-select"
              aria-label="Filter by payment status"
            >
              <option value="All">Payment: All</option>
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="adm-select"
              aria-label="Filter by date"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="adm-select"
              aria-label="Sort bookings"
            >
              <option value="created_desc">Newest First</option>
              <option value="created_asc">Oldest First</option>
              <option value="date_asc">Booking Date</option>
              <option value="amount_desc">Highest Amount</option>
            </select>
          </div>

          <div className="adm-toolbar__actions">
            <button
              type="button"
              className={`adm-btn ${showArchived ? 'adm-btn--dark' : 'adm-btn--outline'}`}
              onClick={onToggleArchived}
            >
              <Archive size={14} />
              <span>{showArchived ? 'Viewing Archived' : 'Archived'}</span>
            </button>

            <button
              type="button"
              className="adm-btn adm-btn--outline"
              onClick={() => exportBookingsCsv(filtered)}
              disabled={filtered.length === 0}
            >
              <Download size={14} />
              <span>CSV</span>
            </button>

            {canWrite && (
              <button
                type="button"
                className="adm-btn adm-btn--gold"
                onClick={() => setManualOpen(true)}
              >
                <Plus size={14} />
                <span>New Booking</span>
              </button>
            )}
          </div>
        </div>

        {/* Full Bookings Table */}
        {filtered.length === 0 ? (
          <div className="adm-empty">
            <strong>No bookings found</strong>
            <p>Adjust your filters or wait for new submissions from the public website.</p>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Service / Event</th>
                  <th>Booking Date &amp; Time</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr
                    key={b.id}
                    className={selectedId === b.id ? 'is-selected' : ''}
                    onClick={() => onSelectId(b.id)}
                  >
                    <td>
                      <strong className="adm-mono-id">{b.refCode}</strong>
                      {b.archivedAt && <span className="adm-sub-cell">Archived</span>}
                    </td>
                    <td>
                      <strong>{b.fullName}</strong>
                      <span className="adm-sub-cell">{b.businessName || b.businessArea}</span>
                    </td>
                    <td>
                      <span>{b.mobile}</span>
                      <span className="adm-sub-cell">{b.email || '—'}</span>
                    </td>
                    <td>
                      <span className="adm-pill-neutral">{b.serviceBooked}</span>
                    </td>
                    <td>
                      <span>{b.bookingDate || 'TBD'}</span>
                      <span className="adm-sub-cell">{b.bookingTime || '—'}</span>
                    </td>
                    <td>{b.partySize}</td>
                    <td>
                      <strong>₹{Number(b.amount || 0).toLocaleString('en-IN')}</strong>
                    </td>
                    <td>
                      <span className={`adm-pay adm-pay--${b.paymentStatus.toLowerCase()}`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <span className={`adm-badge adm-badge--${b.status.toLowerCase()}`}>
                        {b.status}
                      </span>
                    </td>
                    <td>
                      <span className="adm-sub-cell">{formatDateTime(b.createdAt)}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="adm-row-actions">
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => onSelectId(b.id)}
                          title="View details"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="adm-icon-btn"
                          onClick={() => printBookingSlip(b)}
                          title="Print booking"
                        >
                          <Printer size={14} />
                        </button>
                        {canWrite && (
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() => handleArchiveToggle(b)}
                            title={b.archivedAt ? 'Restore booking' : 'Archive booking'}
                          >
                            {b.archivedAt ? <RotateCcw size={14} /> : <Archive size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-Over Booking Detail Drawer */}
      {selectedBooking && detailDraft && (
        <div
          className="adm-drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectId(null);
          }}
        >
          <aside className="adm-drawer" role="dialog" aria-label="Booking details">
            <div className="adm-drawer__head">
              <div>
                <span className="adm-mono-id">{selectedBooking.refCode}</span>
                <h3>{selectedBooking.fullName}</h3>
                <p>{selectedBooking.serviceBooked}</p>
              </div>
              <button type="button" className="adm-drawer__close" onClick={() => onSelectId(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="adm-drawer__body">
              {/* Quick Actions */}
              <div className="adm-quick-bar">
                <a href={`tel:${selectedBooking.mobile}`} className="adm-quick-btn">
                  <Phone size={14} /> Call
                </a>
                <a
                  href={`https://wa.me/${cleanWhatsApp(selectedBooking.mobile)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="adm-quick-btn adm-quick-btn--gold"
                >
                  <MessageSquare size={14} /> WhatsApp
                </a>
                <a href={`mailto:${selectedBooking.email}`} className="adm-quick-btn">
                  <Mail size={14} /> Email
                </a>
                <button
                  type="button"
                  className="adm-quick-btn"
                  onClick={() => printBookingSlip(selectedBooking)}
                >
                  <Printer size={14} /> Print
                </button>
              </div>

              {/* Validated Workflow Status Transitions */}
              <div className="adm-subcard">
                <div className="adm-subcard__head">
                  <span>Current Status</span>
                  <span className={`adm-badge adm-badge--${selectedBooking.status.toLowerCase()}`}>
                    {selectedBooking.status}
                  </span>
                </div>

                {canWrite && (
                  <>
                    <input
                      type="text"
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                      placeholder="Optional transition note (logged in audit history)"
                      className="adm-input"
                    />
                    <div className="adm-transition-row">
                      {(ALLOWED_BOOKING_TRANSITIONS[selectedBooking.status] || []).map((next) => (
                        <button
                          key={next}
                          type="button"
                          disabled={savingAction}
                          className={`adm-btn ${
                            next === 'Confirmed' || next === 'Completed'
                              ? 'adm-btn--gold'
                              : 'adm-btn--outline'
                          }`}
                          onClick={() => handleStatusTransition(selectedBooking, next)}
                        >
                          <CheckCircle2 size={14} />
                          <span>Mark {next}</span>
                        </button>
                      ))}
                      {(ALLOWED_BOOKING_TRANSITIONS[selectedBooking.status] || []).length === 0 && (
                        <span className="adm-muted-xs">Completed bookings are finalized.</span>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Editable Schedule, Payment & Notes */}
              <div className="adm-subcard">
                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">Booking Date</label>
                    <input
                      type="date"
                      disabled={!canWrite}
                      value={detailDraft.bookingDate}
                      onChange={(e) =>
                        setDetailDraft((p) => ({ ...p, bookingDate: e.target.value }))
                      }
                      className="adm-input"
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Booking Time</label>
                    <input
                      type="text"
                      disabled={!canWrite}
                      value={detailDraft.bookingTime}
                      placeholder="09:30 AM"
                      onChange={(e) =>
                        setDetailDraft((p) => ({ ...p, bookingTime: e.target.value }))
                      }
                      className="adm-input"
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Amount (INR)</label>
                    <input
                      type="number"
                      min="0"
                      disabled={!canWrite}
                      value={detailDraft.amount}
                      onChange={(e) => setDetailDraft((p) => ({ ...p, amount: e.target.value }))}
                      className="adm-input"
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Payment Status</label>
                    <select
                      disabled={!canWrite}
                      value={detailDraft.paymentStatus}
                      onChange={(e) =>
                        setDetailDraft((p) => ({ ...p, paymentStatus: e.target.value }))
                      }
                      className="adm-input"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Internal Admin Notes</label>
                  <textarea
                    rows="3"
                    disabled={!canWrite}
                    value={detailDraft.notes}
                    onChange={(e) => setDetailDraft((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Call notes, seat number, follow-up plan..."
                    className="adm-input adm-textarea"
                  />
                </div>

                {canWrite && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--dark adm-btn--full"
                    disabled={savingAction}
                    onClick={handleSaveDetails}
                  >
                    {savingAction ? 'Saving...' : 'Save Booking Details'}
                  </button>
                )}
              </div>

              {/* Customer Snapshot */}
              <dl className="adm-dl">
                <div>
                  <dt>Business</dt>
                  <dd>{selectedBooking.businessName || '—'}</dd>
                </div>
                <div>
                  <dt>Industry &amp; Area</dt>
                  <dd>
                    {selectedBooking.businessType} · {selectedBooking.businessArea}
                  </dd>
                </div>
                <div>
                  <dt>Monthly Turnover</dt>
                  <dd>{selectedBooking.monthlyTurnover}</dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>{formatDateTime(selectedBooking.createdAt)}</dd>
                </div>
              </dl>

              {/* Status Activity History */}
              <div className="adm-subcard">
                <span className="adm-label">Status Activity History</span>
                {statusHistory.length === 0 ? (
                  <p className="adm-muted-xs">No transitions recorded yet.</p>
                ) : (
                  <ul className="adm-timeline">
                    {statusHistory.map((h) => (
                      <li key={h.id}>
                        <strong>
                          {h.previous_status ? `${h.previous_status} → ` : ''}
                          {h.new_status}
                        </strong>
                        <span>
                          {h.changed_by_email} · {formatDateTime(h.created_at)}
                        </span>
                        {h.note && <p>{h.note}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Manual Booking Modal (React Hook Form + Zod) */}
      {manualOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setManualOpen(false);
          }}
        >
          <div className="modal-card modal-card--wide">
            <div className="modal-card__gold-bar">
              <h2 className="modal-card__gold-title">CREATE BOOKING RECORD</h2>
              <button
                type="button"
                className="modal-card__close"
                onClick={() => setManualOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-card__body modal-card__body--scroll">
              <form
                className="adm-stack-sm"
                onSubmit={manualForm.handleSubmit(onCreateManual)}
                noValidate
              >
                <div className="adm-field-grid">
                  <div className="adm-field">
                    <label className="adm-label">Full Name *</label>
                    <input className="adm-input" {...manualForm.register('fullName')} />
                    {manualForm.formState.errors.fullName && (
                      <span className="adm-err">
                        {manualForm.formState.errors.fullName.message}
                      </span>
                    )}
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Phone Number *</label>
                    <input className="adm-input" {...manualForm.register('mobile')} />
                    {manualForm.formState.errors.mobile && (
                      <span className="adm-err">{manualForm.formState.errors.mobile.message}</span>
                    )}
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Email</label>
                    <input type="email" className="adm-input" {...manualForm.register('email')} />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Business Name</label>
                    <input className="adm-input" {...manualForm.register('businessName')} />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Service / Event *</label>
                    <input className="adm-input" {...manualForm.register('serviceBooked')} />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Booking Date</label>
                    <input
                      type="date"
                      className="adm-input"
                      {...manualForm.register('bookingDate')}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Booking Time</label>
                    <input className="adm-input" {...manualForm.register('bookingTime')} />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Seats / Qty</label>
                    <input
                      type="number"
                      min="1"
                      className="adm-input"
                      {...manualForm.register('partySize')}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Amount (INR)</label>
                    <input
                      type="number"
                      min="0"
                      className="adm-input"
                      {...manualForm.register('amount')}
                    />
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Payment Status</label>
                    <select className="adm-input" {...manualForm.register('paymentStatus')}>
                      {PAYMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Booking Status</label>
                    <select className="adm-input" {...manualForm.register('status')}>
                      {BOOKING_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Business Area</label>
                    <select className="adm-input" {...manualForm.register('businessArea')}>
                      {siteContent.enquiryForm.businessAreas.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="adm-field">
                  <label className="adm-label">Internal Notes</label>
                  <textarea
                    rows="2"
                    className="adm-input adm-textarea"
                    {...manualForm.register('notes')}
                  />
                </div>

                <button
                  type="submit"
                  className="adm-btn adm-btn--gold adm-btn--full"
                  disabled={manualForm.formState.isSubmitting}
                >
                  {manualForm.formState.isSubmitting ? 'Saving...' : 'Create Booking in Supabase'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
