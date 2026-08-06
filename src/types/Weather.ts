export type Unit = "celsius" | "fahrenheit";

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