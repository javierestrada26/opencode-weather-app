import type { City } from "../types/City.ts";
import type { Forecast7Result, ForecastResult, Unit } from "../types/Weather.ts";
import { FORECAST_URL } from "../utils/constants.ts";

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