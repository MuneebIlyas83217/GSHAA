import React from 'react';
import { Link } from 'react-router-dom';

const CONFIG = {
  association_member: {
    label: 'Business Verified',
    classes: 'text-purple-800 bg-purple-50 border-purple-200',
    dot: 'bg-purple-700',
  },
  business_verified: {
    label: 'Business Verified',
    classes: 'text-purple-800 bg-purple-50 border-purple-200',
    dot: 'bg-purple-700',
  },
  email_verified: {
    label: 'Email Verified',
    classes: 'text-lavender-700 bg-cream-100 border-cream-200',
    dot: 'bg-lavender-500',
  },
  unverified: {
    label: 'Unverified',
    classes: 'text-lavender-600 bg-cream-50 border-cream-200',
    dot: 'bg-cream-300',
  },
};

export default function VerificationBadge({ level = 'unverified', linkable = true }) {
  const item = CONFIG[level] || CONFIG.unverified;

  const badge = (
    <span
      className={`inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${item.classes}`}
      title="Click to view GSHA verification criteria"
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.dot}`} />
      {item.label}
    </span>
  );

  if (!linkable) return badge;
  return (
    <Link to="/page/verification-levels" className="inline-flex hover:opacity-80 transition-opacity duration-150">
      {badge}
    </Link>
  );
}
