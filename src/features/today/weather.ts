import { z } from 'zod';
import type { Weather } from '@/engine/outfits';

/**
 * Optional weather from Open-Meteo (free, no key; spec §8.3). Called only when the user taps
 * the button; the location is used for this one request and never stored. Any failure
 * returns null so the app shows "no weather" instead of making one up.
 */
export const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';

const response = z.object({ current: z.object({ temperature_2m: z.number(), precipitation: z.number() }) });

export function weatherUrl(lat: number, lon: number): string {
  return `${OPEN_METEO}?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,precipitation&timezone=auto`;
}

export function parseWeather(json: unknown): Weather | null {
  const r = response.safeParse(json);
  if (!r.success) return null;
  return { tempC: Math.round(r.data.current.temperature_2m), rain: r.data.current.precipitation > 0 };
}

export async function fetchWeather(lat: number, lon: number): Promise<Weather | null> {
  try {
    const res = await fetch(weatherUrl(lat, lon));
    if (!res.ok) return null;
    return parseWeather(await res.json());
  } catch {
    return null;
  }
}

export function currentPosition(): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => resolve(null),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  });
}
