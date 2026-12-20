import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { MessageSquare, Send } from 'lucide-react';

interface Comment {
  id: string;
  text: string;
  author: string;
  color: string;
  timestamp: number;
}

interface CommentSidebarProps {
  ydoc: Y.Doc;
  me: { name: string; id: string };
}

export default function CommentSidebar({ ydoc, me }: CommentSidebarProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [replyText, setReplyText] = useState('');
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);

  useEffect(() => {
    const commentsMap = ydoc.getMap('comments');

    const updateComments = () => {
      const newComments: Comment[] = [];
      commentsMap.forEach((value: any, key: string) => {
        newComments.push({ id: key, ...value });
      });
      newComments.sort((a, b) => b.timestamp - a.timestamp);
      setComments(newComments);
    };

    commentsMap.observe(updateComments);
    updateComments();

    return () => commentsMap.unobserve(updateComments);
  }, [ydoc]);

  const handleSend = () => {
    if (!replyText.trim() || !activeCommentId) return;
    const commentsMap = ydoc.getMap('comments');
    const existing = (commentsMap.get(activeCommentId) as Partial<Comment>) || {};
    const nextText = existing.text
      ? `${existing.text}\n\n${me.name}: ${replyText.trim()}`
      : `${me.name}: ${replyText.trim()}`;
    commentsMap.set(activeCommentId, { ...existing, text: nextText });
    setReplyText('');
  };

  return (
    <div className="w-80 border-l border-white/10 bg-[#020617] flex flex-col h-full">
      <div className="p-4 border-b border-white/10 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-indigo-400" />
        <h3 className="font-bold text-white">Comments ({comments.length})</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {comments.length === 0 ? (
          <p className="text-slate-500 text-sm text-center mt-10">No comments yet. Highlight text to add one!</p>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveCommentId(c.id)}
              className={`p-3 rounded-lg border cursor-pointer transition ${
                activeCommentId === c.id ? 'bg-indigo-500/10 border-indigo-500/50' : 'bg-slate-800/50 border-white/5 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: c.color }}>
                  {c.author.charAt(0)}
                </div>
                <span className="text-sm font-medium text-white">{c.author}</span>
                <span className="text-xs text-slate-500 ml-auto">{new Date(c.timestamp).toLocaleTimeString()}</span>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{c.text}</p>
            </div>
          ))
        )}
      </div>

      {activeCommentId && (
        <div className="p-4 border-t border-white/10 bg-[#0f172a]">
          <div className="flex gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply to comment..."
              className="flex-1 bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button onClick={handleSend} className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-lg transition">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
