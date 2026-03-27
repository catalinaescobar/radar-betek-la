# Project Memory

## Core
BeTek Radar IA - SaaS de diagnóstico de preparación para la IA para empresas LATAM.
Dark theme: bg #04080F, cards #0B1220/#111D30. Primary violet #6C46EB, secondary #280384, accent gold #F9B32A.
Fonts: Syne (headings 700/800), DM Sans (body 400/500). Spanish only.
Supabase backend with RLS. Roles in user_roles table (admin_empresa, colaborador, admin_betek).
Contact: Ingrid Espitia ingrid.espitia@betek.la +57 300 517 1997. WhatsApp cotizador.
Diagnostic individual: public without save (Route A), save with token (Route B).
Dimensions renamed to IA focus. I (IA en Operación) is central dimension, shown first.

## Memories
- [Design tokens](mem://design/tokens) — Full color palette, surfaces, typography, card accent border styles
- [Data model](mem://features/data-model) — Supabase tables: empresas, perfiles, diagnosticos_org/ind, pulsos, invitaciones
- [Programas catalog](mem://features/programas) — 12 BeTek training programs with pricing and dimension mapping
- [Diagnostico flow](mem://features/diagnostico) — 24 questions in 6 dimensions, scoring logic, cotizador
