import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Search, SlidersHorizontal, Info, RefreshCw, ChevronDown,
  LayoutGrid, List, BadgeCheck, MapPin, Users, Calendar, ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import CompanyCard from '../components/CompanyCard';
import VerificationBadge from '../components/VerificationBadge';
import WhatsAppIcon from '../components/WhatsAppIcon';

const SERVICE_LABELS = {
  'web-development': 'Web Development',
  'mobile-app-development': 'Mobile App Development',
  'qa-software-testing': 'QA & Software Testing',
  'ai-machine-learning': 'AI & Machine Learning',
  'ecommerce-shopify': 'E-Commerce & Shopify',
  'custom-erp-saas': 'Custom ERP & SaaS',
  'cloud-devops': 'Cloud & DevOps',
  'ui-ux-design': 'UI/UX Design',
  'seo-digital-marketing': 'SEO & Digital Marketing',
};

const TEAM_SIZE_CHIPS = ['1-10', '11-50', '51-200', '201-500', '500+'];
const BUSINESS_SINCE_OPTIONS = [2015, 2018, 2020, 2022];

function formatServiceTitle(slug) {
  if (!slug) return '';
  if (SERVICE_LABELS[slug]) return SERVICE_LABELS[slug];
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function CompanyListRow({ company }) {
  const [imgErr, setImgErr] = useState(false);
  const primaryArea = company.locations?.[0]?.area || '';
  const locationLabel = [primaryArea, company.city || 'Gujranwala'].filter(Boolean).join(', ');

  return (
    <div className="bg-white border border-cream-200 rounded-2xl p-4 sm:p-5 hover:border-lavender-400 hover:shadow-card transition-colors duration-150 flex flex-col sm:flex-row sm:items-center gap-4">
      <Link
        to={`/company/${company.slug}`}
        className={`w-14 h-14 ${company.logoUrl && !imgErr ? 'rounded-full' : 'rounded-xl'} bg-purple-900 text-cream-50 font-semibold text-base flex items-center justify-center shrink-0 overflow-hidden`}
      >
        {company.logoUrl && !imgErr ? (
          <img src={company.logoUrl} alt={company.name} onError={() => setImgErr(true)} className="w-full h-full object-cover rounded-full" />
        ) : (
          company.name.slice(0, 2).toUpperCase()
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Link to={`/company/${company.slug}`} className="font-semibold text-purple-950 text-base hover:text-purple-700 transition-colors truncate">
            {company.name}
          </Link>
          <VerificationBadge level={company.verificationLevel} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-lavender-700 mb-1.5">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {locationLabel}
          </span>
          {company.teamSizeBand && (
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {company.teamSizeBand}
            </span>
          )}
          {company.foundingYear && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> Since {company.foundingYear}
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-lavender-800/85 line-clamp-1 mb-2">{company.tagline || company.description}</p>
        {company.services?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {company.services.slice(0, 4).map((srv, idx) => (
              <span key={idx} className="bg-cream-50 border border-cream-200 text-purple-900 text-[11px] px-2 py-0.5 rounded-md font-medium">
                {srv.name}
              </span>
            ))}
            {company.services.length > 4 && (
              <span className="text-[11px] text-lavender-600 px-1 py-0.5">+{company.services.length - 4} more</span>
            )}
          </div>
        )}
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-cream-100">
        {company.whatsapp ? (
          <a
            href={`https://wa.me/${company.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-900 hover:text-rust-700 transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4 text-ink-900" />
            <span>WhatsApp</span>
          </a>
        ) : <span />}
        <Link
          to={`/company/${company.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-800 hover:text-purple-700 transition-colors whitespace-nowrap"
        >
          View Profile <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}

export default function DirectoryPage() {
  const { serviceSlug, productSlug, citySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialService = serviceSlug || searchParams.get('service') || '';
  const [q, setQ]                                 = useState(searchParams.get('q') || '');
  const [service, setService]                     = useState(initialService);
  const [selectedServices, setSelectedServices]   = useState(() => (initialService ? [initialService] : []));
  const [productCategory, setProductCategory]     = useState(productSlug || searchParams.get('productCategory') || '');
  const [industry, setIndustry]                   = useState(searchParams.get('industry') || '');
  const [location, setLocation]                   = useState(citySlug && citySlug !== 'gujranwala' ? citySlug : searchParams.get('location') || '');
  const [technology, setTechnology]               = useState(searchParams.get('technology') || '');
  const [teamSize, setTeamSize]                   = useState(searchParams.get('teamSize') || '');
  const [verificationLevel, setVerificationLevel] = useState(searchParams.get('verificationLevel') || '');
  const [verifiedOnly, setVerifiedOnly]           = useState(searchParams.get('verifiedOnly') === '1');
  const [foundedMin, setFoundedMin]               = useState(searchParams.get('foundedMin') ? Number(searchParams.get('foundedMin')) : null);
  const [sort, setSort]                           = useState(searchParams.get('sort') || 'alphabetical');
  const [viewMode, setViewMode]                   = useState('grid');
  const [showAllServices, setShowAllServices]     = useState(false);
  const [openSections, setOpenSections]           = useState({
    service: true,
    teamSize: false,
    location: false,
    founded: false,
    more: false,
  });
  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const [page, setPage]                           = useState(1);
  const PAGE_SIZE = 12;
  const [rotSeed, setRotSeed]                     = useState(() => Math.floor(Math.random() * 100) + 1);

  const [taxonomy, setTaxonomy] = useState({ serviceCategories: [], productCategories: [], industries: [], technologies: [], locations: [] });
  const [allCompanies, setAllCompanies] = useState([]);
  const [results, setResults] = useState({ companies: [], total: 0, orderingNotice: '' });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef(null);

  const activeServiceCount = selectedServices.length;
  const activeFilterCount = [
    activeServiceCount > 0 ? 's' : '',
    productCategory,
    location,
    industry,
    technology,
    teamSize,
    verificationLevel,
    verifiedOnly ? 'v' : '',
    foundedMin ? 'f' : '',
  ].filter(Boolean).length;

  useEffect(() => {
    if (serviceSlug) {
      setService(serviceSlug);
      setSelectedServices([serviceSlug]);
    }
    if (productSlug) setProductCategory(productSlug);
  }, [serviceSlug, productSlug]);

  // Fetch taxonomy and the baseline list once for accurate sidebar counts and area options.
  useEffect(() => {
    apiFetch('/taxonomy').then(setTaxonomy).catch(() => {});
    apiFetch('/companies?limit=50')
      .then((res) => setAllCompanies(res?.companies || []))
      .catch(() => {});
  }, []);

  // Close the tablet filters dropdown on outside click or Escape.
  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onMouseDown = (e) => {
      if (filtersRef.current && !filtersRef.current.contains(e.target)) setFiltersOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setFiltersOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [filtersOpen]);

  useEffect(() => {
    document.title = serviceSlug
      ? `${formatServiceTitle(serviceSlug)} Companies in Gujranwala — GSHA`
      : citySlug
      ? `Software Houses in ${citySlug} — Gujranwala Software House Association`
      : 'Browse Directory — GSHA Gujranwala';

    const params = new URLSearchParams();
    if (q)                              params.set('q', q);
    if (selectedServices.length === 1)  params.set('service', selectedServices[0]);
    if (productCategory)                params.set('productCategory', productCategory);
    if (industry)                       params.set('industry', industry);
    if (location)                       params.set('location', location);
    if (technology)                     params.set('technology', technology);
    if (teamSize)                       params.set('teamSize', teamSize);
    if (verificationLevel)              params.set('verificationLevel', verificationLevel);
    if (sort)                           params.set('sort', sort);
    if (sort === 'random')              params.set('seed', String(rotSeed));
    // The directory paginates client-side, so fetch the full approved list
    // (the API caps a page at 50) instead of the API's default page of 12.
    params.set('limit', '50');

    setLoading(true);
    setPage(1);
    apiFetch(`/companies?${params.toString()}`)
      .then(setResults)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, selectedServices, productCategory, industry, location, technology, teamSize, verificationLevel, sort, rotSeed, serviceSlug, citySlug]);

  function clearFilters() {
    setQ('');
    setService('');
    setSelectedServices([]);
    setProductCategory('');
    setIndustry('');
    setLocation('');
    setTechnology('');
    setTeamSize('');
    setVerificationLevel('');
    setVerifiedOnly(false);
    setFoundedMin(null);
    setSort('alphabetical');
    setSearchParams({});
    toast('Filters reset');
  }

  function toggleServiceCheckbox(slug) {
    setSelectedServices((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      setService(next.length === 1 ? next[0] : '');
      return next;
    });
  }

  function handleSingleServiceChange(slug) {
    setService(slug);
    setSelectedServices(slug ? [slug] : []);
  }

  const serviceOptions = useMemo(() => {
    const list = taxonomy.serviceCategories.filter((c) => c.parentId).map((c) => ({ value: c.slug, label: c.name }));
    const qaIdx = list.findIndex((o) => o.value === 'qa-software-testing' || /\bqa\b/i.test(o.label));
    if (qaIdx > -1 && list.length >= 3) {
      const [qa] = list.splice(qaIdx, 1);
      list.splice(2, 0, qa);
    }
    return list;
  }, [taxonomy.serviceCategories]);

  // Real counts from all approved companies for sidebar checkboxes.
  const serviceCounts = useMemo(() => {
    const counts = {};
    for (const c of allCompanies) {
      const seen = new Set();
      for (const s of c.services || []) {
        if (s?.slug && !seen.has(s.slug)) {
          seen.add(s.slug);
          counts[s.slug] = (counts[s.slug] || 0) + 1;
        }
      }
    }
    return counts;
  }, [allCompanies]);

  const sidebarServices = useMemo(() => {
    const withCounts = serviceOptions.map((o) => ({ ...o, count: serviceCounts[o.value] || 0 }));
    const populated = withCounts.filter((o) => o.count > 0 || selectedServices.includes(o.value));
    const source = populated.length > 0 ? populated : withCounts;
    const sorted = [...source].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    return showAllServices ? sorted : sorted.slice(0, 6);
  }, [serviceOptions, serviceCounts, selectedServices, showAllServices]);

  const totalAvailableServices = useMemo(() => {
    const populatedCount = serviceOptions.filter((o) => (serviceCounts[o.value] || 0) > 0 || selectedServices.includes(o.value)).length;
    return populatedCount > 0 ? populatedCount : serviceOptions.length;
  }, [serviceOptions, serviceCounts, selectedServices]);

  const areaOptions = useMemo(() => {
    const set = new Set(taxonomy.locations || []);
    for (const c of allCompanies) {
      const area = c.locations?.[0]?.area?.trim();
      if (area) set.add(area);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [taxonomy.locations, allCompanies]);

  // Apply multi-service, Business Verified Only, and Business Since filters on the returned list.
  const displayedCompanies = useMemo(() => {
    return (results.companies || []).filter((c) => {
      if (selectedServices.length > 1) {
        const hasAny = (c.services || []).some((s) => selectedServices.includes(s.slug));
        if (!hasAny) return false;
      }
      if (verifiedOnly) {
        if (c.verificationLevel !== 'business_verified' && c.verificationLevel !== 'association_member') {
          return false;
        }
      }
      if (foundedMin) {
        const yr = Number(c.foundingYear);
        if (!yr || yr < foundedMin) return false;
      }
      return true;
    });
  }, [results.companies, selectedServices, verifiedOnly, foundedMin]);

  const displayedTotal = displayedCompanies.length;
  const totalPages = Math.ceil(displayedTotal / PAGE_SIZE);

  const SelectField = ({ label, value, onChange, options, placeholder }) => (
    <div>
      <label className="block text-xs font-medium text-lavender-700 mb-1.5">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none border border-cream-200 rounded-lg px-3 py-2 text-sm bg-white text-purple-900 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent pr-8"
        >
          <option value="">{placeholder}</option>
          {options.map((o) =>
            typeof o === 'string'
              ? <option key={o} value={o}>{o}</option>
              : <option key={o.value} value={o.value}>{o.label}</option>
          )}
        </select>
        <ChevronDown className="w-4 h-4 text-lavender-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
      </div>
    </div>
  );

  // Compact pill filter used in the mobile row.
  const PillSelect = ({ label, value, onChange, options }) => (
    <div className={`relative shrink-0 rounded-full border transition-colors ${value ? 'bg-ink-900 text-sand-50 border-ink-900' : 'bg-white text-purple-900 border-cream-200'}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="appearance-none bg-transparent rounded-full pl-3.5 pr-7 py-2 text-xs font-semibold focus:outline-none max-w-[12rem]"
      >
        <option value="">{label}</option>
        {options.map((o) =>
          typeof o === 'string'
            ? <option key={o} value={o}>{o}</option>
            : <option key={o.value} value={o.value}>{o.label}</option>
        )}
      </select>
      <ChevronDown className="w-3 h-3 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
    </div>
  );

  const productOptions = taxonomy.productCategories.map((c) => ({ value: c.name, label: c.name }));
  const teamSizeOptions = TEAM_SIZE_CHIPS.map((b) => ({ value: b, label: `${b} employees` }));
  const verificationOptions = [
    { value: 'association_member', label: 'Association Member' },
    { value: 'business_verified',  label: 'Business Verified' },
    { value: 'email_verified',     label: 'Email Verified' },
    { value: 'unverified',         label: 'Unverified' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadein">
      {/* Page header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
        <h1 className="text-2xl sm:text-3xl font-semibold text-purple-950 tracking-tight">
          {serviceSlug ? `${formatServiceTitle(serviceSlug)} — Gujranwala Directory` : 'Gujranwala Software Houses Directory'}
        </h1>
        <span className="lg:hidden text-xs sm:text-sm font-medium text-lavender-700 tabular-nums">
          {displayedTotal} {displayedTotal === 1 ? 'company' : 'companies'}
        </span>
      </div>

      {/* Neutrality notice */}
      <div className="bg-white border border-cream-200 rounded-2xl px-4 py-3 mb-6 flex items-center gap-2.5 text-xs sm:text-sm text-lavender-700 shadow-card">
        <Info className="w-4 h-4 text-purple-700 shrink-0" strokeWidth={1.5} />
        <span>
          {sort === 'random'
            ? 'GSHA shows every verified member in a random order that changes on each visit, so each company gets equal visibility. No company can pay for a better position, and we do not rank members.'
            : 'Listed A to Z. No company can pay for a higher position — we do not rank members.'}
        </span>
      </div>

      {/* Desktop 2-column layout (sidebar + content); single column on mobile/tablet */}
      <div className="lg:flex lg:items-start lg:gap-6">
        {/* Desktop-only left filter sidebar */}
        <aside className="hidden lg:block lg:w-64 xl:w-[272px] shrink-0 lg:sticky lg:top-24">
          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-cream-100">
              <h2 className="font-semibold text-purple-950 text-sm flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-purple-950" strokeWidth={1.75} />
                Filters
                {activeFilterCount > 0 && (
                  <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-purple-950 text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-purple-700 hover:text-rust-700 transition-colors"
              >
                Clear all
              </button>
            </div>

            {/* Business Verified Only */}
            <label className="flex items-center gap-2.5 py-3.5 border-b border-cream-100 cursor-pointer select-none group">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setVerifiedOnly(checked);
                  if (checked) setVerificationLevel('');
                  setPage(1);
                }}
                className="w-4 h-4 rounded border-cream-300 text-purple-950 accent-purple-950 focus:ring-lavender-500 cursor-pointer"
              />
              <span className="text-sm font-medium text-purple-950 group-hover:text-purple-700 transition-colors">
                Business Verified Only
              </span>
              <BadgeCheck className="w-4 h-4 text-sage-600 shrink-0" strokeWidth={2} />
            </label>

            {/* Service Focus dropdown */}
            <div className="py-3 border-b border-cream-100">
              <button
                type="button"
                onClick={() => toggleSection('service')}
                aria-expanded={openSections.service}
                className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-purple-950 hover:text-purple-700 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  Service Focus
                  {selectedServices.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-900 tabular-nums">
                      {selectedServices.length}
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-lavender-500 transition-transform ${openSections.service ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </button>
              {openSections.service && (
                <div className="mt-3 space-y-2">
                  {sidebarServices.map((srv) => {
                    const checked = selectedServices.includes(srv.value);
                    return (
                      <label key={srv.value} className="flex items-center justify-between gap-2 cursor-pointer select-none group">
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleServiceCheckbox(srv.value)}
                            className="w-4 h-4 rounded border-cream-300 accent-purple-950 focus:ring-lavender-500 shrink-0 cursor-pointer"
                          />
                          <span className={`text-xs truncate ${checked ? 'font-semibold text-purple-950' : 'text-lavender-800 group-hover:text-purple-950'}`}>
                            {srv.label}
                          </span>
                        </span>
                        <span className="text-[11px] text-lavender-500 tabular-nums shrink-0">({srv.count})</span>
                      </label>
                    );
                  })}
                  {totalAvailableServices > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllServices((v) => !v)}
                      className="text-xs font-semibold text-purple-700 hover:text-rust-700 transition-colors pt-0.5"
                    >
                      {showAllServices ? 'Show less' : `Show all (${totalAvailableServices})`}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Team Size dropdown */}
            <div className="py-3 border-b border-cream-100">
              <button
                type="button"
                onClick={() => toggleSection('teamSize')}
                aria-expanded={openSections.teamSize}
                className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-purple-950 hover:text-purple-700 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  Team Size
                  {teamSize && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-900 tabular-nums">
                      {teamSize}
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-lavender-500 transition-transform ${openSections.teamSize ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </button>
              {openSections.teamSize && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {TEAM_SIZE_CHIPS.map((size) => {
                    const active = teamSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setTeamSize(active ? '' : size)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? 'bg-purple-950 text-white border-purple-950'
                            : 'bg-white text-purple-900 border-cream-200 hover:border-lavender-400 hover:bg-cream-50'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Location / Area dropdown */}
            <div className="py-3 border-b border-cream-100">
              <button
                type="button"
                onClick={() => toggleSection('location')}
                aria-expanded={openSections.location}
                className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-purple-950 hover:text-purple-700 transition-colors"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  Location / Area
                  {location && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-900 truncate max-w-[90px]">
                      {location}
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-lavender-500 shrink-0 transition-transform ${openSections.location ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </button>
              {openSections.location && (
                <div className="mt-3 relative">
                  <MapPin className="w-3.5 h-3.5 text-lavender-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-label="Location or Area"
                    className="w-full appearance-none border border-cream-200 rounded-lg pl-8 pr-8 py-2 text-xs font-medium bg-white text-purple-900 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent"
                  >
                    <option value="">All Areas</option>
                    {areaOptions.map((area) => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-lavender-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                </div>
              )}
            </div>

            {/* Business Since dropdown */}
            <div className="py-3 border-b border-cream-100">
              <button
                type="button"
                onClick={() => toggleSection('founded')}
                aria-expanded={openSections.founded}
                className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-purple-950 hover:text-purple-700 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  Business Since
                  {foundedMin && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-900 tabular-nums">
                      {foundedMin}+
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-lavender-500 transition-transform ${openSections.founded ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </button>
              {openSections.founded && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {BUSINESS_SINCE_OPTIONS.map((yr) => {
                    const active = foundedMin === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setFoundedMin(active ? null : yr);
                          setPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? 'bg-purple-950 text-white border-purple-950'
                            : 'bg-white text-purple-900 border-cream-200 hover:border-lavender-400 hover:bg-cream-50'
                        }`}
                      >
                        {yr}+
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* More Filters dropdown (preserves all existing filters) */}
            <div className="pt-3">
              <button
                type="button"
                onClick={() => toggleSection('more')}
                aria-expanded={openSections.more}
                className="w-full flex items-center justify-between text-xs font-semibold text-purple-950 hover:text-purple-700 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  More Filters
                  {[industry, technology, productCategory, verificationLevel].filter(Boolean).length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-900 tabular-nums">
                      {[industry, technology, productCategory, verificationLevel].filter(Boolean).length}
                    </span>
                  )}
                </span>
                <ChevronDown className={`w-4 h-4 text-lavender-500 transition-transform ${openSections.more ? 'rotate-180' : ''}`} strokeWidth={1.5} />
              </button>
              {openSections.more && (
                <div className="space-y-3 mt-3">
                  <SelectField
                    label="Industry"
                    value={industry}
                    onChange={setIndustry}
                    options={taxonomy.industries}
                    placeholder="All Industries"
                  />
                  <SelectField
                    label="Technology"
                    value={technology}
                    onChange={setTechnology}
                    options={taxonomy.technologies}
                    placeholder="All Technologies"
                  />
                  <SelectField
                    label="Product Category"
                    value={productCategory}
                    onChange={setProductCategory}
                    options={productOptions}
                    placeholder="All Product Categories"
                  />
                  <SelectField
                    label="Verification Level"
                    value={verificationLevel}
                    onChange={(val) => {
                      setVerificationLevel(val);
                      if (val) setVerifiedOnly(false);
                    }}
                    options={verificationOptions}
                    placeholder="Any Level"
                  />
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right main column */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Search + count + view toggle + sort toolbar */}
          <div className="relative bg-white border border-cream-200 rounded-2xl p-3 sm:p-3.5 shadow-card">
            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-lavender-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Filter by keyword, company, or product…"
                  className="w-full pl-9 pr-3 py-2 border border-cream-200 rounded-lg text-sm text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                />
              </div>

              {/* Filters dropdown (tablet only — desktop uses left sidebar, mobile uses pills row) */}
              <div className="hidden sm:block lg:hidden shrink-0" ref={filtersRef}>
                <button
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  aria-expanded={filtersOpen}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                    filtersOpen || activeFilterCount > 0
                      ? 'bg-ink-900 text-sand-50 border-ink-900'
                      : 'border-cream-200 text-purple-900 hover:bg-cream-50'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${filtersOpen || activeFilterCount > 0 ? 'bg-sand-50 text-ink-900' : 'bg-ink-900 text-sand-50'}`}>
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} strokeWidth={1.5} />
                </button>

                {filtersOpen && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-cream-200 rounded-2xl shadow-lg p-4 z-50">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-semibold text-purple-950 text-sm flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-purple-700" strokeWidth={1.5} /> Filters
                      </h2>
                      <button type="button" onClick={clearFilters} className="text-xs text-purple-700 hover:text-purple-600 font-semibold">Reset</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
                      <SelectField
                        label="Service Line"
                        value={service}
                        onChange={handleSingleServiceChange}
                        options={serviceOptions}
                        placeholder="All Services"
                      />
                      <SelectField
                        label="Product Category"
                        value={productCategory}
                        onChange={setProductCategory}
                        options={productOptions}
                        placeholder="All Product Categories"
                      />
                      <SelectField
                        label="Industry"
                        value={industry}
                        onChange={setIndustry}
                        options={taxonomy.industries}
                        placeholder="All Industries"
                      />
                      <SelectField
                        label="Technology"
                        value={technology}
                        onChange={setTechnology}
                        options={taxonomy.technologies}
                        placeholder="All Technologies"
                      />
                      <SelectField
                        label="Team Size"
                        value={teamSize}
                        onChange={setTeamSize}
                        options={teamSizeOptions}
                        placeholder="Any Size"
                      />
                      <SelectField
                        label="Verification Level"
                        value={verificationLevel}
                        onChange={(val) => {
                          setVerificationLevel(val);
                          if (val) setVerifiedOnly(false);
                        }}
                        options={verificationOptions}
                        placeholder="Any Level"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop count + view toggle */}
              <div className="hidden lg:flex items-center gap-3 shrink-0 pl-1">
                <span className="text-xs font-medium text-lavender-700 whitespace-nowrap tabular-nums">
                  {displayedTotal} {displayedTotal === 1 ? 'company' : 'companies'}
                </span>
                <div className="flex items-center border border-cream-200 rounded-lg p-0.5 bg-cream-50">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    title="Grid view"
                    className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white text-purple-950 shadow-sm' : 'text-lavender-600 hover:text-purple-950'}`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    title="List view"
                    className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white text-purple-950 shadow-sm' : 'text-lavender-600 hover:text-purple-950'}`}
                  >
                    <List className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
                <span className="text-xs font-semibold text-lavender-700 whitespace-nowrap">Order:</span>
                <div className="relative">
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="appearance-none border border-cream-200 rounded-lg px-3 py-2 text-sm bg-white text-purple-900 pr-7 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                  >
                    <option value="alphabetical">A → Z</option>
                    <option value="z-a">Z → A</option>
                    <option value="newest">Newest Listed</option>
                    <option value="random">Neutral Random</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-lavender-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {sort === 'random' && (
                  <button
                    type="button"
                    onClick={() => setRotSeed(Math.floor(Math.random() * 1000) + 1)}
                    className="p-2 border border-cream-200 rounded-lg hover:bg-cream-50 text-purple-700"
                    title="Reshuffle order"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Mobile: filter pills row */}
            <div className="flex sm:hidden items-center gap-2 overflow-x-auto no-scrollbar mt-2.5 pt-2.5 border-t border-cream-100">
              <PillSelect label="Service" value={service} onChange={handleSingleServiceChange} options={serviceOptions} />
              <PillSelect label="Product" value={productCategory} onChange={setProductCategory} options={productOptions} />
              <PillSelect label="Industry" value={industry} onChange={setIndustry} options={taxonomy.industries} />
              <PillSelect label="Technology" value={technology} onChange={setTechnology} options={taxonomy.technologies} />
              <PillSelect label="Team Size" value={teamSize} onChange={setTeamSize} options={teamSizeOptions} />
              <PillSelect label="Verification" value={verificationLevel} onChange={setVerificationLevel} options={verificationOptions} />
            </div>
          </div>

          {/* Results */}
          {loading ? (
            <div className={viewMode === 'list' ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5'}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className={`skeleton rounded-2xl ${viewMode === 'list' ? 'h-28' : 'h-52 sm:h-56'}`} />
              ))}
            </div>
          ) : displayedCompanies.length === 0 ? (
            <div className="bg-white border border-cream-200 rounded-2xl p-10 text-center shadow-card">
              <p className="font-bold text-purple-950 mb-1">No matching companies found</p>
              <p className="text-sm text-lavender-700 mb-5">Try clearing some filters or broadening your keyword.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2.5 bg-ink-900 hover:bg-ink-800 text-sand-50 text-sm font-semibold rounded-full transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              {viewMode === 'list' ? (
                <div className="space-y-3">
                  {displayedCompanies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((comp) => (
                    <div key={comp._id} className="stagger-item">
                      <CompanyListRow company={comp} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5 auto-rows-fr">
                  {displayedCompanies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((comp) => (
                    <div key={comp._id} className="stagger-item h-full">
                      <CompanyCard company={comp} />
                    </div>
                  ))}
                </div>
              )}

              {displayedCompanies.length > PAGE_SIZE && (
                <div className="flex flex-wrap items-center justify-between gap-3 mt-8 pt-6 border-t border-cream-200">
                  <div className="text-xs text-lavender-700 font-medium">
                    Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, displayedCompanies.length)} of {displayedCompanies.length} companies
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="px-3 py-1.5 rounded-lg border border-cream-200 bg-white text-xs font-semibold text-purple-900 hover:bg-cream-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
                          page === p
                            ? 'bg-purple-700 text-white'
                            : 'border border-cream-200 bg-white text-purple-900 hover:bg-cream-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="px-3 py-1.5 rounded-lg border border-cream-200 bg-white text-xs font-semibold text-purple-900 hover:bg-cream-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
