import { forecastForCity, geocode } from "./api.ts";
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

function pause(): void {
  prompt("\n  Presiona Enter para continuar...");
}

function cityLabel(city: City): string {
  return city.country ? `${city.name}, ${city.country}` : city.name;
}

async function opcion1(cfg: Config): Promise<void> {
  console.log("\n--- Clima de ciudad default ---");
  if (!cfg.defaultCity) {
    console.log("  No hay ciudad default establecida. Usa la opción 5.");
    pause();
    return;
  }
  const f = await forecastForCity(cfg.defaultCity, cfg.unit);
  if (!f) {
    console.log("  No se pudo obtener el clima actualmente.");
  } else {
    console.log(`  ${cityLabel(cfg.defaultCity)}: ${formatTemp(f.temperature, f.unit)}`);
  }
  pause();
}

async function opcion2(cfg: Config): Promise<void> {
  console.log("\n--- Clima de todas las ciudades ---");
  if (cfg.cities.length === 0) {
    console.log("  No hay ciudades guardadas. Usa la opción 3 para agregar.");
    pause();
    return;
  }
  for (const city of cfg.cities) {
    const f = await forecastForCity(city, cfg.unit);
    if (!f) {
      console.log(`  ${cityLabel(city)}: no disponible`);
    } else {
      console.log(`  ${cityLabel(city)}: ${formatTemp(f.temperature, f.unit)}`);
    }
  }
  pause();
}

async function opcion3(cfg: Config): Promise<void> {
  console.log("\n--- Buscar y agregar ciudad ---");
  const name = prompt("  Nombre de la ciudad: ");
  if (!name) {
    console.log("  Operación cancelada.");
    pause();
    return;
  }
  if (findCity(cfg, name)) {
    console.log(`  "${name}" ya está en tu lista de ciudades.`);
    pause();
    return;
  }
  const city = await geocode(name);
  if (!city) {
    console.log(`  No se encontró "${name}". Intenta con otro nombre.`);
    pause();
    return;
  }
  addCity(cfg, city);
  await saveConfig(cfg);
  const f = await forecastForCity(city, cfg.unit);
  const temp = f ? ` — ${formatTemp(f.temperature, f.unit)}` : "";
  console.log(`  Agregada: ${cityLabel(city)}${temp}`);
  pause();
}

async function opcion4(cfg: Config): Promise<void> {
  console.log("\n--- Eliminar ciudad ---");
  if (cfg.cities.length === 0) {
    console.log("  No hay ciudades guardadas para eliminar.");
    pause();
    return;
  }
  cfg.cities.forEach((c, i) => {
    console.log(`  ${i + 1}. ${cityLabel(c)}`);
  });
  const input = prompt("\n  Número a eliminar: ");
  const idx = parseInt(input, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= cfg.cities.length) {
    console.log("  Selección inválida.");
    pause();
    return;
  }
  const removed = removeCityAt(cfg, idx);
  if (!removed) {
    console.log("  No se pudo eliminar.");
    pause();
    return;
  }
  await saveConfig(cfg);
  console.log(`  Eliminada: ${cityLabel(removed)}`);
  pause();
}

async function opcion5(cfg: Config): Promise<void> {
  console.log("\n--- Establecer ciudad default ---");
  if (cfg.cities.length === 0) {
    console.log("  No hay ciudades guardadas. Agrega una primero (opción 3).");
    pause();
    return;
  }
  cfg.cities.forEach((c, i) => {
    const mark = cfg.defaultCity && c.name.trim().toLowerCase() === cfg.defaultCity.name.trim().toLowerCase() ? " (actual)" : "";
    console.log(`  ${i + 1}. ${cityLabel(c)}${mark}`);
  });
  const input = prompt("\n  Número a establecer como default: ");
  const idx = parseInt(input, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= cfg.cities.length) {
    console.log("  Selección inválida.");
    pause();
    return;
  }
  const city = cfg.cities[idx];
  if (city) setDefaultCity(cfg, city);
  await saveConfig(cfg);
  console.log(`  Ciudad default: ${city ? cityLabel(city) : "(ninguna)"}`);
  pause();
}

async function opcion8(cfg: Config): Promise<void> {
  console.log("\n--- Ajustes de unidades ---");
  const newUnit = toggleUnit(cfg);
  await saveConfig(cfg);
  console.log(`  Unidad cambiada a ${unitSymbol(newUnit)}.`);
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
    case "8":
      await opcion8(cfg);
      return true;
    case "9":
      console.log("  ¡Hasta pronto!");
      return false;
    default:
      console.log("  Opción no válida.");
      pause();
      return true;
  }
}