import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Plus, Search, Settings, LogOut, Share2, MoreHorizontal, Menu, X } from "lucide-react";
import api from "../lib/api";
import SyncWriteLogo from "../components/SyncWriteLogo";

interface Doc {
  doc_id: string;
  title: string;
  updated_at: string;
}

export default function Dashboard() {
  const nav = useNavigate();
  const location = useLocation(); // ✅ Track active route
  const [docs, setDocs] = useState<Doc[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false); // ✅ Mobile drawer state

  const load = async () => {
    try {
      const [docsRes, meRes] = await Promise.all([
        api.get("/documents"),
        api.get("/auth/me"),
      ]);
      setDocs(docsRes.data);
      setUserName(meRes.data?.name || "");
    } catch {
      localStorage.removeItem("syncwrite_token");
      nav("/");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createDoc = async () => {
    const { data } = await api.post("/documents", { title: "Untitled Document" });
    setDocs((d) => [data, ...d]);
  };

  const logout = () => {
    localStorage.removeItem("syncwrite_token");
    nav("/");
  };

  const filteredDocs = docs.filter((d) =>
    d.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  // ✅ Navigation Items Configuration
  const navItems = [
    { name: "My Documents", path: "/dashboard", icon: FileText },
    { name: "Shared with me", path: "/shared", icon: Share2 },
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  // Helper to check active state
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-[#030712] text-white flex flex-col md:flex-row">
      
      {/* ✅ MOBILE HEADER (Visible only on small screens) */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-white/5 bg-[#020617] sticky top-0 z-20">
        <button onClick={() => setIsDrawerOpen(true)} className="text-slate-400 hover:text-white p-2 -ml-2">
          <Menu className="w-6 h-6" />
        </button>
        <SyncWriteLogo size={28} />
        <div className="w-8" /> {/* Spacer for centering */}
      </header>

      {/* ✅ DESKTOP SIDEBAR (Hidden on mobile) */}
      <aside className="hidden md:flex w-64 border-r border-white/5 bg-[#020617] p-6 flex-col fixed h-full z-10">
        <div className="mb-10">
          <SyncWriteLogo size={36} />
        </div>

        <nav className="space-y-2 flex-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors font-medium ${
                isActive(item.path)
                  ? "bg-indigo-500/10 text-indigo-400"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <item.icon className="w-4 h-4" /> {item.name}
            </Link>
          ))}
        </nav>

        <button onClick={logout} className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors mt-auto">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </aside>

      {/* ✅ MOBILE DRAWER (Slide-over) */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
            />
            {/* Drawer Panel */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-[#020617] border-r border-white/5 z-40 md:hidden flex flex-col p-6"
            >
              <div className="flex items-center justify-between mb-10">
                <SyncWriteLogo size={32} />
                <button onClick={() => setIsDrawerOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="space-y-2 flex-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsDrawerOpen(false)} // Close drawer on click
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium ${
                      isActive(item.path)
                        ? "bg-indigo-500/10 text-indigo-400"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <item.icon className="w-5 h-5" /> {item.name}
                  </Link>
                ))}
              </nav>

              <button onClick={logout} className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors mt-auto">
                <LogOut className="w-5 h-5" /> Logout
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ✅ MAIN CONTENT AREA */}
      <main className="flex-1 md:ml-64 p-4 sm:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 sm:mb-10 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-1">
                Good morning{userName ? `, ${userName}` : ""} 👋
              </h1>
              <p className="text-slate-400 text-sm sm:text-base">Here's what's happening with your documents today.</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={createDoc}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all w-full sm:w-auto justify-center"
            >
              <Plus className="w-4 h-4" /> New Document
            </motion.button>
          </div>

          <div className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            />
          </div>

          {loading ? (
            <div className="text-slate-500 text-center py-20">Loading your workspace...</div>
          ) : filteredDocs.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-2xl">
              <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">
                {search ? "No matching documents found." : "No documents yet."}
              </p>
              {!search && (
                <p className="text-slate-500 text-sm mt-1">Click "New Document" to start writing.</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredDocs.map((d, i) => (
                <Link to={`/editor/${d.doc_id}`} key={d.doc_id} className="block">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -5, transition: { duration: 0.2 } }}
                    className="bg-white/5 border border-white/5 hover:border-indigo-500/30 hover:bg-white/[0.07] p-5 rounded-xl cursor-pointer transition-all group h-full"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center group-hover:bg-indigo-500/20 transition-colors">
                        <FileText className="w-5 h-5 text-indigo-400" />
                      </div>
                      <button className="text-slate-500 hover:text-white" type="button">
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="font-semibold text-lg mb-1 truncate">{d.title}</h3>
                    <p className="text-slate-500 text-xs">
                      Edited {new Date(d.updated_at).toLocaleDateString()} at{" "}
                      {new Date(d.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}