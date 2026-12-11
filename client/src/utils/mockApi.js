import {
  SERVICE_CATEGORIES,
  PRODUCT_CATEGORIES,
  TECHNOLOGIES,
  INDUSTRIES,
  LOCATIONS,
  INITIAL_COMPANIES,
  INITIAL_PRODUCTS,
  INITIAL_USERS,
  INITIAL_INQUIRIES,
  INITIAL_REPORTS,
  INITIAL_CONTENT_PAGES,
  INITIAL_AUDIT_LOGS,
} from '../data/mockData';

const clone = (v) => JSON.parse(JSON.stringify(v));

const state = {
  companies: clone(INITIAL_COMPANIES),
  products: clone(INITIAL_PRODUCTS),
  users: clone(INITIAL_USERS),
  inquiries: clone(INITIAL_INQUIRIES),
  reports: clone(INITIAL_REPORTS),
  pages: clone(INITIAL_CONTENT_PAGES),
  serviceCategories: clone(SERVICE_CATEGORIES),
  productCategories: clone(PRODUCT_CATEGORIES),
  auditLogs: clone(INITIAL_AUDIT_LOGS),
  verifications: [],
};

function getCurrentUser() {
  const token = localStorage.getItem('gsha_token');
  if (!token || !token.startsWith('demo-token:')) return null;
  const userId = token.replace('demo-token:', '');
  return state.users.find((u) => u._id === userId) || null;
}

function parseBody(body) {
  if (!body) return {};
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return body;
}

function attachProducts(company) {
  return {
    ...company,
    products: state.products.filter((p) => p.companyId === company._id),
  };
}

function requireRole(user, roles) {
  if (!user) throw new Error('Authentication required');
  if (!roles.includes(user.role)) throw new Error('Forbidden: insufficient role permissions');
}

