import type { City, Config } from "../types/City.ts";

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