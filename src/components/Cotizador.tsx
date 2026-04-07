import { useState, useMemo } from 'react';
import { PROGRAMAS, calcularCotizacion, formatCOP, type Programa } from '@/data/programas';
import { ProgramCard } from './ProgramCard';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface CotizadorProps {
  programasRecomendados?: Programa[];
}

export function Cotizador({ programasRecomendados }: CotizadorProps) {
  const programas = programasRecomendados || PROGRAMAS;
  const [selectedIds, setSelectedIds] = useState<string[]>(programas.slice(0, 2).map(p => p.id));
  const [personas, setPersonas] = useState(30);
  const [duracion, setDuracion] = useState<'basico' | 'estandar' | 'profundo'>('estandar');
  const [modalidad, setModalidad] = useState<'virtual' | 'presencial'>('virtual');

  const toggleProgram = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const cotizaciones = useMemo(() => {
    return selectedIds.map(id => {
      const prog = PROGRAMAS.find(p => p.id === id)!;
      return { programa: prog, ...calcularCotizacion(prog, personas, duracion, modalidad) };
    });
  }, [selectedIds, personas, duracion, modalidad]);

  const totalRange = useMemo(() => {
    const min = cotizaciones.reduce((s, c) => s + c.rangoMin, 0);
    const max = cotizaciones.reduce((s, c) => s + c.rangoMax, 0);
    return { min, max };
  }, [cotizaciones]);

  const whatsappUrl = useMemo(() => {
    const progs = cotizaciones.map(c => c.programa.nombre).join(', ');
    const msg = encodeURIComponent(
      `Hola Ingrid, me interesa cotizar formación con BeTek.\n\nProgramas: ${progs}\nPersonas: ${personas}\nDuración: ${duracion}\nModalidad: ${modalidad}\nEstimado: ${formatCOP(totalRange.min)} – ${formatCOP(totalRange.max)}\n\n¿Podemos agendar una reunión?`
    );
    return `https://wa.me/573003038108?text=${msg}`;
  }, [cotizaciones, personas, duracion, modalidad, totalRange]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground mb-4">Cotizador interactivo</h3>

        {/* Personas */}
        <div className="mb-6">
          <div className="flex justify-between mb-2">
            <label className="text-sm text-muted-foreground">Personas a capacitar</label>
            <span className="text-sm font-bold text-foreground">{personas}</span>
          </div>
          <Slider value={[personas]} onValueChange={v => setPersonas(v[0])} min={10} max={500} step={10} />
          <p className="text-xs text-muted-foreground mt-1">{Math.ceil(personas / 30)} grupo(s) de máx. 30</p>
        </div>

        {/* Duración */}
        <div className="mb-6">
          <label className="text-sm text-muted-foreground mb-2 block">Duración</label>
          <div className="grid grid-cols-3 gap-2">
            {(['basico', 'estandar', 'profundo'] as const).map(d => (
              <button
                key={d}
                onClick={() => setDuracion(d)}
                className={`rounded-lg py-2 px-3 text-sm font-medium transition-all ${
                  duracion === d ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {d === 'basico' ? '4h Básico' : d === 'estandar' ? '6h Estándar' : '8h Profundo'}
              </button>
            ))}
          </div>
        </div>

        {/* Modalidad */}
        <div className="mb-6">
          <label className="text-sm text-muted-foreground mb-2 block">Modalidad</label>
          <div className="grid grid-cols-2 gap-2">
            {(['virtual', 'presencial'] as const).map(m => (
              <button
                key={m}
                onClick={() => setModalidad(m)}
                className={`rounded-lg py-2 px-3 text-sm font-medium capitalize transition-all ${
                  modalidad === m ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Programas */}
      <div>
        <label className="text-sm text-muted-foreground mb-2 block">Programas seleccionados</label>
        <div className="grid gap-2 sm:grid-cols-2">
          {programas.map(p => (
            <ProgramCard
              key={p.id}
              programa={p}
              selected={selectedIds.includes(p.id)}
              onSelect={() => toggleProgram(p.id)}
            />
          ))}
        </div>
      </div>

      {/* Resultado */}
      {cotizaciones.length > 0 && (
        <div className="rounded-lg bg-card-secondary p-5 border border-border">
          <h4 className="font-heading text-sm font-bold text-foreground mb-3">Estimado orientativo</h4>
          {cotizaciones.map(c => (
            <div key={c.programa.id} className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground truncate mr-2">{c.programa.nombre}</span>
              <span className="text-foreground font-medium whitespace-nowrap">{formatCOP(c.rangoMin)} – {formatCOP(c.rangoMax)}</span>
            </div>
          ))}
          <div className="border-t border-border mt-3 pt-3 flex justify-between">
            <span className="font-heading font-bold text-foreground">Total estimado</span>
            <span className="font-heading font-bold text-primary">{formatCOP(totalRange.min)} – {formatCOP(totalRange.max)}</span>
          </div>
          {modalidad === 'virtual' && (
            <p className="text-[10px] text-muted-foreground mt-2">
              Formación digital virtual excluida de IVA según normativa colombiana
            </p>
          )}

          <Button asChild className="w-full mt-4" size="lg">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              Hablar con un Tek Master
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
