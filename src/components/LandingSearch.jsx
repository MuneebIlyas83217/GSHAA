import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../utils/api';

// Fallback list so the search still suggests services when the API/taxonomy
// request is slow or unavailable (for example on a cold local dev server).
const DEFAULT_SERVICES = [
  { label: 'Web Development',       slug: 'web-development' },
  { label: 'Mobile Apps',           slug: 'mobile-app-development' },
  { label: 'QA & Testing',          slug: 'qa-software-testing' },
  { label: 'AI & Machine Learning', slug: 'ai-machine-learning' },
  { label: 'E-Commerce & Shopify',  slug: 'ecommerce-shopify' },
  { label: 'Custom ERP & SaaS',     slug: 'custom-erp-saas' },
  { label: 'Cloud & DevOps',        slug: 'cloud-devops' },
  { label: 'UI/UX Design',          slug: 'ui-ux-design' },
  { label: 'SEO & Growth',          slug: 'seo-digital-marketing' },
];

const MAX_SERVICE_RESULTS = 4;
const MAX_COMPANY_RESULTS = 4;
const MAX_IDLE_SERVICES = 6;
const MAX_IDLE_COMPANIES = 3;

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function Highlight({ text, query }) {
  const term = query.trim();
  if (!term) return text;
  const index = text.toLowerCase().indexOf(term.toLowerCase());
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className="font-semibold text-rust-700">{text.slice(index, index + term.length)}</span>
      {text.slice(index + term.length)}
    </>
  );
}

const KINETIC_PLACEHOLDERS = [
  'Try Software Testing Companies...',
  'Try Mobile App Development...',
  'Try Custom ERP & SaaS...',
  'Try Web Development...',
  'Try AI & Machine Learning...',
];

