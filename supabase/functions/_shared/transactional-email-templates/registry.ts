/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as diagnosticoIndividualResultados } from './diagnostico-individual-resultados.tsx'
import { template as diagnosticoOrgResultados } from './diagnostico-org-resultados.tsx'
import { template as soporteAccesoAdmin } from './soporte-acceso-admin.tsx'
import { template as diagnosticoCiberResultados } from './diagnostico-ciber-resultados.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'diagnostico-individual-resultados': diagnosticoIndividualResultados,
  'diagnostico-org-resultados': diagnosticoOrgResultados,
  'soporte-acceso-admin': soporteAccesoAdmin,
  'diagnostico-ciber-resultados': diagnosticoCiberResultados,
}
