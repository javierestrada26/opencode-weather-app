export type Unit = "celsius" | "fahrenheit";

export interface City {
  name: string;
  lat: number;
  lon: number;
  country?: string;
  admin1?: string;
}

export interface Config {
  defaultCity: City | null;
  cities: City[];
  unit: Unit;
}

export interface GeocodeResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export interface ForecastResult {
  temperature: number;
  unit: "celsius" | "fahrenheit";
}

export interface DailyDay {
  date: string;
  tMax: number;
  tMin: number;
  weatherCode: number;
}

export interface Forecast7Result {
  unit: Unit;
  daily: DailyDay[];
}

export const DEFAULT_CONFIG: Config = {
  defaultCity: null,
  cities: [],
  unit: "celsius",
};