import { describe, expect, it } from "bun:test";
import { weatherCodeLabel } from "../../src/utils/weatherCodes.ts";

const KNOWN: Array<[number, string]> = [
  [0, "Despejado"],
  [1, "Mayormente despejado"],
  [2, "Parcialmente nublado"],
  [3, "Nublado"],
  [45, "Niebla"],
  [48, "Niebla con escarcha"],
  [51, "Llovizna ligera"],
  [53, "Llovizna moderada"],
  [55, "Llovizna densa"],
  [56, "Llovizna helada ligera"],
  [57, "Llovizna helada densa"],
  [61, "Lluvia ligera"],
  [63, "Lluvia moderada"],
  [65, "Lluvia fuerte"],
  [66, "Lluvia helada ligera"],
  [67, "Lluvia helada fuerte"],
  [71, "Nieve ligera"],
  [73, "Nieve moderada"],
  [75, "Nieve fuerte"],
  [77, "Granos de nieve"],
  [80, "Chubascos ligeros"],
  [81, "Chubascos moderados"],
  [82, "Chubascos violentos"],
  [85, "Chubascos de nieve ligeros"],
  [86, "Chubascos de nieve fuertes"],
  [95, "Tormenta eléctrica"],
  [96, "Tormenta con granizo ligero"],
  [99, "Tormenta con granizo fuerte"],
];

describe("weatherCodeLabel", () => {
  it("resuelve todos los códigos WMO conocidos", () => {
    for (const [code, label] of KNOWN) {
      expect(weatherCodeLabel(code)).toBe(label);
    }
  });

  it("devuelve fallback para códigos desconocidos", () => {
    expect(weatherCodeLabel(7)).toBe("Código desconocido");
    expect(weatherCodeLabel(-1)).toBe("Código desconocido");
    expect(weatherCodeLabel(100)).toBe("Código desconocido");
  });
});