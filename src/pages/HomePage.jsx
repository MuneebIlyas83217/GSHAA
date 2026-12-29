import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, ShieldCheck, Info, ArrowRight, Globe2, ChevronRight,
  Globe, Smartphone, Cpu, ShoppingBag, Layers, Cloud, PenTool, CheckCircle, TrendingUp, MapPin, Users, ChevronDown
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import CompanyCard from '../components/CompanyCard';
import VerificationBadge from '../components/VerificationBadge';
import Reveal from '../components/Reveal';
import LandingSearch from '../components/LandingSearch';
import { GSHA_FAQS } from './FaqPage';
import { jobTypeLabel, postedAgo } from '../utils/jobs';

const FEATURED_SERVICES = [
  { label: 'Web Development',       slug: 'web-development',        Icon: Globe,       keywords: 'React, Laravel, Next.js' },
  { label: 'Mobile Apps',           slug: 'mobile-app-development', Icon: Smartphone,  keywords: 'iOS, Android, Flutter' },
  { label: 'QA & Testing',          slug: 'qa-software-testing',    Icon: CheckCircle, keywords: 'Automation, Manual, CI/CD' },
  { label: 'AI & Machine Learning', slug: 'ai-machine-learning',    Icon: Cpu,         keywords: 'LLMs, Python, Data Science' },
  { label: 'E-Commerce & Shopify',  slug: 'ecommerce-shopify',      Icon: ShoppingBag, keywords: 'Shopify, WooCommerce, POS' },
  { label: 'Custom ERP & SaaS',     slug: 'custom-erp-saas',        Icon: Layers,      keywords: 'Odoo, SaaS, CRM' },
  { label: 'Cloud & DevOps',        slug: 'cloud-devops',           Icon: Cloud,       keywords: 'AWS, Docker, Kubernetes' },
  { label: 'UI/UX Design',          slug: 'ui-ux-design',           Icon: PenTool,     keywords: 'Figma, Prototyping, UI' },
  { label: 'SEO & Growth',          slug: 'seo-digital-marketing',  Icon: TrendingUp,  keywords: 'SEO, SEM, Analytics' },
];

