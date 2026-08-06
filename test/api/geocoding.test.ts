import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { geocode, geocodeMany } from "../../src/api/geocoding.ts";
import { GEOCODING_URL } from "../../src/utils/constants.ts";

// Reemplazamos globalThis.fetch y restauramos al final.
const originalFetch = globalThis.fetch;

function makeResponse(body: unknown, ok = true) {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  } as unknown as Response;
}

beforeEach(() => {
  (globalThis as any).fetch = mock(async () => makeResponse({}));
});

afterEach(() => {
  (globalThis as any).fetch = originalFetch;
  mock.restore();
});

describe("geocodeMany", () => {
  it("devuelve array vacío si fetch responde !ok", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}, false));
    expect(await geocodeMany("Madrid")).toEqual([]);
  });

  it("devuelve array vacío si 'results' no es array", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({ results: "no-array" }));
    expect(await geocodeMany("Madrid")).toEqual([]);
  });

  it("devuelve [] si 'results' falta", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}));
    expect(await geocodeMany("Madrid")).toEqual([]);
  });

  it("mapper: results a City con lat/lon/country/admin1", async () => {
    const results = [
      {
        name: "Madrid",
        latitude: 40.41,
        longitude: -3.7,
        country: "España",
        admin1: "Comunidad de Madrid",
      },
      {
        name: "Madrid",
        latitude: 40.42,
        longitude: -94.0,
        country: "Estados Unidos",
        admin1: "Iowa",
      },
    ];
    (globalThis as any).fetch = mock(async () => makeResponse({ results }));
    const arr = await geocodeMany("Madrid");
    expect(arr).toHaveLength(2);
    expect(arr[0]).toEqual({
      name: "Madrid",
      lat: 40.41,
      lon: -3.7,
      country: "España",
      admin1: "Comunidad de Madrid",
    });
    expect(arr[1]?.country).toBe("Estados Unidos");
  });

  it("campos opcionales ausentes no rompen", async () => {
    (globalThis as any).fetch = mock(async () =>
      makeResponse({ results: [{ name: "Madrid", latitude: 0, longitude: 0 }] }),
    );
    const arr = await geocodeMany("Madrid");
    expect(arr[0]).toEqual({ name: "Madrid", lat: 0, lon: 0 });
    expect(arr[0]?.country).toBeUndefined();
  });

  it("construye la URL con name, count, language=es y format=json", async () => {
    let calledUrl = "";
    (globalThis as any).fetch = mock(async (input: any) => {
      calledUrl = String(input);
      return makeResponse({ results: [] });
    });
    await geocodeMany("Lima", 5);
    expect(calledUrl.startsWith(GEOCODING_URL)).toBe(true);
    const url = new URL(calledUrl);
    expect(url.searchParams.get("name")).toBe("Lima");
    expect(url.searchParams.get("count")).toBe("5");
    expect(url.searchParams.get("language")).toBe("es");
    expect(url.searchParams.get("format")).toBe("json");
  });

  it("respeta el parámetro count", async () => {
    let calledUrl = "";
    (globalThis as any).fetch = mock(async (input: any) => {
      calledUrl = String(input);
      return makeResponse({ results: [] });
    });
    await geocodeMany("X", 3);
    expect(new URL(calledUrl).searchParams.get("count")).toBe("3");
  });

  it("devuelve [] si fetch lanza (catch)", async () => {
    (globalThis as any).fetch = mock(async () => {
      throw new Error("red");
    });
    expect(await geocodeMany("Madrid")).toEqual([]);
  });
});

describe("geocode", () => {
  it("devuelve null cuando no hay resultados", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}));
    expect(await geocode("Madrid")).toBeNull();
  });

  it("devuelve el primer City cuando hay resultados", async () => {
    (globalThis as any).fetch = mock(async () =>
      makeResponse({ results: [{ name: "X", latitude: 1, longitude: 2 }] }),
    );
    const c = await geocode("Madrid");
    expect(c?.name).toBe("X");
    expect(c?.lat).toBe(1);
    expect(c?.lon).toBe(2);
  });
});