export const ASSET_STATUSES = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'UNDER_MAINTENANCE', label: 'Under Maintenance' },
  { value: 'EXPIRED', label: 'Expired' },
];

export function StatusBadge({ status }) {
  const safe = String(status || 'UNKNOWN');
  const slug = safe.toLowerCase().replace(/_/g, '-');
  const label = safe.replace(/_/g, ' ');
  return (
    <span className={`status-pill status-pill--${slug}`}>
      <span className="status-pill__dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const safe = String(role || 'EMPLOYEE');
  const slug = safe.toLowerCase();
  const label = safe.replace(/_/g, ' ');
  return <span className={`role-pill role-pill--${slug}`}>{label}</span>;
}

export function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