export async function mockApiFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const [rawPath, queryStr = ''] = path.split('?');
  const params = new URLSearchParams(queryStr);
  const body = parseBody(options.body);
  const user = getCurrentUser();

  // Taxonomy
  if (rawPath === '/taxonomy' && method === 'GET') {
    const serviceCategories = state.serviceCategories.filter((c) => !c.isRetired);
    const productCategories = state.productCategories.filter((c) => !c.isRetired);
    return {
      categories: [...serviceCategories, ...productCategories],
      serviceCategories,
      productCategories,
      industries: INDUSTRIES,
      technologies: TECHNOLOGIES,
      locations: LOCATIONS,
    };
  }

  // Companies list
  if (rawPath === '/companies' && method === 'GET') {
    let list = state.companies.filter((c) => c.listingStatus === 'approved').map(attachProducts);

    const q = (params.get('q') || '').trim().toLowerCase();
    const service = params.get('service') || '';
    const productCategory = params.get('productCategory') || '';
    const industry = params.get('industry') || '';
    const location = params.get('location') || '';
    const technology = params.get('technology') || '';
    const teamSize = params.get('teamSize') || '';
    const verificationLevel = params.get('verificationLevel') || '';
    const sort = params.get('sort') || 'alphabetical';
    const limit = Number(params.get('limit') || 0);

    if (q) {
      list = list.filter((c) =>
        [c.name, c.tagline, c.description, ...(c.technologies || []), ...(c.services || []).map((s) => s.name), ...(c.products || []).map((p) => p.name)]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }
    if (service) {
      list = list.filter((c) => (c.services || []).some((s) => s.slug === service));
    }
    if (productCategory) {
      list = list.filter((c) => (c.products || []).some((p) => p.categoryName === productCategory || p.categoryId === productCategory));
    }
    if (industry) {
      list = list.filter((c) => (c.industries || []).includes(industry));
    }
    if (location) {
      list = list.filter((c) => (c.locations || []).some((l) => l.area === location));
    }
    if (technology) {
      list = list.filter((c) => (c.technologies || []).includes(technology));
    }
    if (teamSize) {
      list = list.filter((c) => c.teamSizeBand === teamSize);
    }
    if (verificationLevel) {
      list = list.filter((c) => c.verificationLevel === verificationLevel);
    }

    if (sort === 'z-a') {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (sort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'random') {
      const seed = Number(params.get('seed') || 1);
      list.sort((a, b) => ((a.name.charCodeAt(0) * seed) % 17) - ((b.name.charCodeAt(0) * seed) % 17));
    } else {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    const total = list.length;
    if (limit > 0) list = list.slice(0, limit);

    return {
      companies: list,
      total,
      orderingNotice: 'Neutral Ordering — listings ordered alphabetically or by neutral rotation. Zero paid placement, ratings, or rankings.',
    };
  }

  // Own company profile (Company Dashboard)
  if (rawPath === '/companies/me/profile' && method === 'GET') {
    if (!user?.companyId) throw new Error('No company associated with this account');
    const comp = state.companies.find((c) => c._id === user.companyId);
    if (!comp) throw new Error('Company not found');
    return { company: comp, products: state.products.filter((p) => p.companyId === comp._id) };
  }

  if (rawPath === '/companies/me/profile' && method === 'PUT') {
    if (!user?.companyId) throw new Error('Unauthorized');
    const idx = state.companies.findIndex((c) => c._id === user.companyId);
    if (idx === -1) throw new Error('Company not found');
    state.companies[idx] = { ...state.companies[idx], ...body };
    return { company: state.companies[idx], message: 'Profile updated (demo mode).' };
  }

  if (rawPath === '/companies/me/products' && method === 'POST') {
    const prod = {
      _id: `prod-${Date.now()}`,
      companyId: user?.companyId,
      slug: (body.name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      ...body,
    };
    state.products.push(prod);
    return { product: prod, message: 'Product added.' };
  }

  if (rawPath.startsWith('/companies/me/products/') && method === 'DELETE') {
    const id = rawPath.split('/').pop();
    state.products = state.products.filter((p) => p._id !== id);
    return { message: 'Product removed.' };
  }

  // Single company by slug
  if (rawPath.startsWith('/companies/') && method === 'GET') {
    const slug = rawPath.replace('/companies/', '');
    const company = state.companies.find((c) => c.slug === slug);
    if (!company) throw new Error('Company not found');
    return {
      company,
      products: state.products.filter((p) => p.companyId === company._id),
    };
  }

  // Content pages
  if (rawPath === '/content' && method === 'GET') {
    return { pages: state.pages };
  }
  if (rawPath.startsWith('/content/') && method === 'GET') {
    const slug = rawPath.replace('/content/', '');
    const page = state.pages.find((p) => p.slug === slug);
    if (!page) throw new Error('Page not found');
    return { page };
  }
  if (rawPath.startsWith('/content/') && method === 'PUT') {
    requireRole(user, ['super_admin', 'content_editor']);
    const slug = rawPath.replace('/content/', '');
    const idx = state.pages.findIndex((p) => p.slug === slug);
    if (idx === -1) throw new Error('Page not found');
    state.pages[idx] = { ...state.pages[idx], ...body, version: (state.pages[idx].version || 1) + 1 };
    return { page: state.pages[idx] };
  }

  // Captcha & Inquiries
  if (rawPath === '/inquiries/captcha' && method === 'GET') {
    return { token: 'demo-captcha', question: 'What is 4 + 3?' };
  }
  if (rawPath === '/inquiries' && method === 'POST') {
    const inq = {
      _id: `inq-${Date.now()}`,
      ...body,
      status: 'new',
      notes: [],
      createdAt: new Date().toISOString(),
    };
    state.inquiries.unshift(inq);
    return { inquiry: inq, message: 'Inquiry sent successfully.' };
  }
  if (rawPath === '/inquiries/me' && method === 'GET') {
    return { inquiries: state.inquiries.filter((i) => i.companyId === user?.companyId) };
  }
  if (rawPath.startsWith('/inquiries/me/') && method === 'PATCH') {
    const id = rawPath.split('/').pop();
    const inq = state.inquiries.find((i) => i._id === id);
    if (inq) {
      if (body.status) inq.status = body.status;
      if (body.noteText) inq.notes.push({ text: body.noteText, authorName: user?.name || 'Staff', createdAt: new Date().toISOString() });
    }
    return { inquiry: inq };
  }

  // Reports
  if (rawPath === '/reports' && method === 'POST') {
    const comp = state.companies.find((c) => c._id === body.companyId);
    const rep = { _id: `rep-${Date.now()}`, ...body, companyName: comp?.name || 'Company', status: 'open', createdAt: new Date().toISOString() };
    state.reports.unshift(rep);
    return { message: 'Report submitted for GSHA moderator review.' };
  }
  if (rawPath === '/reports/my-company' && method === 'GET') {
    return { reports: state.reports.filter((r) => r.companyId === user?.companyId) };
  }

  // Verification
  if (rawPath === '/verification/me' && method === 'GET') {
    const records = state.verifications.filter((v) => v.companyId === user?.companyId);
    return { records, verifications: records };
  }
  if (rawPath === '/verification/submit' && method === 'POST') {
    return { message: 'Verification request submitted (demo mode).' };
  }

  // Auth
  if (rawPath === '/auth/me' && method === 'GET') {
    if (!user) throw new Error('Not authenticated');
    return { user };
  }
  if (rawPath === '/auth/login' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const found = state.users.find((u) => u.email.toLowerCase() === email);
    if (!found) throw new Error('Invalid email or password');
    return { token: `demo-token:${found._id}`, user: found };
  }
  if (rawPath === '/auth/register-buyer' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const newUser = {
      _id: `user-${Date.now()}`,
      name: body.name || 'Buyer',
      email,
      role: 'buyer',
      affiliatedCompanyIds: [],
      shortlist: [],
      emailVerified: true,
    };
    state.users.push(newUser);
    return { message: 'Account created! You can now sign in.', token: `demo-token:${newUser._id}`, user: newUser };
  }
  if (rawPath === '/auth/register-company' && method === 'POST') {
    const compId = `comp-${Date.now()}`;
    const slug = (body.companyName || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const comp = {
      _id: compId,
      name: body.companyName || 'New Company',
      slug,
      logoUrl: '',
      tagline: body.tagline || 'Gujranwala software house',
      description: body.description || 'Newly registered software house in Gujranwala.',
      foundingYear: Number(body.foundingYear) || 2026,
      teamSizeBand: body.teamSizeBand || '1-10',
      city: 'Gujranwala',
      locations: [{ area: body.area || 'Satellite Town', address: body.address || 'Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: body.website || '',
      email: body.email || '',
      phone: body.phone || '',
      whatsapp: body.whatsapp || '',
      languages: ['English', 'Urdu'],
      services: [],
      industries: [],
      clientTypes: ['SME'],
      technologies: [],
      listingStatus: 'pending_review',
      verificationLevel: 'email_verified',
      membershipStatus: 'non_member',
      createdAt: new Date().toISOString(),
    };
    state.companies.push(comp);
    const newUser = {
      _id: `user-${Date.now()}`,
      name: body.contactName || body.companyName || 'Company Owner',
      email: (body.email || '').trim().toLowerCase(),
      role: 'company_user',
      companyId: compId,
      affiliatedCompanyIds: [compId],
      shortlist: [],
      emailVerified: true,
    };
    state.users.push(newUser);
    return { message: 'Company registered and queued for GSHA review.', token: `demo-token:${newUser._id}`, user: newUser };
  }
  if (rawPath.startsWith('/auth/shortlist/') && method === 'POST') {
    if (!user) throw new Error('Sign in required');
    const compId = rawPath.split('/').pop();
    const exists = user.shortlist.includes(compId);
    user.shortlist = exists ? user.shortlist.filter((id) => id !== compId) : [...user.shortlist, compId];
    return { shortlist: user.shortlist };
  }
  if (rawPath === '/auth/verify-otp' || rawPath === '/auth/resend-otp' || rawPath === '/auth/verify-email') {
    return { message: 'Verified in demo mode.' };
  }
  if (rawPath === '/auth/notifications' || rawPath === '/auth/request-deletion') {
    return { message: 'Preferences updated.' };
  }

  // Admin endpoints
  if (rawPath === '/admin/moderation-queue' && method === 'GET') {
    requireRole(user, ['super_admin', 'moderator', 'governance_committee']);
    const reports = state.reports.map((r) => {
      const comp = state.companies.find((c) => c._id === r.companyId);
      return {
        ...r,
        companyId: comp ? { _id: comp._id, name: comp.name } : { _id: r.companyId, name: r.companyName || 'Company' },
      };
    });
    return {
      pendingListings: state.companies.filter((c) => c.listingStatus === 'pending_review'),
      pendingEdits: [],
      pendingVerifications: state.verifications,
      reports,
    };
  }
  if (rawPath.startsWith('/admin/listings/') && rawPath.endsWith('/decide') && method === 'POST') {
    requireRole(user, ['super_admin', 'moderator', 'governance_committee']);
    const id = rawPath.split('/')[3];
    if (user.affiliatedCompanyIds?.includes(id) || user.companyId === id) {
      throw new Error('Conflict of Interest (PL-ADM-04): Cannot moderate your own affiliated company');
    }
    const comp = state.companies.find((c) => c._id === id);
    if (comp) {
      if (body.decision === 'approve') comp.listingStatus = 'approved';
      else if (body.decision === 'reject') comp.listingStatus = 'rejected';
      else if (body.decision === 'more_info') comp.listingStatus = 'more_info_requested';
    }
    return { message: 'Decision recorded.' };
  }
  if (rawPath.startsWith('/admin/reports/') && method === 'POST') {
    requireRole(user, ['super_admin', 'moderator', 'governance_committee']);
    const id = rawPath.split('/')[3];
    state.reports = state.reports.filter((r) => r._id !== id);
    return { message: 'Report updated.' };
  }
  if (rawPath.startsWith('/admin/memberships/') && method === 'PATCH') {
    requireRole(user, ['super_admin', 'membership_officer']);
    const id = rawPath.split('/')[3];
    const comp = state.companies.find((c) => c._id === id);
    if (comp) {
      if (body.membershipStatus) comp.membershipStatus = body.membershipStatus;
      if (body.membershipFeeStatus) comp.membershipFeeStatus = body.membershipFeeStatus;
    }
    return { company: comp };
  }
  if (rawPath === '/admin/memberships' && method === 'GET') {
    requireRole(user, ['super_admin', 'membership_officer']);
    return { companies: state.companies };
  }
  if (rawPath === '/admin/analytics' && method === 'GET') {
    requireRole(user, ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor']);
    const verCounts = {};
    const sizeCounts = {};
    for (const c of state.companies) {
      verCounts[c.verificationLevel] = (verCounts[c.verificationLevel] || 0) + 1;
      sizeCounts[c.teamSizeBand] = (sizeCounts[c.teamSizeBand] || 0) + 1;
    }
    return {
      summary: {
        totalCompanies: state.companies.length,
        approvedCompanies: state.companies.filter((c) => c.listingStatus === 'approved').length,
        totalInquiries: state.inquiries.length,
        totalProducts: state.products.length,
      },
      verificationBreakdown: Object.entries(verCounts).map(([_id, count]) => ({ _id, count })),
      teamSizeBreakdown: Object.entries(sizeCounts).map(([_id, count]) => ({ _id, count })),
    };
  }
  if (rawPath === '/admin/audit-logs' && method === 'GET') {
    requireRole(user, ['super_admin', 'moderator', 'governance_committee', 'auditor']);
    return { logs: state.auditLogs };
  }
  if (rawPath === '/admin/users' && method === 'GET') {
    requireRole(user, ['super_admin']);
    return { users: state.users };
  }

  return { message: 'OK (demo mode)' };
}
