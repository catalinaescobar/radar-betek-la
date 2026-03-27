import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Logo size="md" linkTo="/" />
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
      <section className="flex-1 flex items-center justify-center px-6 py-16 bg-stars relative">
        <div className="max-w-3xl text-center relative z-10">
          <h1 className="font-heading text-4xl md:text-5xl font-extrabold text-foreground leading-tight mb-4">
            Descubra dónde está su organización
            <br />y su equipo en la era digital<span className="text-accent">_</span>
          </h1>

          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            BeTek Radar combina el diagnóstico estratégico de su empresa
            con el perfil de habilidades de cada colaborador —
            para que sepa exactamente dónde invertir en formación.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate('/diagnostico')} className="px-8">
              Diagnosticar mi organización_
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/diagnostico-individual')}>
              Soy colaborador — diagnosticarme
            </Button>
          </div>
        </div>
      </section>

      {/* Two-track explainer */}
      <section className="px-6 py-16 bg-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-3">
            ¿Cómo funciona?
          </h2>
          <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto">
            Dos diagnósticos complementarios. Un solo panorama de madurez digital.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Org */}
            <div className="rounded-lg bg-background border border-border p-6 card-accent-top">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">🏢</span>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Para líderes y RRHH</span>
              </div>
              <h3 className="font-heading text-xl font-bold text-foreground mb-2">Diagnóstico organizacional</h3>
              <p className="text-sm text-muted-foreground mb-4">24 preguntas · 10 min</p>
              <ul className="space-y-2 text-sm text-foreground/80 mb-6">
                <li>Mide la madurez digital de la empresa en 6 dimensiones estratégicas</li>
                <li>Resultado: radar de madurez + brechas + programas recomendados</li>
              </ul>
              <Button className="w-full" onClick={() => navigate('/diagnostico')}>
                Empezar_
              </Button>
            </div>

            {/* Individual */}
            <div className="rounded-lg bg-background border border-border p-6 card-accent-top card-accent-top-secondary">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">👤</span>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Para cada colaborador</span>
              </div>
              <h3 className="font-heading text-xl font-bold text-foreground mb-2">Diagnóstico individual</h3>
              <p className="text-sm text-muted-foreground mb-4">9–12 preguntas · 5 min</p>
              <ul className="space-y-2 text-sm text-foreground/80 mb-6">
                <li>Mide las habilidades reales de cada persona según su rol</li>
                <li>Resultado: perfil individual + programas recomendados para su rol</li>
              </ul>
              <Button variant="secondary" className="w-full" onClick={() => navigate('/diagnostico-individual')}>
                Empezar_
              </Button>
            </div>
          </div>

          {/* Connection text */}
          <div className="text-center mt-8 px-4">
            <p className="text-sm text-muted-foreground italic max-w-lg mx-auto">
              Los resultados no se suman — se cruzan.
              La brecha entre lo que el liderazgo percibe y lo que el equipo
              realmente sabe es, en sí misma, el insight más valioso.
            </p>
          </div>
        </div>
      </section>

      {/* Value by persona */}
      <section className="px-6 py-16">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-2xl md:text-3xl font-extrabold text-foreground text-center mb-10">
            ¿Qué obtiene cada perfil?
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '👔',
                title: 'CEO / Directivo',
                items: [
                  'Sepa exactamente en qué dimensiones su organización está rezagada vs el mercado',
                  'Tome decisiones de inversión en formación basadas en datos, no en intuición',
                  'Presente un reporte de madurez digital a su junta directiva',
                ],
              },
              {
                icon: '🧑‍💼',
                title: 'RRHH / Talento Humano',
                items: [
                  'Identifique las brechas de habilidades de cada área antes de diseñar el plan de formación',
                  'Mida el impacto real de los programas BeTek con rediagnósticos periódicos',
                  'Invite a sus colaboradores con un link — ellos completan en 5 minutos',
                ],
              },
              {
                icon: '💻',
                title: 'Colaborador',
                items: [
                  'Conozca su perfil de habilidades digitales según su rol específico',
                  'Reciba recomendaciones de formación personalizadas para su momento de carrera',
                  'Guarde su historial y observe cómo crece con el tiempo',
                ],
              },
            ].map(persona => (
              <div key={persona.title} className="rounded-lg bg-card border border-border p-6">
                <span className="text-2xl mb-3 block">{persona.icon}</span>
                <h3 className="font-heading text-lg font-bold text-foreground mb-4">{persona.title}</h3>
                <ul className="space-y-3">
                  {persona.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                      <span className="text-accent mt-0.5 shrink-0">›</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4 text-center">
        <p className="text-xs text-muted-foreground">
          BeTek Radar — Un producto de <a href="https://betek.la" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">BeTek</a> • Grupo Makaia
        </p>
      </footer>
    </div>
  );
}
