import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Leaf, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import type { AssistantStatus, Product } from '../types';
import { FallbackImage } from './FallbackImage';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  products?: Product[];
  modeLabel?: string;
}

const QUICK_PROMPTS = [
  'Suggest a party outfit under ₹2000.',
  'Show me sustainable cotton dresses.',
  'Which shoes go with blue jeans?',
  'Suggest an outfit for college.'
];

export function AIChatbot({ contextProductId }: { contextProductId?: number | null }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hi! I am the EcoStyle AI Shopping Assistant. Ask me for outfits, budgets, sustainable fabrics, or alternatives from our live catalogue.'
    }
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && !status) {
      api
        .get('/assistant/status')
        .then((res) => setStatus(res.data))
        .catch(() => setStatus(null));
    }
  }, [open, status]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/assistant/chat', {
        message: query,
        contextProductId: contextProductId ?? null
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          products: data.recommendedProducts || [],
          modeLabel: data.modeLabel
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: getApiErrorMessage(err, 'Unable to reach the assistant right now. Make sure the backend API is running.')
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI shopping assistant' : 'Open AI shopping assistant'}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-forest-800 px-4 py-3.5 text-sm font-semibold text-white shadow-float transition hover:scale-105 hover:bg-forest-900"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? 'Close' : 'EcoStyle AI Stylist'}</span>
      </button>

      {open && (
        <aside
          aria-label="AI Shopping Assistant"
          className="fixed bottom-20 right-4 z-40 flex h-[540px] max-h-[78vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-float sm:right-5"
        >
          {/* Header */}
          <div className="bg-forest-800 px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-400/25 text-sage-200">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-sans text-sm font-semibold leading-tight">EcoStyle Stylist</h3>
                  <p className="text-[11px] text-sage-200">Live Catalogue Assistant</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-full p-1 text-cream-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {status && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-cream-100">
                <Sparkles className="h-3 w-3 text-sage-200" />
                {status.label}
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-cream-50 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'rounded-br-sm bg-forest-700 text-white'
                      : 'rounded-bl-sm border border-cream-300 bg-white text-forest-900'
                  }`}
                >
                  {msg.text}
                  {msg.modeLabel && (
                    <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wide text-forest-700/50">
                      {msg.modeLabel}
                    </p>
                  )}
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 grid w-full grid-cols-1 gap-2">
                    {msg.products.map((p) => (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-xl border border-cream-300 bg-white p-2 transition hover:border-sage-400 hover:shadow-sm"
                      >
                        <FallbackImage
                          src={p.primaryImage}
                          alt={p.name}
                          className="h-14 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-forest-900">{p.name}</p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-forest-700/75">
                            <span className="font-bold text-forest-900">
                              {formatINR(p.effectivePrice)}
                            </span>
                            {p.sustainability.isSustainablePick && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-100 px-1.5 py-0.5 text-[10px] font-medium text-forest-800">
                                <Leaf className="h-2.5 w-2.5" /> Eco
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-forest-700/70">
                <span className="h-2 w-2 animate-bounce rounded-full bg-sage-400" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-sage-400 [animation-delay:0.12s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-sage-400 [animation-delay:0.24s]" />
                Searching catalogue...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-cream-200 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full border border-sage-200 bg-sage-50 px-2.5 py-1 text-[11px] font-medium text-forest-800 transition hover:bg-sage-100"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-cream-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about outfits, eco picks, budget..."
              className="flex-1 rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-sm text-forest-900 placeholder:text-forest-900/40 focus:border-forest-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-700 text-white transition hover:bg-forest-800 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
