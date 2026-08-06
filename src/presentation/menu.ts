import type { Config } from "../types/City.ts";
import { bold, cyan } from "../utils/colors.ts";
import { RAW_LINE } from "../utils/constants.ts";
import { unitSymbol } from "../utils/format.ts";

const LINE = cyan(RAW_LINE);

export function printMenu(cfg: Config): void {
  const unit = unitSymbol(cfg.unit);
  console.log(LINE);
  console.log(cyan(bold("         WEATHER CLI")));
  console.log(LINE);
  console.log(`  1. Clima de ciudad default`);
  console.log(`  2. Clima de todas las ciudades (${cfg.cities.length})`);
  console.log("  3. Buscar y agregar ciudad");
  console.log("  4. Eliminar ciudad");
  console.log("  5. Establecer ciudad default");
  console.log("  6. Pronóstico de 7 días");
  console.log(`  8. Ajustes (${unit})`);
  console.log("  9. Salir");
  console.log(LINE);
}

export function clearScreen(): void {
  console.clear();
}