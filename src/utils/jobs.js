// Shared job board labels used by the public pages and the portals.

export const JOB_CATEGORIES = [
  'Software Development',
  'Mobile & Game',
  'Data & AI',
  'Design & UX',
  'QA & Testing',
  'DevOps & Cloud',
  'Product & Project',
  'Marketing & Sales',
  'Support & Operations',
  'Other'
];

export const JOB_TYPE_OPTIONS = [
  ['full_time', 'Full-time'],
  ['part_time', 'Part-time'],
  ['contract', 'Contract'],
  ['internship', 'Internship']
];

export const WORK_MODE_OPTIONS = [
  ['on_site', 'On-site'],
  ['hybrid', 'Hybrid'],
  ['remote', 'Remote']
];

export const EXPERIENCE_OPTIONS = [
  ['entry', 'Entry level'],
  ['mid', 'Mid level'],
  ['senior', 'Senior'],
  ['lead', 'Lead / Principal']
];

export const APPLICATION_STATUS_OPTIONS = [
  ['applied', 'Applied'],
  ['in_review', 'In review'],
  ['shortlisted', 'Shortlisted'],
  ['not_selected', 'Not selected'],
  ['hired', 'Hired']
];

export const JOB_STATUS_LABELS = {
  draft: 'Draft',
  pending_review: 'Pending review',
  changes_requested: 'Changes requested',
  live: 'Live',
  rejected: 'Rejected',
  closed: 'Closed',
  expired: 'Expired',
  paused: 'Paused'
};

const toMap = (options) => Object.fromEntries(options.map(([value, label]) => [value, label]));

const JOB_TYPE_MAP = toMap(JOB_TYPE_OPTIONS);
const WORK_MODE_MAP = toMap(WORK_MODE_OPTIONS);
const EXPERIENCE_MAP = toMap(EXPERIENCE_OPTIONS);
const APPLICATION_STATUS_MAP = toMap(APPLICATION_STATUS_OPTIONS);

export const jobTypeLabel = (value) => JOB_TYPE_MAP[value] || value || '—';
export const workModeLabel = (value) => WORK_MODE_MAP[value] || value || '—';
export const experienceLabel = (value) => EXPERIENCE_MAP[value] || value || '—';
export const applicationStatusLabel = (value) => APPLICATION_STATUS_MAP[value] || value || '—';

export function salaryLabel(min, max) {
  const fmt = (n) => `Rs ${Number(n).toLocaleString('en-PK')}`;
  if (min != null && max != null) return `${fmt(min)} - ${fmt(max)} a month`;
  if (min != null) return `From ${fmt(min)} a month`;
  if (max != null) return `Up to ${fmt(max)} a month`;
  return '';
}

export function postedAgo(date) {
  const value = date ? new Date(date) : null;
  if (!value || Number.isNaN(value.getTime())) return '';
  const days = Math.floor((Date.now() - value.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Posted today';
  if (days === 1) return 'Posted 1 day ago';
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted on ${value.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export const APPLICATION_STATUS_CLS = {
  applied: 'bg-lavender-100 text-lavender-700 border-lavender-200',
  in_review: 'bg-amber-50 text-amber-800 border-amber-200',
  shortlisted: 'bg-sage-50 text-sage-800 border-sage-200',
  not_selected: 'bg-rose-50 text-rose-700 border-rose-200',
  hired: 'bg-ink-900 text-sand-50 border-ink-900'
};

export const JOB_STATUS_CLS = {
  live: 'bg-sage-50 text-sage-800 border-sage-200',
  pending_review: 'bg-amber-50 text-amber-800 border-amber-200',
  changes_requested: 'bg-rust-50 text-rust-800 border-rust-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  closed: 'bg-cream-100 text-lavender-700 border-cream-200',
  expired: 'bg-cream-100 text-lavender-700 border-cream-200',
  paused: 'bg-cream-100 text-lavender-700 border-cream-200',
  draft: 'bg-cream-100 text-lavender-700 border-cream-200'
};
