# BeTek Radar Ciber · Fase 1

Producto paralelo al Radar IA: mismo login, mismas empresas, datos y flujo independientes. Solo diagnóstico organizacional en esta fase. Color primario `#0E4D7B`. No tocar nada del Radar IA.

## 1 · Base de datos (Supabase)

Migración nueva — tabla `ciber_diagnosticos_org` siguiendo el patrón de `diagnosticos_org`:

- Columnas: `id`, `empresa_id`, `creado_por`, `email_respondiente`, `nombre_respondiente`, `respuestas` (jsonb), `scores` (jsonb), `nivel` (text), `created_at`.
- RLS habilitado. Adapto las políticas a las tablas reales del proyecto (no existe `profiles.is_admin`; usamos `user_roles` + `has_role`):
  - INSERT (authenticated): `creado_por = auth.uid()` y empresa es la del usuario o nula.
  - SELECT (authenticated): `empresa_id = get_my_empresa_id()` AND `has_role(auth.uid(),'admin_empresa')`.
  - SELECT/ALL (authenticated): `has_role(auth.uid(),'admin_betek')` para admins globales.
- Extiendo `admin_list_empresas()` para devolver una columna nueva `diagnosticos_ciber_org_count`.

## 2 · Scoring y datos

- `src/utils/scoringCiber.ts` — 6 dimensiones (CS, LG, GA, RI, SA, FC), score 0-100 por dimensión, overall, niveles Expuesto/Consciente/Organizado/Resiliente, descripciones y colores.
- `src/data/preguntasCiberOrg.ts` — las 24 preguntas literales del prompt.

## 3 · Wizard `/diagnostico-ciber`

Nuevo archivo `src/pages/DiagnosticoCiber.tsx`, sin reutilizar `Diagnostico.tsx` (riesgo de tocar IA). Mismo look & feel pero con primario `#0E4D7B` y header "Radar Ciber · Diagnóstico Organizacional".

- Paso 0: nombre, email, cargo del respondiente.
- Pasos 1–6: una dimensión por paso, 4 preguntas con 4 opciones cada una.
- **Shuffle anti-sesgo**: `useState(() => ...)` lazy init que genera el orden una sola vez por sesión. Opciones renderizadas **sin letras A/B/C/D**, solo texto. El valor guardado es `opcion.score` (0–3) independiente de la posición visual.
- Barra de progreso, botones Anterior/Siguiente, validación (no avanzar si faltan respuestas).
- Al finalizar: calcular scores con `calcularScoresCiber`, nivel con `getNivelCiber`, insertar en `ciber_diagnosticos_org` (con sesión si existe, anónimo si no).
- Paso final embebido = pantalla de resultados.

## 4 · Resultados Ciber

Componente embebido en el wizard (no creo ruta extra `/ciber-resultado`):

- Score grande + badge de nivel con color de `COLORES_NIVEL_CIBER`.
- Radar hexagonal reutilizando `src/components/RadarChart.tsx` con etiquetas Ciber y color azul.
- Descripción del nivel.
- Brechas prioritarias = 2 dimensiones con menor score.
- CTA condicionado según brechas (no técnicos / líderes / técnicos) apuntando a `/cursos`.

## 5 · Dashboard empresa — toggle IA / Ciber

En `src/pages/Dashboard.tsx`:

- Toggle pill arriba de las tabs: "🤖 Radar IA" (violeta actual) y "🔒 Radar Ciber" (azul `#0E4D7B`).
- `productoActivo === 'ia'` → comportamiento actual sin cambios.
- `productoActivo === 'ciber'` → mismas 4 tabs, pero:
  - "Diagnóstico de la empresa": último `ciber_diagnosticos_org` (score, radar, nivel) o empty state con CTA a `/diagnostico-ciber`.
  - "Diagnósticos del equipo" y "Alineación Org-Equipo": deshabilitadas con badge "Próximamente".
  - "Cursos recomendados": 3 programas de ciberseguridad BeTek, destacando uno según brechas si hay diagnóstico.

## 6 · Admin

En `src/pages/Admin.tsx`:

- Subtítulo "BeTek Radar" en vez de "BeTek Radar IA".
- Nueva columna **"Diag. org Ciber"** al final de la tabla de empresas, alimentada por el nuevo campo del RPC `admin_list_empresas` (o un fetch separado a `ciber_diagnosticos_org` si no quiero migrar el RPC ahora — ver decisión técnica abajo).
- Sin tocar tab de Leads.

## 7 · Navegación

En `src/components/MainNav.tsx`, ampliar el dropdown "Diagnósticos":

- Separador visual.
- "🔒 Diagnóstico organizacional Ciber" → `/diagnostico-ciber`.
- "Diagnóstico individual Ciber" deshabilitado con badge "Próximamente".

## 8 · Routing

En `src/App.tsx`: añadir `<Route path="/diagnostico-ciber" element={<DiagnosticoCiberPage />} />`.

## Detalles técnicos

- **RLS**: el prompt usa `profiles.is_admin`, que no existe aquí. Adapto a `user_roles` + `has_role` (admin_empresa / admin_betek) replicando exactamente el patrón de `diagnosticos_org`.
- **Conteo admin de Ciber**: la opción limpia es extender `admin_list_empresas()` con `diagnosticos_ciber_org_count`. Lo incluyo en la misma migración para no romper el contrato del RPC en TS.
- **Tipos Supabase**: `src/integrations/supabase/types.ts` se regenera tras la migración, no se toca a mano.
- **Color Ciber**: hex inline `#0E4D7B` solo en el flujo Ciber para no contaminar el design system del Radar IA.
- **GA4**: no se modifican eventos existentes. Disparo `compartir`/`completar` solo si encajan con el patrón actual; en duda, no agregar.

## Archivos a crear/editar

```text
NUEVO  supabase/migrations/<ts>__ciber_diagnosticos_org.sql
NUEVO  src/utils/scoringCiber.ts
NUEVO  src/data/preguntasCiberOrg.ts
NUEVO  src/pages/DiagnosticoCiber.tsx
EDIT   src/App.tsx                 (ruta nueva)
EDIT   src/components/MainNav.tsx  (items Ciber en dropdown)
EDIT   src/pages/Dashboard.tsx     (toggle + vista Ciber)
EDIT   src/pages/Admin.tsx         (columna Ciber + subtítulo)
```

Ningún archivo del flujo IA (`Diagnostico.tsx`, `DiagnosticoIndividual.tsx`, scoring IA, etc.) se modifica.
