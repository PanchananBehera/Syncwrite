import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Users, Loader2, Inbox } from "lucide-react";
import api from "../lib/api";

interface SharedDoc {
  doc_id: string;
  title: string;
  updated_at: string;
  myRole: string;
  owner: { name: string; email: string };
}

export default function SharedWithMe() {
  const nav = useNavigate();
  const [docs, setDocs] = useState<SharedDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/documents/shared-with-me")
      .then((r) => setDocs(r.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto w-full">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2">
        <Users className="w-6 h-6 text-indigo-400" /> Shared with me
      </h1>
      <p className="text-slate-400 text-sm mt-1">Documents your team has granted you access to.</p>

      {loading ? (
        <div className="flex justify-center py-20 text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : docs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Inbox className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-sm">Nothing shared with you yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {docs.map((d) => (
            <button
              key={d.doc_id}
              onClick={() => nav(`/editor/${d.doc_id}`)}
              className="text-left bg-slate-800/40 hover:bg-slate-800/80 border border-white/5 hover:border-indigo-500/40 rounded-xl p-4 transition group"
            >
              <div className="flex items-center justify-between mb-3">
                <FileText className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition" />
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  d.myRole === "EDITOR" || d.myRole === "EDIT"
                    ? "bg-green-500/15 text-green-400"
                    : "bg-amber-500/15 text-amber-400"
                }`}>
                  {d.myRole}
                </span>
              </div>
              <h3 className="font-semibold text-white truncate">{d.title}</h3>
              <p className="text-xs text-slate-500 mt-1">by {d.owner.name}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
