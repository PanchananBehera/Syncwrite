import { useState, useEffect } from 'react';
import { X, UserPlus, Eye, Edit3, Loader2, Link2, Check } from 'lucide-react';
import api from '../lib/api';

interface ShareModalProps {
  docId: string;
  isOpen: boolean;
  onClose: () => void;
  onShared?: () => void;
}

export default function ShareModal({ docId, isOpen, onClose, onShared }: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'VIEW' | 'EDIT'>('VIEW');
  const [permissions, setPermissions] = useState<any[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const inviteLink = `${window.location.origin}/editor/${docId}`;

  const copyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(inviteLink);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = inviteLink;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) throw new Error('Copy failed');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMsg('Could not copy link');
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    api
      .get(`/documents/${docId}/permissions`)
      .then((r) => {
        setIsOwner(r.data.isOwner);
        setPermissions(r.data.permissions);
      })
      .catch(() => {});
  }, [isOpen, docId]);

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      await api.post(`/documents/${docId}/share`, { email, role });
      setEmail('');
      const r = await api.get(`/documents/${docId}/permissions`);
      setPermissions(r.data.permissions);
      onShared?.();
      setMsg('Shared successfully!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err: any) {
      setMsg(err.response?.data?.error || 'Failed to share');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#0f172a] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Share Document</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isOwner && (
          <form onSubmit={handleShare} className="mb-6 space-y-3">
            <input
              type="email"
              placeholder="Enter email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRole('VIEW')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition ${
                  role === 'VIEW' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                <Eye className="w-4 h-4" /> Can View
              </button>
              <button
                type="button"
                onClick={() => setRole('EDIT')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition ${
                  role === 'EDIT' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                <Edit3 className="w-4 h-4" /> Can Edit
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><UserPlus className="w-4 h-4" /> Share</>}
            </button>
            <button
              type="button"
              onClick={copyLink}
              className="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-white font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2"
            >
              {copied ? <><Check className="w-4 h-4 text-emerald-400" /> Invite Link Copied!</> : <><Link2 className="w-4 h-4" /> Copy Invite Link</>}
            </button>
            {msg && <p className={`text-sm text-center ${msg === 'Shared successfully!' ? 'text-green-400' : 'text-red-400'}`}>{msg}</p>}
          </form>
        )}

        <div className="space-y-2 max-h-60 overflow-y-auto">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">People with access</h3>
          {permissions.map((p: any) => (
            <div key={p.user_id} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                  {p.user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{p.user.name}</p>
                  <p className="text-xs text-slate-400">{p.user.email}</p>
                </div>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${p.role === 'EDIT' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-700 text-slate-300'}`}>
                {p.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
