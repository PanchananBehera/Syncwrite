import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent, BubbleMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Image from '@tiptap/extension-image';
import Underline from '@tiptap/extension-underline';
import { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';
import { yXmlFragmentToProseMirrorRootNode } from 'y-prosemirror';
import { IndexeddbPersistence } from 'y-indexeddb';
import html2pdf from 'html2pdf.js';
import {
  ArrowLeft, Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, List, ListOrdered, Quote, Undo, Redo, Loader2, Image as ImageIcon, Trash2,
  Share2, Lock, MessageSquare, History, Clock, Bot, FileDown, WifiOff,
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../lib/api';
import ShareModal from '../components/ShareModal';
import { CommentMark } from '../lib/CommentMark';
import CommentSidebar from '../components/CommentSidebar';
import VersionHistoryModal from '../components/VersionHistoryModal';
import PacoBotSidebar from '../components/PacoBotSidebar';

function colorFromId(s: string): string {
  const palette = ['#8b5cf6','#22c55e','#f59e0b','#ef4444','#06b6d4','#ec4899','#14b8a6','#3b82f6','#a855f7','#84cc16','#f97316','#e11d48'];
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16;
  return palette[Math.abs(h) % palette.length];
}

function useEditorTick(editor: any) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const onTx = () => setTick((t) => t + 1);
    editor.on('transaction', onTx);
    return () => { editor.off('transaction', onTx); };
  }, [editor]);
}

const btn = (active: boolean) =>
  `p-2 rounded-md transition ${
    active
      ? 'text-indigo-300 bg-indigo-500/20 border border-indigo-400/40'
      : 'text-slate-400 hover:text-white hover:bg-white/10 border border-transparent'
  }`;

