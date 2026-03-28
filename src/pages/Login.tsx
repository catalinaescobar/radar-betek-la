import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/Logo';

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Correo o contraseña incorrectos';
  if (msg.includes('Email not confirmed')) return 'Confirma tu correo antes de entrar.';
  if (msg.includes('Too many requests') || msg.includes('rate limit')) return 'Demasiados intentos. Espera 15 minutos.';
  if (msg.includes('User not found')) return 'No encontramos una cuenta con ese correo';
  return msg;
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate('/dashboard');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Error al iniciar sesión';
      toast({ title: 'Error', description: translateError(raw), variant: 'destructive' });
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
            <h2 className="text-lg font-bold text-foreground">Listo — revisa tu correo</h2>
            <p className="text-sm text-muted-foreground">
              Enviamos un link de recuperación a <span className="font-semibold text-foreground">{email}</span>.<br />
              El link es válido por 1 hora.<br />
              Si no lo ves, revisa la carpeta de spam.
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
    </div>
  );
}
