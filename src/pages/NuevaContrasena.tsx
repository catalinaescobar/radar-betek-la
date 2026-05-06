import { useState, useEffect } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/Logo';
import { PasswordStrength, isPasswordValid } from '@/components/PasswordStrength';

export default function NuevaContrasenaPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Listen for PASSWORD_RECOVERY event from the email link
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });
    // Also check if already in a recovery session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast({ title: 'Las contraseñas no coinciden', variant: 'destructive' });
      return;
    }
    if (!isPasswordValid(password)) {
      toast({ title: 'La contraseña no cumple los requisitos mínimos', variant: 'destructive' });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: '✅ Contraseña actualizada correctamente' });
      navigate('/dashboard');
    }
    setLoading(false);
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md text-center space-y-4">
          <Logo size="lg" linkTo="/" />
          <p className="text-muted-foreground">Verificando tu link de recuperación...</p>
          <p className="text-xs text-muted-foreground">Si el link no funciona, solicita uno nuevo desde la pantalla de login.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo size="lg" linkTo="/" />
          <h1 className="font-heading text-xl font-bold text-foreground mt-4">Crea tu nueva contraseña</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-card p-6 border border-border">
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Nueva contraseña</label>
            <Input required type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" />
            <PasswordStrength password={password} />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Confirmar contraseña</label>
            <Input required type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repite tu contraseña" />
            {confirm && password !== confirm && (
              <p className="text-xs text-red-500 mt-1">Las contraseñas no coinciden</p>
            )}
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading || !isPasswordValid(password) || password !== confirm}>
            {loading ? 'Guardando...' : 'Guardar nueva contraseña ›'}
          </Button>
        </form>
      </div>
      <AppFooter />

    </div>
  );
}
