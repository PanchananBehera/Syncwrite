import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Eye, EyeOff } from "lucide-react";
import api from "../lib/api";
import SyncWriteLogo, { SyncWriteIcon } from "../components/SyncWriteLogo";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const { data } = await api.post("/auth/login", { email: email.trim(), password });
      localStorage.setItem("syncwrite_token", data.token);
      nav("/dashboard");
    } catch (r: any) {
      setErr(
        r.response?.data?.error ||
          (!r.response ? "Unable to reach server. Please check your connection." : "Login failed")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#030712] text-white overflow-hidden relative">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-[120px]" />

      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative z-10">
        <SyncWriteLogo size={46} showTagline />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Collaborate in <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
              real-time.
            </span>
          </h1>
          <p className="text-slate-400 text-lg max-w-md">
            The next-generation document editor built for teams who move fast. Zero latency, infinite possibilities.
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
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
            <div className="flex items-center gap-3.5 mb-6 pb-5 border-b border-white/10">
              <motion.div
                initial={{ rotate: -8, scale: 0.9 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="relative shrink-0"
              >
                <div className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-[#7B5CFF] via-purple-500 to-[#1DE9B6] opacity-55 blur-md" />
                <div className="relative p-1 rounded-2xl bg-slate-950/80 border border-white/15">
                  <SyncWriteIcon size={36} />
                </div>
              </motion.div>
              <div className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-tight">
                  <span className="text-[#7B5CFF]">Sync</span>
                  <span className="text-white">write</span>
                </span>
                <span className="text-[11px] font-mono tracking-wide text-slate-400 mt-1">
                  Write together, in sync
                </span>
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-2">Welcome back</h2>
            <p className="text-slate-400 text-sm mb-8">Enter your credentials to access your workspace.</p>

            {err && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm mb-6">
                {err}
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="text-xs font-medium text-slate-400 mb-2 block">Email Address</label>
                <input
                  type="email"
                  className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                  placeholder="xyz@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400 mb-2 block">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full bg-slate-900/50 border border-white/10 rounded-lg px-4 py-3 pr-11 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Sign In <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>

            <p className="text-slate-400 text-sm mt-8 text-center">
              Don't have an account? <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-medium">Create one now</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
