import { useState, useEffect } from 'react';
import { X, Clock, RotateCcw, Loader2, History } from 'lucide-react';
import api from '../lib/api';

interface Version {
  version_id: string;
  created_at: string;
  user: { name: string };
}

interface VersionHistoryModalProps {
  docId: string;
  isOpen: boolean;
  onClose: () => void;
  onRestore: (stateBase64: string) => void;
}

export default function VersionHistoryModal({ docId, isOpen, onClose, onRestore }: VersionHistoryModalProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    api
      .get(`/documents/${docId}/versions`)
      .then((r) => setVersions(r.data))
      .catch(() => setVersions([]));
  }, [isOpen, docId]);

  const handleRestore = async (versionId: string) => {
    setRestoringId(versionId);
    try {
      const res = await api.post(`/documents/${docId}/versions/${versionId}/restore`);
      onRestore(res.data.state);
      onClose();
    } catch (err: any) {
      console.error('Restore failed', err);
      alert(err.response?.data?.error || err.message || 'Restore failed');
    } finally {
      setRestoringId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#0f172a] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white">Version History</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {versions.length === 0 ? (
            <p className="text-slate-500 text-center py-10">No versions saved yet.</p>
          ) : (
            versions.map((v) => (
              <div key={v.version_id} className="flex items-center justify-between bg-slate-800/50 p-4 rounded-lg border border-white/5 hover:border-indigo-500/30 transition">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {new Date(v.created_at).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">Saved by {v.user.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleRestore(v.version_id)}
                  disabled={restoringId === v.version_id}
                  className="flex items-center gap-2 bg-slate-700 hover:bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                >
                  {restoringId === v.version_id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
