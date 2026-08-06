import { forecastForCity } from "../api/weather.ts";
import { pause } from "../presentation/input.ts";
import { err, tempStr } from "../presentation/output.ts";
import { cyan } from "../utils/colors.ts";
import { cityLabel } from "../utils/format.ts";
import type { Config } from "../types/City.ts";

export async function getWeatherDefault(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Clima de ciudad default ---"));
  if (!cfg.defaultCity) {
    console.log(err("  No hay ciudad default establecida. Usa la opción 5."));
    pause();
    return;
  }
  const f = await forecastForCity(cfg.defaultCity, cfg.unit);
  if (!f) {
    console.log(err("  No se pudo obtener el clima actualmente."));
  } else {
    console.log(`  ${cityLabel(cfg.defaultCity)}: ${tempStr(f.temperature, f.unit)}`);
  }
  pause();
}

export async function getWeatherAll(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Clima de todas las ciudades ---"));
  if (cfg.cities.length === 0) {
    console.log(err("  No hay ciudades guardadas. Usa la opción 3 para agregar."));
    pause();
    return;
  }
  for (const city of cfg.cities) {
    const f = await forecastForCity(city, cfg.unit);
    if (!f) {
      console.log(`  ${cityLabel(city)}: ${err("no disponible")}`);
    } else {
      console.log(`  ${cityLabel(city)}: ${tempStr(f.temperature, f.unit)}`);
    }
  }
  pause();
}