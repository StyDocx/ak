/**
 * Role-Based Access Control (RBAC) Matrix & Booking Workflow Transitions
 * Server-side enforcement lives in Supabase RLS & SECURITY DEFINER RPCs;
 * this module mirrors those rules for clean UI capability gating.
 */

export const ADMIN_ROLES = [
  {
    code: 'super_admin',
    label: 'Super Admin',
    description: 'Full access to everything including roles, audit logs, and system settings.',
  },
  {
    code: 'admin',
    label: 'Admin',
    description: 'Manage bookings, customers, banners, media, and website content.',
  },
  {
    code: 'editor',
    label: 'Editor',
    description: 'Manage website content, images, banners, and pages.',
  },
  {
    code: 'viewer',
    label: 'Viewer',
    description: 'Read-only dashboard and analytics access.',
  },
];

export const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Rejected',
];

export const PAYMENT_STATUSES = [
  'Unpaid',
  'Pending',
  'Paid',
  'Refunded',
  'Failed',
];

export const CUSTOMER_STATUSES = ['Active', 'VIP', 'Inactive', 'Archived'];

export const ALLOWED_BOOKING_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled', 'Rejected'],
  Confirmed: ['Completed', 'Cancelled', 'Pending'],
  Completed: [],
  Cancelled: ['Pending', 'Confirmed'],
  Rejected: ['Pending', 'Confirmed'],
};

export function getRoleLabel(role) {
  return ADMIN_ROLES.find((r) => r.code === role)?.label || 'Admin';
}

export function canPerform(role, permission) {
  if (!role) return false;
  const matrix = {
    'bookings.read': ['super_admin', 'admin', 'viewer'],
    'bookings.write': ['super_admin', 'admin'],
    'customers.read': ['super_admin', 'admin', 'viewer'],
    'customers.write': ['super_admin', 'admin'],
    'customers.export': ['super_admin', 'admin'],
    'cms.read': ['super_admin', 'admin', 'editor', 'viewer'],
    'cms.write': ['super_admin', 'admin', 'editor'],
    'banners.write': ['super_admin', 'admin', 'editor'],
    'pages.write': ['super_admin', 'admin', 'editor'],
    'media.write': ['super_admin', 'admin', 'editor'],
    'analytics.read': ['super_admin', 'admin', 'editor', 'viewer'],
    'notifications.read': ['super_admin', 'admin', 'editor', 'viewer'],
    'audit.read': ['super_admin', 'admin', 'viewer'],
    'settings.write': ['super_admin', 'admin'],
    'roles.manage': ['super_admin'],
  };
  return (matrix[permission] || []).includes(role);
}

export function isValidTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) return false;
  return (ALLOWED_BOOKING_TRANSITIONS[fromStatus] || []).includes(toStatus);
}
