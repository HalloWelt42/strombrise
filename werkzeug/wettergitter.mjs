// Baut das Wettergitter für die Seite: node werkzeug/wettergitter.mjs <Ziel> [Adresse der laufenden Seite]
// Antwortet Open-Meteo nicht, bleibt der zuletzt ausgelieferte Stand erhalten; die Seite merkt am Alter, wenn er nicht mehr taugt.
import { writeFileSync } from "node:fs";
import { build } from "vite";

const [ziel, seite] = process.argv.slice(2);
if (!ziel) throw new Error("Aufruf: node werkzeug/wettergitter.mjs <Ziel> [Adresse der Seite]");

const JE_MINUTE = 400;
const ORTE_JE_ABFRAGE = 117;
const VERSUCHE = 3;
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Dieselbe Rechnung wie in der Seite, aus TypeScript gebaut */
async function rechnung() {
  const { output } = await build({
    configFile: false,
    logLevel: "silent",
    build: { write: false, minify: false, lib: { entry: "src/rechnung/wettergitter.ts", formats: ["es"] } },
  }).then((r) => (Array.isArray(r) ? r[0] : r));
  return import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString("base64")}`);
}

async function hole(adresse) {
  for (let n = 1; ; n++) {
    const antwort = await fetch(adresse, { signal: AbortSignal.timeout(40_000) }).catch((f) => ({ ok: false, status: f.name }));
    if (antwort.ok) return antwort.json();
    if (n === VERSUCHE) throw new Error(`Open-Meteo: ${antwort.status}`);
    await warte(antwort.status === 429 ? 61_000 : 3_000 * n);
  }
}

/** Höchstens 600 Orte je Minute sind erlaubt, deshalb nacheinander und mit Pause. */
async function alle(adressen) {
  const aus = [];
  for (const [i, a] of adressen.entries()) {
    if (i) await warte((ORTE_JE_ABFRAGE / JE_MINUTE) * 60_000);
    aus.push(...(await hole(a)));
  }
  return aus;
}

async function frisch() {
  const { wetteradressen, pollenadressen, baueGitter, ergaenzePollen } = await rechnung();
  const gitter = baueGitter(await alle(wetteradressen()), Date.now());
  try {
    return ergaenzePollen(gitter, await alle(pollenadressen()));
  } catch (f) {
    console.warn(`Ohne Pollen: ${f.message}`);
    return gitter;
  }
}

async function bisheriges() {
  if (!seite) throw new Error("kein früherer Stand");
  const antwort = await fetch(new URL("daten/wetter.json", seite));
  if (!antwort.ok) throw new Error(`kein früherer Stand (${antwort.status})`);
  return antwort.json();
}

const datei = await frisch().catch(async (f) => {
  console.warn(`${f.message}, der bisherige Stand bleibt`);
  return bisheriges();
});
const text = JSON.stringify(datei);
writeFileSync(ziel, text);
console.log(
  `Wetter vom ${new Date(datei.stand).toISOString()}, ${datei.felder.t.length} Stunden, ${Math.round(text.length / 1024)} KB${datei.felder.p ? "" : ", ohne Pollen"}`,
);
