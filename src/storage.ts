import type { City, Config, Unit } from "./types.ts";

export function findCity(cfg: Config, name: string): City | undefined {
  const lower = name.trim().toLowerCase();
  return cfg.cities.find((c) => c.name.trim().toLowerCase() === lower);
}

export function addCity(cfg: Config, city: City): boolean {
  if (findCity(cfg, city.name)) return false;
  cfg.cities.push(city);
  return true;
}

export function removeCityAt(cfg: Config, index: number): City | null {
  if (index < 0 || index >= cfg.cities.length) return null;
  const removed = cfg.cities[index];
  if (removed === undefined) return null;
  cfg.cities.splice(index, 1);
  if (cfg.defaultCity && cfg.defaultCity.name.trim().toLowerCase() === removed.name.trim().toLowerCase()) {
    cfg.defaultCity = null;
  }
  return removed;
}

export function setDefaultCity(cfg: Config, city: City): void {
  cfg.defaultCity = city;
}

export function toggleUnit(cfg: Config): Unit {
  cfg.unit = cfg.unit === "celsius" ? "fahrenheit" : "celsius";
  return cfg.unit;
}

export function unitSymbol(unit: Unit): string {
  return unit === "celsius" ? "°C" : "°F";
}

export function formatTemp(temp: number, unit: Unit): string {
  return `${temp.toFixed(1)}${unitSymbol(unit)}`;
}