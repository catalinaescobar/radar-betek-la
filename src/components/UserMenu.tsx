import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface UserMenuProps {
  userName: string;
  userEmail: string;
  empresaNombre?: string;
  planNombre?: string;
  planSlug?: string;
}

const PLAN_BADGE: Record<string, string> = {
  free: 'bg-muted text-muted-foreground',
  starter: 'bg-blue-500/10 text-blue-500',
  growth: 'bg-violet-500/10 text-violet-500',
  scale: 'bg-amber-500/10 text-amber-500',
};

export function UserMenu({ userName, userEmail, empresaNombre, planNombre, planSlug }: UserMenuProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const badgeClass = PLAN_BADGE[planSlug || 'free'] || PLAN_BADGE.free;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
          {userName || 'Mi cuenta'}
          <span className="text-xs opacity-60">▾</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {/* Header info */}
        <div className="px-3 py-3">
          <button
            onClick={() => navigate('/perfil')}
            className="text-sm font-medium text-foreground hover:underline underline-offset-2 block text-left"
          >
            {userName}
          </button>
          <p className="text-xs text-muted-foreground mt-0.5">{userEmail}</p>
          {empresaNombre && (
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs text-muted-foreground">{empresaNombre}</span>
              {planNombre && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${badgeClass}`}>
                  {planNombre}
                </span>
              )}
            </div>
          )}
        </div>
        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => navigate('/dashboard')}>
          <span className="mr-2">🏠</span> Mi dashboard
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/diagnostico-individual')}>
          <span className="mr-2">👤</span> Mi diagnóstico personal
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/empresa/configuracion')}>
          <span className="mr-2">⚙️</span> Configuración de empresa
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/empresa/equipo')}>
          <span className="mr-2">👥</span> Gestionar equipo
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => {
            navigate('/');
            setTimeout(() => {
              const el = document.getElementById('planes');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 300);
          }}
          className="text-violet-500 focus:text-violet-500"
        >
          <span className="mr-2">💳</span> Planes y facturación
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleLogout}>
          <span className="mr-2">🚪</span> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
