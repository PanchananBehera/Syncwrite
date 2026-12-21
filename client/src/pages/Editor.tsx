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
import html2pdf from 'html2pdf.js';
import {
  ArrowLeft, Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, List, ListOrdered, Quote, Undo, Redo, Loader2, Image as ImageIcon, Trash2,
  Share2, Lock, MessageSquare, History, Clock, Bot, FileDown,
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../lib/api';
import ShareModal from '../components/ShareModal';
import { CommentMark } from '../lib/CommentMark';
import CommentSidebar from '../components/CommentSidebar';
import VersionHistoryModal from '../components/VersionHistoryModal';
import PacoBotSidebar from '../components/PacoBotSidebar';
import { IndexeddbPersistence } from 'y-indexeddb';
import { WifiOff } from 'lucide-react';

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

  const bubbleBtn = (active: boolean) =>
    `p-2 rounded-lg transition-all ${
      active
        ? 'text-slate-900 bg-white/80 shadow-sm border border-white'
        : 'text-white/90 hover:text-slate-900 hover:bg-white/60 border border-transparent'
    }`;

  return (
    <BubbleMenu editor={editor} tippyOptions={{ duration: 150, maxWidth: 'none' }}>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-0.5 w-max max-w-[95vw] bg-white/15 backdrop-blur-2xl border border-white/30 rounded-2xl px-2 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] ring-1 ring-white/10">
        <button title="Bold" className={bubbleBtn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="w-4 h-4" /></button>
        <button title="Italic" className={bubbleBtn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="w-4 h-4" /></button>
        <button title="Underline" className={bubbleBtn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="w-4 h-4" /></button>
        <button title="Strikethrough" className={bubbleBtn(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="w-4 h-4" /></button>
        <button title="Code" className={bubbleBtn(editor.isActive('code'))} onClick={() => editor.chain().focus().toggleCode().run()}><span className="text-xs font-mono px-1">{'</>'}</span></button>

        <span className="w-px h-5 bg-white/30 mx-1" />

        <button title="Bullet list" className={bubbleBtn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="w-4 h-4" /></button>
        <button title="Numbered list" className={bubbleBtn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="w-4 h-4" /></button>
        <button title="Quote" className={bubbleBtn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="w-4 h-4" /></button>

        <span className="w-px h-5 bg-white/30 mx-1" />

        <button
          title="Add Comment"
          className={bubbleBtn(false)}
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

        <span className="w-px h-5 bg-white/30 mx-1" />

        <button title="Clear formatting" className={bubbleBtn(false)} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <span className="text-xs font-semibold px-1">Aa</span>
        </button>
      </div>
    </BubbleMenu>
  );
}

// ✅ Premium overlapping avatar stack — live updates from Yjs awareness
function AvatarStack({ provider }: { provider: HocuspocusProvider }) {
  const [users, setUsers] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(1);

  useEffect(() => {
    const awareness = provider?.awareness;
    if (!awareness) return;

    const updateUsers = () => {
      const states = awareness.getStates();
      const list = Array.from(states.values())
        .map((s: any) => s?.user)
        .filter(Boolean);
      setUsers(list);
      setTotalCount(Math.max(states.size, 1));
    };

    awareness.on('change', updateUsers);
    updateUsers();

    return () => {
      awareness.off('change', updateUsers);
    };
  }, [provider]);

  const visibleUsers = users.slice(0, 4);
  const overflow = Math.max(totalCount - visibleUsers.length, 0);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center -space-x-2">
        {visibleUsers.map((u: any, i: number) => (
          <motion.div
            key={(u.name || 'user') + i}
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
      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
        {totalCount} active
      </span>
    </div>
  );
}

// ✅ EditorInner — now accepts isConnected + onExportPDF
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
      {/* ✅ PREMIUM HEADER */}
      <header className="border-b border-white/5 bg-[#020617]/70 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
        {/* LEFT — back + live status */}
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

          {/* Live dot */}
          <div className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border border-white/10 bg-white/5">
            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={isConnected ? 'text-green-400' : 'text-red-400'}>{isConnected ? 'Live' : 'Offline'}</span>
          </div>
        </div>

        {/* RIGHT — segmented pill + avatars + AI + Share */}
        <div className="flex items-center gap-3">

          {/* Segmented utility pill (editors/owners only) */}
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

          {/* Viewer read-only badge */}
          {myRole === 'VIEWER' && (
            <div className="flex items-center gap-2 bg-slate-800 text-slate-300 text-xs px-3 py-1.5 rounded-lg border border-white/10">
              <Lock className="w-3 h-3" /> Read Only
            </div>
          )}

          {/* Avatar stack (replaces "2 active") */}
          <AvatarStack provider={provider} />

          {/* AI hero pill — visible to everyone (viewers can summarize too) */}
          <button
            onClick={() => setShowPacoBot(!showPacoBot)}
            className={`ai-shimmer relative text-white text-sm font-semibold px-4 py-1.5 rounded-xl flex items-center gap-2 transition-all hover:scale-[1.03] shadow-lg shadow-indigo-500/30 ${showPacoBot ? 'ring-2 ring-white/40' : ''}`}
          >
            <Bot className="w-4 h-4" /> SyncWrite AI
          </button>

          {/* Share CTA (inverted white button) */}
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
          <CommentSidebar ydoc={ydoc} me={me} colorFromId={colorFromId} />
        )}
      </main>
    </div>
  );
}

// ✅ Parent Editor — now tracks connection + export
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
  const [isConnected, setIsConnected] = useState(false); // ✅ NEW

  useEffect(() => {
    if (!docId) return;
    const token = localStorage.getItem('syncwrite_token');
    const hocuspocus = new HocuspocusProvider({
      url: import.meta.env.VITE_COLLAB_URL || 'ws://localhost:1234',
      name: docId,
      token: token || '',
      document: ydoc,
      onConnect: () => { console.log('✅ Connected'); setIsConnected(true); },
      onDisconnect: () => { console.log('❌ Disconnected'); setIsConnected(false); },
      onStatus: ({ status }) => setIsConnected(status === 'connected'), // ✅ tracks reconnects
    });
    setProvider(hocuspocus);
    return () => hocuspocus.destroy();
  }, [docId, ydoc]);

  useEffect(() => {
    api.get('/auth/me').then((r) => setMe({ name: r.data.name, id: r.data.id })).catch(() => setMe({ name: 'Guest', id: 'guest-' + Math.random() }));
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

  // ✅ Export current document to PDF (keeps dark theme)
  const handleExportPDF = () => {
    const element = document.querySelector('.ProseMirror');
    if (!element) return;
    const opt = {
      margin: 1,
      filename: 'syncwrite-document.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, backgroundColor: '#030712' },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
    };
    html2pdf().set(opt).from(element).save();
  };

  if (!provider || !me) return <div className="min-h-screen bg-[#030712] flex items-center justify-center text-white"><Loader2 className="w-6 h-6 animate-spin mr-2" /> Connecting...</div>;

  return (
    <>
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
        isConnected={isConnected}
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