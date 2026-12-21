import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Plus, Search, Settings, LogOut, Share2, MoreHorizontal, Menu, X, Pencil, Trash2, ExternalLink } from "lucide-react";
import api from "../lib/api";
import SyncWriteLogo from "../components/SyncWriteLogo";

interface Doc {
  doc_id: string;
  title: string;
  updated_at: string;
  owner_id?: string;
}

export default function Dashboard() {
  const nav = useNavigate();
  const location = useLocation(); // ✅ Track active route
  const [docs, setDocs] = useState<Doc[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false); // ✅ Mobile drawer state

  // Create Document modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  // Three-dots menu state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Rename modal state
  const [renameDoc, setRenameDoc] = useState<Doc | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [renameError, setRenameError] = useState("");
  const [renaming, setRenaming] = useState(false);

  // Delete modal state
  const [deleteDoc, setDeleteDoc] = useState<Doc | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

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

  // Close dropdown menu when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuId(null);
        setIsCreateOpen(false);
        setRenameDoc(null);
        setDeleteDoc(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const openCreateModal = () => {
    setNewDocTitle("");
    setCreateError("");
    setIsCreateOpen(true);
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newDocTitle.trim();
    if (!title) {
      setCreateError("Please enter a document name.");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      const { data } = await api.post("/documents", { title });
      setDocs((d) => [data, ...d]);
      setIsCreateOpen(false);
      setNewDocTitle("");
    } catch (err: any) {
      setCreateError(err?.response?.data?.error || "Failed to create document.");
    } finally {
      setCreating(false);
    }
  };

  const openRenameModal = (doc: Doc) => {
    setOpenMenuId(null);
    setRenameDoc(doc);
    setRenameTitle(doc.title);
    setRenameError("");
  };

  const handleRenameDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameDoc) return;
    const title = renameTitle.trim();
    if (!title) {
      setRenameError("Please enter a document name.");
      return;
    }
    setRenaming(true);
    setRenameError("");
    try {
      const { data } = await api.patch(`/documents/${renameDoc.doc_id}`, { title });
      setDocs((prev) =>
        prev.map((d) => (d.doc_id === renameDoc.doc_id ? { ...d, title: data.title, updated_at: data.updated_at } : d))
      );
      setRenameDoc(null);
    } catch (err: any) {
      setRenameError(err?.response?.data?.error || "Failed to rename document.");
    } finally {
      setRenaming(false);
    }
  };

  const openDeleteModal = (doc: Doc) => {
    setOpenMenuId(null);
    setDeleteDoc(doc);
    setDeleteError("");
  };

  const handleDeleteDoc = async () => {
    if (!deleteDoc) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete(`/documents/${deleteDoc.doc_id}`);
      setDocs((prev) => prev.filter((d) => d.doc_id !== deleteDoc.doc_id));
      setDeleteDoc(null);
    } catch (err: any) {
      setDeleteError(err?.response?.data?.error || "Failed to delete document.");
    } finally {
      setDeleting(false);
    }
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
              onClick={openCreateModal}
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
                <motion.div
                  key={d.doc_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -5, transition: { duration: 0.2 } }}
                  className="relative bg-white/5 border border-white/5 hover:border-indigo-500/30 hover:bg-white/[0.07] p-5 rounded-xl cursor-pointer transition-all group h-full"
                  onClick={() => nav(`/editor/${d.doc_id}`)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center group-hover:bg-indigo-500/20 transition-colors">
                      <FileText className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div
                      className="relative"
                      ref={openMenuId === d.doc_id ? menuRef : null}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label="Document options"
                        aria-expanded={openMenuId === d.doc_id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId((prev) => (prev === d.doc_id ? null : d.doc_id));
                        }}
                        className="p-1.5 -mr-1.5 -mt-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      >
                        <MoreHorizontal className="w-5 h-5 sm:w-4 sm:h-4" />
                      </button>

                      <AnimatePresence>
                        {openMenuId === d.doc_id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -4 }}
                            transition={{ duration: 0.12 }}
                            className="absolute right-0 top-full mt-1.5 w-44 max-w-[calc(100vw-2rem)] bg-[#0f172a] border border-white/10 rounded-xl shadow-2xl shadow-black/50 py-1.5 z-30"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                nav(`/editor/${d.doc_id}`);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                            >
                              <ExternalLink className="w-4 h-4 text-slate-400" />
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => openRenameModal(d)}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-200 hover:bg-white/10 hover:text-white transition-colors text-left"
                            >
                              <Pencil className="w-4 h-4 text-slate-400" />
                              Rename
                            </button>
                            <div className="my-1 border-t border-white/10" />
                            <button
                              type="button"
                              onClick={() => openDeleteModal(d)}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors text-left"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <h3 className="font-semibold text-lg mb-1 truncate">{d.title}</h3>
                  <p className="text-slate-500 text-xs">
                    Edited {new Date(d.updated_at).toLocaleDateString()} at{" "}
                    {new Date(d.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ✅ CREATE DOCUMENT MODAL */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-[#0f172a] border border-white/10 rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">New Document</h2>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateDoc} className="space-y-4">
                <div>
                  <label htmlFor="new-doc-title" className="block text-sm font-medium text-slate-300 mb-1.5">
                    Document name
                  </label>
                  <input
                    id="new-doc-title"
                    type="text"
                    autoFocus
                    value={newDocTitle}
                    onChange={(e) => {
                      setNewDocTitle(e.target.value);
                      if (createError) setCreateError("");
                    }}
                    placeholder="e.g. Project Proposal"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                  />
                  {createError && <p className="text-red-400 text-xs mt-1.5">{createError}</p>}
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 px-5 py-2 rounded-lg text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    {creating ? "Creating..." : "Create"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ✅ RENAME DOCUMENT MODAL */}
      <AnimatePresence>
        {renameDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRenameDoc(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-[#0f172a] border border-white/10 rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Rename Document</h2>
                <button
                  type="button"
                  onClick={() => setRenameDoc(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleRenameDoc} className="space-y-4">
                <div>
                  <label htmlFor="rename-doc-title" className="block text-sm font-medium text-slate-300 mb-1.5">
                    New name
                  </label>
                  <input
                    id="rename-doc-title"
                    type="text"
                    autoFocus
                    value={renameTitle}
                    onChange={(e) => {
                      setRenameTitle(e.target.value);
                      if (renameError) setRenameError("");
                    }}
                    placeholder="Enter document name"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                  />
                  {renameError && <p className="text-red-400 text-xs mt-1.5">{renameError}</p>}
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRenameDoc(null)}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={renaming}
                    className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 px-5 py-2 rounded-lg text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    {renaming ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ✅ DELETE DOCUMENT MODAL */}
      <AnimatePresence>
        {deleteDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteDoc(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-[#0f172a] border border-white/10 rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-semibold text-white">Delete Document</h2>
                <button
                  type="button"
                  onClick={() => setDeleteDoc(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-slate-300 text-sm mb-4">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-white">"{deleteDoc.title}"</span>? This action cannot be undone.
              </p>
              {deleteError && <p className="text-red-400 text-xs mb-4">{deleteError}</p>}
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteDoc(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteDoc}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-all"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}