export default function HomePage() {
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [activeHowStep, setActiveHowStep] = useState(0);
  const [latestJobs, setLatestJobs] = useState([]);
  const carouselRef = useRef(null);

  const totalSlides = companies.length > 0 ? Math.min(3, companies.length) + 1 : 0;

  function goToSlide(idx) {
    const el = carouselRef.current;
    if (!el || !el.children[idx]) return;
    setActiveSlide(idx);
    el.scrollTo({
      left: el.children[idx].offsetLeft - el.offsetLeft,
      behavior: 'smooth',
    });
  }

  useEffect(() => {
    if (totalSlides <= 1 || carouselPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % totalSlides;
        const el = carouselRef.current;
        if (el && el.children[next]) {
          el.scrollTo({
            left: el.children[next].offsetLeft - el.offsetLeft,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [totalSlides, carouselPaused]);

  function handleCarouselScroll() {
    const el = carouselRef.current;
    if (!el || !el.children.length) return;
    const scrollLeft = el.scrollLeft;
    let closest = 0;
    let minDiff = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const diff = Math.abs((el.children[i].offsetLeft - el.offsetLeft) - scrollLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closest = i;
      }
    }
    setActiveSlide(closest);
  }

  function handleCardMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 12).toFixed(2)),
      ry: Number((x * 14).toFixed(2)),
      active: true,
    });
  }

  function handleCardLeave() {
    setTilt({ rx: 0, ry: 0, active: false });
  }

  // Fisher–Yates shuffle for equal, unbiased company visibility on the home page
  function shuffleCompanies(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  useEffect(() => {
    document.title = 'Gujranwala Software House Association — Verified Software Houses in Gujranwala';
    setLoadingCompanies(true);
    apiFetch('/companies?limit=50')
      .then((d) => {
        setCompanies(shuffleCompanies(d.companies || []));
      })
      .catch(() => {})
      .finally(() => setLoadingCompanies(false));
    apiFetch('/jobs?limit=3')
      .then((d) => setLatestJobs(d.jobs || []))
      .catch(() => {});
  }, []);

  // Periodically re-shuffle the listed companies every 8 seconds so every member gets equal exposure
  useEffect(() => {
    if (companies.length <= 1) return;
    const rotateTimer = setInterval(() => {
      setCompanies((prev) => shuffleCompanies(prev));
    }, 8000);
    return () => clearInterval(rotateTimer);
  }, [companies.length]);

  useEffect(() => {
    if (companies.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % companies.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [companies.length]);

  const featuredSample = companies.length > 0 ? companies[heroIdx % companies.length] : null;

  return (
    <div className="animate-fadein">

      {/* ─── ASYMMETRIC SPLIT HERO ─────────────────── */}
      <section className="relative bg-ink-900 border-b border-ink-800">
        {/* Gujranwala landmark background image */}
        <img
          src="/hero-gujranwala.jpeg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />

        {/* Deep #042436 blue-teal atmospheric overlay (lighter so landmark shows through) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(105deg, rgba(4,36,54,0.82) 0%, rgba(4,36,54,0.62) 52%, rgba(4,36,54,0.38) 100%)',
          }}
        />

        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

            {/* Left: Copy + Search */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-7">
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-medium text-sand-50 tracking-tightest leading-[1.08] text-balance">
                Discover verified software houses in Gujranwala
              </h1>

              <p className="text-sand-200/85 text-sm sm:text-lg max-w-xl leading-relaxed">
                Find vetted Gujranwala software teams. Contact them directly.
              </p>

              {/* Unified search bar with live service & company suggestions */}
              <LandingSearch />

              {/* Trust row */}
              <div className="flex flex-wrap gap-x-5 gap-y-2.5 mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-sand-200/15">
                {[
                  { Icon: ShieldCheck, text: 'Verified companies' },
                  { Icon: Globe2,      text: 'Direct inquiries' },
                  { Icon: Info,        text: 'No paid placement' },
                ].map(({ Icon, text }) => (
                  <div key={text} className="flex items-center gap-2 text-xs sm:text-sm text-sand-200/80">
                    <Icon className="w-4 h-4 text-rust-300 shrink-0" strokeWidth={1.5} />
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Live Directory Record Preview (3D animated, compact, hidden on mobile) */}
            {/* <div className="hidden lg:block lg:col-span-5 hero-3d-stage">
              <div
                onMouseMove={handleCardMove}
                onMouseLeave={handleCardLeave}
                style={
                  tilt.active
                    ? {
                        animation: 'none',
                        transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.015)`,
                        transition: 'transform 140ms var(--ease-out)',
                      }
                    : {
                        transition: 'transform 450ms var(--ease-out)',
                      }
                }
                className="hero-3d-float max-w-[390px] mx-auto lg:ml-auto lg:mr-0 bg-white border border-cream-200 rounded-2xl p-4 sm:p-5 shadow-[0_28px_70px_-18px_rgba(2,26,39,0.55),0_12px_30px_-8px_rgba(160,64,29,0.22)]"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-700 mb-3 pb-2.5 border-b border-sand-200">
                  <span className="font-semibold text-ink-900">Live registry record</span>
                  <span className="font-mono tabular-nums text-muted-700 normal-case">
                    {companies.length > 0 ? `${companies.length} active sample` : <span className="inline-block skeleton h-3.5 w-24 rounded align-middle" />}
                  </span>
                </div>

                {loadingCompanies ? (
                  <div className="space-y-3">
                    <div className="h-9 rounded-lg bg-cream-100" />
                    <div className="h-16 rounded-lg bg-cream-100" />
                    <div className="h-10 rounded-lg bg-cream-100" />
                  </div>
                ) : !featuredSample ? (
                  <div className="bg-sand-50 border border-cream-200 rounded-xl p-5 text-center space-y-3">
                    <p className="font-semibold text-ink-900 text-sm">No company is listed yet</p>
                    <p className="text-xs text-lavender-700 leading-relaxed">
                      Be the first one to register your software house in the official GSHA directory.
                    </p>
                    <Link
                      to="/register-company"
                      className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs font-semibold"
                    >
                      Register Your Company <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                ) : (
                  <div className="hero-3d-layer bg-cream-50 border border-cream-200 rounded-xl p-4 text-purple-950 shadow-card">
                    <div className="flex items-start justify-between gap-2.5 mb-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-purple-900 text-cream-50 font-semibold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                          {featuredSample.logoUrl ? (
                            <img src={featuredSample.logoUrl} alt={featuredSample.name} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }} className="w-full h-full object-cover" />
                          ) : null}
                          <span style={{ display: featuredSample.logoUrl ? 'none' : 'inline' }}>{featuredSample.name.slice(0, 2).toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-purple-950 text-sm truncate">{featuredSample.name}</div>
                          <div className="flex items-center gap-2.5 text-[11px] text-lavender-700 mt-0.5 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" strokeWidth={1.5} />
                              {featuredSample.locations?.[0]?.area || featuredSample.city}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3" strokeWidth={1.5} />
                              {featuredSample.teamSizeBand}
                            </span>
                          </div>
                        </div>
                      </div>
                      <VerificationBadge level={featuredSample.verificationLevel} linkable={false} />
                    </div>

                    <p className="text-xs text-lavender-800 leading-relaxed line-clamp-2 mb-3">
                      {featuredSample.tagline || featuredSample.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {(featuredSample.services || []).slice(0, 3).map((srv, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center bg-white border border-cream-200 text-purple-900 text-[11px] px-2 py-0.5 rounded-md font-medium"
                        >
                          {srv.name}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2.5 border-t border-cream-200 flex items-center justify-between text-xs">
                      <span className="text-lavender-700 font-medium">Direct inquiry enabled</span>
                      <Link
                        to={`/company/${featuredSample.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900 transition-colors duration-150"
                      >
                        Inspect profile <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div> */}

          </div>
        </div>
      </section>

      {/* ─── LATEST JOBS ──────────────────────────── */}
      {latestJobs.length > 0 && (
        <Reveal>
          <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
            <div className="flex items-end justify-between gap-4 mb-5 sm:mb-6">
              <div>
                <h2 className="font-display text-xl sm:text-3xl font-medium text-ink-900 tracking-tight">Latest jobs</h2>
                <p className="text-xs sm:text-sm text-muted-600 mt-1">Free for candidates - GSHA never charges job seekers.</p>
              </div>
              <Link to="/jobs" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors duration-150 shrink-0">
                All jobs <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {latestJobs.map((job) => {
                const company = job.companyId || {};
                return (
                  <Link
                    key={job._id}
                    to={`/jobs/${job._id}`}
                    className="group bg-white border border-sand-200 hover:border-rust-300 hover:shadow-card rounded-xl p-4 transition-all duration-150 flex flex-col"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 ${company.logoUrl ? 'rounded-full' : 'rounded-lg'} bg-ink-900 text-sand-50 text-[10px] font-bold flex items-center justify-center shrink-0 overflow-hidden`}>
                        {company.logoUrl ? <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" /> : (company.name || 'C').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-muted-700 truncate">{company.name || 'Company'}</div>
                        <div className="text-[11px] text-muted-600 inline-flex items-center gap-1"><MapPin className="w-3 h-3" strokeWidth={1.5} />{job.location}</div>
                      </div>
                    </div>
                    <div className="mt-3 font-semibold text-sm text-ink-900 group-hover:text-rust-700 transition-colors line-clamp-2 leading-snug">{job.title}</div>
                    <div className="mt-auto pt-3 flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-sand-50 border border-sand-200 text-[10px] font-semibold text-ink-900">{jobTypeLabel(job.jobType)}</span>
                      <span className="text-[10px] text-muted-600">{postedAgo(job.createdAt)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </Reveal>
      )}

      {/* ─── SERVICE CATEGORIES ───────────────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-6">
            <h2 className="font-display text-xl sm:text-3xl font-medium text-ink-900 tracking-tight">Browse by service</h2>
            <Link to="/directory" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors duration-150 shrink-0">
              All services <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
            {FEATURED_SERVICES.slice(0, 6).map(({ label, slug, Icon, keywords }, idx) => (
              <Link
                key={slug}
                to={`/services/${slug}`}
                className={`${idx >= 4 ? 'hidden sm:flex' : 'flex'} btn-press group items-center gap-2.5 sm:gap-4 bg-white border border-sand-200 hover:border-rust-300 hover:shadow-card rounded-xl p-3 sm:px-4 sm:py-4 transition-all duration-150`}
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-sand-50 border border-sand-200 flex items-center justify-center text-rust-700 group-hover:border-rust-200 transition-colors duration-150 shrink-0">
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-semibold text-ink-900 group-hover:text-rust-700 transition-colors duration-150 leading-tight truncate">{label}</div>
                  <div className="text-[11px] sm:text-xs text-muted-600 mt-0.5 sm:mt-1 truncate">{keywords}</div>
                </div>
                <ArrowRight className="hidden sm:block w-4 h-4 text-muted-400 group-hover:text-rust-700 group-hover:translate-x-0.5 transition-all duration-150 shrink-0" strokeWidth={1.5} />
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ─── DIRECTORY PREVIEW (CAROUSEL) ─────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-14">
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-6">
            <h2 className="font-display text-xl sm:text-3xl font-medium text-ink-900 tracking-tight">Listed Software Houses</h2>
            <Link to="/directory" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors duration-150 shrink-0">
              Full directory <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </Link>
       
          </div>
 

          {loadingCompanies ? (
            <div className="flex gap-5 overflow-hidden">
              {[1,2,3].map(n => (
                <div key={n} className="skeleton h-56 rounded-2xl shrink-0 w-[85%] sm:w-[48%] lg:w-[32%]" />
              ))}
            </div>
          ) : companies.length === 0 ? (
            <div className="bg-white border border-sand-200 rounded-2xl p-8 sm:p-10 text-center shadow-card">
              <p className="font-semibold text-ink-900 text-base mb-1">No companies listed yet</p>
              <p className="text-sm text-lavender-700 mb-5">Be the first software house in Gujranwala to list your company in the official GSHA directory.</p>
              <Link to="/register-company" className="btn-press inline-flex items-center gap-2 px-5 py-2.5 bg-rust-700 hover:bg-rust-800 text-sand-50 rounded-xl text-sm font-semibold">
                List Your Company <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
              onTouchStart={() => setCarouselPaused(true)}
              onTouchEnd={() => setCarouselPaused(false)}
            >
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2"
              >
                {companies.slice(0, 5).map((comp) => (
                  <div key={comp._id} className="stagger-item snap-start shrink-0 w-[86%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)]">
                    <CompanyCard company={comp} />
                  </div>
                ))}

                {/* See More slide */}
                <Link
                  to="/directory"
                  className="group snap-start shrink-0 w-[86%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] bg-ink-900 hover:bg-ink-800 border border-white/10 rounded-2xl p-6 flex flex-col justify-between text-sand-50 transition-colors duration-150 shadow-card"
                >
                  <div>
                    <div className="w-11 h-11 rounded-full bg-rust-700/25 border border-rust-400/30 flex items-center justify-center mb-5">
                      <ArrowRight className="w-5 h-5 text-rust-300 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
                    </div>
                    <h3 className="font-display text-xl font-medium text-sand-50 mb-2">
                      Explore all listed companies
                    </h3>
                    <p className="text-sm text-sand-200/80 leading-relaxed">
                      Browse the complete Gujranwala Software House Association directory, filter by services, stack, or verification level.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-rust-300 group-hover:text-rust-200 mt-6">
                    <span>See More</span>
                    <ArrowRight className="w-4 h-4 hover-nudge" strokeWidth={1.5} />
                  </div>
                </Link>
              </div>

              {/* Diamond navigation points */}
              <div className="flex items-center justify-center gap-3 mt-6" aria-label="Company carousel navigation">
                {Array.from({ length: totalSlides }).map((_, idx) => {
                  const isActive = activeSlide === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={idx === totalSlides - 1 ? 'Go to See More slide' : `Go to company ${idx + 1}`}
                      aria-current={isActive ? 'true' : undefined}
                      className={`rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-1 h-1 bg-ink-900 shadow-[0_0_0_3px_rgba(4,36,54,0.22)] scale-110'
                          : 'w-1.5 h-1.5 bg-cream-300 hover:bg-purple-400'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </Reveal>

      {/* ─── HOW IT WORKS ─────────────────────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-14">
          <h2 className="font-display text-xl sm:text-3xl font-medium text-ink-900 tracking-tight mb-5 sm:mb-6">
            How it works
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left (40%): 3 clickable/hoverable step rows */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              {[
                { step: '01', title: 'Find.', desc: 'Search by service or skill.' },
                { step: '02', title: 'Compare.', desc: 'Shortlist verified companies and view their profiles.' },
                { step: '03', title: 'Contact.', desc: 'Message them directly.' },
              ].map((item, idx) => {
                const active = activeHowStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveHowStep(idx)}
                    onMouseEnter={() => setActiveHowStep(idx)}
                    className={`w-full text-left rounded-2xl p-4 sm:p-5 border transition-all duration-300 ${
                      active
                        ? 'bg-gradient-to-r from-white to-sand-50 border-rust-500 shadow-card scale-[1.01]'
                        : 'bg-white/70 border-sand-200 hover:bg-white hover:border-rust-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full transition-colors duration-300 ${
                          active ? 'bg-rust-700 text-sand-50' : 'bg-sand-100 text-ink-900'
                        }`}
                      >
                        {item.step}
                      </span>
                      <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${active ? 'text-rust-700 translate-x-1' : 'text-lavender-400'}`} />
                    </div>
                    <h3 className="font-semibold text-ink-900 text-base mb-0.5">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-lavender-700 leading-relaxed">{item.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Right (60%): Dynamic UI mockup card */}
            <div className="lg:col-span-7">
              <div className="relative overflow-hidden h-full bg-ink-900 text-sand-50 border border-ink-800 rounded-2xl p-5 sm:p-8 shadow-card flex flex-col justify-between transition-all duration-300">
                <img
                  src="/CTA-gujranwala.jpg"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(135deg, rgba(4,36,54,0.72) 0%, rgba(4,36,54,0.52) 100%)' }}
                />
                <div className="relative z-10">
                {activeHowStep === 0 && (
                  <div className="space-y-4 animate-fadein">
                    <div className="text-xs font-semibold uppercase tracking-wider text-rust-300">Step 01 · Search &amp; Filter</div>
                    <div className="flex items-center gap-2 border border-white/15 rounded-xl px-3.5 py-2.5 bg-white/10">
                      <Search className="w-4 h-4 text-rust-300 shrink-0" />
                      <span className="text-xs sm:text-sm text-sand-50 font-medium">QA &amp; Software Testing in Gujranwala</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['Web Development', 'QA & Testing', 'Custom ERP & SaaS', 'Business Verified'].map((chip, i) => (
                        <span
                          key={chip}
                          className={`text-xs px-3 py-1 rounded-full border font-medium transition-colors ${
                            i === 1 ? 'bg-rust-700 text-sand-50 border-rust-600' : 'bg-white/5 text-sand-200 border-white/15'
                          }`}
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                    <div className="border border-white/15 rounded-xl p-4 bg-white/5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-sm text-sand-50">KualitySoft</div>
                        <div className="text-xs text-sand-200/75 mt-0.5">QA Automation · Web Systems · Business Verified</div>
                      </div>
                      <span className="text-xs font-semibold text-rust-300 shrink-0">Match →</span>
                    </div>
                  </div>
                )}

                {activeHowStep === 1 && (
                  <div className="space-y-4 animate-fadein">
                    <div className="text-xs font-semibold uppercase tracking-wider text-rust-300">Step 02 · Side-by-Side Comparison</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { name: 'Chenab Codeworks', size: '11-50', focus: 'Laravel & React', status: 'Business Verified' },
                        { name: 'KualitySoft', size: '11-50', focus: 'QA & Enterprise Web', status: 'Business Verified' },
                      ].map((c) => (
                        <div key={c.name} className="border border-white/15 rounded-xl p-4 bg-white/5 space-y-2">
                          <div className="font-semibold text-sm text-sand-50">{c.name}</div>
                          <div className="text-xs text-sand-200/75">Team: {c.size} · Gujranwala</div>
                          <div className="text-xs text-sand-100 font-medium">{c.focus}</div>
                          <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-rust-700/25 text-rust-300 border border-rust-400/30">
                            {c.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeHowStep === 2 && (
                  <div className="space-y-4 animate-fadein">
                    <div className="text-xs font-semibold uppercase tracking-wider text-rust-300">Step 03 · Direct Inquiry</div>
                    <div className="border border-white/15 rounded-xl p-4 bg-white/5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-sand-200/80 pb-2 border-b border-white/10">
                        <span>To: <strong className="text-sand-50">Verified Software House</strong></span>
                        <span className="text-rust-300 font-semibold">Direct · No Middleman</span>
                      </div>
                      <div className="text-xs bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-sand-50">
                        Subject: Custom ERP &amp; Web Portal Quote
                      </div>
                      <div className="text-xs bg-white/10 border border-white/15 rounded-lg px-3 py-2.5 text-sand-200/85">
                        Hi team, we&apos;re looking for a 3-month engineering engagement starting next month...
                      </div>
                      <div className="flex justify-end">
                        <span className="px-4 py-2 rounded-lg bg-rust-700 text-sand-50 text-xs font-semibold">
                          Send Direct Inquiry
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* ─── WHY TRUST GSHA (DARK ANCHOR) ─────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-14">
          <div className="bg-[#0F1E2E] rounded-3xl p-6 sm:p-10 lg:p-12 border border-white/10 shadow-card">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
              <h2 className="font-display text-xl sm:text-3xl font-medium text-sand-50 tracking-tight">
                Why trust Gujranwala Software House Association
              </h2>
              <Link to="/page/verification-levels" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rust-400 hover:text-rust-300 transition-colors">
                How verification works <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {[
                { Icon: ShieldCheck, title: 'Verified.', desc: 'Every listed company is checked by the association.' },
                { Icon: CheckCircle, title: 'Equal.', desc: 'Listed A to Z. No paid placement.' },
                { Icon: MapPin, title: 'Local.', desc: "Run by Gujranwala's own software industry association." },
              ].map(({ Icon, title, desc }) => (
                <div key={title} className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-rust-700/20 border border-rust-400/30 flex items-center justify-center text-rust-400 shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sand-50 text-base mb-1">{title}</h3>
                    <p className="text-sm text-sand-200/80 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* ─── FAQS ─────────────────────────────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-14">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: GSHA_FAQS.slice(0, 4).map((item) => ({
                  '@type': 'Question',
                  name: item.q,
                  acceptedAnswer: { '@type': 'Answer', text: item.a },
                })),
              }),
            }}
          />
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-6">
            <h2 className="font-display text-xl sm:text-3xl font-medium text-ink-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <Link to="/faq" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors">
              View all FAQs <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </Link>
          </div>
          <div className="bg-white border border-sand-200 rounded-2xl divide-y divide-cream-200 shadow-card">
            {GSHA_FAQS.slice(0, 4).map((item, idx) => (
              <details key={idx} className="group p-5">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold text-ink-900 text-sm sm:text-base">
                  <span>{item.q}</span>
                  <ChevronDown className="w-4 h-4 text-lavender-600 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm text-lavender-700 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ─── CTA BANNER ──────────────────────────── */}
      <Reveal>
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          
          <div className="relative overflow-hidden bg-ink-900 rounded-2xl p-8 sm:p-12 border border-ink-800">
         
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
           
            />
            <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
             
              <div className="max-w-2xl">
                <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-sand-300 mb-2">
                  For Gujranwala software houses
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-sand-50 mb-2">
                  Is your software house based in Gujranwala?
                </h3>
                <p className="text-sand-200/80 text-sm leading-relaxed">
                  Get verified, list your services and software products, and start receiving direct buyer inquiries from local and international clients.
                </p>
              </div>
              <div className="shrink-0">
                <Link
                  to="/register-company"
                  className="btn-press inline-flex items-center gap-2 bg-rust-700 hover:bg-rust-600 text-sand-50 font-semibold px-6 py-3 rounded-lg text-sm shadow-sm"
                >
                  Register Your Company
                  <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
