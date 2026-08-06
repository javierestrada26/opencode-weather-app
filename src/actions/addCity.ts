import { geocodeMany } from "../api/geocoding.ts";
import { forecastForCity } from "../api/weather.ts";
import { pause, prompt } from "../presentation/input.ts";
import { err, ok, tempStr } from "../presentation/output.ts";
import { addCity, findCity } from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import { cityLabel } from "../utils/format.ts";
import { cyan, dim } from "../utils/colors.ts";
import type { City, Config } from "../types/City.ts";

export async function addCityAction(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Buscar y agregar ciudad ---"));
  const name = prompt("  Nombre de la ciudad: ");
  if (!name) {
    console.log(err("  Operación cancelada."));
    pause();
    return;
  }
  if (findCity(cfg, name)) {
    console.log(err(`  "${name}" ya está en tu lista de ciudades.`));
    pause();
    return;
  }
  const candidates = await geocodeMany(name);
  if (candidates.length === 0) {
    console.log(err(`  No se encontró "${name}". Intenta con otro nombre.`));
    pause();
    return;
  }

  let chosen: City | null = null;
  if (candidates.length === 1) {
    chosen = candidates[0] ?? null;
  } else {
    console.log(dim("  Se encontraron varias ciudades. Elige una:"));
    candidates.forEach((c, i) => {
      console.log(`  ${i + 1}. ${cityLabel(c)}`);
    });
    const input = prompt(dim("\n  Número: "));
    const idx = parseInt(input, 10) - 1;
    if (Number.isNaN(idx) || idx < 0 || idx >= candidates.length) {
      console.log(err("  Selección inválida."));
      pause();
      return;
    }
    chosen = candidates[idx] ?? null;
  }
  if (!chosen) {
    console.log(err("  Selección inválida."));
    pause();
    return;
  }
  if (findCity(cfg, chosen.name)) {
    console.log(err(`  "${chosen.name}" ya está en tu lista de ciudades.`));
    pause();
    return;
  }

  addCity(cfg, chosen);
  await saveConfig(cfg);
  const f = await forecastForCity(chosen, cfg.unit);
  const temp = f ? ` — ${tempStr(f.temperature, f.unit)}` : "";
  console.log(ok(`  Agregada: ${cityLabel(chosen)}${temp}`));
  pause();
}