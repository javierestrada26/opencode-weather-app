import { describe, expect, it } from "bun:test";
import {
  GEOCODING_URL,
  FORECAST_URL,
  RAW_LINE,
} from "../../src/utils/constants.ts";

describe("constants", () => {
  it("GEOCODING_URL apunta al endpoint de OpenMeteo", () => {
    expect(GEOCODING_URL).toBe("https://geocoding-api.open-meteo.com/v1/search");
  });

  it("FORECAST_URL apunta al endpoint de OpenMeteo", () => {
    expect(FORECAST_URL).toBe("https://api.open-meteo.com/v1/forecast");
  });

  it("RAW_LINE son 40 caracteres de doble línea", () => {
    expect(RAW_LINE.length).toBe(40);
    expect(RAW_LINE).toBe("═".repeat(40));
  });
});