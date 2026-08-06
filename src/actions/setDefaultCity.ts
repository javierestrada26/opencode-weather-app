import { pause, prompt } from "../presentation/input.ts";
import { err, ok } from "../presentation/output.ts";
import { setDefaultCity } from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import { cityLabel } from "../utils/format.ts";
import { cyan, dim } from "../utils/colors.ts";
import type { Config } from "../types/City.ts";

export async function setDefaultCityAction(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Establecer ciudad default ---"));
  if (cfg.cities.length === 0) {
    console.log(err("  No hay ciudades guardadas. Agrega una primero (opción 3)."));
    pause();
    return;
  }
  cfg.cities.forEach((c, i) => {
    const isDefault =
      cfg.defaultCity && c.name.trim().toLowerCase() === cfg.defaultCity.name.trim().toLowerCase();
    const mark = isDefault ? dim(" (actual)") : "";
    console.log(`  ${i + 1}. ${cityLabel(c)}${mark}`);
  });
  const input = prompt(dim("\n  Número a establecer como default: "));
  const idx = parseInt(input, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= cfg.cities.length) {
    console.log(err("  Selección inválida."));
    pause();
    return;
  }
  const city = cfg.cities[idx];
  if (city) setDefaultCity(cfg, city);
  await saveConfig(cfg);
  console.log(ok(`  Ciudad default: ${city ? cityLabel(city) : "(ninguna)"}`));
  pause();
}