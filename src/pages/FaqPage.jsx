import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ArrowRight } from 'lucide-react';

export const GSHA_FAQS = [
  {
    q: 'What is the Gujranwala Software House Association (GSHA)?',
    a: 'GSHA is the official industry association and neutral B2B directory connecting local and international buyers with verified software houses in Gujranwala, Pakistan.',
  },
  {
    q: 'How does GSHA verify listed software houses?',
    a: 'Every listed company undergoes email and business verification by the GSHA moderation team to confirm active operations in Gujranwala.',
  },
  {
    q: 'Can companies pay for a higher ranking or featured placement?',
    a: 'No. GSHA is strictly neutral — listings are ordered alphabetically or by fair rotation, and no company can pay for a higher position.',
  },
  {
    q: 'Is it free for buyers to browse and contact companies?',
    a: 'Yes. Buyers can browse the directory, shortlist companies, and send direct project inquiries without any fees or forced registration.',
  },
  {
    q: 'How much does it cost for a software house to list?',
    a: 'Listing is free for founding members in Year 1. Companies can register, complete their profile, and submit verification documents online.',
  },
  {
    q: 'How can I report inaccurate information on a listing?',
    a: 'Every company profile includes a Report button. You can also contact the GSHA moderation team directly via our Contact page.',
  },
];

export default function FaqPage() {
  useEffect(() => {
    document.title = 'Frequently Asked Questions — Gujranwala Software House Association';
  }, []);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: GSHA_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <div className="animate-fadein">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <section className="relative overflow-hidden bg-ink-900 border-b border-ink-800">
        <img
          src="/CTA-gujranwala.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(120deg, rgba(4,36,54,0.92) 0%, rgba(4,36,54,0.78) 100%)' }}
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="text-xs font-semibold uppercase tracking-wider text-rust-300 mb-2">Help &amp; Information</div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-sand-50 tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-sand-200/80 mt-2 max-w-2xl">
            Everything you need to know about finding verified software houses in Gujranwala or listing your company.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      <div className="bg-white border border-sand-200 rounded-2xl divide-y divide-cream-200 shadow-card">
        {GSHA_FAQS.map((item, idx) => (
          <details key={idx} className="group p-5 sm:p-6" open={idx === 0}>
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold text-purple-950 text-sm sm:text-base">
              <span>{item.q}</span>
              <ChevronDown className="w-4 h-4 text-lavender-600 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm text-lavender-800 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 bg-cream-100 border border-cream-200 rounded-2xl p-6">
        <div>
          <h2 className="font-semibold text-purple-950 text-base">Still have questions?</h2>
          <p className="text-xs text-lavender-700 mt-0.5">Reach out to the GSHA secretariat or browse the directory.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/contact" className="btn-press px-4 py-2 rounded-xl bg-white border border-sand-200 text-xs font-semibold text-ink-900">
            Contact Us
          </Link>
          <Link to="/directory" className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs font-semibold">
            Browse Directory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
