import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface MainNavProps {
  active?: 'nosotros' | 'cursos' | 'planes' | 'diagnosticos' | 'contacto';
  /** Si true, los enlaces internos al home usan /#planes (cuando no estamos en home) */
  planesHref?: string;
}

export function MainNav({ active, planesHref = '#planes' }: MainNavProps) {
  const linkBase = 'text-sm transition-colors';
  const idle = 'text-muted-foreground hover:text-foreground';
  const current = 'text-foreground font-medium';

  return (
    <nav className="hidden md:flex items-center gap-6">
      <a href="/nosotros" className={`${linkBase} ${active === 'nosotros' ? current : idle}`}>
        Nosotros
      </a>

      <DropdownMenu>
        <DropdownMenuTrigger
          className={`${linkBase} ${active === 'diagnosticos' ? current : idle} flex items-center gap-1 outline-none`}
        >
          Diagnósticos
          <ChevronDown className="h-3 w-3 opacity-70" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuItem asChild>
            <a href="/diagnostico" className="flex flex-col items-start gap-0.5 py-2 cursor-pointer">
              <span className="text-sm font-medium text-foreground">Diagnóstico organizacional IA</span>
              <span className="text-xs text-muted-foreground">
                Para líderes y RRHH · 24 preguntas · ~10 min
              </span>
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href="/diagnostico-individual" className="flex flex-col items-start gap-0.5 py-2 cursor-pointer">
              <span className="text-sm font-medium text-foreground">Diagnóstico individual IA</span>
              <span className="text-xs text-muted-foreground">
                Para cada colaborador · 12 preguntas · ~5 min
              </span>
            </a>
          </DropdownMenuItem>
          <div className="my-1 h-px bg-border/70" />
          <DropdownMenuItem asChild>
            <a href="/diagnostico-ciber" className="flex flex-col items-start gap-0.5 py-2 cursor-pointer">
              <span className="text-sm font-medium text-foreground flex items-center gap-2">
                Diagnóstico organizacional Ciber
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F9B32A]/20 text-[#F9B32A] font-bold">
                  Nuevo
                </span>
              </span>
              <span className="text-xs text-muted-foreground">
                Para líderes · 24 preguntas · ~10 min
              </span>
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled
            className="flex flex-col items-start gap-0.5 py-2 opacity-60 cursor-not-allowed"
          >
            <span className="text-sm font-medium text-foreground flex items-center gap-2">
              Diagnóstico individual Ciber
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                Próximamente
              </span>
            </span>
            <span className="text-xs text-muted-foreground">Para cada colaborador</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <a href="/cursos" className={`${linkBase} ${active === 'cursos' ? current : idle}`}>
        Cursos
      </a>
      <a href={planesHref} className={`${linkBase} ${active === 'planes' ? current : idle}`}>
        Servicios
      </a>
      <a href="/contacto" className={`${linkBase} ${active === 'contacto' ? current : idle}`}>
        Contacto
      </a>
    </nav>
  );
}
