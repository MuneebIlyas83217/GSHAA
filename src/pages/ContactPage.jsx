import React, { useEffect, useState } from 'react';
import { Mail, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = 'Contact Us — Gujranwala Software House Association';
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.name?.trim() || !form.email?.trim() || !form.message?.trim()) {
      toast.error('Please fill in your name, email, and message.');
      return;
    }
    setSubmitted(true);
    toast.success('Message received! The GSHA team will get back to you shortly.');
  }

  return (
    <div className="animate-fadein">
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
        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="text-xs font-semibold uppercase tracking-wider text-rust-300 mb-2">Secretariat &amp; Support</div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-sand-50 tracking-tight mb-2">Contact GSHA</h1>
          <p className="text-sm sm:text-base text-sand-200/80 max-w-2xl">
            Questions about company listing eligibility, GSHA membership, verification documents, or buyer support? Reach out to our Gujranwala secretariat.
          </p>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Info cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
            <div className="w-9 h-9 rounded-xl bg-sand-100 text-ink-900 flex items-center justify-center mb-3">
              <Mail className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <h2 className="text-sm font-semibold text-purple-950 mb-1">Email Secretariat</h2>
            <p className="text-xs text-lavender-700 mb-2">For membership, verification, and directory support.</p>
            <a href="mailto:hello@gsha.pk" className="text-sm font-medium text-purple-700 hover:text-purple-600">
             hello@gsha.pk
            </a>
          </div>

          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
            <div className="w-9 h-9 rounded-xl bg-sand-100 text-ink-900 flex items-center justify-center mb-3">
              <MapPin className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <h2 className="text-sm font-semibold text-purple-950 mb-1">Location</h2>
            <p className="text-xs text-lavender-700 leading-relaxed">
         Ali Center, Mumtaz Market, Gujranwala, Punjab, Pakistan
            </p>
          </div>

          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
            <div className="w-9 h-9 rounded-xl bg-sand-100 text-ink-900 flex items-center justify-center mb-3">
              <Clock className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <h2 className="text-sm font-semibold text-purple-950 mb-1">Response Time</h2>
            <p className="text-xs text-lavender-700 leading-relaxed">
              Monday – Friday, 9:00 AM – 6:00 PM PKT. Listing reviews typically complete within 2 business days.
            </p>
          </div>
        </div>

        {/* Contact form */}
        <div className="lg:col-span-3 bg-white border border-cream-200 rounded-2xl p-6 sm:p-8 shadow-card">
          {submitted ? (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-full bg-sage-50 text-sage-600 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-semibold text-purple-950 mb-2">Message Sent</h2>
              <p className="text-sm text-lavender-700 max-w-md mx-auto mb-6">
                Thank you for contacting GSHA. Our team will review your inquiry and reply to <strong className="text-purple-950">{form.email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => { setForm({ name: '', email: '', subject: '', message: '' }); setSubmitted(false); }}
                className="btn-press px-5 py-2.5 rounded-full bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold text-purple-950 mb-1">Send us a message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Ahmed Raza"
                    className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm text-purple-950 focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@company.pk"
                    className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm text-purple-950 focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Subject *</label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Membership, listing verification, or general inquiry"
                  className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm text-purple-950 focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Message *</label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="How can the GSHA team help you?"
                  className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm text-purple-950 focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <button
                type="submit"
                className="btn-press inline-flex items-center gap-2 bg-purple-700 hover:bg-purple-600 text-white font-semibold text-sm px-6 py-3 rounded-full shadow-sm"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
