import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, CheckCircle2, ArrowLeft, LogIn, QrCode, Users, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';
import { PAGE_CONTAINER } from '../utils/layout';

const INPUT_CLS =
  'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function EventCheckInPage() {
  const { code } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [event, setEvent] = useState(null);
  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState('');

  // Attendee form fields
  const [personCount, setPersonCount] = useState(1);
  const [personNames, setPersonNames] = useState(['']);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (user) {
      setEmail((prev) => prev || user.email || '');
      setPersonNames((prev) => {
        if (prev.length === 1 && !prev[0] && user.name) return [user.name];
        return prev;
      });
    }
  }, [user]);

  useEffect(() => {
    document.title = 'Event Attendance Check-In — GSHA';
    setLoading(true);
    setError('');
    apiFetch(`/committee/attend/${code}`)
      .then((res) => {
        setEvent(res.event || null);
        setRegistration(res.myRegistration || null);
      })
      .catch((err) => setError(err.message || 'Invalid attendance link.'))
      .finally(() => setLoading(false));
  }, [code, user?.id]);

  function handleCountChange(raw) {
    const count = Math.max(1, Math.min(20, Number(raw) || 1));
    setPersonCount(count);
    setPersonNames((prev) => {
      const next = [...prev];
      while (next.length < count) next.push('');
      return next.slice(0, count);
    });
  }

  function updatePersonName(idx, value) {
    setPersonNames((prev) => prev.map((n, i) => (i === idx ? value : n)));
  }

  async function markAttendance(e) {
    e.preventDefault();
    if (!user) return;

    const cleanedNames = personNames.map((n) => n.trim());
    if (cleanedNames.some((n) => !n)) {
      setError('Please enter the name of every person attending.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter a contact phone number.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setMarking(true);
    setError('');
    try {
      const res = await apiFetch(`/committee/attend/${code}`, {
        method: 'POST',
        body: JSON.stringify({
          personCount,
          personNames: cleanedNames,
          phone: phone.trim(),
          email: email.trim(),
          note: note.trim()
        })
      });
      setRegistration(res.registration);
      toast.success(res.message);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setMarking(false);
    }
  }

  return (
    <div className={`${PAGE_CONTAINER} py-12 flex items-center justify-center`}>
      <div className="w-full max-w-lg bg-white border border-cream-200 rounded-3xl p-6 sm:p-8 shadow-card space-y-5">
        <Link
          to="/committee"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-700 hover:text-purple-950"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Announcements
        </Link>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rust-700 bg-rust-50 border border-rust-200 px-2.5 py-1 rounded-full">
          <QrCode className="w-3.5 h-3.5" /> Event Attendance
        </div>

        {loading || authLoading ? (
          <div className="space-y-3">
            <div className="skeleton h-7 w-3/4 rounded-lg" />
            <div className="skeleton h-20 w-full rounded-xl" />
          </div>
        ) : error && !event ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        ) : event ? (
          <>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-purple-950 leading-snug">{event.title}</h1>
              <div className="mt-3 space-y-1.5 text-xs text-lavender-700">
                {event.eventDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-rust-700 shrink-0" />
                    <span>{formatDate(event.eventDate)}</span>
                  </div>
                )}
                {event.eventTime && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-rust-700 shrink-0" />
                    <span>{event.eventTime}</span>
                  </div>
                )}
                {event.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-rust-700 shrink-0" />
                    <span>{event.location}</span>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {error}
              </div>
            )}

            {!user ? (
              <div className="space-y-3 pt-3 border-t border-cream-200">
                <p className="text-xs text-lavender-700 leading-relaxed">
                  Please sign in to your GSHA account to enter your attendee details and confirm your attendance.
                </p>
                <Link
                  to="/login?type=company"
                  className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold transition-colors"
                >
                  <LogIn className="w-4 h-4" /> Sign in to Mark Attendance
                </Link>
              </div>
            ) : registration?.status === 'attended' ? (
              <div className="p-5 rounded-2xl bg-cream-50 border border-rust-200 text-purple-950 space-y-3">
                <div className="flex flex-col items-center text-center gap-1.5">
                  <CheckCircle2 className="w-9 h-9 text-rust-700" />
                  <div className="font-bold text-base text-purple-950">Attendance Confirmed!</div>
                  <p className="text-xs text-lavender-700 inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-rust-700" /> Confirmation email sent to <strong className="text-purple-950">{registration.attendeeEmail || user.email}</strong>
                  </p>
                </div>
                <div className="pt-3 border-t border-cream-200 text-xs text-purple-900 space-y-1">
                  <div><strong>Number of persons:</strong> {registration.personCount || 1}</div>
                  {registration.personNames?.length > 0 && (
                    <div><strong>Attendees:</strong> {registration.personNames.join(', ')}</div>
                  )}
                  {registration.attendeePhone && (
                    <div><strong>Phone:</strong> {registration.attendeePhone}</div>
                  )}
                </div>
              </div>
            ) : !event.registrationOpen ? (
              <div className="p-4 rounded-xl bg-cream-100 text-lavender-700 text-center text-sm font-semibold">
                Attendance is currently closed for this event.
              </div>
            ) : (
              <form onSubmit={markAttendance} className="space-y-4 pt-3 border-t border-cream-200">
                <div>
                  <label className="block text-xs font-semibold text-purple-950 mb-1.5 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-rust-700" /> How many persons are attending? *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={personCount}
                    onChange={(e) => handleCountChange(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-purple-950">
                    Name{personCount > 1 ? 's' : ''} of Person{personCount > 1 ? 's' : ''} Attending *
                  </label>
                  {personNames.map((val, idx) => (
                    <input
                      key={idx}
                      type="text"
                      required
                      maxLength={120}
                      placeholder={`Person #${idx + 1} full name`}
                      value={val}
                      onChange={(e) => updatePersonName(idx, e.target.value)}
                      className={INPUT_CLS}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-purple-950 mb-1.5">Phone Number *</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      placeholder="+92 300 1234567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-purple-950 mb-1.5">Email Address *</label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Note (optional)</label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Any note for the organizers…"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>

                <button
                  type="submit"
                  disabled={marking}
                  className="btn-press w-full py-3 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {marking ? 'Confirming attendance…' : 'Confirm Attendance & Send Email'}
                </button>
              </form>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
