import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Briefcase, Clock, ArrowRight, Building2, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import {
  JOB_CATEGORIES, JOB_TYPE_OPTIONS, WORK_MODE_OPTIONS, EXPERIENCE_OPTIONS,
  jobTypeLabel, workModeLabel, salaryLabel, postedAgo
} from '../utils/jobs';

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-cream-200 rounded-xl px-3 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent"
      >
        <option value="">{label}</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </label>
  );
}

function JobCard({ job }) {
  const company = job.companyId || {};
  return (
    <Link
      to={`/jobs/${job._id}`}
      className="group block bg-white border border-cream-200 rounded-2xl p-5 hover:border-lavender-400 hover:shadow-card transition-colors duration-150"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className={`w-12 h-12 ${company.logoUrl ? 'rounded-full' : 'rounded-xl'} bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden`}>
          {company.logoUrl ? (
            <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" />
          ) : (
            (company.name || 'C').slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-purple-950 text-base leading-snug group-hover:text-purple-700 transition-colors line-clamp-2">
            {job.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-lavender-700 mt-1">
            <span className="inline-flex items-center gap-1 min-w-0"><Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /><span className="truncate">{company.name || 'Company'}</span></span>
            {company.city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />{company.city}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <span className="px-2.5 py-0.5 rounded-full bg-cream-50 border border-cream-200 text-[11px] font-semibold text-purple-900">{jobTypeLabel(job.jobType)}</span>
        <span className="px-2.5 py-0.5 rounded-full bg-cream-50 border border-cream-200 text-[11px] font-semibold text-purple-900">{workModeLabel(job.workMode)}</span>
        {job.location && <span className="px-2.5 py-0.5 rounded-full bg-cream-50 border border-cream-200 text-[11px] font-semibold text-purple-900">{job.location}</span>}
      </div>

      {salaryLabel(job.salaryMin, job.salaryMax) && (
        <div className="mt-2 text-sm font-semibold text-rust-700">{salaryLabel(job.salaryMin, job.salaryMax)}</div>
      )}

      <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-cream-100 text-xs text-lavender-700">
        <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" strokeWidth={1.5} />{postedAgo(job.createdAt)}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-purple-800 group-hover:text-purple-700">
          View job <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </span>
      </div>
    </Link>
  );
}

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ jobs: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');

  const page = Number(searchParams.get('page') || 1);
  const filters = {
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    jobType: searchParams.get('jobType') || '',
    workMode: searchParams.get('workMode') || '',
    experienceLevel: searchParams.get('experienceLevel') || ''
  };

  useEffect(() => {
    document.title = 'Jobs — Gujranwala Software House Association';
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '12' });
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    apiFetch(`/jobs?${params.toString()}`)
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setData({ jobs: [], total: 0, pages: 1 }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [searchParams]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  }

  function submitSearch(e) {
    e.preventDefault();
    updateParam('q', search.trim());
  }

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold text-purple-950">Jobs in Gujranwala</h1>
        <p className="text-sm text-lavender-700 mt-1">Roles from software houses and tech companies in the Gujranwala tech community.</p>
      </div>

      {/* Search + filters */}
      <div className="bg-white border border-cream-200 rounded-2xl p-4 sm:p-5 shadow-card mb-6">
        <form onSubmit={submitSearch} className="flex gap-2 mb-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-lavender-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title, skill or keyword"
              aria-label="Search jobs"
              className="w-full border border-cream-200 rounded-xl pl-10 pr-3 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap">Search</button>
        </form>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-lavender-700 mb-2"><SlidersHorizontal className="w-3.5 h-3.5" /> Filters</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <FilterSelect label="Category" value={filters.category} options={JOB_CATEGORIES.map((c) => [c, c])} onChange={(v) => updateParam('category', v)} />
          <FilterSelect label="Job type" value={filters.jobType} options={JOB_TYPE_OPTIONS} onChange={(v) => updateParam('jobType', v)} />
          <FilterSelect label="Work mode" value={filters.workMode} options={WORK_MODE_OPTIONS} onChange={(v) => updateParam('workMode', v)} />
          <FilterSelect label="Experience" value={filters.experienceLevel} options={EXPERIENCE_OPTIONS} onChange={(v) => updateParam('experienceLevel', v)} />
        </div>
        {(filters.q || filters.category || filters.jobType || filters.workMode || filters.experienceLevel) && (
          <button type="button" onClick={() => { setSearch(''); setSearchParams(new URLSearchParams(), { replace: true }); }} className="mt-3 text-xs font-semibold text-rust-700 hover:text-rust-600 underline underline-offset-2">
            Clear all filters
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 mb-3 text-sm">
        <div className="font-semibold text-purple-950">{loading ? 'Loading jobs…' : `${data.total} open job${data.total === 1 ? '' : 's'}`}</div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}
        </div>
      ) : data.jobs.length === 0 ? (
        <div className="bg-white border border-cream-200 rounded-2xl p-10 text-center shadow-card">
          <Briefcase className="w-10 h-10 text-lavender-500 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-semibold text-purple-950 mb-1">No jobs match your filters</h2>
          <p className="text-sm text-lavender-700">Try a different keyword or clear the filters to see every open role.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.jobs.map((job) => <JobCard key={job._id} job={job} />)}
          </div>
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button type="button" disabled={page <= 1} onClick={() => updateParam('page', String(page - 1))} className="px-4 py-2 rounded-xl border border-cream-200 bg-white text-sm font-semibold text-purple-900 hover:bg-cream-50 disabled:opacity-40 transition-colors">Previous</button>
              <span className="text-xs text-lavender-700 tabular-nums px-2">Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => updateParam('page', String(page + 1))} className="px-4 py-2 rounded-xl border border-cream-200 bg-white text-sm font-semibold text-purple-900 hover:bg-cream-50 disabled:opacity-40 transition-colors">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
