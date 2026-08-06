import { pause, prompt } from "../presentation/input.ts";
import { err, ok } from "../presentation/output.ts";
import { removeCityAt } from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import { cityLabel } from "../utils/format.ts";
import { cyan, dim } from "../utils/colors.ts";
import type { Config } from "../types/City.ts";
import { printCitiesList } from "./listCities.ts";

export async function removeCityAction(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Eliminar ciudad ---"));
  if (cfg.cities.length === 0) {
    console.log(err("  No hay ciudades guardadas para eliminar."));
    pause();
    return;
  }
  printCitiesList(cfg);
  const input = prompt(dim("\n  Número a eliminar: "));
  const idx = parseInt(input, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= cfg.cities.length) {
    console.log(err("  Selección inválida."));
    pause();
    return;
  }
  const removed = removeCityAt(cfg, idx);
  if (!removed) {
    console.log(err("  No se pudo eliminar."));
    pause();
    return;
  }
  await saveConfig(cfg);
  console.log(ok(`  Eliminada: ${cityLabel(removed)}`));
  pause();
}