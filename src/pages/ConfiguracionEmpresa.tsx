import { useEffect, useState } from 'react';
import { AppFooter } from '@/components/AppFooter';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { safeErrorMessage, logError } from '@/lib/safe-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Logo } from '@/components/Logo';
import { useToast } from '@/hooks/use-toast';
import { UserMenu } from '@/components/UserMenu';
import { getPlan } from '@/data/planes';

const SECTORES = [
  'Tecnología', 'Educación', 'Salud', 'Finanzas', 'Manufactura',
  'Retail', 'Gobierno', 'ONG / Social', 'Consultoría', 'Otro',
];
const TAMANOS = [
  '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+',
];

export default function ConfiguracionEmpresaPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nombre: '', sector: '', tamano: '', dominio_email: '' });
  const [userInfo, setUserInfo] = useState({ nombre: '', email: '', empresaNombre: '', planSlug: '', planNombre: '' });
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/login'); return; }

      const { data: perfil } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single();
      if (!perfil?.empresa_id) { navigate('/dashboard'); return; }

      const { data: emp } = await supabase.from('empresas').select('nombre, sector, tamano, dominio_email, plan').eq('id', perfil.empresa_id).single();
      if (emp) {
        setForm({ nombre: emp.nombre, sector: emp.sector || '', tamano: emp.tamano || '', dominio_email: emp.dominio_email || '' });
        const plan = getPlan(emp.plan || 'free');
        setUserInfo({ nombre: perfil.nombre || '', email: session.user.email || '', empresaNombre: emp.nombre, planSlug: emp.plan || 'free', planNombre: plan.nombre });
      }
      setLoading(false);
    };
    load();
  }, [navigate]);

  const handleSave = async () => {
    if (!form.nombre.trim()) { toast({ title: 'El nombre es obligatorio', variant: 'destructive' }); return; }
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { data: perfil } = await supabase.from('perfiles').select('empresa_id').eq('id', session.user.id).single();
    if (!perfil?.empresa_id) return;

    const { error } = await supabase.from('empresas').update({
      nombre: form.nombre.trim(),
      sector: form.sector || null,
      tamano: form.tamano || null,
    }).eq('id', perfil.empresa_id);

    if (error) {
      logError('ConfiguracionEmpresa.empresas.update', error);
      toast({ title: 'Error al guardar', description: safeErrorMessage(error), variant: 'destructive' });
    } else {
      toast({ title: '✅ Empresa actualizada' });
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Cargando...</p></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
          <UserMenu userName={userInfo.nombre} userEmail={userInfo.email} empresaNombre={userInfo.empresaNombre} planNombre={userInfo.planNombre} planSlug={userInfo.planSlug} />
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-8">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Configuración de empresa</h1>
          <p className="text-sm text-muted-foreground mt-1">Administra la información de tu organización</p>
        </div>

        <div className="rounded-lg bg-card border border-border p-6 space-y-4">
          <div>
            <label className="text-sm text-muted-foreground block mb-1">Nombre de la empresa *</label>
            <Input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-1">Sector</label>
            <Select value={form.sector} onValueChange={v => setForm(f => ({ ...f, sector: v }))}>
              <SelectTrigger><SelectValue placeholder="Seleccionar sector" /></SelectTrigger>
              <SelectContent>
                {SECTORES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-1">Tamaño de la empresa</label>
            <Select value={form.tamano} onValueChange={v => setForm(f => ({ ...f, tamano: v }))}>
              <SelectTrigger><SelectValue placeholder="Seleccionar tamaño" /></SelectTrigger>
              <SelectContent>
                {TAMANOS.map(t => <SelectItem key={t} value={t}>{t} empleados</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-1">Dominio corporativo</label>
            <div className="flex items-center gap-2">
              <Input value={form.dominio_email || '—'} disabled className="bg-muted" />
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${form.dominio_email ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                {form.dominio_email ? 'Verificado' : 'Pendiente'}
              </span>
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </main>
      <AppFooter />

    </div>
  );
}
