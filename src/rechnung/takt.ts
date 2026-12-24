/** Gemeinsamer Takt: Strom, Regen, Wolken und Blitze frischen in derselben Runde auf und passen dadurch zusammen. */
import { STUNDE, VIERTEL } from "./zeit";

/** SMARD schreibt den Verbrauch meist 5 bis 7 Minuten nach der Viertelstunde neu, ohne feste Minute (gemessen am 24.12.2026). */
const VERSATZ_MS = 8 * 60_000;
/** Die Karte steht auf dem jüngsten Messwert vom Strom. So weit zurück liegen die Bilder dicht, damit es für ihn immer eines gibt. */
export const DICHT_MS = 2 * STUNDE;

const beginn = (jetzt: number) => Math.floor((jetzt - VERSATZ_MS) / VIERTEL) * VIERTEL + VERSATZ_MS;
/** Alter der laufenden Runde. Was jünger ist, gehört zu ihr und muss nicht neu geladen werden. */
export const seitRunde = (jetzt = Date.now()) => jetzt - beginn(jetzt);
/** Beginn der nächsten oder einer späteren Runde */
export const abRunde = (n = 1, jetzt = Date.now()) => beginn(jetzt) + n * VIERTEL;
