import { describe, expect, it } from "bun:test";
import {
  cityLabel,
  formatTemp,
  unitSymbol,
} from "../../src/utils/format.ts";
import type { City } from "../../src/types/City.ts";

function makeCity(over: Partial<City> = {}): City {
  return { name: "Test", lat: 0, lon: 0, ...over };
}

describe("cityLabel", () => {
  it("solo nombre si no hay admin1 ni country", () => {
    expect(cityLabel(makeCity({ name: "Madrid" }))).toBe("Madrid");
  });

  it("nombre + admin1", () => {
    expect(cityLabel(makeCity({ name: "Madrid", admin1: "Comunidad de Madrid" }))).toBe(
      "Madrid, Comunidad de Madrid",
    );
  });

  it("nombre + country", () => {
    expect(cityLabel(makeCity({ name: "Madrid", country: "España" }))).toBe(
      "Madrid, España",
    );
  });

  it("nombre + admin1 + country", () => {
    expect(
      cityLabel(makeCity({ name: "Madrid", admin1: "Comunidad de Madrid", country: "España" })),
    ).toBe("Madrid, Comunidad de Madrid, España");
  });

  it("no añade campos vacíos", () => {
    expect(cityLabel(makeCity({ name: "X", admin1: "", country: "" }))).toBe("X");
  });
});

describe("unitSymbol", () => {
  it("celsius -> °C", () => {
    expect(unitSymbol("celsius")).toBe("°C");
  });

  it("fahrenheit -> °F", () => {
    expect(unitSymbol("fahrenheit")).toBe("°F");
  });
});

describe("formatTemp", () => {
  it("formatea con un decimal y símbolo", () => {
    expect(formatTemp(12.34, "celsius")).toBe("12.3°C");
    expect(formatTemp(12.36, "fahrenheit")).toBe("12.4°F");
  });

  it("negativos", () => {
    expect(formatTemp(-5, "celsius")).toBe("-5.0°C");
  });

  it("cero", () => {
    expect(formatTemp(0, "celsius")).toBe("0.0°C");
  });
});