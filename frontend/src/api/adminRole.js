// Role of the logged-in admin: 'super' (main admin, everything) or 'staff' (view only).
export function getAdminRole() {
  return localStorage.getItem('admin_role') || 'super';
}

export function isSuperAdmin() {
  return getAdminRole() === 'super';
}

export function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('admin_token')}` };
}
