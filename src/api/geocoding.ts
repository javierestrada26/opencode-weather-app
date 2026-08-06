import type { City } from "../types/City.ts";
import { GEOCODING_URL } from "../utils/constants.ts";

interface GeocodeResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

function buildGeocodeUrl(name: string, count: number): string {
  const params = new URLSearchParams({
    name,
    count: String(count),
    language: "es",
    format: "json",
  });
  return `${GEOCODING_URL}?${params.toString()}`;
}

function toCity(g: GeocodeResult): City {
  return {
    name: g.name,
    lat: g.latitude,
    lon: g.longitude,
    country: g.country,
    admin1: g.admin1,
  };
}

export async function geocodeMany(name: string, count = 5): Promise<City[]> {
  try {
    const res = await fetch(buildGeocodeUrl(name, count));
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: GeocodeResult[] };
    const results = data.results;
    if (!Array.isArray(results)) return [];
    return results.map(toCity);
  } catch {
    return [];
  }
}

export async function geocode(name: string): Promise<City | null> {
  const arr = await geocodeMany(name, 1);
  return arr[0] ?? null;
}