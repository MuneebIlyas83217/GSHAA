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
        className="bg-cream-50 border-b border-cream-200"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(11,11,14,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(11,11,14,0.035) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

            {/* Left: Copy + Search */}
            <div className="lg:col-span-7">
             

              <h1 className="text-4xl sm:text-5xl font-semibold text-purple-950 tracking-tightest leading-[1.08] mb-5 text-balance">
                Discover{' '}
                <span className="bg-gradient-to-r from-purple-700 via-purple-600 to-purple-500 bg-clip-text text-transparent">
                  verified software houses
                </span>{' '}
                in Gujranwala
              </h1>

              <p className="text-lavender-700 text-base sm:text-lg max-w-xl mb-8 leading-relaxed">
                The official B2B directory of Gujranwala's IT sector — vetted companies, transparent verification, and direct buyer inquiries. Community-governed, free in Year 1.
              </p>

              {/* Search bar */}
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-lavender-600 absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search companies, services, or stack"
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-cream-200 shadow-card text-purple-950 placeholder-lavender-600 focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-press bg-purple-700 hover:bg-purple-600 text-white font-semibold px-6 py-3 rounded-full text-sm shrink-0 shadow-sm"
                >
                  Search Directory
                </button>
              </form>

              {/* Trust row */}
              <div className="flex flex-wrap gap-6 mt-10 pt-8 border-t border-cream-200">
                {[
                  { Icon: ShieldCheck, text: 'Verified Gujranwala presence' },
                  { Icon: Globe2,      text: 'Direct local & global inquiries' },
                  { Icon: Info,        text: 'Neutral ordering — no paid placement' },
                ].map(({ Icon, text }) => (
                  <div key={text} className="flex items-center gap-2 text-sm text-lavender-700">
                    <Icon className="w-4 h-4 text-purple-700 shrink-0" strokeWidth={1.5} />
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
                className="hero-3d-float bg-white border border-purple-200/70 rounded-2xl p-6 shadow-[0_24px_60px_-12px_rgba(109,40,217,0.42),0_12px_30px_-8px_rgba(124,58,237,0.28)]"
              >
                <div className="flex items-center justify-between text-xs text-lavender-700 mb-4 pb-3 border-b border-cream-200">
                  <span className="font-medium text-purple-950">Live registry record</span>
                  <span className="font-mono tabular-nums text-lavender-700">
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
      <div className="bg-white border-b border-cream-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-purple-950">
          <div className="flex items-center gap-2">
            <span>
              <strong className="font-semibold">Neutral Ordering:</strong> Listings ordered alphabetically or by neutral rotation — zero paid placement, ratings, or rankings.
            </span>
          </div>
          <Link to="/page/verification-levels" className="font-medium underline underline-offset-2 shrink-0 text-purple-700 hover:text-purple-900 transition-colors duration-150">
            Learn more
          </Link>
        </div>
      </div>

      {/* ─── SERVICE CATEGORIES ───────────────────── */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="text-xs font-medium text-lavender-700 mb-1">Browse by service line</div>
              <h2 className="text-2xl font-semibold text-purple-950">Find by Specialisation</h2>
            </div>
            <Link to="/directory" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-900 transition-colors duration-150">
              All companies <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
            {FEATURED_SERVICES.map(({ label, slug, Icon }) => (
              <Link
                key={slug}
                to={`/services/${slug}`}
                className="btn-press group bg-white border border-cream-200 hover:border-lavender-400 rounded-xl p-3.5 text-center flex flex-col items-center gap-2"
              >
                <div className="w-8 h-8 rounded-lg bg-cream-50 border border-cream-200 flex items-center justify-center text-lavender-700 group-hover:text-purple-700 group-hover:border-lavender-300 transition-colors duration-150">
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="text-xs font-medium text-purple-900 group-hover:text-purple-700 leading-tight">{label}</div>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ─── DIRECTORY PREVIEW (CAROUSEL) ─────────── */}
      <Reveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-medium text-lavender-700 mb-1">Alphabetical · Neutral ordering</div>
              <h2 className="text-2xl font-semibold text-purple-950">Listed Software Houses</h2>
            </div>
            <Link to="/directory" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-900 transition-colors duration-150">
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
                  className="group snap-start shrink-0 w-[86%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] bg-purple-950 hover:bg-purple-900 border border-white/10 rounded-2xl p-6 flex flex-col justify-between text-white transition-colors duration-150 shadow-card"
                >
                  <div>
                    <div className="w-11 h-11 rounded-full bg-purple-600/25 border border-purple-400/30 flex items-center justify-center mb-5">
                      <ArrowRight className="w-5 h-5 text-purple-400 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">
                      Explore all listed companies
                    </h3>
                    <p className="text-sm text-cream-200/80 leading-relaxed">
                      Browse the complete GSHA directory, filter by services, stack, or verification level.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between text-sm font-semibold text-purple-400 group-hover:text-purple-300 mt-6">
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
                          ? 'w-3 h-3 bg-purple-700 shadow-[0_0_0_3px_rgba(124,58,237,0.22)] scale-110'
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
          <div className="bg-purple-950 rounded-2xl p-8 sm:p-12 border border-white/10">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="text-xs font-medium text-purple-400 mb-2">
                  For Gujranwala software houses
                </div>
                <h3 className="text-2xl sm:text-3xl font-semibold text-white mb-2">
                  Is your software house based in Gujranwala?
                </h3>
                <p className="text-cream-200/85 text-sm leading-relaxed">
                  Get verified, list your services and software products for free in Year 1, and start receiving direct buyer inquiries from local and international clients.
                </p>
              </div>
              <div className="shrink-0">
                <Link
                  to="/register-company"
                  className="btn-press inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-3 rounded-full text-sm shadow-sm"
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
