import { forecastForCity, geocodeMany, forecast7 } from "./api.ts";
import { prompt } from "./menu.ts";
import { saveConfig } from "./config.ts";
import {
  addCity,
  findCity,
  formatTemp,
  removeCityAt,
  setDefaultCity,
  toggleUnit,
  unitSymbol,
} from "./storage.ts";
import type { City, Config } from "./types.ts";
import { cyan, dim, green, red, yellow } from "./colors.ts";
import { weatherCodeLabel } from "./weatherCodes.ts";

function pause(): void {
  prompt(dim("\n  Presiona Enter para continuar..."));
}

function cityLabel(city: City): string {
  const parts = [city.name];
  if (city.admin1) parts.push(city.admin1);
  if (city.country) parts.push(city.country);
  return parts.join(", ");
}

function ok(msg: string): string {
  return green(msg);
}

function err(msg: string): string {
  return red(msg);
}

function tempStr(temp: number, unit: "celsius" | "fahrenheit"): string {
  return yellow(formatTemp(temp, unit));
}

async function opcion1(cfg: Config): Promise<void> {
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

async function opcion2(cfg: Config): Promise<void> {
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

async function opcion3(cfg: Config): Promise<void> {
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

async function opcion4(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Eliminar ciudad ---"));
  if (cfg.cities.length === 0) {
    console.log(err("  No hay ciudades guardadas para eliminar."));
    pause();
    return;
  }
  cfg.cities.forEach((c, i) => {
    console.log(`  ${i + 1}. ${cityLabel(c)}`);
  });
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

async function opcion5(cfg: Config): Promise<void> {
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

async function opcion6(cfg: Config): Promise<void> {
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
  const f = await forecast7(city.lat, city.lon, cfg.unit);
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

async function opcion8(cfg: Config): Promise<void> {
  console.log(cyan("\n--- Ajustes de unidades ---"));
  const newUnit = toggleUnit(cfg);
  await saveConfig(cfg);
  console.log(ok(`  Unidad cambiada a ${unitSymbol(newUnit)}.`));
  pause();
}

export async function dispatch(option: string, cfg: Config): Promise<boolean> {
  switch (option) {
    case "1":
      await opcion1(cfg);
      return true;
    case "2":
      await opcion2(cfg);
      return true;
    case "3":
      await opcion3(cfg);
      return true;
    case "4":
      await opcion4(cfg);
      return true;
    case "5":
      await opcion5(cfg);
      return true;
    case "6":
      await opcion6(cfg);
      return true;
    case "8":
      await opcion8(cfg);
      return true;
    case "9":
      console.log("  ¡Hasta pronto!");
      return false;
    default:
      console.log(err("  Opción no válida."));
      pause();
      return true;
  }
}