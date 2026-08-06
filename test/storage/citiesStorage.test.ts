import { describe, expect, it } from "bun:test";
import {
  addCity,
  findCity,
  removeCityAt,
  setDefaultCity,
} from "../../src/storage/citiesStorage.ts";
import type { City, Config } from "../../src/types/City.ts";

function makeCity(name: string, over: Partial<City> = {}): City {
  return { name, lat: 0, lon: 0, ...over };
}

function makeConfig(cities: City[] = [], defaultCity: City | null = null): Config {
  return { cities, defaultCity, unit: "celsius" };
}

describe("findCity", () => {
  it("no encuentra si la lista está vacía", () => {
    const cfg = makeConfig();
    expect(findCity(cfg, "Madrid")).toBeUndefined();
  });

  it("encuentra por nombre exacto", () => {
    const c = makeCity("Madrid");
    const cfg = makeConfig([c]);
    expect(findCity(cfg, "Madrid")).toBe(c);
  });

  it("no es sensible a mayúsculas/minúsculas", () => {
    const c = makeCity("Madrid");
    const cfg = makeConfig([c]);
    expect(findCity(cfg, "madrid")).toBe(c);
    expect(findCity(cfg, "MADRID")).toBe(c);
  });

  it("no es sensible a espacios alrededor", () => {
    const c = makeCity("Madrid");
    const cfg = makeConfig([c]);
    expect(findCity(cfg, "  Madrid ")).toBe(c);
  });

  it("devuelve undefined si no existe", () => {
    const cfg = makeConfig([makeCity("Madrid")]);
    expect(findCity(cfg, "Barcelona")).toBeUndefined();
  });
});

describe("addCity", () => {
  it("añade y devuelve true si no existe", () => {
    const cfg = makeConfig();
    const c = makeCity("Madrid");
    expect(addCity(cfg, c)).toBe(true);
    expect(cfg.cities).toHaveLength(1);
    expect(cfg.cities[0]).toBe(c);
  });

  it("rechaza duplicado por nombre (case-insensitive)", () => {
    const cfg = makeConfig([makeCity("Madrid")]);
    expect(addCity(cfg, makeCity("madrid"))).toBe(false);
    expect(cfg.cities).toHaveLength(1);
  });

  it("preserva la referencia añadida", () => {
    const cfg = makeConfig();
    const c = makeCity("Madrid");
    addCity(cfg, c);
    expect(cfg.cities[0]).toBe(c);
  });
});

describe("removeCityAt", () => {
  it("índice negativo -> null", () => {
    const cfg = makeConfig([makeCity("A")]);
    expect(removeCityAt(cfg, -1)).toBeNull();
    expect(cfg.cities).toHaveLength(1);
  });

  it("índice fuera de rango -> null", () => {
    const cfg = makeConfig([makeCity("A")]);
    expect(removeCityAt(cfg, 5)).toBeNull();
    expect(cfg.cities).toHaveLength(1);
  });

  it("índice válido -> elimina y devuelve la ciudad", () => {
    const a = makeCity("A");
    const b = makeCity("B");
    const cfg = makeConfig([a, b]);
    const removed = removeCityAt(cfg, 0);
    expect(removed).toBe(a);
    expect(cfg.cities).toHaveLength(1);
    expect(cfg.cities[0]).toBe(b);
  });

  it("limpia defaultCity si coincide por nombre (case-insensitive)", () => {
    const def = makeCity("Madrid");
    const cfg = makeConfig([def], def);
    removeCityAt(cfg, 0);
    expect(cfg.defaultCity).toBeNull();
  });

  it("no limpia defaultCity si la removida no coincide", () => {
    const def = makeCity("Madrid");
    const cfg = makeConfig([makeCity("Barcelona"), def], def);
    removeCityAt(cfg, 0);
    expect(cfg.defaultCity).toBe(def);
  });

  it("no revienta si defaultCity es null", () => {
    const cfg = makeConfig([makeCity("A")], null);
    expect(removeCityAt(cfg, 0)).not.toBeNull();
    expect(cfg.defaultCity).toBeNull();
  });
});

describe("setDefaultCity", () => {
  it("asigna la ciudad como default", () => {
    const cfg = makeConfig();
    const c = makeCity("Madrid");
    setDefaultCity(cfg, c);
    expect(cfg.defaultCity).toBe(c);
  });

  it("sobrescribe un default previo", () => {
    const a = makeCity("A");
    const b = makeCity("B");
    const cfg = makeConfig([a, b], a);
    setDefaultCity(cfg, b);
    expect(cfg.defaultCity).toBe(b);
  });
});