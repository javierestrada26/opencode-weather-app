import type { City, Forecast7Result, ForecastResult, GeocodeResult, Unit } from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

function buildGeocodeUrl(name: string, count: number): string {
  const params = new URLSearchParams({
    name,
    count: String(count),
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

function buildForecast7Url(lat: number, lon: number, unit: Unit): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "7",
    timezone: "auto",
    temperature_unit: unit,
  });
  return `${FORECAST_URL}?${params.toString()}`;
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

export async function forecast7(lat: number, lon: number, unit: Unit): Promise<Forecast7Result | null> {
  try {
    const res = await fetch(buildForecast7Url(lat, lon, unit));
    if (!res.ok) return null;
    const data = (await res.json()) as {
      daily?: {
        time?: string[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        weather_code?: number[];
      };
    };
    const daily = data.daily;
    if (!daily?.time || !daily.temperature_2m_max || !daily.temperature_2m_min || !daily.weather_code) {
      return null;
    }
    const len = daily.time.length;
    const out: Forecast7Result["daily"] = [];
    for (let i = 0; i < len; i++) {
      const date = daily.time[i];
      const tMax = daily.temperature_2m_max[i];
      const tMin = daily.temperature_2m_min[i];
      const weatherCode = daily.weather_code[i];
      if (typeof date !== "string" || typeof tMax !== "number" || typeof tMin !== "number" || typeof weatherCode !== "number") {
        continue;
      }
      out.push({ date, tMax, tMin, weatherCode });
    }
    return { unit, daily: out };
  } catch {
    return null;
  }
}

export async function forecastForCity(city: City, unit: Unit): Promise<ForecastResult | null> {
  return forecast(city.lat, city.lon, unit);
}