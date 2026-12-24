/** Schnittzeichnungen der Kraftwerke, 1000 mal 400 Zeichenpunkte. Alles Vektor, nichts wird nachgeladen. */
import type { Bauart } from "../typen";

const DEFS = `<defs>
    <linearGradient id="z-metall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfefe"/><stop offset=".45" stop-color="#cfd9e1"/><stop offset="1" stop-color="#7d8f9f"/></linearGradient>
    <linearGradient id="z-stahl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f7f9"/><stop offset=".4" stop-color="#cdd7df"/><stop offset="1" stop-color="#82939f"/></linearGradient>
    <linearGradient id="z-dunkel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6b7a"/><stop offset="1" stop-color="#2c3843"/></linearGradient>
    <linearGradient id="z-beton" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9ced1"/><stop offset=".5" stop-color="#a9b0b5"/><stop offset="1" stop-color="#7d868d"/></linearGradient>
    <linearGradient id="z-wasser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fc8ee"/><stop offset="1" stop-color="#176f9f"/></linearGradient>
    <linearGradient id="z-erde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d5a47"/><stop offset="1" stop-color="#3d3128"/></linearGradient>
    <linearGradient id="z-kupfer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc28a"/><stop offset=".5" stop-color="#d97f35"/><stop offset="1" stop-color="#8a4513"/></linearGradient>
    <linearGradient id="z-raum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa3b4" stop-opacity=".3"/><stop offset="1" stop-color="#8fa3b4" stop-opacity=".12"/></linearGradient>
    <radialGradient id="z-feuer" cx=".5" cy=".85" r=".85"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#ffb52e"/><stop offset=".75" stop-color="#f0561d"/><stop offset="1" stop-color="#a62a10"/></radialGradient>
    <radialGradient id="z-sonne"><stop offset="0" stop-color="#fff6c9"/><stop offset=".55" stop-color="#ffc22e"/><stop offset="1" stop-color="#ff9d00"/></radialGradient>
  </defs>`;
