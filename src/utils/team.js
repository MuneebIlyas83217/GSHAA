/** Helpers for company team members (shared by the profile and detail pages). */

export function fullName(member) {
  return `${member?.firstName || ''} ${member?.lastName || ''}`.trim() || 'Team Member';
}

/** Stable URL slug for a team member, e.g. "Ayesha Khan" -> "ayesha-khan". */
export function memberSlug(member) {
  const base = fullName(member)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'team-member';
}
