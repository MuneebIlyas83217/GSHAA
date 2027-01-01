import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Megaphone, Calendar, Clock, MapPin, Users, CheckCircle2, FileText, Download, ArrowUpRight
} from 'lucide-react';
import { apiFetch, apiUrl } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import { useAuth } from '../context/useAuth';
import NotFoundPage from './NotFoundPage';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatFileSize(bytes = 0) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CommitteeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, item: null });

  const loadItem = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await apiFetch(`/committee/${id}`);
      setState({ loading: false, item: res.item || null });
      if (res.item?.title) {
        document.title = `${res.item.title} | GSHA Announcements`;
      }
    } catch {
      setState({ loading: false, item: null });
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem, user?.id]);

  if (state.loading) {
    return (
      <div className={`${PAGE_CONTAINER} py-10 max-w-6xl mx-auto space-y-6`}>
        <div className="skeleton h-6 w-48 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="skeleton h-5 w-44 rounded-md" />
            <div className="skeleton h-12 w-full rounded-xl" />
            <div className="skeleton h-20 w-4/5 rounded-xl" />
            <div className="skeleton h-10 w-64 rounded-xl" />
            <div className="skeleton h-24 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-5">
            <div className="skeleton h-96 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!state.item) return <NotFoundPage />;

  const { item } = state;
  const isEvent = item.type === 'event';
  const reg = item.myRegistration;
  const isAttended = reg && reg.status === 'attended';
  const isExternalAttendance = Boolean(item.attendanceLink?.trim());
  const localCheckInPath = item.attendanceCode ? `/committee/attend/${item.attendanceCode}` : '';

  const attachments = item.attachments || [];
  const pdfFiles = attachments.filter((a) => a.mimeType === 'application/pdf');
  const imageFiles = attachments.filter((a) => a.mimeType !== 'application/pdf');

  // Show cover image if provided; otherwise promote the first attached image as the hero image
  const heroImageUrl = item.imageUrl || (imageFiles[0] ? apiUrl(`/committee/${item._id}/attachments/${imageFiles[0]._id}`) : '');
  const extraImages = item.imageUrl ? imageFiles : imageFiles.slice(1);
  const displayDate = formatDate(item.eventDate || item.createdAt);

  return (
    <div className={`${PAGE_CONTAINER} pt-6 pb-16 animate-fadein`}>
      <article className="max-w-6xl mx-auto">
        {/* Top bar with back link and type/date pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-8 border-b border-cream-200">
          <Link
            to="/announcements"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-lavender-700 hover:text-purple-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} /> Back to Announcements
          </Link>

          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border ${
            isEvent
              ? 'bg-rust-50 text-rust-700 border-rust-200'
              : 'bg-cream-100 text-purple-900 border-cream-300'
          }`}>
            <span className="uppercase tracking-wider">{isEvent ? 'Event' : 'Announcement'}</span>
            {displayDate && (
              <>
                <span className="opacity-50">•</span>
                <span>{displayDate}</span>
              </>
            )}
          </span>
        </div>

        {/* Two-column split hero matching reference layout */}
        <div className={`grid grid-cols-1 ${heroImageUrl ? 'lg:grid-cols-12 gap-8 lg:gap-12' : 'max-w-3xl'} items-start mb-10`}>
          {/* Left column: details & attendance */}
          <div className={heroImageUrl ? 'lg:col-span-7 min-w-0' : ''}>
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rust-700 mb-3">
              {isEvent ? <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Megaphone className="w-3.5 h-3.5" strokeWidth={1.75} />}
              <span>{isEvent ? 'Event Details & Attendance' : 'Announcement Details'}</span>
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-purple-950 leading-[1.12] tracking-tight mb-4">
              {item.title}
            </h1>

            {/* Summary */}
            {item.summary && (
              <p className="text-base sm:text-lg text-lavender-800 leading-relaxed mb-6">
                {item.summary}
              </p>
            )}

            {/* Keynote / Guest Speaker card */}
            {item.speaker?.name && (
              <div className="bg-white border border-cream-200 rounded-2xl p-3.5 sm:p-4 shadow-card flex items-center gap-3.5 sm:gap-4 mb-6">
                {item.speaker.photoUrl ? (
                  <img
                    src={item.speaker.photoUrl}
                    alt={item.speaker.name}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-cream-200 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-rust-50 border border-rust-200 text-rust-700 font-bold text-lg flex items-center justify-center shrink-0">
                    {item.speaker.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || '')
                      .join('')}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rust-700">
                      {item.speaker.label || 'Keynote Speaker'}
                    </span>
                    <span className="text-lavender-400 text-xs">•</span>
                    <span className="text-sm sm:text-[15px] font-bold text-purple-950">
                      {item.speaker.name}
                    </span>
                  </div>
                  {item.speaker.title && (
                    <div className="text-xs sm:text-[13px] text-purple-900/90 mt-0.5 leading-snug">
                      {item.speaker.title}
                    </div>
                  )}
                  {item.speaker.bio && (
                    <div className="text-xs text-lavender-600 mt-0.5 leading-snug">
                      {item.speaker.bio}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Metadata pill chips */}
            {isEvent && (
              <div className="flex flex-wrap gap-2 mb-6">
                {item.eventDate && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950">
                    <Calendar className="w-3.5 h-3.5 text-rust-700 shrink-0" strokeWidth={1.75} />
                    <span>{formatDate(item.eventDate)}</span>
                  </span>
                )}
                {item.eventTime && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950">
                    <Clock className="w-3.5 h-3.5 text-rust-700 shrink-0" strokeWidth={1.75} />
                    <span>{item.eventTime}</span>
                  </span>
                )}
                {item.location && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950">
                    <MapPin className="w-3.5 h-3.5 text-rust-700 shrink-0" strokeWidth={1.75} />
                    <span>{item.location}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-rust-700 shrink-0" strokeWidth={1.75} />
                  <span>
                    {item.attendeeCount || 0}
                    {item.maxAttendees > 0 ? `/${item.maxAttendees}` : ''} attended/registered
                  </span>
                </span>
              </div>
            )}

            {/* Primary CTA + attendance marked badge */}
            {isEvent && (
              <div className="space-y-2.5 mb-6">
                <div className="flex flex-wrap items-center gap-3">
                  {item.attendanceUrl && (
                    isExternalAttendance ? (
                      <a
                        href={item.attendanceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold shadow-sm transition-colors"
                      >
                        Open Attendance Link <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                      </a>
                    ) : (
                      <Link
                        to={localCheckInPath}
                        className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold shadow-sm transition-colors"
                      >
                        Open Attendance Link <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
                      </Link>
                    )
                  )}

                  {isAttended && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cream-50 border border-rust-200 text-purple-950 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-rust-700" /> Attendance Marked
                    </span>
                  )}
                </div>

                <p className="text-xs text-lavender-600">
                  Click the attendance link or scan the QR code to mark your attendance{isExternalAttendance ? '.' : ' (login required).'}
                </p>
              </div>
            )}

            {/* Horizontal Scan to Check In card (QR code strictly non-clickable) */}
            {isEvent && item.qrDataUrl && localCheckInPath && (
              <div className="bg-white border border-cream-200 rounded-2xl p-3.5 sm:p-4 shadow-card flex items-center gap-4">
                <div className="shrink-0 bg-cream-50 border border-cream-200 rounded-xl p-1.5">
                  <img
                    src={item.qrDataUrl}
                    alt={`QR code for ${item.title}`}
                    className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-md bg-white select-none block"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-purple-950">Scan to Check In</div>
                  <p className="text-xs text-lavender-600 mt-0.5">
                    Scan via mobile to open the attendance form and verify attendance
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right column: framed poster/image */}
          {heroImageUrl && (
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-fit max-w-full bg-white border border-cream-200 rounded-2xl p-2 shadow-card">
                <img
                  src={heroImageUrl}
                  alt={item.title}
                  className="w-auto max-w-full h-auto max-h-[540px] rounded-xl block"
                />
              </div>
            </div>
          )}
        </div>

        {/* Full Body Content */}
        {item.body && (
          <div className="bg-white border border-cream-200 rounded-2xl p-6 sm:p-8 shadow-card mb-8">
            <div className="text-[15px] sm:text-base text-purple-900/90 leading-[1.8] whitespace-pre-line">
              {item.body}
            </div>
          </div>
        )}

        {/* Additional Images
        {extraImages.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
            {extraImages.map((att) => {
              const url = apiUrl(`/committee/${item._id}/attachments/${att._id}`);
              return (
                <a
                  key={att._id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-white border border-cream-200 rounded-2xl p-2 shadow-card overflow-hidden"
                >
                  <img
                    src={url}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto max-h-[420px] object-contain rounded-xl block"
                  />
                </a>
              );
            })}
          </div>
        )} */}

        {/* PDF Documents */}
        {pdfFiles.length > 0 && (
          <div className="pt-6 border-t border-cream-200 space-y-3">
            {pdfFiles.map((att) => {
              const url = apiUrl(`/committee/${item._id}/attachments/${att._id}`);
              return (
                <a
                  key={att._id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-4 rounded-xl border border-cream-200 bg-white hover:border-rust-500/60 transition-colors shadow-card"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-rust-700 text-white flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-purple-950 truncate">{att.originalName}</span>
                      <span className="block text-xs text-lavender-600">PDF Document · {formatFileSize(att.size)}</span>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rust-700 shrink-0">
                    <Download className="w-4 h-4" /> View / Download
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