const p = (d: string, f: string, k = "k") => `<path class="${k}" d="${d}" fill="${f}"/>`,
  q = (x: number, y: number, b: number, h: number, f: string, r = 2, k = "k") =>
    `<rect class="${k}" x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${f}"/>`,
  o = (x: number, y: number, r: number, f: string, k = "k") => `<circle class="${k}" cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const rohr = (art: string, d: string, w = 9) =>
  `<path class="rohr" d="${d}" style="stroke-width:${w + 4}"/><path class="r-${art}" d="${d}" style="stroke-width:${w}"/><path class="lauf r-${art}" d="${d}" style="stroke-width:${Math.max(2, w * 0.36)}"/>`;
const leitung = (d: string) => `<path class="draht" d="${d}"/><path class="strom" d="${d}"/>`;
const boden = (y = 350) => q(-20, y, 1040, 80, "url(#z-erde)", 0, "") + `<path class="rasen" d="M-20 ${y}H1020"/>`;
const mast = (x: number, y = 350) =>
  `<path class="mast" d="M${x - 13} ${y}L${x - 3} ${y - 175}H${x + 3}L${x + 13} ${y}M${x - 11} ${y - 30}L${x + 8} ${y - 85}M${x + 11} ${y - 30}L${x - 8} ${y - 85}M${x - 7} ${y - 90}L${x + 5} ${y - 140}M${x + 7} ${y - 90}L${x - 5} ${y - 140}M${x - 34} ${y - 128}H${x + 34}M${x - 24} ${y - 160}H${x + 24}"/>`;
/* Gehäuse mit laufenden Schaufeln: links h1 hoch, rechts h2 */
const turbine = (x: number, y: number, b: number, h1: number, h2: number, f = "url(#z-metall)") => {
  const n = `t${x}${y}`;
  return (
    `<clipPath id="${n}"><path d="M${x} ${y - h1 / 2}L${x + b} ${y - h2 / 2}V${y + h2 / 2}L${x} ${y + h1 / 2}Z"/></clipPath>` +
    p(`M${x} ${y - h1 / 2}L${x + b} ${y - h2 / 2}V${y + h2 / 2}L${x} ${y + h1 / 2}Z`, f) +
    `<g clip-path="url(#${n})"><rect x="${x}" y="${y - 90}" width="${b}" height="180" fill="#1b2630" opacity=".55"/><path class="schaufeln" d="M${x + 4} ${y}H${x + b}" style="stroke-width:${Math.max(h1, h2)}"/></g>` +
    p(`M${x} ${y - h1 / 2}L${x + b} ${y - h2 / 2}V${y + h2 / 2}L${x} ${y + h1 / 2}Z`, "none")
  );
};
const welle = (a: number, b: number, y: number) => q(a, y - 5, b - a, 10, "url(#z-metall)", 1);
const generator = (x: number, y: number, b = 84, h = 60) =>
  q(x + 8, y + h / 2 - 4, b - 16, 14, "url(#z-dunkel)") +
  q(x, y - h / 2, b, h, "var(--art)", 7) +
  q(x + 11, y - h / 2 + 9, b - 22, h - 18, "#1b2630", 3) +
  `<path class="wicklung" d="M${x + 14} ${y - h / 2 + 15}H${x + b - 14}M${x + 14} ${y + h / 2 - 15}H${x + b - 14}"/>` +
  q(x + 14, y - 8, b - 28, 16, "url(#z-metall)", 2);
const schlot = (x: number, y0: number, y1: number, u = 13, r = 9) =>
  p(`M${x - u} ${y1}L${x - r} ${y0}H${x + r}L${x + u} ${y1}Z`, "url(#z-stahl)") +
  q(x - r - 0.5, y0 + 10, r * 2 + 1, 11, "#d8332c", 0, "") +
  q(x - r - 1, y0 + 34, r * 2 + 2, 11, "#d8332c", 0, "");
const wolke = (x: number, y: number, s = 1) =>
  `<g class="fahne" transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="13"/><circle cx="15" cy="-12" r="17"/><circle cx="38" cy="-20" r="21"/><circle cx="64" cy="-22" r="17"/></g>`;
const flamme = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="flamme" d="M0 0c-15 0-21-11-17-23c3-8 10-13 9-26c14 7 28 20 27 34c-1 9-8 15-19 15z" fill="url(#z-feuer)"/></g>`;
const nr = (n: number, x: number, y: number, wort?: string, an: "start" | "middle" | "end" = "start") =>
  `<g class="nr"><circle cx="${x}" cy="${y}" r="14"/><text x="${x}" y="${y + 6}" text-anchor="middle">${n}</text>${wort ? `<text class="wort" x="${an === "start" ? x + 20 : an === "end" ? x - 20 : x}" y="${an === "middle" ? y - 21 : y + 6}" text-anchor="${an}">${wort}</text>` : ""}</g>`;
const haus = (x: number, y: number, f = "#c98d62") =>
  q(x, y - 26, 34, 26, f, 0) +
  p(`M${x - 4} ${y - 26}L${x + 17} ${y - 42}L${x + 38} ${y - 26}Z`, "#8c3b2c") +
  q(x + 6, y - 18, 8, 8, "#ffe08a", 0, "") +
  q(x + 20, y - 18, 8, 8, "#ffe08a", 0, "");
const kessel = (x: number, y: number, b: number, h: number) =>
  q(x, y, b, h, "url(#z-dunkel)", 5) +
  q(x + 9, y + 9, b - 18, h - 18, "url(#z-feuer)", 3) +
  `<path class="schlangen" d="M${x + 18} ${y + 26}H${x + b - 18}V${y + 44}H${x + 18}V${y + 62}H${x + b - 18}V${y + 80}H${x + 18}V${y + 98}H${x + b - 18}"/><path class="schlangen dampfend" d="M${x + 18} ${y + 26}H${x + b - 18}V${y + 44}H${x + 18}V${y + 62}H${x + b - 18}V${y + 80}H${x + 18}V${y + 98}H${x + b - 18}"/>`;
const kondensator = (x: number, y: number, b = 110, h = 44) =>
  q(x, y, b, h, "url(#z-stahl)", 6) +
  q(x + 7, y + h - 17, b - 14, 11, "url(#z-wasser)", 2, "") +
  `<path class="r-wasser" d="M${x + 12} ${y + 12}H${x + b - 12}M${x + 12} ${y + 20}H${x + b - 12}" style="stroke-width:3"/>`;

