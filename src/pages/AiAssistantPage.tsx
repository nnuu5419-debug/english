import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, RotateCcw, Send, User } from 'lucide-react';
import type { CefrLevel, ChatMessage, Lang } from '../types';
import { UI_TEXT } from '../i18n';
import { api } from '../api';

export function AiAssistantPage({
  lang,
  defaultLevel = 'A1',
  initialPrompt,
  onInitialPromptConsumed,
}: {
  lang: Lang;
  defaultLevel?: CefrLevel;
  initialPrompt?: string;
  onInitialPromptConsumed?: () => void;
}) {
  const t = UI_TEXT[lang];
  const [level, setLevel] = useState<CefrLevel>(defaultLevel);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (initialPrompt && !sentInitialRef.current) {
      sentInitialRef.current = true;
      void sendMessage(initialPrompt);
      onInitialPromptConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.askAi({
        message: trimmed,
        lang,
        level,
        history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages([
        ...nextHistory,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#152428] tracking-tight">
            {t.ai.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-xl">{t.ai.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <label className="text-xs font-medium text-slate-600">
            {t.ai.levelLabel}:
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as CefrLevel)}
              className="ml-2 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-teal-700/22 bg-white text-[#152428]"
            >
              {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#152428] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-lg cursor-pointer btn-press"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.ai.clearChat}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-teal-900/12 shadow-lg shadow-teal-950/5 flex flex-col min-h-[500px] max-h-[68vh] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="py-8">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0F6A6E] to-[#2A9D8F] text-white flex items-center justify-center mb-4 shadow-md shadow-teal-800/20">
                <Bot className="w-6 h-6" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                {t.ai.prompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className={`p-4 text-left text-sm text-[#152428] bg-[#F3F6F4] hover:bg-[#EBF4F2] border border-teal-900/12 hover:border-teal-600/35 rounded-2xl cursor-pointer card-lift btn-press animate-fade-up stagger-${Math.min(idx + 1, 5)}`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 animate-fade-up ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#EBF4F2] to-[#CFFAFE] text-[#0F6A6E] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                    m.role === 'user'
                      ? 'bg-gradient-to-br from-[#0F6A6E] to-[#1E7580] text-white'
                      : 'bg-[#F1F5FF] text-[#152428] border border-teal-900/12'
                  }`}
                >
                  {m.content}
                </div>
                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-[#152428] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-center gap-3 text-sm text-slate-500 animate-fade-up">
              <div className="w-8 h-8 rounded-xl bg-[#EBF4F2] text-[#0F6A6E] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <span>{t.ai.thinking}</span>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-teal-900/12 bg-[#FAFBFF] flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.ai.placeholder}
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-teal-700/22 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 rounded-xl cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.ai.sendBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
