import React, { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Info, RefreshCw, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import CompanyCard from '../components/CompanyCard';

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

function formatServiceTitle(slug) {
  if (!slug) return '';
  if (SERVICE_LABELS[slug]) return SERVICE_LABELS[slug];
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function DirectoryPage() {
  const { serviceSlug, productSlug, citySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ]                           = useState(searchParams.get('q') || '');
  const [service, setService]               = useState(serviceSlug || searchParams.get('service') || '');
  const [productCategory, setProductCategory] = useState(productSlug || searchParams.get('productCategory') || '');
  const [industry, setIndustry]             = useState(searchParams.get('industry') || '');
  const [location, setLocation]             = useState(citySlug && citySlug !== 'gujranwala' ? citySlug : searchParams.get('location') || '');
  const [technology, setTechnology]         = useState(searchParams.get('technology') || '');
  const [teamSize, setTeamSize]             = useState(searchParams.get('teamSize') || '');
  const [verificationLevel, setVerificationLevel] = useState(searchParams.get('verificationLevel') || '');
  const [sort, setSort]                     = useState(searchParams.get('sort') || 'alphabetical');
  const [page, setPage]                     = useState(1);
  const PAGE_SIZE = 10;
  const [rotSeed, setRotSeed]               = useState(() => Math.floor(Math.random() * 100) + 1);

  const [taxonomy, setTaxonomy] = useState({ serviceCategories: [], productCategories: [], industries: [], technologies: [], locations: [] });
  const [results, setResults] = useState({ companies: [], total: 0, orderingNotice: '' });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef(null);

  const activeFilterCount = [service, productCategory, location, industry, technology, teamSize, verificationLevel].filter(Boolean).length;

  useEffect(() => {
    if (serviceSlug) setService(serviceSlug);
    if (productSlug) setProductCategory(productSlug);
  }, [serviceSlug, productSlug]);

  useEffect(() => {
    apiFetch('/taxonomy').then(setTaxonomy).catch(() => {});
  }, []);

  // Close the filters dropdown on outside click or Escape.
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
    if (q)                 params.set('q', q);
    if (service)           params.set('service', service);
    if (productCategory)   params.set('productCategory', productCategory);
    if (industry)          params.set('industry', industry);
    if (location)          params.set('location', location);
    if (technology)        params.set('technology', technology);
    if (teamSize)          params.set('teamSize', teamSize);
    if (verificationLevel) params.set('verificationLevel', verificationLevel);
    if (sort)              params.set('sort', sort);
    if (sort === 'random') params.set('seed', String(rotSeed));
    // The directory paginates client-side, so fetch the full approved list
    // (the API caps a page at 50) instead of the API's default page of 12.
    params.set('limit', '50');

    setLoading(true);
    setPage(1);
    apiFetch(`/companies?${params.toString()}`)
      .then(setResults)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, service, productCategory, industry, location, technology, teamSize, verificationLevel, sort, rotSeed, serviceSlug, citySlug]);

  function clearFilters() {
    setQ(''); setService(''); setProductCategory(''); setIndustry('');
    setLocation(''); setTechnology(''); setTeamSize(''); setVerificationLevel('');
    setSort('alphabetical'); setSearchParams({});
    toast('Filters reset');
  }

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

  const serviceOptions = (() => {
    const list = taxonomy.serviceCategories.filter(c => c.parentId).map(c => ({ value: c.slug, label: c.name }));
    const qaIdx = list.findIndex(o => o.value === 'qa-software-testing' || /\bqa\b/i.test(o.label));
    if (qaIdx > -1 && list.length >= 3) {
      const [qa] = list.splice(qaIdx, 1);
      list.splice(2, 0, qa);
    }
    return list;
  })();
  const productOptions = taxonomy.productCategories.map(c => ({ value: c.name, label: c.name }));
  const teamSizeOptions = ['1-10', '11-50', '51-200', '201-500', '500+'].map(b => ({ value: b, label: `${b} employees` }));
  const verificationOptions = [
    { value: 'association_member', label: 'Association Member' },
    { value: 'business_verified',  label: 'Business Verified' },
    { value: 'email_verified',     label: 'Email Verified' },
    { value: 'unverified',         label: 'Unverified' },
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadein">
      {/* Page header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
        <h1 className="text-2xl sm:text-3xl font-semibold text-purple-950 tracking-tight">
          {serviceSlug ? `${formatServiceTitle(serviceSlug)} — Gujranwala Directory` : 'Gujranwala Software Houses Directory'}
        </h1>
        <span className="text-xs sm:text-sm font-medium text-lavender-700 tabular-nums">
          {results.total} {results.total === 1 ? 'company' : 'companies'}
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

      <div className="space-y-5">
        {/* Search + filters + sort bar */}
        <div className="relative bg-white border border-cream-200 rounded-xl p-3 sm:p-3.5 shadow-card">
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

            {/* Filters dropdown (desktop / tablet) */}
            <div className="hidden sm:block shrink-0" ref={filtersRef}>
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto">
                    <SelectField
                      label="Service Line"
                      value={service}
                      onChange={setService}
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
                      onChange={setVerificationLevel}
                      options={verificationOptions}
                      placeholder="Any Level"
                    />
                  </div>
                </div>
              )}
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
                <button onClick={() => setRotSeed(Math.floor(Math.random() * 1000)+1)} className="p-2 border border-cream-200 rounded-lg hover:bg-cream-50 text-purple-700">
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Mobile: filter pills row */}
          <div className="flex sm:hidden items-center gap-2 overflow-x-auto no-scrollbar mt-2.5 pt-2.5 border-t border-cream-100">
            <PillSelect label="Service" value={service} onChange={setService} options={serviceOptions} />
            <PillSelect label="Product" value={productCategory} onChange={setProductCategory} options={productOptions} />
            <PillSelect label="Industry" value={industry} onChange={setIndustry} options={taxonomy.industries} />
            <PillSelect label="Technology" value={technology} onChange={setTechnology} options={taxonomy.technologies} />
            <PillSelect label="Team Size" value={teamSize} onChange={setTeamSize} options={teamSizeOptions} />
            <PillSelect label="Verification" value={verificationLevel} onChange={setVerificationLevel} options={verificationOptions} />
          </div>
        </div>

        {/* Results */}
        <div className="space-y-5">
          {/* Results grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {[1,2,3,4].map(n => <div key={n} className="skeleton h-52 sm:h-56 rounded-2xl" />)}
            </div>
          ) : results.companies.length === 0 ? (
            <div className="bg-white border border-cream-200 rounded-2xl p-10 text-center shadow-card">
              <p className="font-bold text-purple-950 mb-1">No matching companies found</p>
              <p className="text-sm text-lavender-700 mb-5">Try clearing some filters or broadening your keyword.</p>
              <button onClick={clearFilters} className="px-5 py-2.5 bg-ink-900 hover:bg-ink-800 text-sand-50 text-sm font-semibold rounded-full transition-colors">
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 auto-rows-fr">
                {results.companies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((comp) => (
                  <div key={comp._id} className="stagger-item h-full">
                    <CompanyCard company={comp} />
                  </div>
                ))}
              </div>
              {results.companies.length > PAGE_SIZE && (
                <div className="flex flex-wrap items-center justify-between gap-3 mt-8 pt-6 border-t border-cream-200">
                  <div className="text-xs text-lavender-700 font-medium">
                    Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, results.companies.length)} of {results.companies.length} companies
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
                    {Array.from({ length: Math.ceil(results.companies.length / PAGE_SIZE) }, (_, i) => i + 1).map((p) => (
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
                      disabled={page >= Math.ceil(results.companies.length / PAGE_SIZE)}
                      onClick={() => { setPage((p) => Math.min(Math.ceil(results.companies.length / PAGE_SIZE), p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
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