function Toolbar({ editor }: { editor: any }) {
  useEditorTick(editor);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => editor.chain().focus().setImage({ src: ev.target?.result as string }).run();
      reader.readAsDataURL(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!editor) return null;
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-[#020617] px-4 py-2 sticky top-0 z-10">
      <button title="Bold (Ctrl+B)" className={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="w-4 h-4" /></button>
      <button title="Italic (Ctrl+I)" className={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="w-4 h-4" /></button>
      <button title="Underline (Ctrl+U)" className={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="w-4 h-4" /></button>
      <button title="Strikethrough" className={btn(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="w-4 h-4" /></button>

      <span className="w-px h-5 bg-white/10 mx-1" />

      <button title="Heading 1" className={btn(editor.isActive('heading', { level: 1 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="w-4 h-4" /></button>
      <button title="Heading 2" className={btn(editor.isActive('heading', { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="w-4 h-4" /></button>

      <span className="w-px h-5 bg-white/10 mx-1" />

      <button title="Bullet list" className={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="w-4 h-4" /></button>
      <button title="Numbered list" className={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="w-4 h-4" /></button>
      <button title="Quote" className={btn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="w-4 h-4" /></button>

      <span className="w-px h-5 bg-white/10 mx-1" />

      <button title="Insert image" className={btn(false)} onClick={() => fileInputRef.current?.click()}><ImageIcon className="w-4 h-4" /></button>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

      <span className="w-px h-5 bg-white/10 mx-1" />

      <button title="Undo (Ctrl+Z)" className={btn(false)} onClick={() => editor.chain().focus().undo().run()}><Undo className="w-4 h-4" /></button>
      <button title="Redo (Ctrl+Y)" className={btn(false)} onClick={() => editor.chain().focus().redo().run()}><Redo className="w-4 h-4" /></button>
      <button title="Clear all" className={btn(false)} onClick={() => editor.chain().focus().clearContent().run()}><Trash2 className="w-4 h-4" /></button>
    </div>
  );
}

function SelectionBubble({ editor, ydoc, me }: { editor: any; ydoc: Y.Doc; me: { name: string; id: string } }) {
  useEditorTick(editor);
  if (!editor) return null;
  return (
    <BubbleMenu editor={editor} tippyOptions={{ duration: 150 }}>
      <div className="flex items-center gap-1 bg-[#0b1220] border border-white/10 rounded-xl px-2 py-1.5 shadow-2xl shadow-black/50 backdrop-blur">
        <button title="Bold" className={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="w-4 h-4" /></button>
        <button title="Italic" className={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="w-4 h-4" /></button>
        <button title="Underline" className={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="w-4 h-4" /></button>
        <button title="Strikethrough" className={btn(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="w-4 h-4" /></button>
        <button title="Code" className={btn(editor.isActive('code'))} onClick={() => editor.chain().focus().toggleCode().run()}><span className="text-xs font-mono px-1">{'</>'}</span></button>

        <span className="w-px h-5 bg-white/10 mx-0.5" />

        <button title="Bullet list" className={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="w-4 h-4" /></button>
        <button title="Numbered list" className={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="w-4 h-4" /></button>
        <button title="Quote" className={btn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="w-4 h-4" /></button>

        <span className="w-px h-5 bg-white/10 mx-0.5" />

        <button
          title="Add Comment"
          className={btn(false)}
          onClick={() => {
            const id = crypto.randomUUID();
            const text = window.prompt('Enter your comment:');
            if (text) {
              editor.chain().focus().setMark('comment', { id }).run();
              const commentsMap = ydoc.getMap('comments');
              commentsMap.set(id, {
                text,
                author: me.name,
                color: colorFromId(me.id),
                timestamp: Date.now(),
              });
            }
          }}
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-white/10 mx-0.5" />

        <button title="Clear formatting" className={btn(false)} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <span className="text-xs font-semibold px-1">Aa</span>
        </button>
      </div>
    </BubbleMenu>
  );
}

function AvatarStack({ provider }: { provider: HocuspocusProvider }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const awareness = provider.awareness;
    if (!awareness) return;
    const onChange = () => setTick((t) => t + 1);
    awareness.on('change', onChange);
    return () => {
      awareness.off('change', onChange);
    };
  }, [provider]);

  const states = provider.awareness?.getStates();
  const allUsers = states
    ? Array.from(states.values())
        .map((s: any) => s?.user)
        .filter(Boolean)
    : [];
  const users = allUsers.slice(0, 4);
  const totalCount = allUsers.length || (states?.size ?? 0);
  const overflow = Math.max(0, totalCount - users.length);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center -space-x-2">
        {users.map((u: any, i: number) => (
          <motion.div
            key={u.name + i}
            initial={{ opacity: 0, scale: 0.6, x: -6 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ delay: i * 0.06, type: 'spring', stiffness: 300, damping: 20 }}
            whileHover={{ y: -3, scale: 1.08 }}
            className="relative"
            title={u.name}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white ring-2 ring-[#020617]"
              style={{ backgroundColor: u.color || '#6366f1', boxShadow: `0 0 10px ${u.color}55` }}
            >
              {u.name.charAt(0).toUpperCase()}
            </div>
          </motion.div>
        ))}
        {overflow > 0 && (
          <div className="w-7 h-7 rounded-full bg-slate-700 ring-2 ring-[#020617] flex items-center justify-center text-[10px] font-semibold text-slate-300">
            +{overflow}
          </div>
        )}
      </div>

      <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 px-2.5 py-1 rounded-full border border-white/10 bg-white/5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        {totalCount} active
      </span>
    </div>
  );
}

function EditorInner({
  provider, ydoc, me, onBack, isOwner, myRole, onShare, onSaveVersion, onOpenHistory, setEditorRef,
  showPacoBot, setShowPacoBot, isConnected, onExportPDF,
}: {
  provider: HocuspocusProvider;
  ydoc: Y.Doc;
  me: { name: string; id: string };
  onBack: () => void;
  isOwner: boolean;
  myRole: string;
  onShare: () => void;
  onSaveVersion: () => void;
  onOpenHistory: () => void;
  setEditorRef: (editor: any) => void;
  showPacoBot: boolean;
  setShowPacoBot: (v: boolean) => void;
  isConnected: boolean;
  onExportPDF: () => void;
}) {
  const editor = useEditor({
    editable: myRole !== 'VIEWER' && myRole !== 'VIEW',
    extensions: [
      StarterKit.configure({ history: false }),
      Underline,
      Collaboration.configure({ document: ydoc }),
      CollaborationCursor.configure({ provider, user: { name: me.name, color: colorFromId(me.id) } }),
      Image.configure({ inline: false, allowBase64: true }),
      CommentMark,
    ],
    editorProps: {
      attributes: {
        class: 'prose prose-invert max-w-none focus:outline-none min-h-[500px] p-4 text-white',
      },
    },
  });

  useEffect(() => {
    setEditorRef(editor);
    return () => setEditorRef(null);
  }, [editor, setEditorRef]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(myRole !== 'VIEWER' && myRole !== 'VIEW');
    }
  }, [editor, myRole]);

  if (!editor) return <div className="min-h-screen bg-[#030712] flex items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading editor...</div>;

  return (
    <div className="min-h-screen bg-[#030712] text-white flex flex-col">
      <header className="border-b border-white/5 bg-[#020617]/70 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="group flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <span className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-white/10 group-hover:-translate-x-0.5 transition-all">
              <ArrowLeft className="w-4 h-4" />
            </span>
            <span className="hidden sm:inline text-sm font-medium">Dashboard</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border border-white/10 bg-white/5">
            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={isConnected ? 'text-green-400' : 'text-red-400'}>{isConnected ? 'Live' : 'Offline'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {myRole !== 'VIEWER' && myRole !== 'VIEW' && (
            <div className="hidden md:flex items-center rounded-xl border border-white/10 bg-white/5 backdrop-blur divide-x divide-white/10">
              <button onClick={onSaveVersion} className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Save
              </button>
              <button onClick={onOpenHistory} className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> History
              </button>
              <button onClick={onExportPDF} className="px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <FileDown className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          )}

          {(myRole === 'VIEWER' || myRole === 'VIEW') && (
            <div className="flex items-center gap-2 bg-slate-800 text-slate-300 text-xs px-3 py-1.5 rounded-lg border border-white/10">
              <Lock className="w-3 h-3" /> Read Only
            </div>
          )}

          <AvatarStack provider={provider} />

          <button
            onClick={() => setShowPacoBot(!showPacoBot)}
            className={`ai-shimmer relative text-white text-sm font-semibold px-4 py-1.5 rounded-xl flex items-center gap-2 transition-all hover:scale-[1.03] shadow-lg shadow-indigo-500/30 ${showPacoBot ? 'ring-2 ring-white/40' : ''}`}
          >
            <Bot className="w-4 h-4" /> SyncWrite AI
          </button>

          {isOwner && (
            <button
              onClick={onShare}
              className="flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold px-4 py-1.5 rounded-xl transition-all hover:scale-[1.03] shadow-lg"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          )}
        </div>
      </header>

      <Toolbar editor={editor} />

      <main className="flex-1 flex max-w-7xl mx-auto w-full p-8 gap-6">
        <div className="flex-1">
          <SelectionBubble editor={editor} ydoc={ydoc} me={me} />
          <EditorContent editor={editor} />
        </div>

        {showPacoBot ? (
          <PacoBotSidebar editor={editor} />
        ) : (
          <CommentSidebar ydoc={ydoc} me={me} />
        )}
      </main>
    </div>
  );
}

export default function Editor() {
  const { docId } = useParams();
  const nav = useNavigate();
  const [provider, setProvider] = useState<HocuspocusProvider | null>(null);
  const [ydoc] = useState(() => new Y.Doc());
  const [me, setMe] = useState<{ name: string; id: string } | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [myRole, setMyRole] = useState<string>('VIEWER');
  const [showShare, setShowShare] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showPacoBot, setShowPacoBot] = useState(false);
  const [editorRef, setEditorRef] = useState<any>(null);
  const [savingVersion, setSavingVersion] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isNetworkOnline, setIsNetworkOnline] = useState(navigator.onLine);

  useEffect(() => {
    let cancelled = false;

    const checkConnection = async () => {
      if (!navigator.onLine) {
        if (!cancelled) setIsNetworkOnline(false);
        return;
      }
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 2000);
      try {
        await fetch('https://www.gstatic.com/generate_204', {
          method: 'GET',
          mode: 'no-cors',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!cancelled) setIsNetworkOnline(true);
      } catch {
        if (!cancelled) setIsNetworkOnline(false);
      } finally {
        window.clearTimeout(timeout);
      }
    };

    const handleOffline = () => setIsNetworkOnline(false);
    const handleOnline = () => {
      void checkConnection();
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    void checkConnection();
    const interval = window.setInterval(() => {
      void checkConnection();
    }, 3000);

    return () => {
      cancelled = true;
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!docId) return;
    const token = localStorage.getItem('syncwrite_token');

    const hocuspocus = new HocuspocusProvider({
      url: 'ws://localhost:1234',
      name: docId,
      token: token || '',
      document: ydoc,
      onConnect: () => { console.log('✅ Connected'); setIsConnected(true); },
      onDisconnect: () => { console.log('❌ Disconnected'); setIsConnected(false); },
      onStatus: ({ status }) => setIsConnected(status === 'connected'),
    });

    const indexeddbProvider = new IndexeddbPersistence(docId, ydoc);
    indexeddbProvider.on('synced', () => {
      console.log('✅ Content loaded from offline storage (IndexedDB)');
    });

    setProvider(hocuspocus);
    return () => {
      hocuspocus.destroy();
      indexeddbProvider.destroy();
    };
  }, [docId, ydoc]);

  useEffect(() => {
    api.get('/auth/me')
      .then((r) => setMe({ name: r.data.name, id: r.data.id }))
      .catch(() => setMe({ name: 'Guest', id: 'guest-' + Math.random() }));
  }, []);

  useEffect(() => {
    if (!docId) return;
    const fetchPermissions = () => {
      api.get(`/documents/${docId}/permissions`).then((r) => {
        setIsOwner(r.data.isOwner);
        setMyRole(r.data.myRole || 'VIEWER');
      }).catch(() => {});
    };
    fetchPermissions();
    const permMap = ydoc.getMap('permissionsSync');
    permMap.observe(fetchPermissions);
    return () => permMap.unobserve(fetchPermissions);
  }, [docId, ydoc]);

  const handleSaveVersion = async () => {
    if (!editorRef || savingVersion) return;
    setSavingVersion(true);
    try {
      const state = Y.encodeStateAsUpdate(ydoc);
      let binary = '';
      for (let i = 0; i < state.length; i++) binary += String.fromCharCode(state[i]);
      const base64 = btoa(binary);
      await api.post(`/documents/${docId}/versions`, { state: base64 });
      alert('✅ Version saved successfully!');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to save version');
    } finally {
      setSavingVersion(false);
    }
  };

  const handleRestoreVersion = (stateBase64: string) => {
    if (!editorRef) return;
    const binaryString = atob(stateBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    const tempDoc = new Y.Doc();
    Y.applyUpdate(tempDoc, bytes);
    const rootNode = yXmlFragmentToProseMirrorRootNode(tempDoc.getXmlFragment('default'), editorRef.schema);
    editorRef.commands.setContent(rootNode.toJSON());
  };

  const handleExportPDF = async () => {
    const htmlContent =
      editorRef?.getHTML?.() ?? document.querySelector('.ProseMirror')?.innerHTML;
    if (!htmlContent) return;

    const container = document.createElement('div');
    container.className = 'pdf-export-root';
    container.innerHTML = htmlContent;
    container.style.backgroundColor = '#030712';
    container.style.color = '#f8fafc';
    container.style.fontFamily = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    container.style.fontSize = '14px';
    container.style.lineHeight = '1.65';
    container.style.padding = '24px';
    container.style.minHeight = '100px';
    container.style.boxSizing = 'border-box';

    const opt = {
      margin: [0.5, 0.5, 0.5, 0.5] as [number, number, number, number],
      filename: 'syncwrite-document.pdf',
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#030712',
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc: Document) => {
          clonedDoc
            .querySelectorAll('style, link[rel="stylesheet"]')
            .forEach((node) => node.remove());

          const style = clonedDoc.createElement('style');
          style.textContent = `
            html, body {
              background-color: #030712 !important;
              color: #f8fafc !important;
              margin: 0;
              padding: 0;
            }
            .html2pdf__overlay {
              opacity: 1 !important;
              background-color: #030712 !important;
            }
            .html2pdf__container {
              background-color: #030712 !important;
            }
            .pdf-export-root {
              background-color: #030712;
              color: #f8fafc;
              font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
              line-height: 1.65;
            }
            .pdf-export-root h1 { font-size: 26px; font-weight: 700; margin: 0.75em 0 0.4em; color: #ffffff; }
            .pdf-export-root h2 { font-size: 20px; font-weight: 600; margin: 0.75em 0 0.35em; color: #f8fafc; }
            .pdf-export-root h3 { font-size: 16px; font-weight: 600; margin: 0.7em 0 0.3em; color: #e2e8f0; }
            .pdf-export-root p { margin: 0 0 0.75em; color: #e2e8f0; }
            .pdf-export-root ul { list-style-type: disc; padding-left: 1.5rem; margin: 0.75rem 0; color: #e2e8f0; }
            .pdf-export-root ol { list-style-type: decimal; padding-left: 1.5rem; margin: 0.75rem 0; color: #e2e8f0; }
            .pdf-export-root li { margin: 0.25rem 0; }
            .pdf-export-root blockquote {
              border-left: 3px solid #475569;
              padding-left: 1rem;
              margin: 0.75rem 0;
              color: #cbd5e1;
              font-style: italic;
            }
            .pdf-export-root code {
              background-color: #1e293b;
              color: #e2e8f0;
              padding: 0.15em 0.35em;
              border-radius: 4px;
              font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
              font-size: 0.9em;
            }
            .pdf-export-root pre {
              background-color: #0f172a;
              color: #e2e8f0;
              padding: 12px;
              border-radius: 8px;
              overflow-x: auto;
            }
            .pdf-export-root img {
              max-width: 100%;
              height: auto;
              border-radius: 12px;
              border: 1px solid #334155;
              margin: 1rem 0;
            }
            .pdf-export-root a { color: #818cf8; text-decoration: underline; }
            .pdf-export-root strong { color: #ffffff; font-weight: 700; }
            .pdf-export-root .collaboration-cursor__caret,
            .pdf-export-root .collaboration-cursor__label { display: none !important; }
          `;
          clonedDoc.head.appendChild(style);
        },
      },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
      pagebreak: { mode: ['css', 'legacy'] },
    };

    try {
      await html2pdf().set(opt).from(container).save();
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Failed to export PDF. Please check the console for details.');
    }
  };

  if (!provider || !me) return <div className="min-h-screen bg-[#030712] flex items-center justify-center text-white"><Loader2 className="w-6 h-6 animate-spin mr-2" /> Connecting...</div>;

  const isFullyConnected = isConnected && isNetworkOnline;

  return (
    <>
      {!isFullyConnected && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500/90 text-black text-sm font-medium px-4 py-2 flex items-center justify-center gap-2 shadow-lg backdrop-blur">
          <WifiOff className="w-4 h-4" />
          You are offline. Changes will sync automatically when you reconnect.
        </div>
      )}

      <EditorInner
        provider={provider}
        ydoc={ydoc}
        me={me}
        onBack={() => nav('/dashboard')}
        isOwner={isOwner}
        myRole={myRole}
        onShare={() => setShowShare(true)}
        onSaveVersion={handleSaveVersion}
        onOpenHistory={() => setShowHistory(true)}
        setEditorRef={setEditorRef}
        showPacoBot={showPacoBot}
        setShowPacoBot={setShowPacoBot}
        isConnected={isFullyConnected}
        onExportPDF={handleExportPDF}
      />
      <ShareModal
        docId={docId!}
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        onShared={() => ydoc.getMap('permissionsSync').set('updatedAt', Date.now())}
      />
      <VersionHistoryModal
        docId={docId!}
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        onRestore={handleRestoreVersion}
      />
    </>
  );
}
