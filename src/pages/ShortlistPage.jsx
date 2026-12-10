import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Download, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { apiFetch, getToken, apiUrl } from '../utils/api';
import CompanyCard from '../components/CompanyCard';
import { PAGE_CONTAINER } from '../utils/layout';

export default function ShortlistPage() {
  const { user, shortlist, toggleShortlist, refreshMe } = useAuth();
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    if (!shortlist?.length) { setCompanies([]); return; }

    if (user) {
      apiFetch('/auth/shortlist-companies')
        .then(d => {
          setCompanies(d.companies || []);
          // The server prunes saves for companies that no longer exist; sync the navbar count.
          if ((d.shortlist || []).length !== shortlist.length) refreshMe();
        })
        .catch(() => {});
      return;
    }

    // Guests: resolve saved ids against the public directory and drop dead saves.
    apiFetch('/companies?limit=50')
      .then(d => {
        const byId = new Map((d.companies || []).map(c => [String(c._id), c]));
        setCompanies(shortlist.map(id => byId.get(String(id))).filter(Boolean));
        shortlist.forEach(id => { if (!byId.has(String(id))) toggleShortlist(id); });
      })
      .catch(() => {});
  }, [shortlist.map(String).join(','), user?.id]);

  async function handleExport() {
    const res = await fetch(apiUrl('/auth/export-data'), { headers: { Authorization: `Bearer ${getToken()}` } });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gsha-user-data.json';
    a.click();
    toast.success('Exported your account data (JSON)');
  }

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <div className="text-xs font-medium text-purple-700 mb-1">My account</div>
          <h1 className="text-2xl font-semibold text-purple-950 flex items-center gap-2.5">
            <Bookmark className="w-5 h-5 text-purple-700" strokeWidth={1.5} /> My Shortlist
          </h1>
        </div>
        {user && (
          <button onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-cream-200 bg-white rounded-xl text-xs font-semibold text-purple-900 hover:bg-cream-100 transition-colors">
            <Download className="w-3.5 h-3.5" /> Export My Data (JSON)
          </button>
        )}
      </div>

      {!user && (
        <div className="bg-cream-100 border border-cream-200 rounded-2xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-purple-950">Your shortlist is saved on this device</p>
            <p className="text-xs text-lavender-700 mt-0.5">
              Sign in to sync these saved companies to your account and access them on other devices.
            </p>
          </div>
          <Link
            to="/login?type=buyer&next=/shortlist"
            className="btn-press inline-flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Sign In <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {companies.length === 0 ? (
        <div className="bg-white border border-cream-200 rounded-2xl p-14 text-center shadow-card">
          <Bookmark className="w-10 h-10 text-lavender-300 mx-auto mb-4" />
          <p className="font-bold text-purple-950 mb-1.5">No companies shortlisted yet</p>
          <p className="text-sm text-lavender-700 mb-6">Browse the directory and click the bookmark icon to save companies for later.</p>
          <Link to="/directory" className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink-900 hover:bg-ink-800 text-sand-50 rounded-xl text-sm font-bold transition-colors">
            Browse Directory <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 auto-rows-fr">
          {companies.map(c => <CompanyCard key={c._id} company={c} />)}
        </div>
      )}
    </div>
  );
}
