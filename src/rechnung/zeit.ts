export const VIERTEL = 900_000;
export const STUNDE = 3_600_000;
export const TAG = 24 * STUNDE;

const ORT = { timeZone: "Europe/Berlin" } as const;
const UHR = new Intl.DateTimeFormat("de-DE", { ...ORT, hour: "2-digit", minute: "2-digit" });
const DATUM = new Intl.DateTimeFormat("de-DE", { ...ORT, weekday: "short", day: "2-digit", month: "2-digit" });

export const uhrzeit = (ms: number) => UHR.format(ms);
export const datum = (ms: number) => DATUM.format(ms);
/** Zeitstempel für Kartendienste: 2026-12-24T01:00:00Z */
export const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d+Z$/, "Z");
