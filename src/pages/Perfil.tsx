import { useEffect, useState } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Logo } from '@/components/Logo';
import { useToast } from '@/hooks/use-toast';
import { UserMenu } from '@/components/UserMenu';
import { getPlan } from '@/data/planes';
import { PasswordStrength, isPasswordValid } from '@/components/PasswordStrength';

export default function PerfilPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nombre: '', cargo: '', area: '', whatsapp: '' });
  const [email, setEmail] = useState('');
  const [empresaNombre, setEmpresaNombre] = useState('');
  const [planInfo, setPlanInfo] = useState({ nombre: '', slug: '' });
  const [passwords, setPasswords] = useState({ new: '', confirm: '' });
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/login'); return; }
      setEmail(session.user.email || '');

      const { data: perfil } = await supabase
        .from('perfiles')
        .select('nombre, cargo, area, empresa_id, whatsapp')
        .eq('id', session.user.id)
        .single();

      if (perfil) {
        setForm({
          nombre: perfil.nombre || '',
          cargo: perfil.cargo || '',
          area: perfil.area || '',
          whatsapp: (perfil as any).whatsapp || '',
        });
        if (perfil.empresa_id) {
          const { data: emp } = await supabase.from('empresas').select('nombre, plan').eq('id', perfil.empresa_id).single();
          setEmpresaNombre(emp?.nombre || '');
          if (emp) { const p = getPlan(emp.plan || 'free'); setPlanInfo({ nombre: p.nombre, slug: emp.plan || 'free' }); }
        }
      }
      setLoading(false);
    };
    load();
  }, [navigate]);

  const handleSaveProfile = async () => {
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { error } = await supabase
      .from('perfiles')
      .update({ nombre: form.nombre, cargo: form.cargo, area: form.area, whatsapp: form.whatsapp } as any)
      .eq('id', session.user.id);
    if (error) {
      toast({ title: 'Error al guardar', variant: 'destructive' });
    } else {
      toast({ title: '✅ Perfil actualizado' });
    }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    if (passwords.new !== passwords.confirm) {
      toast({ title: 'Las contraseñas no coinciden', variant: 'destructive' });
      return;
    }
    if (!isPasswordValid(passwords.new)) {
      toast({ title: 'La contraseña no cumple los requisitos mínimos', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: passwords.new });
    if (error) {
      toast({ title: 'Error al cambiar contraseña', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: '✅ Contraseña actualizada' });
      setPasswords({ new: '', confirm: '' });
    }
    setSaving(false);
  };

  const handleGlobalSignOut = async () => {
    await supabase.auth.signOut({ scope: 'global' });
    toast({ title: 'Sesión cerrada en todos los dispositivos' });
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <UserMenu userName={form.nombre} userEmail={email} empresaNombre={empresaNombre} planNombre={planInfo.nombre} planSlug={planInfo.slug} />
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-8">
        <h1 className="font-heading text-2xl font-bold text-foreground">Mi perfil</h1>

        {/* Profile info */}
        <div className="rounded-lg bg-card border border-border p-6 space-y-4">
          <h2 className="font-heading text-lg font-bold text-foreground">Información personal</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Correo electrónico</label>
              <Input value={email} disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground mt-1">Para cambiar tu correo contacta a soporte.</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Nombre</label>
              <Input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Cargo</label>
              <Input value={form.cargo} onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Área</label>
              <Input value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">WhatsApp (opcional)</label>
              <Input type="tel" value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="+57 300 000 0000" />
              <p className="text-xs text-muted-foreground mt-1">Solo para contacto del equipo BeTek, nunca compartido con terceros.</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Empresa</label>
              <Input value={empresaNombre} disabled className="bg-muted" />
            </div>
          </div>
          <Button onClick={handleSaveProfile} disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>

        {/* Change password */}
        <div className="rounded-lg bg-card border border-border p-6 space-y-4">
          <h2 className="font-heading text-lg font-bold text-foreground">Cambiar contraseña</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Nueva contraseña</label>
              <Input type="password" value={passwords.new} onChange={e => setPasswords(p => ({ ...p, new: e.target.value }))} />
              <PasswordStrength password={passwords.new} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">Confirmar contraseña</label>
              <Input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
              {passwords.confirm && passwords.new !== passwords.confirm && (
                <p className="text-xs text-red-500 mt-1">Las contraseñas no coinciden</p>
              )}
            </div>
          </div>
          <Button variant="outline" onClick={handleChangePassword} disabled={saving || !isPasswordValid(passwords.new) || passwords.new !== passwords.confirm}>
            {saving ? 'Guardando...' : 'Cambiar contraseña'}
          </Button>
        </div>

        {/* Global sign out */}
        <div className="rounded-lg bg-card border border-border p-6 space-y-4">
          <h2 className="font-heading text-lg font-bold text-foreground">Seguridad</h2>
          <p className="text-sm text-muted-foreground">Cierra tu sesión en todos los dispositivos donde hayas iniciado sesión.</p>
          <Button variant="destructive" onClick={handleGlobalSignOut}>
            Cerrar sesión en todos los dispositivos
          </Button>
        </div>

        {/* Delete account request */}
        <div className="rounded-lg bg-card border border-border p-6 space-y-3">
          <h2 className="font-heading text-lg font-bold text-foreground">¿Quieres eliminar tu cuenta?</h2>
          <p className="text-sm text-muted-foreground">Escríbenos y procesamos tu solicitud en máximo 5 días hábiles.</p>
          <Button variant="outline" asChild>
            <a href="mailto:hola@betek.la?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20cuenta&body=Hola%2C%20solicito%20la%20eliminaci%C3%B3n%20de%20mi%20cuenta%20y%20datos%20asociados%20en%20BeTek%20Radar%20IA.">
              Solicitar eliminación de cuenta
            </a>
          </Button>
        </div>
      </main>
      <AppFooter />

    </div>
  );
}
