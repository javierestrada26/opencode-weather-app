import type { Unit } from "./Weather.ts";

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