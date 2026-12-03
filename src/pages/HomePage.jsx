import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ShieldCheck, Info, ArrowRight, Globe2, ChevronRight,
  Globe, Smartphone, Cpu, ShoppingBag, Layers, Cloud, PenTool, CheckCircle, TrendingUp, MapPin, Users
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import CompanyCard from '../components/CompanyCard';
import VerificationBadge from '../components/VerificationBadge';
import Reveal from '../components/Reveal';

const FEATURED_SERVICES = [
  { label: 'Web Development',       slug: 'web-development',        Icon: Globe },
  { label: 'Mobile Apps',           slug: 'mobile-app-development', Icon: Smartphone },
  { label: 'AI & Machine Learning', slug: 'ai-machine-learning',    Icon: Cpu },
  { label: 'E-Commerce & Shopify',  slug: 'ecommerce-shopify',      Icon: ShoppingBag },
  { label: 'Custom ERP & SaaS',     slug: 'custom-erp-saas',        Icon: Layers },
  { label: 'Cloud & DevOps',        slug: 'cloud-devops',           Icon: Cloud },
  { label: 'UI/UX Design',          slug: 'ui-ux-design',           Icon: PenTool },
  { label: 'QA & Testing',          slug: 'qa-software-testing',    Icon: CheckCircle },
  { label: 'SEO & Growth',          slug: 'seo-digital-marketing',  Icon: TrendingUp },
];

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [companies, setCompanies] = useState([]);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const carouselRef = useRef(null);
  const navigate = useNavigate();

  const totalSlides = companies.length > 0 ? Math.min(5, companies.length) + 1 : 0;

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

  useEffect(() => {
    document.title = 'GSHA Directory — Verified Software Houses in Gujranwala';
    apiFetch('/companies?limit=6&sort=alphabetical')
      .then((d) => setCompanies(d.companies || []))
      .catch(() => {});
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    navigate(`/directory?q=${encodeURIComponent(query)}`);
  }

  const featuredSample = companies[0];

  return (
    <div className="animate-fadein">

      {/* ─── ASYMMETRIC SPLIT HERO ─────────────────── */}
      <section
        className="relative overflow-hidden bg-ink-900 border-b border-ink-800"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 70% at 88% 75%, rgba(160,64,29,0.28), rgba(223,156,124,0.12) 42%, transparent 72%), linear-gradient(125deg, #042436 0%, #072f44 58%, #0a3448 100%)',
        }}
      >
        {/* Architectural grid, warmed by dusk horizon glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(253,249,241,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(253,249,241,0.045) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at 72% 38%, black, transparent 76%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 72% 38%, black, transparent 76%)',
          }}
        />
        <div aria-hidden="true" className="absolute -top-32 right-[12%] h-80 w-80 rounded-full bg-rust-700/20 blur-3xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-44 left-[-8%] h-96 w-96 rounded-full bg-rust-400/10 blur-3xl pointer-events-none" />

        {/* Gujranwala Clock Tower & Sheranwala architectural silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 720 260"
          preserveAspectRatio="xMaxYMax meet"
          className="absolute right-0 bottom-0 w-[86%] max-w-4xl text-rust-200/[0.09] pointer-events-none"
        >
          <g fill="currentColor">
            {/* Clock tower */}
            <rect x="290" y="74" width="44" height="186" />
            <path d="M294 74c0-18 18-32 18-32s18 14 18 32z" />
            <rect x="310" y="28" width="4" height="16" />
            <circle cx="312" cy="102" r="10" fill="#042436" fillOpacity="0.45" />
            {/* Arched pavilion / gate */}
            <path d="M400 132h130v128H400z" />
            <path d="M435 260v-58a30 30 0 0 1 60 0v58z" fill="#042436" fillOpacity="0.4" />
            <path d="M408 132c0-14 14-24 22-24s22 10 22 24z" />
            <path d="M478 132c0-14 14-24 22-24s22 10 22 24z" />
            <rect x="444" y="100" width="42" height="32" />
            <path d="M444 100c0-16 21-28 21-28s21 12 21 28z" />
            {/* Surrounding city skyline */}
            <rect x="40" y="182" width="52" height="78" />
            <rect x="104" y="152" width="40" height="108" />
            <path d="M158 190v-26a28 28 0 0 1 56 0v26z" />
            <rect x="162" y="190" width="48" height="70" />
            <rect x="224" y="140" width="54" height="120" />
            <rect x="344" y="158" width="48" height="102" />
            <rect x="542" y="148" width="44" height="112" />
            <rect x="596" y="168" width="58" height="92" />
            <rect x="664" y="142" width="56" height="118" />
          </g>
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

            {/* Left: Copy + Search */}
            <div className="lg:col-span-7">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-medium text-sand-50 tracking-tightest leading-[1.08] mb-5 text-balance">
                Discover verified software houses in Gujranwala
              </h1>

              <p className="text-sand-200/85 text-base sm:text-lg max-w-xl mb-8 leading-relaxed">
                Vetted local engineering studios, transparent verification, and direct buyer inquiries — community-governed and free in Year 1.
              </p>

              {/* Unified Search bar */}
              <form onSubmit={handleSearch} className="max-w-xl bg-white rounded-xl p-1.5 shadow-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-muted-600 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search companies, Laravel, Custom ERP, AI..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-transparent text-ink-900 placeholder-muted-600 focus:outline-none text-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-press bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold px-5 py-2.5 rounded-lg text-sm shrink-0 shadow-sm"
                >
                  Search Directory
                </button>
              </form>

              {/* Trust row */}
              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-8 pt-6 border-t border-sand-200/15">
                {[
                  { Icon: ShieldCheck, text: 'Verified Gujranwala presence' },
                  { Icon: Globe2,      text: 'Direct local & global inquiries' },
                  { Icon: Info,        text: 'Neutral ordering — no paid placement' },
                ].map(({ Icon, text }) => (
                  <div key={text} className="flex items-center gap-2 text-xs sm:text-sm text-sand-200/80">
                    <Icon className="w-4 h-4 text-rust-300 shrink-0" strokeWidth={1.5} />
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Live Directory Record Preview (3D animated) */}
            <div className="lg:col-span-5 hero-3d-stage">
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
                className="hero-3d-float bg-white border border-cream-200 rounded-2xl p-6 shadow-[0_28px_70px_-18px_rgba(2,26,39,0.55),0_12px_30px_-8px_rgba(160,64,29,0.22)]"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-700 mb-4 pb-3 border-b border-sand-200">
                  <span className="font-semibold text-ink-900">Live registry record</span>
                  <span className="font-mono tabular-nums text-muted-700 normal-case">
                    {companies.length > 0 ? `${companies.length} active sample` : 'Loading…'}
                  </span>
                </div>

                {!featuredSample ? (
                  <div className="space-y-3">
                    <div className="h-10 rounded-lg bg-cream-100" />
                    <div className="h-20 rounded-lg bg-cream-100" />
                    <div className="h-12 rounded-lg bg-cream-100" />
                  </div>
                ) : (
                  <div className="hero-3d-layer bg-cream-50 border border-cream-200 rounded-xl p-5 text-purple-950 shadow-card">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                          {featuredSample.logoUrl ? (
                            <img src={featuredSample.logoUrl} alt={featuredSample.name} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }} className="w-full h-full object-cover" />
                          ) : null}
                          <span style={{ display: featuredSample.logoUrl ? 'none' : 'inline' }}>{featuredSample.name.slice(0, 2).toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-purple-950 text-base truncate">{featuredSample.name}</div>
                          <div className="flex items-center gap-3 text-xs text-lavender-700 mt-0.5 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {featuredSample.locations?.[0]?.area || featuredSample.city}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {featuredSample.teamSizeBand}
                            </span>
                          </div>
                        </div>
                      </div>
                      <VerificationBadge level={featuredSample.verificationLevel} linkable={false} />
                    </div>

                    <p className="text-xs text-lavender-800 leading-relaxed line-clamp-2 mb-4">
                      {featuredSample.tagline || featuredSample.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {(featuredSample.services || []).slice(0, 3).map((srv, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center bg-white border border-cream-200 text-purple-900 text-xs px-2.5 py-1 rounded-md font-medium"
                        >
                          {srv.name}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-cream-200 flex items-center justify-between text-xs">
                      <span className="text-lavender-700 font-medium">Direct inquiry enabled</span>
                      <Link
                        to={`/companies/${featuredSample.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-900 transition-colors duration-150"
                      >
                        Inspect profile <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─── NEUTRALITY NOTICE ─────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="bg-white border border-sand-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-ink-900 shadow-card">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-rust-700 shrink-0" strokeWidth={1.5} />
            <span>
              <strong className="font-semibold">Neutral Ordering:</strong> Listings ordered alphabetically or by neutral rotation — zero paid placement, ratings, or rankings.
            </span>
          </div>
          <Link to="/directory" className="font-semibold shrink-0 text-rust-700 hover:text-rust-800 transition-colors duration-150">
            Open full directory →
          </Link>
        </div>
      </div>

      {/* ─── SERVICE CATEGORIES ───────────────────── */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink-900 tracking-tight">Find by Specialisation</h2>
            <Link to="/directory" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors duration-150">
              All companies <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {FEATURED_SERVICES.slice(0, 6).map(({ label, slug, Icon }) => (
              <Link
                key={slug}
                to={`/services/${slug}`}
                className="btn-press group flex items-center gap-4 bg-white border border-sand-200 hover:border-rust-300 hover:shadow-card rounded-xl px-4 py-4 transition-all duration-150"
              >
                <div className="w-11 h-11 rounded-xl bg-sand-50 border border-sand-200 flex items-center justify-center text-rust-700 group-hover:border-rust-200 transition-colors duration-150 shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink-900 group-hover:text-rust-700 transition-colors duration-150 leading-tight">{label}</div>
                  <div className="text-xs text-muted-600 mt-1">Verified companies</div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-400 group-hover:text-rust-700 group-hover:translate-x-0.5 transition-all duration-150 shrink-0" strokeWidth={1.5} />
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ─── DIRECTORY PREVIEW (CAROUSEL) ─────────── */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink-900 tracking-tight">Listed Software Houses</h2>
            <Link to="/directory" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700 hover:text-rust-800 transition-colors duration-150">
              Full directory <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          {companies.length === 0 ? (
            <div className="flex gap-5 overflow-hidden">
              {[1,2,3].map(n => (
                <div key={n} className="skeleton h-56 rounded-2xl shrink-0 w-[85%] sm:w-[48%] lg:w-[32%]" />
              ))}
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
                      Browse the complete GSHA directory, filter by services, stack, or verification level.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-rust-300 group-hover:text-rust-200 mt-6">
                    <span>See More</span>
                    <ArrowRight className="w-4 h-4 hover-nudge" strokeWidth={1.5} />
                  </div>
                </Link>
              </div>

              {/* Diamond navigation points */}
              <div className="flex items-center justify-center gap-3 mt-6" role="tablist" aria-label="Company carousel navigation">
                {Array.from({ length: totalSlides }).map((_, idx) => {
                  const isActive = activeSlide === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={idx === totalSlides - 1 ? 'Go to See More slide' : `Go to company ${idx + 1}`}
                      aria-selected={isActive}
                      className={`rotate-45 transition-all duration-300 ${
                        isActive
                          ? 'w-3 h-3 bg-purple-700 shadow-[0_0_0_3px_rgba(160,64,29,0.22)] scale-110'
                          : 'w-2.5 h-2.5 bg-cream-300 hover:bg-purple-400'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </Reveal>

      {/* ─── CTA BANNER ──────────────────────────── */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="relative overflow-hidden bg-ink-900 rounded-2xl p-8 sm:p-12 border border-ink-800">
            <div aria-hidden="true" className="absolute -top-24 right-[-4%] h-64 w-64 rounded-full bg-rust-700/20 blur-3xl pointer-events-none" />
            <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-sand-300 mb-2">
                  For Gujranwala software houses
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-medium text-sand-50 mb-2">
                  Is your software house based in Gujranwala?
                </h3>
                <p className="text-sand-200/80 text-sm leading-relaxed">
                  Get verified, list your services and software products for free in Year 1, and start receiving direct buyer inquiries from local and international clients.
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
