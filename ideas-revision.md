# Revisión Weather CLI

- [x] **Colores:** agregados en `src/colors.ts` (cyan menú, amarillo temps, verde/rojo ok/error, dim prompts). Auto-desactivados cuando no hay TTY.
- [x] **AGENTS.md:** actualizado — geocoding `count=5`, `forecast7` con `daily`, colores ANSI con detección de TTY.
- [x] **Ciudades:** geocoding ahora trae hasta 5 resultados (`geocodeMany`); el usuario elige de lista numerada cuando hay más de uno ((país/región admin1 para desambiguar).
- [ ] **Tests:** no existen; conviene al menos probar storage y las APIs con mocks.
- [x] **Pronóstico:** agregada opción 6 — pronóstico de 7 días con `forecast7` (mín/máx + código WMO traducido en `src/weatherCodes.ts`).