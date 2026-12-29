import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { markAllNotificationsRead, markNotificationRead } from '../api';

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

const TYPE_LABELS = {
  new_booking: 'New Booking',
  booking_status: 'Booking Status',
  booking_cancelled: 'Cancellation',
  new_customer: 'New Customer',
  cms_update: 'Website Update',
  system_error: 'System Alert',
};

export default function NotificationsView({
  notifications,
  onNavigateEntity,
  onToast,
}) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);

  const unreadCount = useMemo(
    () => (notifications || []).filter((n) => !n.is_read).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    if (filter === 'unread') return (notifications || []).filter((n) => !n.is_read);
    return notifications || [];
  }, [notifications, filter]);

  const handleMarkRead = async (item) => {
    if (!item.is_read) {
      await markNotificationRead(item.id);
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    }
    if (item.entity_type) {
      onNavigateEntity?.(item.entity_type, item.entity_id);
    }
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      onToast('All notifications marked as read.');
    } catch (err) {
      onToast(err?.message || 'Could not update notifications', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-card">
      <div className="adm-toolbar">
        <div>
          <h2 className="adm-card__title">Admin Notifications</h2>
          <p className="adm-card__sub">
            {unreadCount > 0
              ? `${unreadCount} unread operational alerts`
              : 'All caught up — no unread notifications'}
          </p>
        </div>

        <div className="adm-toolbar__filters">
          <div className="adm-segmented">
            <button
              type="button"
              className={filter === 'all' ? 'is-active' : ''}
              onClick={() => setFilter('all')}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              className={filter === 'unread' ? 'is-active' : ''}
              onClick={() => setFilter('unread')}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              className="adm-btn adm-btn--outline"
              disabled={busy}
              onClick={handleMarkAll}
            >
              <CheckCheck size={14} />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="adm-empty-compact">
          <Bell size={20} style={{ marginBottom: 6, opacity: 0.55 }} />
          <div>No notifications match the selected filter.</div>
        </div>
      ) : (
        <div className="adm-notif-list">
          {filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`adm-notif-item ${!n.is_read ? 'is-unread' : ''}`}
              onClick={() => handleMarkRead(n)}
            >
              <div className="adm-notif-item__dot">
                {!n.is_read ? (
                  <Circle size={9} fill="#C5A15B" stroke="#C5A15B" />
                ) : (
                  <Circle size={9} stroke="currentColor" opacity={0.25} />
                )}
              </div>
              <div className="adm-notif-item__body">
                <div className="adm-notif-item__top">
                  <strong>{n.title}</strong>
                  <span className="adm-pill-subtle">
                    {TYPE_LABELS[n.type] || n.type || 'Activity'}
                  </span>
                </div>
                <p>{n.message}</p>
                <span className="adm-muted-xs">{formatDateTime(n.created_at)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
