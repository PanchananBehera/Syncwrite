import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Hash, LogOut, ShieldCheck, Loader2 } from "lucide-react";
import api from "../lib/api";

export default function Settings() {
  const nav = useNavigate();
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/auth/me").then((r) => setMe(r.data)).finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("syncwrite_token");
    nav("/login");
  };

  if (loading) return <div className="flex justify-center py-20 text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  return (
    <div className="p-6 sm:p-8 max-w-2xl mx-auto w-full">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-indigo-400" /> Settings
      </h1>
      <p className="text-slate-400 text-sm mt-1">Manage your account.</p>

      <div className="mt-6 bg-slate-800/40 border border-white/5 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-4 pb-4 border-b border-white/5">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xl font-bold text-white">
            {me?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-white text-lg">{me?.name}</p>
            <p className="text-sm text-slate-400">{me?.email}</p>
          </div>
        </div>

        <Row icon={<Mail className="w-4 h-4" />} label="Email" value={me?.email} />
        <Row icon={<User className="w-4 h-4" />} label="Role" value={me?.role} />
        <Row icon={<Hash className="w-4 h-4" />} label="User ID" value={me?.id} mono />
      </div>

      <button
        onClick={handleLogout}
        className="mt-6 flex items-center justify-center gap-2 w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold py-3 rounded-xl border border-red-500/20 transition"
      >
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </div>
  );
}

function Row({ icon, label, value, mono }: any) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-slate-400">{icon} {label}</span>
      <span className={`text-white ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}