export default function LandingSearch() {
  const [query, setQuery] = useState('');
  const [phIndex, setPhIndex] = useState(0);
  const [typedLength, setTypedLength] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [companies, setCompanies] = useState([]);

  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const currentText = KINETIC_PLACEHOLDERS[phIndex];
    let timeout;
    if (!isDeleting && typedLength < currentText.length) {
      timeout = setTimeout(() => setTypedLength((n) => n + 1), 55);
    } else if (!isDeleting && typedLength === currentText.length) {
      timeout = setTimeout(() => setIsDeleting(true), 1600);
    } else if (isDeleting && typedLength > 0) {
      timeout = setTimeout(() => setTypedLength((n) => n - 1), 30);
    } else if (isDeleting && typedLength === 0) {
      setIsDeleting(false);
      setPhIndex((prev) => (prev + 1) % KINETIC_PLACEHOLDERS.length);
    }
    return () => clearTimeout(timeout);
  }, [phIndex, typedLength, isDeleting]);

  useEffect(() => {
    let cancelled = false;

    apiFetch('/taxonomy')
      .then((taxonomy) => {
        if (cancelled) return;
        const list = (taxonomy?.serviceCategories || [])
          .filter((category) => category && !category.isRetired && category.parentId)
          .map((category) => ({ label: category.name, slug: category.slug }))
          .filter((category) => category.label && category.slug);
        const qaIdx = list.findIndex((c) => c.slug === 'qa-software-testing' || /\bqa\b/i.test(c.label));
        if (qaIdx > -1 && list.length >= 3) {
          const [qa] = list.splice(qaIdx, 1);
          list.splice(2, 0, qa);
        }
        if (list.length > 0) setServices(list);
      })
      .catch(() => {});

    apiFetch('/companies?limit=50&sort=alphabetical')
      .then((data) => {
        if (cancelled) return;
        const list = (data?.companies || [])
          .map((company) => ({
            label: company.name,
            slug: company.slug,
            searchText: [
              company.name,
              company.tagline,
              ...(company.services || []).map((service) => service?.name),
              ...(company.technologies || []),
              ...(company.industries || []),
            ].filter(Boolean).join(' '),
          }))
          .filter((company) => company.label && company.slug);
        setCompanies(list);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handlePointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const sections = useMemo(() => {
    const term = normalize(query);
    const isIdle = term.length === 0;

    const rank = (item) => {
      if (!term) return 0;
      const label = normalize(item.label);
      if (label.startsWith(term)) return 0;
      if (label.split(/[\s/&,-]+/).some((word) => word.startsWith(term))) return 1;
      if (label.includes(term)) return 2;
      return 3;
    };

    const filterAndSort = (items) =>
      items
        .filter((item) => !term || normalize(item.label).includes(term) || normalize(item.searchText).includes(term))
        .sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));

    const serviceItems = (isIdle ? services : filterAndSort(services))
      .slice(0, isIdle ? MAX_IDLE_SERVICES : MAX_SERVICE_RESULTS)
      .map((item) => ({ ...item, type: 'service' }));

    const companyItems = filterAndSort(companies)
      .slice(0, isIdle ? MAX_IDLE_COMPANIES : MAX_COMPANY_RESULTS)
      .map((item) => ({ ...item, type: 'company' }));

    const groups = [];
    if (serviceItems.length > 0) {
      groups.push({
        key: 'services',
        title: isIdle ? 'Popular services' : 'Services',
        items: serviceItems,
      });
    }
    if (companyItems.length > 0) {
      groups.push({
        key: 'companies',
        title: isIdle ? 'Software houses' : 'Companies',
        items: companyItems,
      });
    }
    return groups;
  }, [query, services, companies]);

  const flatItems = useMemo(() => sections.flatMap((section) => section.items), [sections]);
  const showPanel = open && (flatItems.length > 0 || query.trim().length > 0);

  function closePanel() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function selectItem(item) {
    closePanel();
    inputRef.current?.blur();
    if (item.type === 'company') {
      navigate(`/companies/${item.slug}`);
    } else {
      navigate(`/services/${item.slug}`);
    }
  }

  function searchEverything() {
    const term = query.trim();
    closePanel();
    inputRef.current?.blur();
    navigate(term ? `/directory?q=${encodeURIComponent(term)}` : '/directory');
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (open && activeIndex >= 0 && flatItems[activeIndex]) {
      selectItem(flatItems[activeIndex]);
      return;
    }
    searchEverything();
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((current) => {
        if (flatItems.length === 0) return -1;
        return current < flatItems.length - 1 ? current + 1 : 0;
      });
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((current) => {
        if (flatItems.length === 0) return -1;
        return current > 0 ? current - 1 : flatItems.length - 1;
      });
      return;
    }
    if (event.key === 'Escape') {
      closePanel();
      return;
    }
    if (event.key === 'Tab') {
      closePanel();
    }
  }

  const activeItem = activeIndex >= 0 ? flatItems[activeIndex] : null;

  return (
    <div ref={wrapRef} className="relative max-w-xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="bg-white rounded-xl p-1.5 shadow-lg flex items-center gap-1.5 sm:gap-2"
      >
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-muted-600 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={KINETIC_PLACEHOLDERS[phIndex].slice(0, typedLength) || ' '}
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls="landing-search-listbox"
            aria-activedescendant={activeItem ? `landing-search-option-${activeIndex}` : undefined}
            className="w-full pl-9 sm:pl-10 pr-2 sm:pr-3 py-2 sm:py-2.5 rounded-lg bg-transparent text-ink-900 placeholder-muted-600 focus:outline-none text-xs sm:text-sm font-medium"
          />
        </div>
        <button
          type="submit"
          className="btn-press bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm shrink-0 shadow-sm"
        >
          <span className="sm:hidden">Search</span>
          <span className="hidden sm:inline">Search Directory</span>
        </button>
      </form>

      {showPanel && (
        <div
          id="landing-search-listbox"
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-xl border border-cream-200 bg-white shadow-[0_24px_60px_-16px_rgba(4,36,54,0.35)] animate-fadein"
        >
          {sections.map((section) => {
            const startIndex = flatItems.indexOf(section.items[0]);
            return (
              <div key={section.key} className="py-1">
                <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-600">
                  {section.title}
                </div>
                {section.items.map((item, itemOffset) => {
                  const index = startIndex + itemOffset;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={`${item.type}-${item.slug}`}
                      id={`landing-search-option-${index}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectItem(item)}
                      className={`w-full px-3 py-2 text-left transition-colors duration-100 ${
                        isActive ? 'bg-cream-50' : 'bg-transparent'
                      }`}
                    >
                      <span className="block truncate text-xs font-medium text-ink-900 sm:text-sm">
                        <Highlight text={item.label} query={query} />
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}

          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={searchEverything}
              className={`w-full border-t border-cream-200 px-3 py-2.5 text-left transition-colors duration-100 hover:bg-cream-50 ${
                flatItems.length === 0 ? 'border-t-0' : ''
              }`}
            >
              <span className="block truncate text-xs font-medium text-ink-900 sm:text-sm">
                Search all results for “{query.trim()}”
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
