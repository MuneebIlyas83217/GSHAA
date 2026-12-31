import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Megaphone, Calendar, MapPin, Users, Paperclip, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CommitteePage() {
  const [filter, setFilter] = useState('all'); // 'all' | 'announcement' | 'event'
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === 'all' ? '' : `?type=${filter}`;
      const res = await apiFetch(`/committee${qs}`);
      setItems(res.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    document.title = 'Announcements & Events — Gujranwala Software House Association';
    loadItems();
  }, [loadItems]);

  return (
    <div className={`${PAGE_CONTAINER} pt-10 pb-16 animate-fadein`}>
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rust-700 mb-2">
          <Megaphone className="w-3.5 h-3.5" /> Website Committee
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-purple-950">Announcements &amp; Events</h1>
        <p className="text-sm text-lavender-700 mt-1.5 max-w-2xl">
          Official updates, PDFs, and upcoming events from GSHA. Click any tile to view full details, download attachments, or apply for an event.
        </p>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mt-5">
          {[
            ['all', 'All Updates'],
            ['announcement', 'Announcements'],
            ['event', 'Events']
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                filter === val
                  ? 'bg-ink-900 text-sand-50 border-ink-900'
                  : 'bg-white text-purple-950 border-cream-200 hover:border-lavender-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton h-64 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-cream-200 rounded-2xl p-10 text-center shadow-card">
          <Megaphone className="w-8 h-8 text-lavender-400 mx-auto mb-2" />
          <div className="font-semibold text-purple-950">No updates yet</div>
          <p className="text-xs text-lavender-700 mt-1">Check back soon for announcements and events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {items.map((item) => {
            const isEvent = item.type === 'event';
            const attCount = item.attachments?.length || 0;

            return (
              <Link
                key={item._id}
                to={`/announcements/${item.slug || item._id}`}
                className="group bg-white border border-cream-200 rounded-2xl shadow-card overflow-hidden flex flex-col hover:border-rust-500/60 hover:shadow-lg transition-all"
              >
                {item.imageUrl ? (
                  <div className="h-44 bg-cream-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className={`h-24 flex items-center justify-center ${
                    isEvent ? 'bg-rust-50 text-rust-700' : 'bg-cream-100 text-purple-900'
                  }`}>
                    {isEvent ? <Calendar className="w-8 h-8 opacity-70" /> : <Megaphone className="w-8 h-8 opacity-70" />}
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      isEvent
                        ? 'bg-rust-50 text-rust-800 border-rust-200'
                        : 'bg-lavender-100 text-purple-900 border-lavender-200'
                    }`}>
                      {isEvent ? <Calendar className="w-3 h-3" /> : <Megaphone className="w-3 h-3" />}
                      {isEvent ? 'Event' : 'Announcement'}
                    </span>
                    <span className="text-[11px] text-lavender-600 tabular-nums">
                      {formatDate(item.eventDate || item.createdAt)}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-purple-950 leading-snug group-hover:text-rust-700 transition-colors line-clamp-2">
                    {item.title}
                  </h2>

                  {(item.summary || item.body) && (
                    <p className="text-xs text-lavender-700 leading-relaxed line-clamp-2">
                      {item.summary || item.body}
                    </p>
                  )}

                  <div className="pt-3 mt-auto border-t border-cream-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-lavender-700">
                    <div className="flex flex-wrap items-center gap-3 min-w-0">
                      {isEvent && item.location && (
                        <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                          <MapPin className="w-3 h-3 text-rust-700 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </span>
                      )}
                      {isEvent && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3 h-3 text-rust-700 shrink-0" />
                          {item.attendeeCount || 0}
                        </span>
                      )}
                      {attCount > 0 && (
                        <span className="inline-flex items-center gap-1 font-medium text-purple-900 tabular-nums">
                          <Paperclip className="w-3 h-3 text-rust-700 shrink-0" />
                          {attCount} file{attCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-rust-700 shrink-0">
                      Read more <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
