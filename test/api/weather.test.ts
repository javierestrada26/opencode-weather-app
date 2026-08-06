import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { forecast, forecast7, forecastForCity } from "../../src/api/weather.ts";
import { FORECAST_URL } from "../../src/utils/constants.ts";
import type { City } from "../../src/types/City.ts";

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

describe("forecast", () => {
  it("devuelve null si !res.ok", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}, false));
    expect(await forecast(0, 0, "celsius")).toBeNull();
  });

  it("devuelve null si current.temperature_2m no es number", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({ current: { temperature_2m: "x" } }));
    expect(await forecast(0, 0, "celsius")).toBeNull();
  });

  it("devuelve null si current falta", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}));
    expect(await forecast(0, 0, "celsius")).toBeNull();
  });

  it("devuelve {temperature, unit} cuando la respuesta es válida", async () => {
    (globalThis as any).fetch = mock(async () =>
      makeResponse({ current: { temperature_2m: 18.5 } }),
    );
    const r = await forecast(40.4, -3.7, "celsius");
    expect(r).toEqual({ temperature: 18.5, unit: "celsius" });
  });

  it("construye la URL con lat/lon/current/temperature_unit", async () => {
    let calledUrl = "";
    (globalThis as any).fetch = mock(async (input: any) => {
      calledUrl = String(input);
      return makeResponse({ current: { temperature_2m: 1 } });
    });
    await forecast(10.5, -20.3, "fahrenheit");
    expect(calledUrl.startsWith(FORECAST_URL)).toBe(true);
    const u = new URL(calledUrl);
    expect(u.searchParams.get("latitude")).toBe("10.5");
    expect(u.searchParams.get("longitude")).toBe("-20.3");
    expect(u.searchParams.get("current")).toBe("temperature_2m");
    expect(u.searchParams.get("temperature_unit")).toBe("fahrenheit");
  });

  it("devuelve null si fetch lanza", async () => {
    (globalThis as any).fetch = mock(async () => {
      throw new Error("net");
    });
    expect(await forecast(0, 0, "celsius")).toBeNull();
  });
});

describe("forecast7", () => {
  it("devuelve null si !res.ok", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}, false));
    expect(await forecast7(0, 0, "celsius")).toBeNull();
  });

  it("devuelve null si falta cualquier array daily obligatorio", async () => {
    (globalThis as any).fetch = mock(async () =>
      makeResponse({ daily: { time: ["2024-01-01"], temperature_2m_max: [1] } }),
    );
    expect(await forecast7(0, 0, "celsius")).toBeNull();
  });

  it("devuelve null si daily falta por completo", async () => {
    (globalThis as any).fetch = mock(async () => makeResponse({}));
    expect(await forecast7(0, 0, "celsius")).toBeNull();
  });

  it("mapea N días válidos a DailyDay[]", async () => {
    const daily = {
      time: ["2024-01-01", "2024-01-02"],
      temperature_2m_max: [10.1, 20.2],
      temperature_2m_min: [0.0, 5.5],
      weather_code: [0, 3],
    };
    (globalThis as any).fetch = mock(async () => makeResponse({ daily }));
    const r = await forecast7(0, 0, "celsius");
    expect(r?.unit).toBe("celsius");
    expect(r?.daily).toEqual([
      { date: "2024-01-01", tMax: 10.1, tMin: 0.0, weatherCode: 0 },
      { date: "2024-01-02", tMax: 20.2, tMin: 5.5, weatherCode: 3 },
    ]);
  });

  it("skip de días con tipos inválidos (continue) conserva los válidos", async () => {
    const daily = {
      time: ["2024-01-01", "BAD", "2024-01-03"],
      temperature_2m_max: [1, "x", 3],
      temperature_2m_min: [0, 1, 2],
      weather_code: [0, 1, 2],
    };
    (globalThis as any).fetch = mock(async () => makeResponse({ daily }));
    const r = await forecast7(0, 0, "celsius");
    expect(r?.daily).toEqual([
      { date: "2024-01-01", tMax: 1, tMin: 0, weatherCode: 0 },
      { date: "2024-01-03", tMax: 3, tMin: 2, weatherCode: 2 },
    ]);
  });

  it("devuelve null en JSON vacío / malformado", async () => {
    (globalThis as any).fetch = mock(async () => {
      throw new Error("net");
    });
    expect(await forecast7(0, 0, "celsius")).toBeNull();
  });

  it("construye URL con daily, forecast_days=7, timezone=auto y temperature_unit", async () => {
    let calledUrl = "";
    (globalThis as any).fetch = mock(async (input: any) => {
      calledUrl = String(input);
      return makeResponse({
        daily: {
          time: ["x"],
          temperature_2m_max: [1],
          temperature_2m_min: [0],
          weather_code: [0],
        },
      });
    });
    await forecast7(1, 2, "celsius");
    const u = new URL(calledUrl);
    expect(u.searchParams.get("daily")).toBe("temperature_2m_max,temperature_2m_min,weather_code");
    expect(u.searchParams.get("forecast_days")).toBe("7");
    expect(u.searchParams.get("timezone")).toBe("auto");
    expect(u.searchParams.get("temperature_unit")).toBe("celsius");
  });
});

describe("forecastForCity", () => {
  it("delega en forecast con city.lat/lon y unit", async () => {
    let calledUrl = "";
    (globalThis as any).fetch = mock(async (input: any) => {
      calledUrl = String(input);
      return makeResponse({ current: { temperature_2m: 5 } });
    });
    const city: City = { name: "X", lat: 12.3, lon: -45.6 };
    const r = await forecastForCity(city, "fahrenheit");
    expect(r).toEqual({ temperature: 5, unit: "fahrenheit" });
    const u = new URL(calledUrl);
    expect(u.searchParams.get("latitude")).toBe("12.3");
    expect(u.searchParams.get("longitude")).toBe("-45.6");
  });
});