import React, { useEffect, useState, useCallback } from 'react';
import {
  Megaphone, Calendar, Users, PenLine, Trash2, CheckCircle2, RefreshCw, X, Paperclip, FileText, Image as ImageIcon, Copy, QrCode, Download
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

export default function AdminCommitteePanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const [attendanceView, setAttendanceView] = useState(null); // { event, records }
  const [attLoading, setAttLoading] = useState(false);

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

  function handleSelectAttachments(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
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
      status: item.status || 'published'
    });
  }

  function resetForm() {
    setEditingId(null);
    setExistingAttachments([]);
    setPendingFiles([]);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Title is required.');
      return;
    }
    setSaving(true);
    try {
      let savedItem;
      if (editingId) {
        const res = await apiFetch(`/committee/admin/items/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form)
        });
        savedItem = res.item;
      } else {
        const res = await apiFetch('/committee/admin/items', {
          method: 'POST',
          body: JSON.stringify(form)
        });
        savedItem = res.item;
      }

      if (pendingFiles.length > 0 && savedItem?._id) {
        await uploadPendingFiles(savedItem._id);
      }

      toast.success(editingId ? 'Updated successfully.' : `${form.type === 'event' ? 'Event' : 'Announcement'} published.`);
      resetForm();
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      const res = await apiFetch(`/committee/admin/items/${item._id}`, { method: 'DELETE' });
      toast.success(res.message);
      if (attendanceView?.event?._id === item._id) setAttendanceView(null);
      if (editingId === item._id) resetForm();
      await loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function openAttendance(item) {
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create / Edit Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-purple-950">
              {editingId ? 'Edit Committee Post' : 'New Announcement or Event'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-lavender-700 hover:text-purple-950 font-medium">
                Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[['announcement', 'Announcement', Megaphone], ['event', 'Event', Calendar]].map(([val, label, Icon]) => (
              <button
                key={val}
                type="button"
                onClick={() => setForm((p) => ({ ...p, type: val }))}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  form.type === val
                    ? 'bg-rust-700 text-white border-rust-700'
                    : 'bg-cream-50 text-purple-950 border-cream-200 hover:bg-cream-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            maxLength={160}
            placeholder="Title *"
            className={INPUT_CLS}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <input
            type="text"
            maxLength={300}
            placeholder="Short summary (shown on tile)"
            className={INPUT_CLS}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
          />

          <textarea
            rows={4}
            maxLength={4000}
            placeholder="Full details / agenda…"
            className={INPUT_CLS}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
          />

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
            </div>
          )}

          {/* Attachments (PDFs & Images) */}
          <div className="pt-2 border-t border-cream-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-lavender-700 inline-flex items-center gap-1">
                <Paperclip className="w-3.5 h-3.5" /> Attachments (PDF / Images)
              </span>
              <span className="text-[11px] text-lavender-600 tabular-nums">
                {existingAttachments.length + pendingFiles.length} / 6
              </span>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-900 border border-dashed border-lavender-300 bg-cream-50/70 hover:bg-cream-100 rounded-xl px-3.5 py-2 cursor-pointer transition-colors">
              <Paperclip className="w-3.5 h-3.5 text-rust-700" />
              Attach PDF or image files (max 5 MB each)
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleSelectAttachments}
                className="hidden"
              />
            </label>

            {existingAttachments.length > 0 && (
              <ul className="space-y-1.5">
                {existingAttachments.map((att) => (
                  <li key={att._id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-cream-50 border border-cream-200 text-xs">
                    <a
                      href={apiUrl(`/committee/${editingId}/attachments/${att._id}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 min-w-0 text-purple-950 hover:text-rust-700 font-medium"
                    >
                      {att.mimeType === 'application/pdf' ? <FileText className="w-3.5 h-3.5 text-rust-700 shrink-0" /> : <ImageIcon className="w-3.5 h-3.5 text-rust-700 shrink-0" />}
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

            {pendingFiles.length > 0 && (
              <ul className="space-y-1.5">
                {pendingFiles.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    <span className="flex items-center gap-2 min-w-0">
                      {f.type === 'application/pdf' ? <FileText className="w-3.5 h-3.5 shrink-0" /> : <ImageIcon className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{f.name}</span>
                      <span className="text-[10px] opacity-75 shrink-0">{formatFileSize(f.size)} · Ready</span>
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="text-xs font-semibold text-purple-900 border border-cream-200 rounded-xl px-3 py-2 cursor-pointer hover:bg-cream-50">
              {form.imageUrl ? 'Change cover image' : 'Upload cover image'}
              <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleImageUpload} className="hidden" />
            </label>
            {form.imageUrl && (
              <button type="button" onClick={() => setForm({ ...form, imageUrl: '' })} className="text-xs font-semibold text-rose-700">
                Remove cover
              </button>
            )}
            <select
              className="border border-cream-200 rounded-xl px-3 py-2 text-xs bg-white text-purple-950"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : editingId ? 'Save changes' : `Publish ${form.type === 'event' ? 'Event' : 'Announcement'}`}
          </button>
        </form>

        {/* List of Announcements & Events */}
        <div className="lg:col-span-7 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-purple-950">Website Committee Posts ({items.length})</h2>
              <p className="text-xs text-lavender-700">Published items appear as tiles on /committee.</p>
            </div>
            <button
              type="button"
              onClick={loadItems}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cream-200 text-xs font-semibold text-purple-950 hover:bg-cream-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
            </div>
          ) : items.length === 0 ? (
            <p className="text-xs text-lavender-700">No announcements or events created yet.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item._id} className="border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase ${
                        item.type === 'event'
                          ? 'bg-rust-50 text-rust-800 border-rust-200'
                          : 'bg-lavender-100 text-purple-900 border-lavender-200'
                      }`}>
                        {item.type}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${
                        item.status === 'published'
                          ? 'bg-sage-50 text-sage-800 border-sage-200'
                          : 'bg-cream-100 text-lavender-700 border-cream-200'
                      }`}>
                        {item.status}
                      </span>
                      {item.attachments?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-cream-200 bg-cream-50 text-purple-900">
                          <Paperclip className="w-3 h-3" /> {item.attachments.length} file{item.attachments.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-sm text-purple-950 truncate">{item.title}</div>
                    {item.type === 'event' && (
                      <div className="text-xs text-lavender-700 mt-0.5 tabular-nums">
                        {item.eventDate ? `${new Date(item.eventDate).toLocaleDateString()} · ` : ''}
                        Applied: <strong>{item.appliedCount || 0}</strong> · Attended: <strong>{item.attendedCount || 0}</strong>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.type === 'event' && (
                      <button
                        type="button"
                        onClick={() => openAttendance(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ink-900 text-sand-50 text-xs font-semibold hover:bg-rust-700 transition-colors"
                      >
                        <Users className="w-3.5 h-3.5" /> Attendance
                      </button>
                    )}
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
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Attendance Table */}
      {(attLoading || attendanceView) && (
        <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-purple-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-rust-700" />
                Event Attendance: {attendanceView?.event?.title || 'Loading…'}
              </h3>
              {attendanceView && (
                <p className="text-xs text-lavender-700 mt-0.5 tabular-nums">
                  {attendanceView.records.length} total record(s) ·{' '}
                  {attendanceView.records.filter((r) => r.status === 'attended').length} attended ·{' '}
                  {attendanceView.records.filter((r) => r.status === 'applied').length} applied ·{' '}
                  {attendanceView.records.filter((r) => r.status === 'absent').length} absent
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setAttendanceView(null)}
              className="p-1.5 rounded-lg border border-cream-200 text-lavender-700 hover:text-purple-950"
              aria-label="Close attendance"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {attLoading ? (
            <div className="skeleton h-28 rounded-xl" />
          ) : (
            <>
              {/* Attendance Link & Scannable QR Code */}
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
                        download={`${attendanceView.event.title.replace(/[^a-z0-9]+/gi, '_')}-attendance-qr.png`}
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

              {attendanceView.records.length === 0 ? (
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
                  {attendanceView.records.map((r) => (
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
