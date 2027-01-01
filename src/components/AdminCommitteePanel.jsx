import React, { useEffect, useState, useCallback } from 'react';
import {
  Megaphone, Calendar, Users, PenLine, Trash2, CheckCircle2, RefreshCw, X, Paperclip, FileText, Copy, QrCode, Download, ArrowLeft, ExternalLink, Clock, MapPin, Search, Send, Image as ImageIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, apiUrl, getToken } from '../utils/api';
import { compressImage } from '../utils/image';

const INPUT_CLS =
  'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

const EMPTY_FORM = {
  type: 'announcement',
  title: '',
  summary: '',
  body: '',
  imageUrl: '',
  eventDate: '',
  eventTime: '',
  location: '',
  maxAttendees: 0,
  registrationOpen: true,
  attendanceLink: '',
  speaker: {
    label: 'Keynote Speaker',
    name: '',
    title: '',
    bio: '',
    photoUrl: ''
  },
  status: 'published'
};

const ATTENDANCE_STATUS_CLS = {
  applied: 'bg-lavender-100 text-purple-900 border-lavender-200',
  attended: 'bg-sage-50 text-sage-800 border-sage-200',
  absent: 'bg-rose-50 text-rose-800 border-rose-200',
  cancelled: 'bg-cream-100 text-lavender-700 border-cream-200'
};

function formatFileSize(bytes = 0) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageAttachment(att) {
  if (!att) return false;
  if (att.mimeType?.startsWith('image/')) return true;
  if (att.type?.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp)$/i.test(att.originalName || att.name || '');
}

