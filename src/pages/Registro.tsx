import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/Logo';

export default function RegistroPage() {
  const [form, setForm] = useState({ email: '', password: '', nombre: '', empresa: '', cargo: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { nombre: form.nombre },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) throw error;

      if (data.user) {
        // Create empresa — generate id client-side to avoid needing SELECT after INSERT
        const empresaId = crypto.randomUUID();
        const { error: empErr } = await supabase
          .from('empresas')
          .insert({ id: empresaId, nombre: form.empresa });

        if (empErr) throw empErr;

        // Update perfil with empresa_id and cargo
        const { error: perfilErr } = await supabase
          .from('perfiles')
          .update({ empresa_id: empresaId, cargo: form.cargo, nombre: form.nombre })
          .eq('id', data.user.id);

        if (perfilErr) throw perfilErr;

        // Assign admin_empresa role
        await supabase
          .from('user_roles')
          .insert({ user_id: data.user.id, role: 'admin_empresa' as never });

        toast({ title: '¡Cuenta creada!', description: 'Bienvenido a BeTek Radar.' });
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : JSON.stringify(err);
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo size="lg" linkTo="/" />
          <p className="text-muted-foreground">Crea tu cuenta para hacer seguimiento de madurez digital</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-card p-6 border border-border">
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Nombre completo</label>
            <Input required value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Empresa</label>
            <Input required value={form.empresa} onChange={e => setForm(p => ({ ...p, empresa: e.target.value }))} placeholder="Nombre de tu empresa" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Cargo</label>
            <Input required value={form.cargo} onChange={e => setForm(p => ({ ...p, cargo: e.target.value }))} placeholder="Tu cargo" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Correo electrónico</label>
            <Input required type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="tu@empresa.com" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Contraseña</label>
            <Input required type="password" minLength={6} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Mínimo 6 caracteres" />
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Creando...' : 'Crear cuenta'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta? <Link to="/login" className="text-primary hover:underline">Inicia sesión</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
