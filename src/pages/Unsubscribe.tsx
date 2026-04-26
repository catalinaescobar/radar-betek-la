import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { AppFooter } from '@/components/AppFooter';
import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

type Status = 'loading' | 'valid' | 'already' | 'invalid' | 'success' | 'error';

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<Status>('loading');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) { setStatus('invalid'); return; }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON_KEY } },
        );
        const data = await res.json();
        if (!res.ok) { setStatus('invalid'); return; }
        if (data.valid === false && data.reason === 'already_unsubscribed') setStatus('already');
        else if (data.valid) setStatus('valid');
        else setStatus('invalid');
      } catch { setStatus('error'); }
    })();
  }, [token]);

  const confirm = async () => {
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('handle-email-unsubscribe', { body: { token } });
      if (error) { setStatus('error'); return; }
      if ((data as any)?.success) setStatus('success');
      else if ((data as any)?.reason === 'already_unsubscribed') setStatus('already');
      else setStatus('error');
    } catch { setStatus('error'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 h-14 flex items-center"><Logo /></div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center">
          {status === 'loading' && <p className="text-muted-foreground">Validando enlace…</p>}
          {status === 'valid' && (
            <>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-3">¿Darte de baja?</h1>
              <p className="text-muted-foreground mb-6">Dejarás de recibir correos de BeTek Radar IA.</p>
              <Button onClick={confirm} disabled={submitting} className="w-full">
                {submitting ? 'Procesando…' : 'Confirmar baja'}
              </Button>
            </>
          )}
          {status === 'success' && (
            <>
              <span className="text-4xl mb-3 block">✅</span>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Te diste de baja</h1>
              <p className="text-muted-foreground">Ya no recibirás más correos de BeTek Radar IA.</p>
            </>
          )}
          {status === 'already' && (
            <>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Ya estabas dado de baja</h1>
              <p className="text-muted-foreground">Este correo ya no recibe mensajes nuestros.</p>
            </>
          )}
          {status === 'invalid' && (
            <>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Enlace no válido</h1>
              <p className="text-muted-foreground">El enlace expiró o ya fue usado.</p>
            </>
          )}
          {status === 'error' && (
            <>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-2">Algo salió mal</h1>
              <p className="text-muted-foreground mb-4">Intenta de nuevo en unos minutos.</p>
              <Link to="/" className="text-primary underline">Volver al inicio</Link>
            </>
          )}
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