function PendingImagePreview({ file, onRemove }) {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="relative rounded-xl border border-amber-200 bg-amber-50/60 overflow-hidden">
      <div className="bg-white p-1.5 flex items-center justify-center">
        {previewUrl && (
          <img
            src={previewUrl}
            alt={file.name}
            className="w-full h-36 object-contain rounded-lg block"
          />
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] text-amber-950 border-t border-amber-200/70">
        <span className="truncate font-medium">{file.name}</span>
        <span className="shrink-0 opacity-75">{formatFileSize(file.size)} · Ready</span>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-2 right-2 p-1 rounded-full bg-white/95 border border-amber-200 text-rose-700 hover:bg-rose-50 shadow-sm"
        title="Remove queued image"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function AdminCommitteePanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [attendanceView, setAttendanceView] = useState(null); // { event, records }
  const [attLoading, setAttLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listFilter, setListFilter] = useState('all'); // all | event | announcement | published | draft
  const [dragActive, setDragActive] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/committee/admin/items');
      setItems(res.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Only PNG, JPG or WEBP images are allowed.');
      return;
    }
    try {
      const small = await compressImage(file, { maxDimension: 960, quality: 0.78 });
      setForm((prev) => ({ ...prev, imageUrl: small }));
    } catch {
      toast.error('Could not read that image.');
    }
  }

  async function handleSpeakerPhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Only PNG, JPG or WEBP images are allowed.');
      return;
    }
    try {
      const small = await compressImage(file, { maxDimension: 360, quality: 0.82 });
      setForm((prev) => ({
        ...prev,
        speaker: { ...(prev.speaker || EMPTY_FORM.speaker), photoUrl: small }
      }));
    } catch {
      toast.error('Could not read that speaker photo.');
    }
  }

  function addAttachmentFiles(rawFiles) {
    const files = Array.from(rawFiles || []);
    if (!files.length) return;

    const valid = files.filter((f) => {
      const okType = /\.(pdf|png|jpe?g|webp)$/i.test(f.name) || ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(f.type);
      if (!okType) {
        toast.error(`${f.name}: only PDF, PNG, JPG, or WEBP allowed.`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name}: max file size is 5 MB.`);
        return false;
      }
      return true;
    });

    const totalCount = existingAttachments.length + pendingFiles.length + valid.length;
    if (totalCount > 6) {
      toast.error('You can attach up to 6 files per post.');
      return;
    }
    setPendingFiles((prev) => [...prev, ...valid]);
  }

  function handleSelectAttachments(e) {
    addAttachmentFiles(e.target.files);
    e.target.value = '';
  }

  function handleDropAttachments(e) {
    e.preventDefault();
    setDragActive(false);
    addAttachmentFiles(e.dataTransfer?.files);
  }

  async function uploadPendingFiles(itemId) {
    if (!pendingFiles.length) return;
    const fd = new FormData();
    pendingFiles.forEach((file) => fd.append('files', file));
    const res = await fetch(apiUrl(`/committee/admin/items/${itemId}/attachments`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Attachment upload failed.');
  }

  async function removeExistingAttachment(attId) {
    if (!editingId) return;
    try {
      const res = await apiFetch(`/committee/admin/items/${editingId}/attachments/${attId}`, { method: 'DELETE' });
      setExistingAttachments(res.item?.attachments || []);
      toast.success('Attachment removed.');
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function startEdit(item) {
    setEditingId(item._id);
    setExistingAttachments(item.attachments || []);
    setPendingFiles([]);
    setForm({
      type: item.type || 'announcement',
      title: item.title || '',
      summary: item.summary || '',
      body: item.body || '',
      imageUrl: item.imageUrl || '',
      eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 10) : '',
      eventTime: item.eventTime || '',
      location: item.location || '',
      maxAttendees: item.maxAttendees || 0,
      registrationOpen: item.registrationOpen !== false,
      attendanceLink: item.attendanceLink || '',
      speaker: {
        label: item.speaker?.label || 'Keynote Speaker',
        name: item.speaker?.name || '',
        title: item.speaker?.title || '',
        bio: item.speaker?.bio || '',
        photoUrl: item.speaker?.photoUrl || ''
      },
      status: item.status || 'published'
    });
  }

  function resetForm() {
    setEditingId(null);
    setExistingAttachments([]);
    setPendingFiles([]);
    setForm(EMPTY_FORM);
  }

  async function saveItem(statusOverride) {
    if (!form.title.trim()) {
      toast.error('Title is required.');
      return;
    }
    const payload = statusOverride ? { ...form, status: statusOverride } : form;
    setSaving(true);
    try {
      let savedItem;
      if (editingId) {
        const res = await apiFetch(`/committee/admin/items/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        savedItem = res.item;
      } else {
        const res = await apiFetch('/committee/admin/items', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        savedItem = res.item;
      }

      if (pendingFiles.length > 0 && savedItem?._id) {
        await uploadPendingFiles(savedItem._id);
      }

      toast.success(
        editingId
          ? 'Updated successfully.'
          : payload.status === 'draft'
          ? 'Saved as draft.'
          : `${payload.type === 'event' ? 'Event' : 'Announcement'} published.`
      );
      resetForm();
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await saveItem();
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      const res = await apiFetch(`/committee/admin/items/${item._id}`, { method: 'DELETE' });
      toast.success(res.message);
      if (selectedItem?._id === item._id) setSelectedItem(null);
      if (attendanceView?.event?._id === item._id) setAttendanceView(null);
      if (editingId === item._id) resetForm();
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function openDetail(item) {
    setSelectedItem(item);
    setAttendanceView(null);
    if (item.type === 'event') {
      setAttLoading(true);
      try {
        const res = await apiFetch(`/committee/admin/items/${item._id}/attendance`);
        setAttendanceView(res);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setAttLoading(false);
      }
    }
  }

  function closeDetail() {
    setSelectedItem(null);
    setAttendanceView(null);
    setAttLoading(false);
  }

  async function markAttendance(recordId, status) {
    try {
      const res = await apiFetch(`/committee/admin/attendance/${recordId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      toast.success(res.message);
      setAttendanceView((prev) => prev ? {
        ...prev,
        records: prev.records.map((r) => (r._id === recordId ? { ...r, status } : r))
      } : prev);
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  }

  // Dedicated full-page detail view for a clicked Event or Announcement
  if (selectedItem) {
    const detail = attendanceView?.event || selectedItem;
    const isEvent = detail.type === 'event';
    const attachments = detail.attachments || [];
    const imageFiles = attachments.filter(isImageAttachment);
    const pdfFiles = attachments.filter((a) => !isImageAttachment(a));
    const heroImageUrl = detail.imageUrl || (imageFiles[0] ? apiUrl(`/committee/${detail._id}/attachments/${imageFiles[0]._id}`) : '');
    const extraImages = detail.imageUrl ? imageFiles : imageFiles.slice(1);
    const records = attendanceView?.records || [];

    return (
      <div className="space-y-6 animate-fadein">
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cream-200">
          <button
            type="button"
            onClick={closeDetail}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-lavender-700 hover:text-purple-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Events Management
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/announcements/${detail.slug || detail._id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cream-200 bg-white text-xs font-semibold text-purple-950 hover:bg-cream-50"
            >
              View Public Page <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => {
                closeDetail();
                startEdit(detail);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold"
            >
              <PenLine className="w-3.5 h-3.5" /> Edit
            </button>
            <button
              type="button"
              onClick={() => handleDelete(detail)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>

        {/* Event / Announcement Overview Card */}
        <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
          <div className={`grid grid-cols-1 ${heroImageUrl ? 'lg:grid-cols-12 gap-6 lg:gap-8' : ''} items-start`}>
            <div className={heroImageUrl ? 'lg:col-span-7 space-y-4 min-w-0' : 'space-y-4'}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border uppercase ${
                  isEvent
                    ? 'bg-rust-50 text-rust-800 border-rust-200'
                    : 'bg-lavender-100 text-purple-900 border-lavender-200'
                }`}>
                  {detail.type}
                </span>
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                  detail.status === 'published'
                    ? 'bg-sage-50 text-sage-800 border-sage-200'
                    : 'bg-cream-100 text-lavender-700 border-cream-200'
                }`}>
                  {detail.status}
                </span>
              </div>

              <h2 className="text-2xl font-bold text-purple-950 leading-tight">{detail.title}</h2>

              {detail.summary && (
                <p className="text-sm text-lavender-800 leading-relaxed">{detail.summary}</p>
              )}

              {detail.speaker?.name && (
                <div className="bg-cream-50/70 border border-cream-200 rounded-xl p-3.5 flex items-center gap-3.5">
                  {detail.speaker.photoUrl ? (
                    <img
                      src={detail.speaker.photoUrl}
                      alt={detail.speaker.name}
                      className="w-12 h-12 rounded-full object-cover border border-cream-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-rust-50 border border-rust-200 text-rust-700 font-bold text-sm flex items-center justify-center shrink-0">
                      {detail.speaker.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('')}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-rust-700">
                        {detail.speaker.label || 'Keynote Speaker'}
                      </span>
                      <span className="text-xs font-bold text-purple-950">{detail.speaker.name}</span>
                    </div>
                    {detail.speaker.title && <div className="text-xs text-purple-900">{detail.speaker.title}</div>}
                    {detail.speaker.bio && <div className="text-[11px] text-lavender-600">{detail.speaker.bio}</div>}
                  </div>
                </div>
              )}

              {isEvent && (
                <div className="flex flex-wrap gap-2 text-xs text-purple-950">
                  {detail.eventDate && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200">
                      <Calendar className="w-3.5 h-3.5 text-rust-700" />
                      {new Date(detail.eventDate).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  )}
                  {detail.eventTime && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200">
                      <Clock className="w-3.5 h-3.5 text-rust-700" /> {detail.eventTime}
                    </span>
                  )}
                  {detail.location && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200">
                      <MapPin className="w-3.5 h-3.5 text-rust-700" /> {detail.location}
                    </span>
                  )}
                </div>
              )}

              {detail.body && (
                <div className="text-sm text-purple-900/90 leading-relaxed whitespace-pre-line pt-2 border-t border-cream-100">
                  {detail.body}
                </div>
              )}
            </div>

            {heroImageUrl && (
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <a
                  href={heroImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit max-w-full bg-cream-50 border border-cream-200 rounded-2xl p-2 block"
                  title="Open full image"
                >
                  <img
                    src={heroImageUrl}
                    alt={detail.title}
                    className="w-auto max-w-full max-h-[380px] rounded-xl object-contain block"
                  />
                </a>
              </div>
            )}
          </div>

          {extraImages.length > 0 && (
            <div className="mt-6 pt-5 border-t border-cream-200">
              <div className="text-xs font-semibold text-purple-950 mb-3">Additional Images ({extraImages.length})</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {extraImages.map((att) => {
                  const url = apiUrl(`/committee/${detail._id}/attachments/${att._id}`);
                  return (
                    <a
                      key={att._id}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-cream-200 bg-cream-50 p-1.5 block"
                    >
                      <img src={url} alt={att.originalName} className="w-full h-40 object-contain rounded-lg bg-white block" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {pdfFiles.length > 0 && (
            <div className="mt-6 pt-5 border-t border-cream-200 space-y-2">
              <div className="text-xs font-semibold text-purple-950 mb-2">PDF Attachments ({pdfFiles.length})</div>
              {pdfFiles.map((att) => (
                <a
                  key={att._id}
                  href={apiUrl(`/committee/${detail._id}/attachments/${att._id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-cream-200 bg-cream-50 hover:border-rust-500/60 text-xs"
                >
                  <span className="flex items-center gap-2 min-w-0 font-semibold text-purple-950">
                    <FileText className="w-4 h-4 text-rust-700 shrink-0" />
                    <span className="truncate">{att.originalName}</span>
                  </span>
                  <span className="text-rust-700 font-semibold shrink-0">{formatFileSize(att.size)}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Event Check-In QR + Attendance Records */}
        {isEvent && (
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-purple-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rust-700" /> Event Attendance
                </h3>
                {!attLoading && (
                  <p className="text-xs text-lavender-700 mt-0.5 tabular-nums">
                    {records.length} total record(s) ·{' '}
                    {records.filter((r) => r.status === 'attended').length} attended ·{' '}
                    {records.filter((r) => r.status === 'applied').length} applied ·{' '}
                    {records.filter((r) => r.status === 'absent').length} absent
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => openDetail(detail)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cream-200 text-xs font-semibold text-purple-950 hover:bg-cream-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${attLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            {attLoading ? (
              <div className="skeleton h-32 rounded-xl" />
            ) : (
              <>
                {attendanceView?.event?.attendanceUrl && (
                  <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-cream-50 border border-cream-200">
                    {attendanceView.event.qrDataUrl && (
                      <div className="shrink-0 text-center space-y-2">
                        <img
                          src={attendanceView.event.qrDataUrl}
                          alt="Attendance QR Code"
                          className="w-32 h-32 rounded-xl bg-white p-1.5 border border-cream-200 mx-auto"
                        />
                        <a
                          href={attendanceView.event.qrDataUrl}
                          download={`${detail.title.replace(/[^a-z0-9]+/gi, '_')}-attendance-qr.png`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rust-700 hover:underline"
                        >
                          <Download className="w-3 h-3" /> Download QR
                        </a>
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-2 w-full">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-950">
                        <QrCode className="w-4 h-4 text-rust-700" /> Attendance Check-In Link &amp; QR Code
                      </div>
                      <p className="text-xs text-lavender-700">
                        Share this link or display the QR code at the event. Logged-in users are automatically marked as <strong>Attended</strong>.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          readOnly
                          value={attendanceView.event.attendanceUrl}
                          className="flex-1 min-w-[200px] border border-cream-200 rounded-xl px-3 py-2 text-xs bg-white text-purple-950 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(attendanceView.event.attendanceUrl);
                            toast.success('Attendance link copied!');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy Link
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {records.length === 0 ? (
                  <p className="text-xs text-lavender-700">No users have checked in for this event yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-cream-200 text-lavender-700 uppercase tracking-wider">
                          <th className="py-2.5 pr-4">Primary / Names</th>
                          <th className="py-2.5 pr-4">Persons</th>
                          <th className="py-2.5 pr-4">Email</th>
                          <th className="py-2.5 pr-4">Phone</th>
                          <th className="py-2.5 pr-4">Company</th>
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 text-right">Attendance Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-100">
                        {records.map((r) => (
                          <tr key={r._id}>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-purple-950">{r.attendeeName}</div>
                              {r.personNames?.length > 1 && (
                                <div className="text-[11px] text-lavender-700">{r.personNames.join(', ')}</div>
                              )}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-purple-950 tabular-nums whitespace-nowrap">{r.personCount || 1}</td>
                            <td className="py-3 pr-4 text-lavender-700">{r.attendeeEmail}</td>
                            <td className="py-3 pr-4 text-lavender-700 whitespace-nowrap">{r.attendeePhone || '—'}</td>
                            <td className="py-3 pr-4 text-purple-900">{r.companyId?.name || '—'}</td>
                            <td className="py-3 pr-4 text-lavender-700 whitespace-nowrap tabular-nums">
                              {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <select
                                value={r.status}
                                onChange={(e) => markAttendance(r._id, e.target.value)}
                                className={`border rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${ATTENDANCE_STATUS_CLS[r.status] || ''}`}
                              >
                                <option value="applied">Applied</option>
                                <option value="attended">Attended</option>
                                <option value="absent">Absent</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const activePostsCount = items.filter((i) => i.status === 'published').length;
  const upcomingEventsCount = items.filter(
    (i) => i.type === 'event' && (!i.eventDate || new Date(i.eventDate) >= now)
  ).length;
  const totalAttendeesCount = items.reduce((sum, i) => sum + (Number(i.attendedCount) || 0), 0);

  const filteredItems = items.filter((item) => {
    if (listFilter === 'event' && item.type !== 'event') return false;
    if (listFilter === 'announcement' && item.type !== 'announcement') return false;
    if (listFilter === 'published' && item.status !== 'published') return false;
    if (listFilter === 'draft' && item.status !== 'draft') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${item.title || ''} ${item.summary || ''} ${item.location || ''} ${item.speaker?.name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create / Edit Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold text-purple-950 text-base">
                {editingId ? 'Edit Event / Announcement' : 'New Announcement or Event'}
              </h2>
              <p className="text-xs text-lavender-600 mt-0.5">
                Publish updates or upcoming events to /announcements
              </p>
            </div>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-lavender-700 hover:text-purple-950 font-medium shrink-0">
                Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-rust-50/70 border border-rust-100">
            {[['announcement', 'Announcement', Megaphone], ['event', 'Event', Calendar]].map(([val, label, Icon]) => (
              <button
                key={val}
                type="button"
                onClick={() => setForm((p) => ({ ...p, type: val }))}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  form.type === val
                    ? 'bg-rust-700 text-white shadow-sm'
                    : 'text-purple-950 hover:bg-white/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-950 mb-1">
              Title <span className="text-rust-700">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={160}
              placeholder="Enter post or event title…"
              className={INPUT_CLS}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-950 mb-1">Short Summary</label>
            <input
              type="text"
              maxLength={300}
              placeholder="A brief one-sentence overview shown on listings…"
              className={INPUT_CLS}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-950 mb-1">Full Details &amp; Agenda</label>
            <textarea
              rows={4}
              maxLength={4000}
              placeholder="Write detailed description, agenda, or event details here…"
              className={INPUT_CLS}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </div>

          {form.type === 'event' && (
            <div className="space-y-3 pt-2 border-t border-cream-200">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-lavender-700 mb-1">Event Date</label>
                  <input
                    type="date"
                    className={INPUT_CLS}
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-lavender-700 mb-1">Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 3:00 PM"
                    className={INPUT_CLS}
                    value={form.eventTime}
                    onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Venue / Location (or Online link)"
                className={INPUT_CLS}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <div>
                <label className="block text-[11px] font-medium text-lavender-700 mb-1">
                  Custom Attendance Link (optional — leave blank to auto-generate check-in link &amp; QR)
                </label>
                <input
                  type="url"
                  placeholder="https://forms.gle/... (optional)"
                  className={INPUT_CLS}
                  value={form.attendanceLink}
                  onChange={(e) => setForm({ ...form, attendanceLink: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 items-center">
                <div>
                  <label className="block text-[11px] font-medium text-lavender-700 mb-1">Max seats (0 = unlimited)</label>
                  <input
                    type="number"
                    min={0}
                    className={INPUT_CLS}
                    value={form.maxAttendees}
                    onChange={(e) => setForm({ ...form, maxAttendees: Number(e.target.value) || 0 })}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-purple-950 font-medium pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.registrationOpen}
                    onChange={(e) => setForm({ ...form, registrationOpen: e.target.checked })}
                    className="accent-rust-700"
                  />
                  Registration open
                </label>
              </div>

              {/* Optional Speaker Details */}
              <div className="pt-3 border-t border-cream-200 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-lavender-700">
                  Speaker Details (optional)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="Label (e.g. Keynote Speaker)"
                    className={INPUT_CLS}
                    value={form.speaker?.label || ''}
                    onChange={(e) => setForm((p) => ({ ...p, speaker: { ...(p.speaker || EMPTY_FORM.speaker), label: e.target.value } }))}
                  />
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="Speaker Name"
                    className={INPUT_CLS}
                    value={form.speaker?.name || ''}
                    onChange={(e) => setForm((p) => ({ ...p, speaker: { ...(p.speaker || EMPTY_FORM.speaker), name: e.target.value } }))}
                  />
                </div>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Role / Organization (e.g. Director External Linkages, UOL)"
                  className={INPUT_CLS}
                  value={form.speaker?.title || ''}
                  onChange={(e) => setForm((p) => ({ ...p, speaker: { ...(p.speaker || EMPTY_FORM.speaker), title: e.target.value } }))}
                />
                <input
                  type="text"
                  maxLength={300}
                  placeholder="Short bio / credentials (e.g. 3+ Decades in Leadership & HR)"
                  className={INPUT_CLS}
                  value={form.speaker?.bio || ''}
                  onChange={(e) => setForm((p) => ({ ...p, speaker: { ...(p.speaker || EMPTY_FORM.speaker), bio: e.target.value } }))}
                />
                <div className="flex flex-wrap items-center gap-3">
                  {form.speaker?.photoUrl && (
                    <img
                      src={form.speaker.photoUrl}
                      alt={form.speaker.name || 'Speaker'}
                      className="w-11 h-11 rounded-full object-cover border border-cream-200 shrink-0"
                    />
                  )}
                  <label className="text-xs font-semibold text-purple-900 border border-cream-200 rounded-xl px-3 py-1.5 cursor-pointer hover:bg-cream-50">
                    {form.speaker?.photoUrl ? 'Change speaker photo' : 'Upload speaker photo'}
                    <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleSpeakerPhotoUpload} className="hidden" />
                  </label>
                  {form.speaker?.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, speaker: { ...(p.speaker || EMPTY_FORM.speaker), photoUrl: '' } }))}
                      className="text-xs font-semibold text-rose-700"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Attachments (PDFs & Images) */}
          <div className="pt-2 border-t border-cream-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-purple-950 inline-flex items-center gap-1.5">
                Attachments &amp; Media
              </span>
              <span className="text-[11px] text-lavender-600 tabular-nums">
                {existingAttachments.length + pendingFiles.length}/6
              </span>
            </div>

            <label
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDropAttachments}
              className={`flex items-center gap-2 text-xs font-medium rounded-xl px-3.5 py-3 border border-dashed cursor-pointer transition-colors ${
                dragActive
                  ? 'border-rust-700 bg-rust-50 text-rust-800'
                  : 'border-cream-300 bg-cream-50/70 hover:bg-cream-100 text-lavender-800'
              }`}
            >
              <Paperclip className="w-4 h-4 text-rust-700 shrink-0" />
              <span>Drag and drop or browse files (PDF, PNG, JPG up to 5 MB each)</span>
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleSelectAttachments}
                className="hidden"
              />
            </label>

            {existingAttachments.length > 0 && (() => {
              const existingImages = existingAttachments.filter(isImageAttachment);
              const existingPdfs = existingAttachments.filter((a) => !isImageAttachment(a));
              return (
                <div className="space-y-2.5">
                  {existingImages.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {existingImages.map((att) => {
                        const url = apiUrl(`/committee/${editingId}/attachments/${att._id}`);
                        return (
                          <div key={att._id} className="relative rounded-xl border border-cream-200 bg-cream-50 overflow-hidden">
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block bg-white p-1.5"
                              title="Open full image"
                            >
                              <img
                                src={url}
                                alt={att.originalName}
                                className="w-full h-36 object-contain rounded-lg block"
                              />
                            </a>
                            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] text-purple-950 border-t border-cream-200">
                              <span className="truncate font-medium">{att.originalName}</span>
                              <span className="text-[10px] text-lavender-600 shrink-0">{formatFileSize(att.size)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeExistingAttachment(att._id)}
                              className="absolute top-2 right-2 p-1 rounded-full bg-white/95 border border-cream-200 text-rose-700 hover:bg-rose-50 shadow-sm"
                              title="Remove attachment"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {existingPdfs.length > 0 && (
                    <ul className="space-y-1.5">
                      {existingPdfs.map((att) => (
                        <li key={att._id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs">
                          <a
                            href={apiUrl(`/committee/${editingId}/attachments/${att._id}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 min-w-0 text-purple-950 hover:text-rust-700 font-medium"
                          >
                            <FileText className="w-3.5 h-3.5 text-rust-700 shrink-0" />
                            <span className="truncate">{att.originalName}</span>
                            <span className="text-[10px] text-lavender-600 shrink-0">{formatFileSize(att.size)}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => removeExistingAttachment(att._id)}
                            className="text-rose-700 hover:bg-rose-50 p-1 rounded shrink-0"
                            title="Remove attachment"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}

            {pendingFiles.length > 0 && (() => {
              const pendingImages = pendingFiles.map((file, idx) => ({ file, idx })).filter(({ file }) => isImageAttachment(file));
              const pendingPdfs = pendingFiles.map((file, idx) => ({ file, idx })).filter(({ file }) => !isImageAttachment(file));
              return (
                <div className="space-y-2.5">
                  {pendingImages.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {pendingImages.map(({ file, idx }) => (
                        <PendingImagePreview
                          key={`${file.name}-${idx}`}
                          file={file}
                          onRemove={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                        />
                      ))}
                    </div>
                  )}

                  {pendingPdfs.length > 0 && (
                    <ul className="space-y-1.5">
                      {pendingPdfs.map(({ file, idx }) => (
                        <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                          <span className="flex items-center gap-2 min-w-0">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{file.name}</span>
                            <span className="text-[10px] opacity-75 shrink-0">{formatFileSize(file.size)} · Ready</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 hover:bg-amber-100 rounded shrink-0"
                            title="Remove queued file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Cover Image */}
          <div className="space-y-2 pt-2 border-t border-cream-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-950">Cover Image</span>
              {form.imageUrl && (
                <button type="button" onClick={() => setForm({ ...form, imageUrl: '' })} className="text-xs font-semibold text-rose-700 hover:underline">
                  Remove cover
                </button>
              )}
            </div>
            {form.imageUrl && (
              <div className="rounded-xl border border-cream-200 bg-cream-50 p-1.5 flex items-center justify-center">
                <img
                  src={form.imageUrl}
                  alt="Cover preview"
                  className="w-auto max-w-full max-h-48 rounded-lg object-contain block"
                />
              </div>
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-lavender-800 border border-cream-200 bg-cream-50/60 hover:bg-cream-100 rounded-xl px-3.5 py-2.5 cursor-pointer transition-colors">
              <ImageIcon className="w-4 h-4 text-lavender-600 shrink-0" />
              <span>{form.imageUrl ? 'Change cover image' : 'Upload Cover Image (16:9 ratio recommended)'}</span>
              <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          {/* Bottom action bar matching reference */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-cream-100">
            <select
              className="border border-cream-200 rounded-xl px-3 py-2 text-xs font-semibold bg-white text-purple-950"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              aria-label="Post status"
            >
              <option value="published">● Published</option>
              <option value="draft">○ Draft</option>
            </select>

            <div className="flex items-center gap-2">
              {!editingId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveItem('draft')}
                  className="px-3.5 py-2 rounded-xl border border-cream-200 bg-white hover:bg-cream-50 text-purple-950 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Save Draft
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {saving ? 'Saving…' : editingId ? 'Save changes' : `Publish ${form.type === 'event' ? 'Event' : 'Announcement'}`}
              </button>
            </div>
          </div>
        </form>

        {/* List of Announcements & Events */}
        <div className="lg:col-span-7 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-5">
          {/* Toolbar header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-purple-950 text-base">Events &amp; Announcements</h2>
              <p className="text-xs text-lavender-600">({items.length} total)</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-lavender-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for posts"
                  className="w-40 sm:w-44 border border-cream-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs bg-white text-purple-950 placeholder:text-lavender-400 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                />
              </div>
              <select
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value)}
                aria-label="Filter posts"
                className="border border-cream-200 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              >
                <option value="all">Filter by: All</option>
                <option value="event">Events only</option>
                <option value="announcement">Announcements</option>
                <option value="published">Published</option>
                <option value="draft">Drafts</option>
              </select>
              <button
                type="button"
                onClick={loadItems}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cream-200 text-xs font-semibold text-purple-950 hover:bg-cream-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
          </div>

          {/* 3 KPI Stat Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-cream-50/70 border border-cream-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-lavender-700">Active Posts</div>
              <div className="text-xl sm:text-2xl font-bold text-purple-950 tabular-nums mt-0.5">{activePostsCount}</div>
            </div>
            <div className="bg-cream-50/70 border border-cream-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-lavender-700">Upcoming Events</div>
              <div className="text-xl sm:text-2xl font-bold text-purple-950 tabular-nums mt-0.5">{upcomingEventsCount}</div>
            </div>
            <div className="bg-cream-50/70 border border-cream-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-lavender-700">Total Attendees</div>
              <div className="text-xl sm:text-2xl font-bold text-purple-950 tabular-nums mt-0.5">{totalAttendeesCount}</div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
            </div>
          ) : filteredItems.length === 0 ? (
            <p className="text-xs text-lavender-700 py-6 text-center">
              {items.length === 0 ? 'No announcements or events created yet.' : 'No posts match your search or filter.'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const firstImage = (item.attachments || []).find(isImageAttachment);
                const thumbUrl = item.imageUrl || (firstImage ? apiUrl(`/committee/${item._id}/attachments/${firstImage._id}`) : '');
                const dateObj = item.eventDate ? new Date(item.eventDate) : null;
                const dayNum = dateObj ? String(dateObj.getDate()).padStart(2, '0') : '';
                const monthShort = dateObj ? dateObj.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : '';
                return (
                <div
                  key={item._id}
                  onClick={() => openDetail(item)}
                  className="border border-cream-200 hover:border-lavender-400 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  {/* Thumbnail with corner badge */}
                  <div className="relative w-16 h-16 shrink-0">
                    {thumbUrl ? (
                      <div className="w-16 h-16 rounded-xl border border-cream-200 bg-cream-50 overflow-hidden">
                        <img src={thumbUrl} alt={item.title} className="w-full h-full object-cover block" />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-cream-200 bg-cream-50 flex items-center justify-center text-rust-700">
                        {item.type === 'event' ? <Calendar className="w-6 h-6" strokeWidth={1.6} /> : <Megaphone className="w-6 h-6" strokeWidth={1.6} />}
                      </div>
                    )}
                    {item.type === 'event' && dateObj ? (
                      <div className="absolute -bottom-1 -right-1 bg-white border border-cream-200 rounded-md px-1 py-0.5 text-center shadow-sm leading-none">
                        <div className="text-[10px] font-bold text-purple-950 tabular-nums">{dayNum}</div>
                        <div className="text-[8px] font-semibold text-rust-700">{monthShort}</div>
                      </div>
                    ) : item.type === 'announcement' ? (
                      <div className="absolute -bottom-1 -right-1 bg-white border border-cream-200 rounded-md p-1 shadow-sm text-rust-700">
                        <Megaphone className="w-2.5 h-2.5" strokeWidth={2} />
                      </div>
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase ${
                        item.type === 'event'
                          ? 'bg-rust-50 text-rust-800 border-rust-200'
                          : 'bg-lavender-100 text-purple-900 border-lavender-200'
                      }`}>
                        {item.type}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${
                        item.status === 'published'
                          ? 'bg-sage-50 text-sage-800 border-sage-200'
                          : 'bg-cream-100 text-lavender-700 border-cream-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'published' ? 'bg-sage-600' : 'bg-lavender-400'}`} />
                        {item.status}
                      </span>
                      {item.attachments?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-cream-200 bg-cream-50 text-purple-900">
                          <Paperclip className="w-3 h-3" /> {item.attachments.length} file{item.attachments.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-sm text-purple-950 truncate">{item.title}</div>
                    <div className="text-[11px] text-lavender-600 mt-0.5 truncate">
                      {item.eventDate
                        ? `${new Date(item.eventDate).toLocaleDateString()}`
                        : item.createdAt
                        ? `Published ${new Date(item.createdAt).toLocaleDateString()}`
                        : ''}
                      {item.location ? ` · Venue: ${item.location}` : ''}
                    </div>
                    {item.type === 'event' && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-cream-50 border border-cream-200 text-purple-950 tabular-nums">
                          <Users className="w-3 h-3 text-lavender-600" /> Applied: <strong>{item.appliedCount || 0}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-cream-50 border border-cream-200 text-purple-950 tabular-nums">
                          <Users className="w-3 h-3 text-rust-700" /> Attended: <strong>{item.attendedCount || 0}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cream-200 bg-white text-purple-950 text-xs font-semibold hover:bg-cream-50 hover:border-lavender-400 transition-colors"
                    >
                      {item.type === 'event' ? (
                        <><Users className="w-3.5 h-3.5" /> Attendance</>
                      ) : (
                        'View'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="p-2 text-purple-900 hover:bg-cream-100 rounded-lg"
                      title="Edit"
                    >
                      <PenLine className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
