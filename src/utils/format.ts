import type { City } from "../types/City.ts";
import type { Unit } from "../types/Weather.ts";

export function cityLabel(city: City): string {
  const parts = [city.name];
  if (city.admin1) parts.push(city.admin1);
  if (city.country) parts.push(city.country);
  return parts.join(", ");
}

export function unitSymbol(unit: Unit): string {
  return unit === "celsius" ? "°C" : "°F";
}

export function formatTemp(temp: number, unit: Unit): string {
  return `${temp.toFixed(1)}${unitSymbol(unit)}`;
}