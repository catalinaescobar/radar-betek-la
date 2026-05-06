import { useState } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/Logo';
import { completePendingSignup } from '@/lib/post-signup-setup';

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos';
  if (msg.includes('Email not confirmed')) return 'Aún no confirmas tu correo. Revisa tu bandeja o reenvía el correo de confirmación.';
  if (msg.includes('Too many requests') || msg.includes('rate limit')) return 'Demasiados intentos. Espera 15 minutos.';
  if (msg.includes('User not found')) return 'No encontramos una cuenta con ese correo';
  return msg;
}

export default function LoginPage() {
  const location = useLocation();
  const initial = (location.state as { email?: string; mode?: 'login' | 'forgot' } | null) || {};
  const [email, setEmail] = useState(initial.email || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'forgot'>(initial.mode === 'forgot' ? 'forgot' : 'login');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleResend = async () => {
    if (!email) {
      toast({ title: 'Falta el correo', description: 'Escribe tu correo arriba primero.', variant: 'destructive' });
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: window.location.origin + '/login' },
      });
      if (error) throw error;
      toast({ title: 'Correo reenviado', description: `Revisa la bandeja de ${email}.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo reenviar';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsConfirm(false);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Si hay datos pendientes del signup (empresa, cargo...), completarlos ahora
      if (data.user) {
        const result = await completePendingSignup(data.user.id);
        if (!result.ok) {
          toast({
            title: 'Cuenta iniciada con advertencia',
            description: 'Hubo un problema configurando tu empresa. Contacta a soporte: ingrid.espitia@betek.la',
            variant: 'destructive',
          });
        }
      }
      navigate('/dashboard');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Error al iniciar sesión';
      if (raw.includes('Email not confirmed')) {
        setNeedsConfirm(true);
      } else {
        toast({ title: 'Error', description: translateError(raw), variant: 'destructive' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/nueva-contrasena',
      });
      if (error) throw error;
      setForgotSent(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al enviar el correo';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo size="lg" linkTo="/" />
          <p className="text-muted-foreground">
            {mode === 'login' ? 'Inicia sesión en tu cuenta' : 'Recupera tu contraseña'}
          </p>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-card p-6 border border-border">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Correo electrónico</label>
              <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@empresa.com" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Contraseña</label>
              <Input required type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Tu contraseña" />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </Button>

            {needsConfirm && (
              <div className="rounded-md border border-warning/30 bg-warning/5 p-4 space-y-3 text-center">
                <span className="text-2xl block">✉️</span>
                <h3 className="text-sm font-bold text-foreground">Falta verificar tu correo</h3>
                <p className="text-xs text-muted-foreground">
                  Haz clic en el enlace que te enviamos a{' '}
                  <span className="font-semibold text-foreground">{email}</span> para activar tu cuenta.
                </p>
                <Button type="button" variant="outline" size="sm" className="w-full" onClick={handleResend} disabled={resending}>
                  {resending ? 'Reenviando...' : 'Reenviar correo de verificación'}
                </Button>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={() => setMode('forgot')} className="text-primary hover:underline">
                ¿Olvidaste tu contraseña?
              </button>
              <Link to="/registro" className="text-primary hover:underline">Regístrate</Link>
            </div>
          </form>
        ) : forgotSent ? (
          <div className="rounded-lg bg-card p-6 border border-border text-center space-y-4">
            <span className="text-3xl block">📧</span>
            <h2 className="text-lg font-bold text-foreground">Revisa tu correo</h2>
            <p className="text-sm text-muted-foreground">
              Si tienes una cuenta registrada con <span className="font-semibold text-foreground">{email}</span>, recibirás un enlace en los próximos minutos.<br />
              Si no llega, es posible que no tengas una cuenta con esa dirección — en ese caso ve a{' '}
              <Link to="/registro" className="text-primary hover:underline font-medium">Crear cuenta</Link>.
            </p>
            <button onClick={() => { setMode('login'); setForgotSent(false); }} className="text-sm text-primary hover:underline">
              ← Volver al login
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4 rounded-lg bg-card p-6 border border-border">
            <p className="text-sm text-muted-foreground">
              Ingresa tu correo y te enviamos un link para crear una nueva contraseña.
            </p>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Correo electrónico</label>
              <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@empresa.com" />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={forgotLoading}>
              {forgotLoading ? 'Enviando...' : 'Enviar instrucciones ›'}
            </Button>
            <button type="button" onClick={() => setMode('login')} className="w-full text-sm text-primary hover:underline">
              ← Volver al login
            </button>
          </form>
        )}
      </div>
      <AppFooter />

    </div>
  );
}
