import type { City, ForecastResult, GeocodeResult, Unit } from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

function buildGeocodeUrl(name: string): string {
  const params = new URLSearchParams({
    name,
    count: "1",
    language: "es",
    format: "json",
  });
  return `${GEOCODING_URL}?${params.toString()}`;
}

function buildForecastUrl(lat: number, lon: number, unit: Unit): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m",
    temperature_unit: unit,
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

export async function geocode(name: string): Promise<City | null> {
  try {
    const res = await fetch(buildGeocodeUrl(name));
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: GeocodeResult[] };
    const first = data.results?.[0];
    if (!first) return null;
    return {
      name: first.name,
      lat: first.latitude,
      lon: first.longitude,
      country: first.country,
    };
  } catch {
    return null;
  }
}

export async function forecast(lat: number, lon: number, unit: Unit): Promise<ForecastResult | null> {
  try {
    const res = await fetch(buildForecastUrl(lat, lon, unit));
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: { temperature_2m?: number };
    };
    const temp = data.current?.temperature_2m;
    if (typeof temp !== "number") return null;
    return { temperature: temp, unit };
  } catch {
    return null;
  }
}

export async function forecastForCity(city: City, unit: Unit): Promise<ForecastResult | null> {
  return forecast(city.lat, city.lon, unit);
}