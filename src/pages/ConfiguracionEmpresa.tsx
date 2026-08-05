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
import { extraerDominio, esDominioCorporativo } from '@/lib/dominio-utils';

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
  const [sinEmpresa, setSinEmpresa] = useState(false);
  const [empresaExistente, setEmpresaExistente] = useState<{ id: string; nombre: string } | null>(null);
  const [dominioPersonal, setDominioPersonal] = useState(false);
  const [nuevaEmpresa, setNuevaEmpresa] = useState({ nombre: '', sector: '', tamano: '' });
  const [form, setForm] = useState({ nombre: '', sector: '', tamano: '', dominio_email: '' });
  const [userInfo, setUserInfo] = useState({ nombre: '', email: '', empresaNombre: '', planSlug: '', planNombre: '' });
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/login'); return; }

      const email = session.user.email || '';
      const { data: perfil } = await supabase.from('perfiles').select('nombre, empresa_id').eq('id', session.user.id).single();

      if (!perfil?.empresa_id) {
        // El usuario aún no pertenece a ninguna empresa: mostrar onboarding
        setUserInfo({ nombre: perfil?.nombre || '', email, empresaNombre: '', planSlug: 'free', planNombre: getPlan('free').nombre });
        const dominio = extraerDominio(email);
        const esCorp = !!dominio && esDominioCorporativo(dominio);
        setDominioPersonal(!esCorp);
        if (esCorp && dominio) {
          const { data } = await supabase.rpc('check_empresa_dominio', { p_dominio: dominio });
          if (data && data.length > 0) {
            const row = data[0] as { id: string; nombre: string };
            setEmpresaExistente({ id: row.id, nombre: row.nombre });
          }
        }
        setSinEmpresa(true);
        setLoading(false);
        return;
      }

      const { data: emp } = await supabase.from('empresas').select('nombre, sector, tamano, dominio_email, plan').eq('id', perfil.empresa_id).single();
      if (emp) {
        setForm({ nombre: emp.nombre, sector: emp.sector || '', tamano: emp.tamano || '', dominio_email: emp.dominio_email || '' });
        const plan = getPlan(emp.plan || 'free');
        setUserInfo({ nombre: perfil.nombre || '', email, empresaNombre: emp.nombre, planSlug: emp.plan || 'free', planNombre: plan.nombre });
      }
      setLoading(false);
    };
    load();
  }, [navigate]);

  const handleCrearEmpresa = async () => {
    const nombre = nuevaEmpresa.nombre.trim();
    if (nombre.length < 2 || nombre.length > 100) {
      toast({ title: 'Escribe el nombre de tu empresa (2 a 100 caracteres)', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const dominio = extraerDominio(userInfo.email);
    const dominioCorp = dominio && esDominioCorporativo(dominio) ? dominio : null;

    const { data: empresaId, error } = await supabase.rpc('crear_y_vincular_empresa' as never, {
      p_nombre: nombre,
      p_dominio: dominioCorp,
      p_nombre_usuario: userInfo.nombre || null,
    } as never);

    if (error || !empresaId) {
      logError('ConfiguracionEmpresa.crear_y_vincular_empresa', error);
      toast({ title: 'No pudimos crear la empresa', description: safeErrorMessage(error), variant: 'destructive' });
      setSaving(false);
      return;
    }

    // Guardar sector y tamaño si los indicó
    if (nuevaEmpresa.sector || nuevaEmpresa.tamano) {
      await supabase.from('empresas').update({
        sector: nuevaEmpresa.sector || null,
        tamano: nuevaEmpresa.tamano || null,
      }).eq('id', empresaId as unknown as string);
    }

    toast({ title: '✅ Empresa creada', description: 'Ya eres administrador de tu espacio de empresa.' });
    setSaving(false);
    window.location.reload();
  };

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

  const header = (
    <header className="border-b border-border px-6 py-4">
      <div className="max-w-2xl mx-auto flex items-center justify-between">
        <Logo size="md" linkTo="/" />
        <UserMenu userName={userInfo.nombre} userEmail={userInfo.email} empresaNombre={userInfo.empresaNombre} planNombre={userInfo.planNombre} planSlug={userInfo.planSlug} />
      </div>
    </header>
  );

  // ── Onboarding: la cuenta todavía no tiene empresa ─────────────────────────
  if (sinEmpresa) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <main className="max-w-2xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground">Configuración de empresa</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Tu cuenta <span className="text-foreground">{userInfo.email}</span> todavía es una cuenta personal: no está vinculada a ninguna empresa.
            </p>
          </div>

          <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
            <p className="text-sm text-foreground font-medium">¿Qué significa esto?</p>
            <p className="text-sm text-muted-foreground mt-1">
              Sin empresa no puedes invitar a tu equipo, ver los resultados agregados ni comparar el diagnóstico organizacional con el de tus colaboradores.
              Tienes dos caminos: crear el espacio de tu empresa (serás su administrador) o pedir que te vinculen a una empresa que ya existe.
            </p>
          </div>

          {empresaExistente ? (
            <div className="rounded-lg bg-card border border-border p-6 space-y-3">
              <h2 className="font-heading text-lg font-bold text-foreground">Ya existe una empresa con tu dominio</h2>
              <p className="text-sm text-muted-foreground">
                <span className="text-foreground font-medium">{empresaExistente.nombre}</span> ya está registrada con el dominio de tu correo.
                Pide al administrador de tu empresa que te envíe una invitación desde <span className="text-foreground">Gestionar equipo</span>; al aceptarla quedarás vinculado automáticamente.
              </p>
              <Button variant="outline" asChild>
                <a href={`mailto:?subject=${encodeURIComponent('Invitación a BeTek Radar')}&body=${encodeURIComponent(`Hola, ¿me puedes invitar al espacio de ${empresaExistente.nombre} en BeTek Radar? Mi correo es ${userInfo.email}.`)}`}>
                  Pedir invitación por correo
                </a>
              </Button>
              <p className="text-xs text-muted-foreground">
                ¿No es tu empresa? Escríbenos a{' '}
                <a className="underline" href="mailto:ingrid.espitia@betek.la">ingrid.espitia@betek.la</a>.
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-card border border-border p-6 space-y-4">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground">Crear el espacio de mi empresa</h2>
                <p className="text-sm text-muted-foreground mt-1">Serás el administrador y podrás invitar a tu equipo.</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground block mb-1">Nombre de la empresa *</label>
                <Input
                  value={nuevaEmpresa.nombre}
                  maxLength={100}
                  placeholder="Ej. BeTek S.A.S."
                  onChange={e => setNuevaEmpresa(f => ({ ...f, nombre: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground block mb-1">Sector</label>
                <Select value={nuevaEmpresa.sector} onValueChange={v => setNuevaEmpresa(f => ({ ...f, sector: v }))}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar sector" /></SelectTrigger>
                  <SelectContent>
                    {SECTORES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-muted-foreground block mb-1">Tamaño de la empresa</label>
                <Select value={nuevaEmpresa.tamano} onValueChange={v => setNuevaEmpresa(f => ({ ...f, tamano: v }))}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar tamaño" /></SelectTrigger>
                  <SelectContent>
                    {TAMANOS.map(t => <SelectItem key={t} value={t}>{t} empleados</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {dominioPersonal && (
                <p className="text-xs text-muted-foreground">
                  Tu correo es de dominio personal ({userInfo.email.split('@')[1]}), así que la empresa no quedará verificada por dominio.
                  Si tienes correo corporativo, te recomendamos registrarte con él para que tu equipo se vincule automáticamente.
                </p>
              )}
              <Button onClick={handleCrearEmpresa} disabled={saving}>
                {saving ? 'Creando...' : 'Crear empresa'}
              </Button>
            </div>
          )}

          <div className="rounded-lg bg-card border border-border p-6 space-y-3">
            <h2 className="font-heading text-lg font-bold text-foreground">Ya me invitaron a una empresa</h2>
            <p className="text-sm text-muted-foreground">
              Si recibiste un enlace de invitación, ábrelo con este mismo correo y quedarás vinculado sin hacer nada más.
            </p>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>Ir a mi dashboard</Button>
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {header}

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
