import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Msg = { role: 'user' | 'assistant'; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chatbot-betek`;
const WHATSAPP_URL = 'https://wa.me/573003038108';
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const WELCOME: Msg = {
  role: 'assistant',
  content:
    '¡Hola! 👋 Soy el asistente de **BeTek Radar IA**. Te puedo ayudar con:\n\n• Cómo funcionan los diagnósticos\n• Cómo compararte con tu equipo\n• Servicios de BeTek\n• Conectarte con un especialista\n\n¿En qué te ayudo?',
};

export function ChatBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  const saveLead = async (nombre: string, email: string, history: Msg[]) => {
    const resumen = history
      .slice(-12)
      .map((m) => `${m.role === 'user' ? 'U' : 'A'}: ${m.content}`)
      .join('\n')
      .slice(0, 3500);
    try {
      await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ANON_KEY}`,
        },
        body: JSON.stringify({ action: 'save_lead', nombre, email, resumen }),
      });
    } catch (err) {
      console.error('save_lead error', err);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Msg = { role: 'user', content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ANON_KEY}`,
        },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({}));
        setMessages((p) => [
          ...p,
          {
            role: 'assistant',
            content:
              errBody.error ||
              'Tuve un problema técnico 😕. Escríbele a un especialista por WhatsApp: ' + WHATSAPP_URL,
          },
        ]);
        return;
      }

      const data = await resp.json();
      const raw = (data.content as string) ?? '';

      // Detect lead capture signal from the assistant
      const leadMatch = raw.match(/\[LEAD_CAPTURE\]\s*nombre=([^|]+)\|\s*email=([^\s\n]+)/i);
      let cleaned = raw.replace(/\[LEAD_CAPTURE\][^\n]*/gi, '').trim();
      if (!cleaned) cleaned = '¡Listo! Un especialista te contactará pronto. 🙌';

      const assistantMsg: Msg = { role: 'assistant', content: cleaned };
      setMessages((p) => [...p, assistantMsg]);

      if (leadMatch) {
        const nombre = leadMatch[1].trim();
        const email = leadMatch[2].trim();
        if (nombre && email) {
          await saveLead(nombre, email, [...nextMessages, assistantMsg]);
        }
      }
    } catch (err) {
      console.error('chat error', err);
      setMessages((p) => [
        ...p,
        {
          role: 'assistant',
          content:
            'Tuve un problema técnico 😕. Escríbele a un especialista por WhatsApp: ' + WHATSAPP_URL,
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

  const escapeAttr = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const renderContent = (text: string) => {
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const withLinks = escaped.replace(
      /(https?:\/\/[^\s)]+)/g,
      (_m, url: string) =>
        `<a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="underline" style="color:#F9B32A">${escapeAttr(url)}</a>`,
    );
    const withBold = withLinks.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return withBold.replace(/\n/g, '<br/>');
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir chat de ayuda"
          className="fixed bottom-24 right-5 z-50 flex items-center gap-2 pl-4 pr-5 py-3 rounded-full shadow-2xl text-white text-sm font-medium transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary"
          style={{ backgroundColor: '#6C46EB', fontFamily: 'DM Sans, sans-serif' }}
        >
          <MessageCircle className="h-5 w-5" />
          <span>¿Tienes dudas?</span>
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#F9B32A] ring-2 ring-background" />
        </button>
      )}

      {open && (
        <div
          className="fixed z-50 bottom-5 right-5 w-[calc(100vw-2.5rem)] sm:w-[380px] h-[calc(100vh-6rem)] sm:h-[600px] max-h-[680px] rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden"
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
                <p className="text-xs text-muted-foreground leading-tight">¿Tienes dudas?</p>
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
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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
            {loading && (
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

          {/* WhatsApp persistent CTA */}
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white border-t border-border transition-opacity hover:opacity-90"
            style={{ backgroundColor: '#1F8A4C' }}
          >
            <Phone className="h-4 w-4" />
            Hablar con un especialista →
          </a>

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
              IA — puede equivocarse. Verifica datos importantes.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
