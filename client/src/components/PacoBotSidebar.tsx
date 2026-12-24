import { useState } from 'react';
import { Bot, Sparkles, BookOpen, CheckCircle, Volume2, Square, Loader2, FileText, Copy, Check } from 'lucide-react';
import api from '../lib/api';

interface PacoBotProps {
  editor: any;
}

export default function PacoBotSidebar({ editor }: PacoBotProps) {
  const [response, setResponse] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  const getDocText = () => editor?.getText() || '';
  const getSelectedText = () => {
    const { from, to } = editor?.state.selection || {};
    return editor?.state.doc.textBetween(from, to, ' ') || getDocText();
  };

  const handleAction = async (action: string) => {
    const text = (action === 'SUMMARIZE' || action === 'GRAMMAR' ? getDocText() : getSelectedText()).trim();
    if (!text) {
      setResponse('');
      setError('Please select some text or type in the document first.');
      return;
    }

    setLoading(action);
    setResponse('');
    setError('');
    try {
      const res = await api.post('/ai/generate', { action, text });
      setResponse(res.data.text);
    } catch (err: any) {
      const serverMessage = err?.response?.data?.error;
      setError(serverMessage || 'Could not reach SyncWrite AI. Make sure the API server is running.');
    } finally {
      setLoading('');
    }
  };

  const speak = () => {
    if (!response) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(response);
    utterance.pitch = 0.4;
    utterance.rate = 0.85;
    utterance.volume = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const insertIntoDoc = () => {
    if (!response || !editor) return;
    editor.chain().focus().insertContent(response + '\n\n').run();
  };

  const copyResponse = async () => {
    if (!response) return;
    try {
      await navigator.clipboard.writeText(response);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors on non-secure origins
    }
  };

  const HEADING_COLORS = [
    { dot: 'bg-cyan-400', text: 'text-cyan-300' },
    { dot: 'bg-violet-400', text: 'text-violet-300' },
    { dot: 'bg-emerald-400', text: 'text-emerald-300' },
    { dot: 'bg-amber-400', text: 'text-amber-300' },
    { dot: 'bg-rose-400', text: 'text-rose-300' },
    { dot: 'bg-sky-400', text: 'text-sky-300' },
  ];

  const renderFormattedResponse = (text: string) => {
    const lines = text.split('\n').filter((line) => line.trim() !== '');
    let bulletIndex = 0;

    return (
      <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
        {lines.map((rawLine, idx) => {
          const line = rawLine.trim();
          const isBullet = line.startsWith('• ');
          const content = isBullet ? line.slice(2).trim() : line;
          const colonIdx = content.indexOf(':');
          const hasLabel = isBullet && colonIdx > 0 && colonIdx < 36;

          if (isBullet) {
            const palette = HEADING_COLORS[bulletIndex % HEADING_COLORS.length];
            bulletIndex += 1;

            return (
              <div key={idx} className="flex items-start gap-2.5">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${palette.dot}`} />
                <p className="flex-1">
                  {hasLabel ? (
                    <>
                      <span className={`font-semibold ${palette.text}`}>
                        {content.slice(0, colonIdx + 1)}
                      </span>
                      {content.slice(colonIdx + 1)}
                    </>
                  ) : (
                    content
                  )}
                </p>
              </div>
            );
          }

          return (
            <p key={idx} className="text-slate-200">
              {content}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-80 border-l border-white/10 bg-[#020617] flex flex-col h-full">
      <div className="p-4 border-b border-white/10 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-bold text-white">SyncWrite AI</h3>
          <p className="text-xs text-slate-500">Your AI writing co-pilot</p>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 gap-2 border-b border-white/10">
        <button
          onClick={() => handleAction('SUMMARIZE')}
          disabled={!!loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-indigo-600/20 hover:text-indigo-400 text-slate-300 text-sm px-3 py-2 rounded-lg transition border border-white/5 disabled:opacity-50"
        >
          {loading === 'SUMMARIZE' ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
          Summarize Document
        </button>
        <button
          onClick={() => handleAction('GRAMMAR')}
          disabled={!!loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-indigo-600/20 hover:text-indigo-400 text-slate-300 text-sm px-3 py-2 rounded-lg transition border border-white/5 disabled:opacity-50"
        >
          {loading === 'GRAMMAR' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
          Fix Grammar
        </button>
        <button
          onClick={() => handleAction('REWRITE')}
          disabled={!!loading}
          className="flex items-center gap-2 bg-slate-800 hover:bg-indigo-600/20 hover:text-indigo-400 text-slate-300 text-sm px-3 py-2 rounded-lg transition border border-white/5 disabled:opacity-50"
        >
          {loading === 'REWRITE' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Rewrite Selection
        </button>
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        {error ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-sm text-red-300 whitespace-pre-wrap">
            {error}
          </div>
        ) : response ? (
          <div className="space-y-3">
            <div className="bg-slate-900/70 border border-indigo-500/25 rounded-xl p-4 shadow-inner">
              {renderFormattedResponse(response)}
            </div>
            <div className="flex gap-2">
              <button onClick={speak} disabled={speaking} className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-indigo-600 text-white text-xs font-medium py-2 rounded-lg transition">
                {speaking ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                {speaking ? 'Speaking...' : 'Read Aloud'}
              </button>
              {speaking && (
                <button onClick={stopSpeaking} className="px-3 bg-red-500/20 text-red-400 text-xs py-2 rounded-lg hover:bg-red-500/30">
                  Stop
                </button>
              )}
              <button onClick={copyResponse} className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-indigo-600 text-white text-xs py-2 px-3 rounded-lg transition" title="Copy response">
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
              <button onClick={insertIntoDoc} className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-indigo-600 text-white text-xs py-2 px-3 rounded-lg transition" title="Insert into doc">
                <FileText className="w-3 h-3" />
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center text-slate-500 text-sm mt-10">
            <Bot className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>Select text or use the buttons above to ask SyncWrite AI for help.</p>
          </div>
        )}
      </div>
    </div>
  );
}