const SZENEN: Record<Bauart, () => string> = {
  wind: () =>
    boden(372) +
    `<path class="lupe" d="M150 134L386 72M150 166L386 304"/>` +
    p("M141 372L146 160H154L159 372Z", "url(#z-stahl)") +
    q(140, 143, 42, 15, "url(#z-metall)", 5) +
    `<g class="rotor" style="transform-origin:150px 150px">${[0, 120, 240].map((w) => `<g transform="rotate(${w} 150 150)">${p("M146 146C150 100 149 60 150 26C156 60 162 110 156 147Z", "url(#z-metall)")}${q(148.5, 38, 4.5, 11, "#d8332c", 0, "")}</g>`).join("")}</g>` +
    o(150, 150, 9, "url(#z-metall)") +
    q(386, 72, 570, 232, "url(#z-raum)", 10, "k duenn") +
    p("M610 372L620 252H690L700 372Z", "url(#z-stahl)") +
    q(604, 240, 102, 15, "url(#z-dunkel)", 3) +
    p("M480 118H884Q928 118 928 160V214Q928 240 900 240H480Z", "url(#z-raum)") +
    p("M480 118H884Q928 118 928 160V214Q928 240 900 240H480Z", "none") +
    p("M414 180C420 140 420 100 416 74H446C450 110 452 140 456 168Z", "url(#z-metall)") +
    p("M414 182C420 220 420 262 416 302H446C450 262 452 226 456 196Z", "url(#z-metall)") +
    p("M478 140C440 140 400 156 398 182C400 206 440 222 478 222Z", "var(--art)") +
    welle(478, 572, 181) +
    q(500, 160, 16, 42, "url(#z-dunkel)") +
    q(556, 144, 92, 76, "url(#z-dunkel)", 6) +
    `<g class="zahnrad" style="transform-origin:588px 181px"><circle class="k zacken" cx="588" cy="181" r="25" fill="#c5d0d9"/><circle cx="588" cy="181" r="8" fill="#44525f"/></g><g class="zahnrad schnell" style="transform-origin:626px 181px"><circle class="k zacken" cx="626" cy="181" r="11" fill="#c5d0d9"/></g>` +
    welle(648, 742, 181) +
    q(684, 158, 8, 46, "url(#z-metall)") +
    generator(742, 181, 118, 78) +
    `<path class="mast" d="M890 118V92M876 92H904"/>` +
    `<g class="messer" style="transform-origin:890px 92px">${o(874, 92, 6, "#f4f7f9")}${o(906, 92, 6, "#f4f7f9")}</g>` +
    leitung("M800 230V252H655V372") +
    nr(1, 186, 50, "Rotorblatt") +
    nr(2, 408, 330, "Nabe") +
    nr(3, 566, 98, "Getriebe") +
    nr(4, 800, 104, "") +
    `<text class="wort" x="780" y="110" text-anchor="end">Generator</text>` +
    nr(5, 890, 58, "Windmesser", "end") +
    nr(6, 730, 338, "Turm"),
  solar: () =>
    boden(372) +
    `<g class="strahlen">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((w) => `<path d="M70 26V12" transform="rotate(${w} 70 64)"/>`).join("")}</g>` +
    o(70, 64, 30, "url(#z-sonne)") +
    [
      [80, 106, 98, 278],
      [95, 99, 156, 242],
      [106, 86, 232, 276],
    ]
      .map(([x, y, a, b]) => `<path class="licht" d="M${x} ${y}L${a} ${b}"/>`)
      .join("") +
    [
      [40, 372],
      [172, 372],
    ]
      .map(
        ([x, y]) =>
          p(`M${x + 34} ${y}V${y - 74}H${x + 41}V${y}Z`, "url(#z-stahl)") +
          p(`M${x + 108} ${y}V${y - 112}H${x + 115}V${y}Z`, "url(#z-stahl)") +
          p(`M${x} ${y - 52}L${x + 128} ${y - 132}L${x + 134} ${y - 123}L${x + 6} ${y - 43}Z`, "url(#z-dunkel)") +
          `<path class="modul" d="M${x + 1} ${y - 53}L${x + 128} ${y - 133}"/>`,
      )
      .join("") +
    `<path class="lupe" d="M250 268L372 44M262 282L372 330"/>` +
    q(372, 44, 344, 286, "url(#z-raum)", 10, "k duenn") +
    q(388, 96, 312, 34, "rgba(190,228,247,.5)", 2) +
    q(388, 130, 312, 60, "var(--art)", 0) +
    q(388, 190, 312, 88, "#3d5c8a", 0) +
    q(388, 278, 312, 22, "url(#z-kupfer)", 2) +
    [440, 530, 640].map((x) => q(x, 122, 26, 9, "url(#z-kupfer)", 1)).join("") +
    `<path class="grenze" d="M388 190H700"/>` +
    [
      [506, 52, 556, 184],
      [570, 52, 620, 184],
      [634, 52, 684, 184],
    ]
      .map((a) => `<path class="licht" d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}"/>`)
      .join("") +
    [
      [566, 0],
      [622, 0.8],
      [680, 1.5],
    ]
      .map(
        ([x, t]) =>
          `<g class="elektron" style="animation-delay:-${t}s"><circle cx="${x}" cy="194" r="8"/><path d="M${x - 4} 194H${x + 4}"/></g><g class="loch" style="animation-delay:-${t}s"><circle cx="${x - 16}" cy="198" r="7"/></g>`,
      )
      .join("") +
    leitung("M700 126H720V178H736") +
    leitung("M700 290H720V222H736") +
    q(736, 160, 92, 80, "var(--art)", 8) +
    q(748, 172, 68, 56, "#1b2630", 4) +
    `<path class="welle1" d="M756 192H782"/><path class="welle1" d="M782 212c6 -18 10 -18 14 0s8 14 12 0"/>` +
    leitung("M828 200H866V212H906") +
    mast(930, 372) +
    `<text class="wort" x="404" y="119">Glas</text><text class="wort dunkel" x="404" y="166">n-Silizium</text><text class="wort hell" x="404" y="262">p-Silizium</text><text class="wort" x="404" y="322">Rückkontakt</text>` +
    nr(1, 170, 58, "Sonnenlicht") +
    nr(2, 60, 385, "Solarmodul") +
    nr(3, 418, 214, "") +
    `<text class="wort hell" x="438" y="220">Grenzschicht</text>` +
    nr(4, 782, 270, "") +
    `<text class="wort" x="782" y="304" text-anchor="middle">Wechselrichter</text>` +
    nr(5, 930, 168, "Netz", "middle"),
  kohle: () =>
    boden() +
    schlot(42, 26, 350) +
    wolke(48, 16, 0.8) +
    rohr("rauch", "M230 122H200M84 160H60V200", 13) +
    q(84, 104, 116, 104, "url(#z-stahl)", 4) +
    [104, 128, 152, 176].map((x) => `<path class="fuge" d="M${x} 116V196"/>`).join("") +
    `<path class="mast" d="M96 208V250M188 208V250"/>` +
    p("M66 350C84 316 104 300 122 298C146 300 164 322 176 350Z", "#20262c") +
    rohr("kohle", "M168 336L234 262", 9) +
    kessel(230, 84, 122, 266) +
    flamme(290, 334, 1.7) +
    q(392, 126, 304, 224, "url(#z-raum)", 3, "k duenn") +
    rohr("dampf", "M340 110H440V206", 10) +
    welle(420, 640, 232) +
    turbine(434, 232, 122, 40, 92, "var(--art)") +
    generator(604, 232, 78, 60) +
    rohr("dampf", "M530 270V298", 18) +
    kondensator(464, 296) +
    rohr("wasser", "M464 328H372V306H340", 8) +
    leitung("M682 232H716V190H756") +
    mast(780, 350) +
    p("M838 350C858 268 862 210 852 122H962C952 210 956 268 976 350Z", "url(#z-beton)") +
    `<ellipse class="k" cx="907" cy="122" rx="55" ry="9" fill="#5b656d"/>` +
    wolke(882, 108, 1.15) +
    rohr("wasser", "M574 314H716V368H890V336", 8) +
    rohr("warm", "M574 332H694V386H930V336", 8) +
    `<path class="regen" d="M868 250V322M886 244V322M907 242V322M928 244V322M946 250V322"/>` +
    nr(1, 120, 326, "") +
    `<text class="wort" x="66" y="374">Kohle</text>` +
    nr(2, 291, 60, "Kessel") +
    nr(3, 482, 158, "Turbine") +
    nr(4, 592, 158, "Generator") +
    nr(5, 907, 206, "") +
    `<text class="wort dunkel" x="907" y="180" text-anchor="middle">Kühlturm</text>` +
    nr(6, 142, 82, "Filter"),
  gas: () =>
    boden() +
    q(20, 150, 420, 200, "url(#z-raum)", 3, "k duenn") +
    generator(36, 256, 80, 62) +
    welle(116, 424, 256) +
    turbine(150, 256, 92, 112, 62) +
    rohr("luft", "M176 118V206", 20) +
    p("M154 96H198L190 120H162Z", "url(#z-stahl)") +
    q(244, 222, 60, 68, "url(#z-dunkel)", 8) +
    q(251, 229, 46, 54, "url(#z-feuer)", 5, "") +
    rohr("gas", "M274 420V292", 9) +
    turbine(306, 256, 96, 62, 124, "var(--art)") +
    rohr("rauch", "M402 256H490", 26) +
    q(484, 128, 128, 222, "url(#z-dunkel)", 5) +
    `<path class="schlangen" d="M500 160H596V184H500V208H596V232H500V256H596V280H500V304H596"/><path class="schlangen dampfend" d="M500 160H596V184H500V208H596V232H500V256H596V280H500V304H596"/>` +
    leitung("M76 226V70H932V190") +
    schlot(560, 24, 128, 14, 11) +
    rohr("dampf", "M596 160H700V218", 10) +
    q(650, 150, 262, 200, "url(#z-raum)", 3, "k duenn") +
    welle(684, 830, 246) +
    turbine(692, 246, 96, 38, 84) +
    generator(818, 246, 76, 58) +
    rohr("dampf", "M764 282V302", 16) +
    kondensator(702, 300, 110, 40) +
    rohr("wasser", "M702 330H634V304H598", 8) +
    leitung("M894 246H932V190") +
    mast(956, 350) +
    nr(1, 210, 180, "Verdichter") +
    nr(2, 274, 336, "Brennkammer") +
    nr(3, 334, 180, "Gasturbine") +
    nr(4, 516, 106, "Abhitzekessel", "end") +
    nr(5, 736, 176, "Dampfturbine") +
    nr(6, 856, 312, "") +
    `<text class="wort" x="856" y="344" text-anchor="middle">Generator</text>`,
  oel: () =>
    boden() +
    p("M40 350V150Q130 112 220 150V350Z", "url(#z-stahl)") +
    p("M54 342V206H206V342Z", "#3f3023") +
    `<path class="spiegel" d="M54 206H206"/>` +
    q(40, 176, 180, 12, "var(--art)", 0, "") +
    rohr("rauch", [0, 1, 2, 3, 4].map((i) => `M${350 + i * 56} 180V128`).join(""), 9) +
    rohr("rauch", "M340 128H652V86", 16) +
    rohr("oel", "M206 326H262V156H552", 9) +
    rohr("oel", [0, 1, 2, 3, 4].map((i) => `M${328 + i * 56} 156V182`).join(""), 6) +
    q(300, 168, 304, 182, "url(#z-dunkel)", 8) +
    [0, 1, 2, 3, 4]
      .map((i) => {
        const x = 318 + i * 56,
          t = i % 2 ? "-.45s" : "0s";
        return (
          q(x, 178, 44, 92, "#141c23", 3) +
          q(x + 3, 181, 38, 22, "url(#z-feuer)", 2, `zuend z${i % 2}`) +
          `<g class="kolben" style="animation-delay:${t}">${q(x + 19, 236, 6, 58, "url(#z-metall)", 0)}${q(x + 3, 214, 38, 26, "url(#z-metall)", 3)}</g>`
        );
      })
      .join("") +
    q(312, 292, 336, 14, "url(#z-metall)", 4) +
    [340, 396, 452, 508, 564].map((x) => o(x, 299, 13, "url(#z-metall)")).join("") +
    generator(648, 299, 130, 88) +
    schlot(652, 24, 128, 12, 9) +
    leitung("M712 256V190H856") +
    mast(880, 350) +
    nr(1, 130, 262, "") +
    `<text class="wort hell" x="130" y="298" text-anchor="middle">Tank</text>` +
    nr(2, 262, 128, "") +
    `<text class="wort" x="246" y="100" text-anchor="middle">Einspritzung</text>` +
    nr(3, 452, 328, "") +
    `<text class="wort hell" x="472" y="334">Zylinder</text>` +
    nr(4, 734, 226, "Generator") +
    nr(5, 700, 60, "Abgas"),
  muell: () =>
    boden() +
    leitung("M658 238H686V46H936V190") +
    q(20, 120, 196, 266, "url(#z-beton)", 3) +
    q(34, 134, 168, 240, "#1b2630", 2, "") +
    p("M34 374V318L58 296L84 312L110 284L142 306L170 288L202 316V374Z", "#76684f") +
    (
      [
        ["#c94f3f", 60, 330],
        ["#4a8fc4", 98, 344],
        ["#d9c05a", 134, 328],
        ["#6fae5a", 168, 350],
        ["#c9c9c9", 84, 358],
        ["#c94f3f", 146, 360],
      ] as [string, number, number][]
    )
      .map(([f, x, y]) => q(x, y, 15, 10, f, 2, ""))
      .join("") +
    `<path class="mast" d="M34 150H202"/><g class="kran"><path class="mast" d="M110 150V214"/>${q(98, 144, 24, 12, "var(--art)", 2)}${p("M92 214H128L120 244L110 232L100 244Z", "url(#z-metall)")}</g>` +
    p("M202 176H246L262 250H232Z", "url(#z-stahl)") +
    kessel(246, 76, 124, 274) +
    `<path class="rost" d="M258 292L356 326"/>` +
    flamme(292, 306, 1.25) +
    flamme(328, 318, 1) +
    rohr("rauch", "M360 92H724V148", 13) +
    q(408, 126, 264, 224, "url(#z-raum)", 3, "k duenn") +
    rohr("dampf", "M360 118H446V212", 10) +
    welle(428, 610, 238) +
    turbine(440, 238, 104, 38, 86, "var(--art)") +
    generator(584, 238, 74, 58) +
    rohr("dampf", "M520 274V300", 16) +
    kondensator(452, 298, 112, 42) +
    rohr("warm", "M564 322H692V382H925V352M885 382V352", 9) +
    haus(868, 350, "#c98d62") +
    haus(908, 350, "#d8b48a") +
    `<path class="mast" d="M708 298V350M740 298V350M764 298V350M796 298V350"/>` +
    q(700, 148, 48, 150, "url(#z-stahl)", 4) +
    q(756, 148, 48, 150, "url(#z-stahl)", 4) +
    `<path class="fuge" d="M712 164V282M724 164V282M736 164V282M768 164V282M780 164V282M792 164V282"/>` +
    rohr("rauch", "M748 270H756M804 180H828", 11) +
    schlot(836, 26, 350, 12, 9) +
    mast(960, 350) +
    nr(1, 110, 104, "Bunker", "middle") +
    nr(2, 308, 54, "Rost und Kessel") +
    nr(3, 470, 158, "Turbine") +
    nr(4, 573, 158, "Generator") +
    nr(5, 756, 122, "Filter") +
    nr(6, 736, 382, "") +
    `<text class="wort hell" x="756" y="370">Fernwärme</text>`,
  bio: () =>
    boden() +
    p("M24 350V262H128V350Z", "url(#z-beton)") +
    p("M30 262C44 226 66 214 84 212C104 218 118 240 122 262Z", "#8aa83c") +
    `<path class="halme" d="M44 254l5-22M62 250l3-28M82 250l2-30M100 252l5-24M114 256l4-16"/>` +
    rohr("brei", "M128 326H190", 12) +
    p("M180 350V228H444V350Z", "url(#z-beton)") +
    p("M190 342V262H434V342Z", "#5a4a2c") +
    `<path class="spiegel gruen" d="M190 262H434"/>` +
    p("M176 230C200 118 424 118 448 230Z", "var(--art)") +
    p("M196 230C220 142 404 142 428 230Z", "rgba(255,240,170,.42)", "") +
    `<path class="fuge" d="M312 146V230M244 164L258 230M380 164L366 230"/>` +
    `<path class="mast" d="M372 240V306"/><g class="ruehrer" style="transform-origin:372px 308px">${p("M330 302L372 306L414 302V314L372 310L330 314Z", "url(#z-metall)")}</g>` +
    [
      [220, 0],
      [256, 0.9],
      [290, 0.3],
      [344, 1.2],
      [376, 0.6],
      [412, 1.6],
    ]
      .map(([x, t]) => `<circle class="blase" cx="${x}" cy="330" r="5" style="animation-delay:-${t}s"/>`)
      .join("") +
    rohr("gas", "M430 196H536V236", 9) +
    q(500, 184, 262, 166, "url(#z-raum)", 3, "k duenn") +
    q(516, 238, 116, 94, "url(#z-dunkel)", 6) +
    [0, 1, 2]
      .map((i) => {
        const x = 526 + i * 34;
        return (
          q(x, 246, 27, 56, "#141c23", 2) +
          q(x + 2, 248, 23, 13, "url(#z-feuer)", 1, `zuend z${i % 2}`) +
          `<g class="kolben klein" style="animation-delay:${i % 2 ? "-.45s" : "0s"}">${q(x + 2, 268, 23, 16, "url(#z-metall)", 2)}</g>`
        );
      })
      .join("") +
    welle(632, 668, 296) +
    generator(662, 288, 86, 62) +
    rohr("warm", "M574 332V382H867V352M919 352V382H867M574 382H312V346", 9) +
    [850, 902].map((x, i) => haus(x, 350, ["#c98d62", "#d8b48a"][i])).join("") +
    leitung("M748 288H770V190H776") +
    mast(800, 350) +
    nr(1, 76, 186, "Gülle und Mais", "middle") +
    nr(2, 214, 312, "") +
    `<text class="wort hell" x="234" y="318">Gärbehälter</text>` +
    nr(3, 312, 200, "") +
    `<text class="wort" x="312" y="134" text-anchor="middle">Gasspeicher</text>` +
    nr(4, 566, 210, "Motor") +
    nr(5, 662, 232, "Generator") +
    nr(6, 640, 382, "") +
    `<text class="wort hell" x="660" y="370">Wärme</text>`,
  wasser: () =>
    q(-20, 372, 1040, 60, "url(#z-erde)", 0, "") +
    q(-20, 118, 410, 254, "url(#z-wasser)", 0, "") +
    `<path class="spiegel blau" d="M-20 118H380"/>` +
    q(640, 266, 380, 106, "url(#z-wasser)", 0, "") +
    `<path class="spiegel blau" d="M660 266H1020"/><path class="stroemt" d="M20 190H290M0 240H336M30 290H340M740 362H880M850 300H880"/>` +
    p("M860 374C884 330 890 270 910 250H1020V374Z", "url(#z-erde)", "") +
    `<path class="rasen" d="M908 250H1020"/>` +
    p("M380 372V84H436V190H470V84H660V372Z", "url(#z-beton)") +
    p("M380 206H605V306C605 336 640 344 672 346V372H566C522 366 505 340 505 312V286H380Z", "url(#z-wasser)", "k duenn") +
    `<path class="rechen" d="M392 202V290M400 202V290M408 202V290M416 202V290"/><path class="stroemt" d="M424 230H505M424 262H505M556 326C566 350 610 358 668 360"/>` +
    [512, 526, 578, 592].map((x) => q(x, 222, 5, 50, "url(#z-metall)", 1)).join("") +
    q(549, 150, 12, 138, "url(#z-metall)", 2) +
    `<g class="kaplan">${p("M555 286C538 272 512 276 508 292C520 304 542 304 555 298C568 304 590 304 602 292C598 276 572 272 555 286Z", "var(--art)")}${p("M541 278H569L560 318H550Z", "url(#z-metall)")}</g>` +
    p("M480 84L494 58H640L654 84Z", "#5b6b78") +
    q(492, 90, 126, 24, "url(#z-dunkel)", 3) +
    q(500, 114, 110, 44, "var(--art)", 6) +
    q(512, 122, 86, 28, "#1b2630", 3) +
    `<path class="wicklung" d="M516 129H594M516 143H594"/>` +
    `<path class="masslinie" d="M300 266H376M320 122V262"/><path class="zeiger" d="M694 304L600 294M704 66L608 122"/>` +
    leitung("M610 136H700V90H916") +
    mast(940, 250) +
    nr(1, 110, 84, "Oberwasser") +
    nr(2, 404, 322, "") +
    `<text class="wort dunkel" x="424" y="328">Rechen</text>` +
    nr(3, 700, 304, "") +
    `<text class="wort hell" x="720" y="310">Turbine</text>` +
    nr(4, 710, 62, "Generator") +
    nr(5, 700, 342, "") +
    `<text class="wort hell" x="720" y="348">Unterwasser</text><text class="wort hell" x="308" y="204" text-anchor="end">Fallhöhe</text>`,
};

/* --- Texte und Zahlen. Jede Zahl gehört zu einer Quelle aus QUELLE. --- */

export const schnitt = (art: Bauart, titel: string) =>
  `<svg viewBox="0 0 1000 400" role="img" aria-label="Schnitt: ${titel}">${DEFS}${SZENEN[art]()}</svg>`;
