import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="font-heading text-xl font-bold text-primary">BeTek Radar</h1>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
              Iniciar sesión
            </Button>
            <Button size="sm" onClick={() => navigate('/registro')}>
              Registrarse
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs text-muted-foreground mb-6">
            <span>🎯</span>
            <span>Diagnóstico gratuito • 5 minutos</span>
          </div>

          <h2 className="font-heading text-4xl md:text-5xl font-extrabold text-foreground leading-tight mb-4">
            ¿Qué tan preparada está tu empresa para la era digital?
          </h2>

          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            Mide la madurez digital de tu organización en 6 dimensiones clave. Obtén un diagnóstico personalizado con recomendaciones de formación.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate('/diagnostico')} className="px-8">
              Iniciar diagnóstico gratuito
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/login')}>
              Ya tengo cuenta
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-6 text-center">
            {[
              { icon: '📊', label: '6 dimensiones', sub: 'de madurez digital' },
              { icon: '🎯', label: '24 preguntas', sub: 'diagnóstico completo' },
              { icon: '📋', label: 'Plan de acción', sub: 'con programas BeTek' },
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center gap-1">
                <span className="text-2xl mb-1">{item.icon}</span>
                <span className="text-sm font-bold text-foreground">{item.label}</span>
                <span className="text-xs text-muted-foreground">{item.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-xs text-muted-foreground">
          BeTek Radar — Un producto de <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a> • Grupo Makaia
        </p>
      </footer>
    </div>
  );
}
