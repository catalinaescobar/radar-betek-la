import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/Logo';
import { verificarDominio, extraerDominio, type VerificacionDominio } from '@/lib/dominio-utils';
import { Textarea } from '@/components/ui/textarea';
import { PasswordStrength, isPasswordValid } from '@/components/PasswordStrength';
import { PolicyNotice } from '@/components/AppFooter';
import { safeErrorMessage, logError } from '@/lib/safe-error';
import { savePendingSignup } from '@/lib/post-signup-setup';

export default function RegistroPage() {
  const location = useLocation();
  const prefill = (location.state as { nombre?: string; correo?: string } | null) || {};
  const [form, setForm] = useState({ email: prefill.correo || '', password: '', confirmPassword: '', nombre: prefill.nombre || '', empresa: '', cargo: '', whatsapp: '+57 ' });
  const passwordsMatch = form.password.length > 0 && form.password === form.confirmPassword;
  const showPasswordMismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword;
  const [loading, setLoading] = useState(false);
  const [dominioBloqueado, setDominioBloqueado] = useState<VerificacionDominio | null>(null);
  const [correoYaRegistrado, setCorreoYaRegistrado] = useState<string | null>(null);
  const [signupExitoso, setSignupExitoso] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);
  const [showSoporte, setShowSoporte] = useState(false);
  const [soporteMensaje, setSoporteMensaje] = useState('');
  const [soporteEnviado, setSoporteEnviado] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast({ title: 'Las contraseñas no coinciden', description: 'Verifica que ambas contraseñas sean iguales.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setDominioBloqueado(null);
    setCorreoYaRegistrado(null);

    try {
      // 1. Verificar dominio antes de signup
      const check = await verificarDominio(form.email);
      if (!check.ok) {
        setDominioBloqueado(check);
        setLoading(false);
        return;
      }

      // 2. Guardar datos pendientes (respaldo por si el setup necesita reintentarse en login)
      savePendingSignup({
        email: form.email,
        nombre: form.nombre,
        empresa: form.empresa,
        cargo: form.cargo,
        whatsapp: form.whatsapp,
      });

      // 3. Crear cuenta — Supabase enviará correo de verificación.
      // El setup de empresa/perfil/rol se ejecutará automáticamente en el primer login
      // (ver Login.tsx → completePendingSignup), porque sin sesión RLS bloquea los inserts.
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { nombre: form.nombre },
          emailRedirectTo: window.location.origin + '/login',
        },
      });

      if (error) throw error;

      // 4. Mostrar pantalla intermedia: revisa tu correo
      setSignupExitoso(form.email);
    } catch (err: unknown) {
      logError('Registro.handleSubmit', err);
      const e = err as { message?: string };
      const msg = (e?.message || '').toLowerCase();
      const yaRegistrado =
        msg.includes('user already registered') ||
        msg.includes('already registered') ||
        msg.includes('email address is already') ||
        msg.includes('already been registered');
      if (yaRegistrado) {
        setCorreoYaRegistrado(form.email);
      } else {
        toast({ title: 'Error', description: safeErrorMessage(err, 'No se pudo crear la cuenta. Inténtalo de nuevo.'), variant: 'destructive' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReenviarVerificacion = async () => {
    if (!signupExitoso) return;
    setReenviando(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: signupExitoso,
        options: { emailRedirectTo: window.location.origin + '/login' },
      });
      if (error) throw error;
      toast({ title: 'Correo reenviado', description: 'Revisa tu bandeja de entrada o spam.' });
    } catch (err) {
      toast({ title: 'No se pudo reenviar', description: safeErrorMessage(err, 'Intenta de nuevo en unos minutos.'), variant: 'destructive' });
    } finally {
      setReenviando(false);
    }
  };

  const handleSoporte = async () => {
    try {
      const dominio = extraerDominio(form.email);
      const mensajeFinal = soporteMensaje || 'Soy el administrador y no tengo acceso a la cuenta existente.';
      const solicitudId = crypto.randomUUID();

      await supabase.from('soporte_acceso').insert({
        nombre: form.nombre,
        email: form.email,
        dominio: dominio,
        mensaje: mensajeFinal,
      } as never);

      // Notificar a las admins de BeTek (envío 1:1 por destinatario)
      const fechaFormateada = new Date().toLocaleString('es-CO', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'America/Bogota',
      });
      const templateData = {
        nombre: form.nombre || '—',
        email: form.email,
        dominio,
        mensaje: mensajeFinal,
        fecha: fechaFormateada,
      };
      const ADMINS = ['catalina.escobar@makaia.org', 'ingrid.espitia@betek.la'];
      await Promise.all(
        ADMINS.map(adminEmail =>
          supabase.functions.invoke('send-transactional-email', {
            body: {
              templateName: 'soporte-acceso-admin',
              recipientEmail: adminEmail,
              idempotencyKey: `soporte-acceso-${solicitudId}-${adminEmail}`,
              templateData,
            },
          }).catch(err => {
            console.error('Error notificando admin', adminEmail, err);
          })
        )
      );

      setSoporteEnviado(true);
      toast({ title: 'Solicitud enviada', description: 'El equipo BeTek te contactará pronto.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'No se pudo enviar la solicitud.', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo size="lg" linkTo="/" />
          <p className="text-muted-foreground">Crea tu cuenta para diagnosticar la preparación de IA de tu equipo</p>
        </div>

        {signupExitoso ? (
          <div className="rounded-lg bg-card p-6 border border-border space-y-4 text-center">
            <span className="text-4xl block">✉️</span>
            <h2 className="text-lg font-bold text-foreground">Revisa tu correo</h2>
            <p className="text-sm text-muted-foreground">
              Te enviamos un enlace de verificación a{' '}
              <span className="font-semibold text-foreground">{signupExitoso}</span>.
              Haz clic en él para activar tu cuenta y acceder a tu diagnóstico.
            </p>
            <p className="text-xs text-muted-foreground">¿No lo ves? Revisa tu carpeta de spam.</p>
            <Button className="w-full" size="lg" variant="outline" onClick={handleReenviarVerificacion} disabled={reenviando}>
              {reenviando ? 'Reenviando...' : 'Reenviar correo de verificación'}
            </Button>
            <button
              onClick={() => navigate('/login', { state: { email: signupExitoso } })}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Ya verifiqué mi correo — iniciar sesión
            </button>
          </div>
        ) : correoYaRegistrado ? (
          <div className="rounded-lg bg-card p-6 border border-border space-y-4">
            <div className="text-center">
              <span className="text-3xl mb-3 block">👋</span>
              <h2 className="text-lg font-bold text-foreground mb-2">
                ¡Ya tienes una cuenta con nosotros!
              </h2>
              <p className="text-sm text-muted-foreground">
                El correo <span className="font-semibold text-foreground">{correoYaRegistrado}</span> ya está registrado en Radar IA.
                No te preocupes, te ayudamos a entrar.
              </p>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={() => navigate('/login', { state: { email: correoYaRegistrado } })}
            >
              Iniciar sesión ›
            </Button>

            <Button
              className="w-full"
              variant="outline"
              size="lg"
              onClick={() => navigate('/login', { state: { email: correoYaRegistrado, mode: 'forgot' } })}
            >
              No recuerdo mi contraseña — recuperarla
            </Button>

            <button
              onClick={() => setCorreoYaRegistrado(null)}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Usar otro correo
            </button>
          </div>
        ) : dominioBloqueado ? (
          <div className="rounded-lg bg-card p-6 border border-border space-y-4">
            <div className="text-center">
              <span className="text-3xl mb-3 block">🏢</span>
              <h2 className="text-lg font-bold text-foreground mb-2">
                Tu empresa ya tiene una cuenta en BeTek Radar IA
              </h2>
              <p className="text-sm text-muted-foreground">
                Encontramos una cuenta registrada con el dominio{' '}
                <span className="font-semibold text-foreground">@{dominioBloqueado.dominio}</span>.
                No es necesario crear una nueva.
              </p>
            </div>

            <Button className="w-full" size="lg" onClick={() => navigate('/login')}>
              Iniciar sesión en la cuenta existente ›
            </Button>

            {!showSoporte && !soporteEnviado && (
              <button
                onClick={() => setShowSoporte(true)}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
              >
                Soy el administrador y no tengo acceso
              </button>
            )}

            {showSoporte && !soporteEnviado && (
              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Cuéntanos qué pasó y el equipo BeTek te ayudará a recuperar el acceso.
                </p>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Nombre</label>
                  <Input value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Tu nombre" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Correo</label>
                  <Input value={form.email} readOnly className="opacity-60" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Mensaje (opcional)</label>
                  <Textarea
                    value={soporteMensaje}
                    onChange={e => setSoporteMensaje(e.target.value)}
                    placeholder="Ej: Soy el fundador pero mi ex-socio creó la cuenta..."
                    rows={3}
                  />
                </div>
                <Button className="w-full" variant="outline" onClick={handleSoporte}>
                  Enviar solicitud a BeTek
                </Button>
              </div>
            )}

            {soporteEnviado && (
              <div className="text-center py-3 border-t border-border">
                <span className="text-2xl mb-2 block">✅</span>
                <p className="text-sm text-foreground font-medium">Solicitud enviada</p>
                <p className="text-xs text-muted-foreground mt-1">
                  El equipo BeTek te contactará a {form.email} en las próximas 24 horas.
                </p>
              </div>
            )}

            <button
              onClick={() => { setDominioBloqueado(null); setShowSoporte(false); setSoporteEnviado(false); }}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Volver al formulario
            </button>
          </div>
        ) : (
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
              <label className="text-sm text-muted-foreground mb-1 block">WhatsApp</label>
              <Input required type="tel" value={form.whatsapp} onChange={e => setForm(p => ({ ...p, whatsapp: e.target.value }))} placeholder="+57 300 000 0000" />
              <p className="text-xs text-muted-foreground mt-1">Solo para contacto del equipo BeTek, nunca compartido con terceros.</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Contraseña</label>
              <Input required type="password" minLength={8} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Mínimo 8 caracteres" />
              <PasswordStrength password={form.password} />
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Confirmar contraseña</label>
              <Input required type="password" minLength={8} value={form.confirmPassword} onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Repite tu contraseña" />
              {showPasswordMismatch && (
                <p className="text-xs text-destructive mt-1">Las contraseñas no coinciden</p>
              )}
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading || !isPasswordValid(form.password) || !passwordsMatch}>
              {loading ? 'Creando...' : 'Crear cuenta'}
            </Button>
            <PolicyNotice />
            <p className="text-center text-sm text-muted-foreground">
              ¿Ya tienes cuenta? <Link to="/login" className="text-primary hover:underline">Inicia sesión</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
