# Strombrise

Woher kommt gerade der Strom? Strombrise zeigt es auf einer lebendigen Karte, zusammen mit dem Wetter, das ihn antreibt. Nichts installieren, einfach öffnen:

**https://hallowelt42.github.io/strombrise/**

Alles Wichtige in zwei Minuten: [Strombrise im Video](https://www.youtube.com/watch?v=_dI3KzbgGkQ)

![Die Karte mit Windparks, Solarparks, Kraftwerken und Stromhandel](docs/karte.jpg)

## Was es kann

- **Karte im Mittelpunkt:** Windparks, Solarparks und Kraftwerke im ganzen Land. Wer heranzoomt, sieht einzelne Windräder, die sich je nach Wind drehen
- **Strommix, Verbrauch und Preis** im Viertelstundentakt, dazu die günstigsten drei Stunden bis morgen
- **Handel mit elf Nachbarn** und die Bilanz der vier Regelzonen
- **Wetter obendrauf:** Windströmung, Regenradar, Wolken vom Satelliten, Blitze, Temperatur, Sonne, Windstärke und Pollen
- **Zeitleiste** von gestern bis zur Vorhersage, zum Ziehen und Abspielen
- **Technik zum Nachschlagen:** acht Kraftwerksarten mit bewegten Schnittzeichnungen, Kennzahlen und Belegen
- **Am Rechner und am Telefon**, hell und dunkel, als App installierbar

![So funktioniert ein Kohlekraftwerk](docs/technik.jpg)

<img src="docs/telefon.jpg" alt="Strombrise am Telefon" width="320">

## Daten

Alle Daten sind frei und kommen direkt von der Quelle:

| Inhalt | Quelle |
|--------|--------|
| Erzeugung, Verbrauch, Prognose, Preise, Handel | [Bundesnetzagentur, SMARD.de](https://www.smard.de/) |
| Kraftwerke, Windräder, Solarparks | [Bundesnetzagentur, Marktstammdatenregister](https://www.marktstammdatenregister.de/MaStR) |
| Regenradar | Deutscher Wetterdienst über [Bright Sky](https://brightsky.dev/) |
| Wolken und Blitze | [EUMETSAT](https://view.eumetsat.int/) |
| Wind, Temperatur, Sonne, Pollen | [Open-Meteo](https://open-meteo.com/) |

Lizenzen und weitere Quellen stehen in der App unter [Quellen](https://hallowelt42.github.io/strombrise/?seite=quellen). Die Leistung einzelner Anlagen wird nicht gemessen. Strombrise schätzt sie aus dem Wetter am Ort und bringt sie auf die gemessene Summe.

Es gibt keinen eigenen Server, keine Anmeldung und keine Zählung der Besucher. Einstellungen und geladene Daten bleiben im Browser.

## Selbst bauen

```bash
npm ci
npm run wetter
npm run dev
```

`npm run wetter` holt die Vorhersage und braucht rund zwei Minuten. `npm test` prüft die Rechnung, `npm run build` legt die fertige Seite nach `dist/`.

## Lizenz

**Nicht-kommerzielle Nutzung** - Siehe [LICENSE](LICENSE)

Erlaubt: Private Nutzung, Installation, persönliche Anpassungen, Teilen mit Quellenangabe

Verboten: Kommerzielle Nutzung, Verkauf, Einbindung in kommerzielle Produkte

---

## Unterstützen

Strombrise ist ein privates Hobby-Projekt. Kein Tracking, keine Werbung, keine Kompromisse.

Wenn dir das Projekt gefällt, kannst du ihm auf GitHub einen Stern geben - oder direkt hier:

[![Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/HalloWelt42)

**Crypto:**

| Coin | Adresse |
|------|---------|
| BTC | `bc1qnd599khdkv3v3npmj9ufxzf6h4fzanny2acwqr` |
| DOGE | `DL7tuiYCqm3xQjMDXChdxeQxqUGMACn1ZV` |
| ETH | `0x8A28fc47bFFFA03C8f685fa0836E2dBe1CA14F27` |

Copyright (c) 2026 HalloWelt42
