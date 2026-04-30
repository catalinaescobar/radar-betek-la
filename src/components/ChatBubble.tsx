import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Msg = { role: 'user' | 'assistant'; content: string };

const STORAGE_KEY = 'betek_chat_history_v1';
const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-betek`;

const WELCOME: Msg = {
  role: 'assistant',
  content:
    '¡Hola! 👋 Soy el asistente de **BeTek Radar IA**. Puedo ayudarte con:\n\n• Cómo funcionan los diagnósticos\n• Planes y precios\n• Programas de formación\n• Cómo empezar\n\n¿En qué te ayudo?',
};

export function ChatBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(() => {
    if (typeof window === 'undefined') return [WELCOME];
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [WELCOME];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {}
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Msg = { role: 'user', content: text };
    const next = [...messages.filter((m) => m !== WELCOME || messages.length === 1 ? true : true), userMsg];
    setMessages([...messages, userMsg]);
    setInput('');
    setLoading(true);

    // Send full conversation (excluding the synthetic welcome on first turn it's fine to include)
    const payloadMessages = [...messages, userMsg].map((m) => ({ role: m.role, content: m.content }));

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: payloadMessages }),
      });

      if (resp.status === 429) {
        setMessages((p) => [
          ...p,
          { role: 'assistant', content: 'Demasiadas preguntas seguidas 😅 — espera unos segundos e intenta de nuevo.' },
        ]);
        setLoading(false);
        return;
      }
      if (resp.status === 402) {
        setMessages((p) => [
          ...p,
          {
            role: 'assistant',
            content:
              'El asistente está temporalmente fuera de servicio. Escríbele a Ingrid por WhatsApp: https://wa.me/573005171997',
          },
        ]);
        setLoading(false);
        return;
      }
      if (!resp.ok || !resp.body) {
        throw new Error('respuesta inválida');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let assistantSoFar = '';
      let started = false;
      let done = false;

      while (!done) {
        const { value, done: rd } = await reader.read();
        if (rd) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf('\n')) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(json);
            const delta = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (delta) {
              assistantSoFar += delta;
              if (!started) {
                started = true;
                setMessages((p) => [...p, { role: 'assistant', content: assistantSoFar }]);
              } else {
                setMessages((p) =>
                  p.map((m, i) => (i === p.length - 1 ? { ...m, content: assistantSoFar } : m)),
                );
              }
            }
          } catch {
            buf = line + '\n' + buf;
            break;
          }
        }
      }

      if (!started) {
        setMessages((p) => [
          ...p,
          { role: 'assistant', content: 'No pude generar respuesta. Intenta de nuevo.' },
        ]);
      }
    } catch (err) {
      console.error('chat error', err);
      setMessages((p) => [
        ...p,
        {
          role: 'assistant',
          content:
            'Tuve un problema técnico 😕. Intenta de nuevo o escríbele a Ingrid por WhatsApp: https://wa.me/573005171997',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  // simple markdown -> html (bold, links, line breaks)
  const renderContent = (text: string) => {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const withLinks = escaped.replace(
      /(https?:\/\/[^\s)]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" class="underline text-primary">$1</a>',
    );
    const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return withBold.replace(/\n/g, '<br/>');
  };

  return (
    <>
      {/* Floating bubble */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir chat de ayuda"
          className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full shadow-2xl flex items-center justify-center transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary"
          style={{ backgroundColor: '#6C46EB' }}
        >
          <MessageCircle className="h-6 w-6 text-white" />
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#F9B32A] ring-2 ring-background" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          className="fixed z-50 bottom-5 right-5 w-[calc(100vw-2.5rem)] sm:w-[380px] h-[calc(100vh-6rem)] sm:h-[560px] max-h-[640px] rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden"
          style={{ backgroundColor: '#0B1220' }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3 border-b border-border"
            style={{ backgroundColor: '#111D30' }}
          >
            <div className="flex items-center gap-2">
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: '#6C46EB' }}
              >
                &gt;*&lt;
              </div>
              <div>
                <p className="text-sm font-bold text-foreground leading-tight">Asistente BeTek</p>
                <p className="text-xs text-muted-foreground leading-tight">Te respondo al instante</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-sm text-white'
                      : 'rounded-bl-sm text-foreground border border-border'
                  }`}
                  style={
                    m.role === 'user'
                      ? { backgroundColor: '#6C46EB' }
                      : { backgroundColor: '#111D30' }
                  }
                  dangerouslySetInnerHTML={{ __html: renderContent(m.content) }}
                />
              </div>
            ))}
            {loading && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex justify-start">
                <div
                  className="px-3 py-2 rounded-2xl rounded-bl-sm border border-border flex items-center gap-2"
                  style={{ backgroundColor: '#111D30' }}
                >
                  <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Escribiendo…</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-border p-3" style={{ backgroundColor: '#111D30' }}>
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder="Escribe tu pregunta…"
                rows={1}
                maxLength={1000}
                className="flex-1 resize-none rounded-lg bg-background border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary max-h-32"
              />
              <Button
                onClick={send}
                disabled={loading || !input.trim()}
                size="icon"
                className="shrink-0"
                style={{ backgroundColor: '#6C46EB' }}
                aria-label="Enviar"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              IA — puede equivocarse. Para temas comerciales, escríbele a{' '}
              <a
                href="https://wa.me/573005171997"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Ingrid por WhatsApp
              </a>
              .
            </p>
          </div>
        </div>
      )}
    </>
  );
}
