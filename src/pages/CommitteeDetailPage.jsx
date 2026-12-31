import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Megaphone, Calendar, Clock, MapPin, Users, CheckCircle2, FileText, Download, ExternalLink, QrCode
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
      <div className={`${PAGE_CONTAINER} py-12 max-w-4xl mx-auto space-y-6`}>
        <div className="skeleton h-12 w-3/4 rounded-xl" />
        <div className="skeleton h-80 w-full rounded-2xl" />
        <div className="skeleton h-40 w-full rounded-2xl" />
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

  return (
    <div className={`${PAGE_CONTAINER} pt-8 pb-16 animate-fadein`}>
      <article className="max-w-4xl mx-auto">
        {/* Back link & subtle meta */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            to="/announcements"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-700 hover:text-purple-950 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Announcements
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-xs text-lavender-600">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold border ${
              isEvent
                ? 'bg-rust-50 text-rust-800 border-rust-200'
                : 'bg-lavender-100 text-purple-900 border-lavender-200'
            }`}>
              {isEvent ? <Calendar className="w-3 h-3" /> : <Megaphone className="w-3 h-3" />}
              {isEvent ? 'Event' : 'Announcement'}
            </span>
            <span>{formatDate(item.eventDate || item.createdAt)}</span>
          </div>
        </div>

        {/* Editorial Headline FIRST */}
        <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-purple-950 leading-[1.15] tracking-tight mb-6 sm:mb-8">
          {item.title}
        </h1>

        {/* Rounded Hero Image hugging image edges cleanly (zero side-bars, never cropped) */}
        {heroImageUrl && (
          <div className="w-fit max-w-xl mx-auto rounded-2xl overflow-hidden shadow-sm mb-8">
            <img
              src={heroImageUrl}
              alt={item.title}
              className="w-auto max-w-full h-auto max-h-[480px] block"
            />
          </div>
        )}

        {/* Event Details + Attendance Link & QR Code */}
        {isEvent && (
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 flex-1 min-w-0 w-full">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rust-700">
                <QrCode className="w-3.5 h-3.5" /> Event Details &amp; Attendance
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-purple-900">
                {item.eventDate && (
                  <div className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-rust-700 shrink-0" />
                    <span>{formatDate(item.eventDate)}</span>
                  </div>
                )}
                {item.eventTime && (
                  <div className="inline-flex items-center gap-2">
                    <Clock className="w-4 h-4 text-rust-700 shrink-0" />
                    <span>{item.eventTime}</span>
                  </div>
                )}
                {item.location && (
                  <div className="inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-rust-700 shrink-0" />
                    <span>{item.location}</span>
                  </div>
                )}
                <div className="inline-flex items-center gap-2 tabular-nums">
                  <Users className="w-4 h-4 text-rust-700 shrink-0" />
                  <span>
                    {item.attendeeCount || 0}
                    {item.maxAttendees > 0 ? ` / ${item.maxAttendees}` : ''} attended / registered
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {isAttended && (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cream-50 border border-rust-200 text-purple-950 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-rust-700" /> Attendance Marked
                  </span>
                )}

                {item.attendanceUrl && (
                  isExternalAttendance ? (
                    <a
                      href={item.attendanceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold transition-colors"
                    >
                      Open Attendance Link <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <Link
                      to={localCheckInPath}
                      className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold transition-colors"
                    >
                      Open Attendance Link <ExternalLink className="w-4 h-4" />
                    </Link>
                  )
                )}
              </div>
              <p className="text-xs text-lavender-600">
                Click the attendance link or scan the QR code to mark your attendance{isExternalAttendance ? '.' : ' (login required).'}
              </p>
            </div>

            {item.qrDataUrl && localCheckInPath && (
              <div className="shrink-0 bg-cream-50 border border-cream-200 rounded-2xl p-3 text-center">
                <img
                  src={item.qrDataUrl}
                  alt={`QR code for ${item.title}`}
                  className="w-36 h-36 rounded-lg bg-white p-1 mx-auto select-none"
                />
                <div className="text-[11px] font-semibold text-purple-950 mt-2">Scan to Check In</div>
              </div>
            )}
          </div>
        )}

        {/* Summary & Full Body */}
        {(item.summary || item.body) && (
          <div className="space-y-4 text-purple-900/90 leading-relaxed mb-8">
            {item.summary && (
              <p className="text-base sm:text-lg font-medium text-purple-950/90 leading-relaxed">
                {item.summary}
              </p>
            )}
            {item.body && (
              <div className="text-[15px] sm:text-base leading-[1.8] whitespace-pre-line">
                {item.body}
              </div>
            )}
          </div>
        )}

        {/* Additional Images (compact & fully visible, no heading or filename caption) */}
        {extraImages.length > 0 && (
          <div className="space-y-6 mb-8">
            {extraImages.map((att) => {
              const url = apiUrl(`/committee/${item._id}/attachments/${att._id}`);
              return (
                <a
                  key={att._id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-fit max-w-xl mx-auto rounded-2xl overflow-hidden shadow-sm"
                >
                  <img
                    src={url}
                    alt={item.title}
                    className="w-auto max-w-full h-auto max-h-[480px] block"
                  />
                </a>
              );
            })}
          </div>
        )}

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
