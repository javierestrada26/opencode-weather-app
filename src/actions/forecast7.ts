import { forecast7 as forecast7Api } from "../api/weather.ts";
import { pause, prompt } from "../presentation/input.ts";
import { err } from "../presentation/output.ts";
import { cityLabel, unitSymbol } from "../utils/format.ts";
import { weatherCodeLabel } from "../utils/weatherCodes.ts";
import { cyan, dim, yellow } from "../utils/colors.ts";
import type { City, Config } from "../types/City.ts";

export async function forecast7Action(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Pronóstico de 7 días ---"));
  if (cfg.cities.length === 0) {
    console.log(err("  No hay ciudades guardadas. Agrega una primero (opción 3)."));
    pause();
    return;
  }
  let city: City | undefined;
  if (cfg.cities.length === 1) {
    city = cfg.cities[0];
  } else {
    console.log(dim("  Elige una ciudad:"));
    cfg.cities.forEach((c, i) => {
      console.log(`  ${i + 1}. ${cityLabel(c)}`);
    });
    const input = prompt(dim("\n  Número: "));
    const idx = parseInt(input, 10) - 1;
    if (Number.isNaN(idx) || idx < 0 || idx >= cfg.cities.length) {
      console.log(err("  Selección inválida."));
      pause();
      return;
    }
    city = cfg.cities[idx];
  }
  if (!city) {
    console.log(err("  Selección inválida."));
    pause();
    return;
  }
  const f = await forecast7Api(city.lat, city.lon, cfg.unit);
  if (!f || !f.daily || f.daily.length === 0) {
    console.log(err("  No se pudo obtener el pronóstico de 7 días."));
    pause();
    return;
  }
  const sym = unitSymbol(cfg.unit);
  console.log(`  ${cityLabel(city)}\n`);
  console.log(dim("  Fecha        Mín      Máx      Clima"));
  console.log(`  ${dim("-----------------------------------------")}`);
  for (const d of f.daily) {
    const date = d.date;
    const label = weatherCodeLabel(d.weatherCode);
    console.log(`  ${date}   ${yellow(`${d.tMin.toFixed(1)}${sym}`)}   ${yellow(`${d.tMax.toFixed(1)}${sym}`)}   ${label}`);
  }
  pause();
}