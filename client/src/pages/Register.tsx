import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, UserPlus } from "lucide-react";
import api from "../lib/api";
import SyncWriteLogo from "../components/SyncWriteLogo";

export default function Register() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      await api.post("/auth/register", { name: name.trim(), email: email.trim(), password });
      nav("/");
    } catch (r: any) {
      setErr(
        r.response?.data?.error ||
          (!r.response ? "Unable to reach server. Please check your connection." : "Registration failed")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#030712] text-white overflow-hidden relative">
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-[120px]" />

      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative z-10">
        <SyncWriteLogo size={46} showTagline />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Start your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
              workspace.
            </span>
          </h1>
          <p className="text-slate-400 text-lg max-w-md">
            Join thousands of teams writing together, in real time, with zero lost characters.
          </p>
        </motion.div>
        <footer className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
          <span>© 2027 SyncWrite.</span>
          <span className="text-slate-600">Built for the future by</span>
          <span className="italic bg-gradient-to-r from-violet-400 via-fuchsia-400 to-teal-300 bg-clip-text text-transparent font-semibold tracking-tight">
            Panchanan Behera
          </span>
        </footer>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-10">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
            <h2 className="text-2xl font-bold mb-2">Create your account</h2>
            <p className="text-slate-400 text-sm mb-8">It takes less than a minute.</p>
            {err && <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm mb-6">{err}</div>}
            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="text-xs font-medium text-slate-400 mb-2 block">Full Name</label>
                <input className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400 mb-2 block">Email Address</label>
                <input type="email" className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" placeholder="xyz@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400 mb-2 block">Password</label>
                <input type="password" minLength={8} className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" placeholder="min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button disabled={loading} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50">
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Create Account <UserPlus className="w-4 h-4" /></>}
              </button>
            </form>
            <p className="text-slate-400 text-sm mt-8 text-center">
              Already have an account? <Link to="/" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
