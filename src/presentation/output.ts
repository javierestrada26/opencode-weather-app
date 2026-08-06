import type { Unit } from "../types/Weather.ts";
import { green, red, yellow } from "../utils/colors.ts";
import { formatTemp } from "../utils/format.ts";

export function ok(msg: string): string {
  return green(msg);
}

export function err(msg: string): string {
  return red(msg);
}

export function tempStr(temp: number, unit: Unit): string {
  return yellow(formatTemp(temp, unit));
}