/** Texte und Zahlen der Technikseite, jede Zahl mit Beleg. */
import type { Bauart } from "../typen";

export const BELEGE = {
  ise: [
    "Fraunhofer ISE, Stromgestehungskosten 2024",
    "https://www.ise.fraunhofer.de/content/dam/ise/de/documents/publications/studies/DE2024_ISE_Studie_Stromgestehungskosten_Erneuerbare_Energien.pdf",
  ],
  pv: [
    "Fraunhofer ISE, Fakten zur Photovoltaik",
    "https://www.ise.fraunhofer.de/content/dam/ise/de/documents/publications/studies/aktuelle-fakten-zur-photovoltaik-in-deutschland.pdf",
  ],
  uba: [
    "Umweltbundesamt, Strommix 1990 bis 2025",
    "https://www.umweltbundesamt.de/system/files/medien/11850/publikationen/2026-03/16_2026_CC.pdf",
  ],
  tab: ["Büro für Technikfolgen-Abschätzung, Lastfolge 2017, nach VDE 2012", "https://www.itas.kit.edu/pub/v/2017/grca17a.pdf"],
  bdewwind: ["BDEW, Windenergie an Land", "https://www.bdew.de/energie/erneuerbare-energien/windenergie-an-land-onshore/"],
  enbw: ["EnBW, Windkraftanlagen", "https://www.enbw.com/unternehmen/themen/windkraft/windkraftanlagen.html"],
  ubawasser: [
    "Umweltbundesamt, Wasserkraft",
    "https://www.umweltbundesamt.de/themen/klima-energie/erneuerbare-energien/energie-aus-wasserkraft",
  ],
  vde: ["VDE, Wasserkraft", "https://www.vde.com/de/etg/arbeitsgebiete/informationen/wasserkraft"],
  pump: ["BDEW, Pumpspeicher", "https://www.bdew.de/energie/pumpspeicherkraftwerk/"],
  ubaabfall: [
    "Umweltbundesamt, thermische Behandlung",
    "https://www.umweltbundesamt.de/themen/abfall-ressourcen/entsorgung/thermische-behandlung",
  ],
  bimschv: ["17. BImSchV, Paragraf 6", "https://www.gesetze-im-internet.de/bimschv_17_2013/__6.html"],
  lfu: ["Bayerisches Landesamt für Umwelt, Biogashandbuch", "https://www.lfu.bayern.de/energie/biogashandbuch/doc/kap1bis15.pdf"],
  kwl: [
    "Bundesnetzagentur, Kraftwerksliste",
    "https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Versorgungssicherheit/Erzeugungskapazitaeten/Kraftwerksliste/start.html",
  ],
  notstrom: [
    "Bundesnetzagentur, Meldepflicht bei Notstromaggregaten",
    "https://www.marktstammdatenregister.de/mastrhilfe/files/regHilfen/Hinweise_zur_Registrierungspflicht_bei_Notstromaggregaten_USVs_und_Sicherheitsbeleuchtung.pdf",
  ],
  dlr: [
    "DLR, Gasturbinen mit Wasserstoff",
    "https://www.dlr.de/de/medien/publikationen/magazine/alle-magazine-webversion/dlrmagazin-176/saubere-leistung",
  ],
  eskom: ["Eskom, Kraftwerk Tutuka", "https://www.eskom.co.za/heritage/?p=7913"],
  stendal: ["BioEconomy-Cluster, Mercer Stendal", "https://www.bioeconomy.de/?p=19231"],
  hitze: [
    "pv magazine, Solarmodule bei Hitze",
    "https://www.pv-magazine.de/2019/07/23/hitzewelle-bringt-photovoltaik-anlagen-in-deutschland-auf-hochtouren/",
  ],
  mastr: ["Bundesnetzagentur, Marktstammdatenregister", "https://www.marktstammdatenregister.de/MaStR"],
} satisfies Record<string, [name: string, adresse: string]>;
export type Beleg = keyof typeof BELEGE;

export interface Technik {
  titel: string;
  kurz: string;
  schritte: [name: string, text: string][];
  zahlen: [wert: string, einheit: string, text: string][];
  mehr: [titel: string, text: string][];
  q: Beleg[];
}

export const TECHNIK: Record<Bauart, Technik> = {
  wind: {
    titel: "Windkraft",
    kurz: "Der Wind dreht die Blätter, und der Generator in der Gondel erzeugt daraus Strom.",
    schritte: [
      ["Rotorblatt", "Das Blatt ist geformt wie ein Flugzeugflügel. Der Wind zieht es deshalb herum."],
      ["Nabe", "Hier lassen sich die Blätter drehen. Bei Sturm stellt die Anlage sie längs zum Wind und bleibt stehen."],
      ["Getriebe", "Der Rotor dreht langsam. Das Getriebe macht daraus die schnelle Drehung für den Generator."],
      ["Generator", "Magnete kreisen an Kupferspulen vorbei. Dabei entsteht der Strom."],
      ["Windmesser", "Er meldet Stärke und Richtung. Motoren drehen die Gondel dann in den Wind."],
      ["Turm", "Oben weht es kräftiger und gleichmäßiger. Durch den Turm läuft das Kabel nach unten."],
    ],
    zahlen: [
      ["45 bis 50", "%", "der Windenergie werden zu Strom"],
      ["120 bis 160", "m", "Nabenhöhe heutiger Anlagen"],
      ["1.800 bis 3.200", "h", "Volllaststunden an Land"],
      ["3.200 bis 4.500", "h", "Volllaststunden auf See"],
    ],
    mehr: [
      [
        "Warum nie 100 Prozent gehen",
        "Nähme ein Windrad dem Wind alle Energie, bliebe die Luft dahinter stehen und es käme keine neue nach. Die Grenze liegt bei 59,3 Prozent. Albert Betz hat sie berechnet, sie trägt seinen Namen.",
      ],
      [
        "Viel Wind, viel mehr Strom",
        "Verdoppelt sich das Windtempo, hat der Wind achtmal so viel Leistung. Deshalb stehen neue Anlagen so hoch und deshalb schwankt die Leistung auf der Karte so stark.",
      ],
      [
        "Ab wann es losgeht",
        "Ab etwa 3 bis 4,5 Metern pro Sekunde fängt das Rad an zu drehen. Die Energie für seinen Bau hat es nach 3 bis 12 Monaten wieder eingespielt.",
      ],
    ],
    q: ["bdewwind", "enbw", "ise"],
  },
  solar: {
    titel: "Solar",
    kurz: "Licht löst in der Solarzelle Elektronen aus dem Silizium. Bewegliche Teile gibt es keine.",
    schritte: [
      ["Sonnenlicht", "Es kommt auf die Helligkeit an. Auch durch Wolken fällt noch Licht, nur eben weniger."],
      ["Solarmodul", "Viele Zellen hängen hintereinander, damit die Spannung reicht. Glas schützt sie vor Wetter."],
      [
        "Grenzschicht",
        "Hier treffen zwei Schichten Silizium aufeinander, n und p. Das Licht löst dort Elektronen, und die wandern nach oben.",
      ],
      [
        "Wechselrichter",
        "Aus der Zelle kommt Gleichstrom. Der Wechselrichter formt ihn für das Netz um und verliert dabei nur rund 2 Prozent.",
      ],
      ["Netz", "Kleine Anlagen speisen im Ort ein, große Parks eine Spannungsebene höher."],
    ],
    zahlen: [
      ["19", "%", "des Lichts werden bei neuen Parks im Betrieb zu Strom"],
      ["935 bis 1.280", "kWh", "im Jahr je Kilowatt, von Nord nach Süd"],
      ["1", "MW", "passt auf rund einen Hektar"],
      ["1,3", "Jahre", "höchstens, bis die Energie für den Bau zurück ist"],
    ],
    mehr: [
      [
        "Hitze schadet dem Ertrag",
        "Solarzellen mögen es hell und kühl. Ein klarer Frühlingstag kann deshalb mehr bringen als ein heißer Tag im August.",
      ],
      [
        "Zehn Module für zwei",
        "Zehn Module mit je 400 Watt auf einem Süddach liefern übers Jahr ungefähr so viel Strom, wie ein Haushalt mit zwei Personen verbraucht.",
      ],
      [
        "Was der Bau an CO2 kostet",
        "Beim Erzeugen entsteht keines. Rechnet man Herstellung und Aufbau auf die Lebensdauer um, kommen in Deutschland etwa 30 bis 35 Gramm je Kilowattstunde heraus.",
      ],
    ],
    q: ["pv", "ise", "hitze"],
  },
  kohle: {
    titel: "Kohle",
    kurz: "Ein Kohlekraftwerk ist im Grunde ein riesiger Wasserkocher. Der Dampf treibt eine Turbine an.",
    schritte: [
      ["Kohle", "Mühlen mahlen sie fein wie Mehl. So brennt sie im Kessel fast wie ein Gas."],
      ["Kessel", "In den Wänden liegen kilometerlange Rohre. Das Wasser darin wird zu heißem Dampf unter hohem Druck."],
      ["Turbine", "Der Dampf drückt auf viele Schaufelräder hintereinander. Er dehnt sich aus, deshalb werden die Räder immer größer."],
      ["Generator", "Er sitzt auf derselben Welle und dreht 3.000 Mal in der Minute. Das ergibt die 50 Hertz im Netz."],
      ["Kühlturm", "Der Dampf muss wieder zu Wasser werden. Die weiße Fahne über dem Turm ist Wasserdampf, kein Rauch."],
      ["Filter", "Sie holen Staub, Schwefel und Stickoxide aus dem Rauchgas. Das CO2 geht durch den Schornstein hinaus."],
    ],
    zahlen: [
      ["38 bis 39", "%", "der Energie werden zu Strom"],
      ["860", "g/kWh", "CO2 bei Steinkohle"],
      ["1.119", "g/kWh", "CO2 bei Braunkohle"],
      ["10", "h", "vom kalten Kessel bis zur vollen Leistung"],
    ],
    mehr: [
      [
        "Ganz herunterfahren will keiner",
        "Üblich ist bei Steinkohle eine kleinste Leistung von 40 Prozent, bei Braunkohle von 60 Prozent. Deshalb laufen Kohlekraftwerke manchmal weiter, obwohl der Strom gerade nichts wert ist.",
      ],
      [
        "Wohin der Rest geht",
        "Gut 60 Prozent der Energie landen als Abwärme in Luft und Kühlwasser. Heizt ein Kraftwerk nebenbei eine Stadt, wird mehr davon genutzt.",
      ],
      [
        "Braun oder schwarz",
        "Braunkohle enthält viel Wasser und wird gleich neben dem Tagebau verbrannt. Steinkohle hat mehr Heizwert und kommt mit Schiff oder Bahn.",
      ],
    ],
    q: ["ise", "uba", "tab", "eskom"],
  },
  gas: {
    titel: "Gas",
    kurz: "Die Gasturbine arbeitet wie ein Flugzeugtriebwerk. Ihre Abwärme liefert noch einmal Strom.",
    schritte: [
      ["Verdichter", "Er saugt Luft an und presst sie kräftig zusammen."],
      ["Brennkammer", "Hier kommt Erdgas dazu und verbrennt. Das Gemisch wird sehr heiß und dehnt sich aus."],
      ["Gasturbine", "Das heiße Gas treibt sie an. Ein großer Teil ihrer Kraft geht gleich wieder in den Verdichter."],
      ["Abhitzekessel", "Das Abgas ist noch heiß genug, um Wasser zu verdampfen. Dafür braucht es keinen weiteren Brennstoff."],
      ["Dampfturbine", "Der Dampf treibt eine zweite Turbine an, wie im Kohlekraftwerk."],
      ["Generatoren", "Jede Turbine hat hier ihren eigenen. In manchen Kraftwerken teilen sich beide eine Welle."],
    ],
    zahlen: [
      ["60", "%", "der Energie werden mit Dampfturbine zu Strom"],
      ["40", "%", "sind es mit der Gasturbine allein"],
      ["394", "g/kWh", "CO2 im Durchschnitt"],
      ["unter 6", "min", "braucht eine einzelne Gasturbine zum Start"],
    ],
    mehr: [
      [
        "Der Joker im Netz",
        "Fehlen Wind und Sonne, springen Gasturbinen in Minuten ein. Mit Dampfturbine dauert ein Kaltstart üblicherweise 4 Stunden, weil erst der Kessel warm werden muss.",
      ],
      [
        "Weniger Stunden, trotzdem wichtig",
        "2023 kamen Gaskraftwerke im Schnitt auf 2.241 Volllaststunden, also auf rund ein Viertel des Jahres. Gebraucht werden sie vor allem an dunklen, windstillen Tagen.",
      ],
      [
        "Später mit Wasserstoff",
        "Viele Turbinen lassen sich umrüsten und vertragen heute schon bis zu einem Drittel Wasserstoff im Gas. Verbrennt reiner Wasserstoff, entsteht kein CO2.",
      ],
    ],
    q: ["ise", "uba", "tab", "dlr"],
  },
  oel: {
    titel: "Öl",
    kurz: "Öl ist teuer und wird selten verstromt. Meist treibt es Motoren an, die im Notfall einspringen.",
    schritte: [
      ["Tank", "Öl lässt sich gut lagern. Der Vorrat steht direkt neben dem Motor und braucht keine Leitung."],
      ["Einspritzung", "Pumpen drücken das Öl als feinen Nebel in die Zylinder."],
      ["Zylinder", "Die Luft ist vom Zusammenpressen so heiß, dass sich das Öl von selbst entzündet. Der Kolben wird nach unten gedrückt."],
      ["Generator", "Die Kurbelwelle dreht ihn direkt an."],
      ["Abgas", "Es zieht über den Schornstein ab. Seine Wärme lässt sich vorher noch nutzen."],
    ],
    zahlen: [
      ["2.746", "", "von 2.795 gemeldeten Anlagen ab 0,5 MW sind Motoren"],
      ["6,5", "GW", "Leistung haben alle zusammen"],
      ["720", "MW", "hat die größte Anlage, sie steht in Ingolstadt"],
      ["unter 6", "min", "braucht eine Gasturbine zum Start"],
    ],
    mehr: [
      [
        "Viele laufen fast nie",
        "Viele Motoren springen nur beim Stromausfall an. Reine Notstromaggregate müssen erst ab 1 MW ins Register, kleinere fehlen deshalb oft auf der Karte.",
      ],
      [
        "Große Anlagen haben einen Kessel",
        "Kraftwerke wie Ingolstadt verbrennen schweres Heizöl unter einem Dampfkessel. Ingolstadt steht in der Netzreserve und läuft nur, wenn der Netzbetreiber es anfordert.",
      ],
      [
        "Warum es sie noch gibt",
        "Der Brennstoff liegt schon auf dem Hof. Das hilft, wenn das Netz schnell Unterstützung braucht und gerade kein Gas da ist.",
      ],
    ],
    q: ["mastr", "tab", "kwl", "notstrom"],
  },
  muell: {
    titel: "Abfall",
    kurz: "Was in der Restmülltonne landet, heizt hier einen Kessel. Heraus kommen Strom, Dampf und Fernwärme.",
    schritte: [
      ["Bunker", "Müllwagen kippen hier ab. Ein Kran mischt den Abfall, damit er gleichmäßig brennt."],
      ["Rost und Kessel", "Der Abfall wandert über einen schrägen Rost durchs Feuer. Die Hitze macht aus Wasser Dampf."],
      ["Turbine", "Der Dampf treibt sie an wie in jedem anderen Dampfkraftwerk."],
      ["Generator", "Er erzeugt aus der Drehung Strom. Einen Teil davon braucht die Anlage selbst."],
      ["Filter", "Mehrere Stufen reinigen das Rauchgas, bevor es in den Schornstein geht."],
      ["Fernwärme", "Heißes Wasser fließt in die Häuser der Umgebung."],
    ],
    zahlen: [
      ["850", "°C", "muss das Feuer mindestens haben, das ist Vorschrift"],
      ["68", "", "Anlagen verbrennen Siedlungsabfall"],
      ["19,6", "Mio. t", "Abfall schaffen sie im Jahr"],
      ["50", "%", "der Energie werden genutzt, Wärme mitgerechnet"],
    ],
    mehr: [
      [
        "Strom ist hier Nebensache",
        "Zuerst muss der Müll weg. Deshalb laufen die Anlagen rund ums Jahr, egal wie viel der Strom gerade wert ist.",
      ],
      ["Was übrig bleibt", "Aus der Schlacke werden Eisen und andere Metalle zurückgeholt. Die Asche vom Rost geht oft in den Straßenbau."],
      [
        "Ein eigener Brennstoff",
        "Rund 30 Kraftwerke verbrennen aufbereiteten Abfall mit hohem Heizwert. Sie stehen meist neben Fabriken, die viel Dampf brauchen.",
      ],
    ],
    q: ["ubaabfall", "bimschv"],
  },
  bio: {
    titel: "Biomasse",
    kurz: "Bakterien zersetzen Gülle und Mais ohne Luft. Dabei entsteht Gas, das einen Motor antreibt.",
    schritte: [
      ["Gülle und Mais", "Pflanzenreste, Mist und Silage kommen als Brei in die Anlage."],
      ["Gärbehälter", "Bei 30 bis 42 Grad fressen sich Bakterien 30 bis 40 Tage lang durch. Ein Rührwerk hält alles in Bewegung."],
      ["Gasspeicher", "Unter der Haube sammelt sich das Biogas. So kann die Anlage auch später Strom liefern."],
      ["Motor", "Er läuft mit dem Gas wie ein großer Automotor."],
      ["Generator", "Er sitzt auf der Motorwelle und speist ins Netz ein."],
      ["Wärme", "Das Kühlwasser des Motors hält den Gärbehälter warm und heizt Häuser in der Nähe."],
    ],
    zahlen: [
      ["50 bis 75", "%", "Methan stecken im Biogas"],
      ["40", "%", "der Energie im Gas werden zu Strom"],
      ["44", "%", "kommen als Wärme dazu"],
      ["33", "%", "werden zu Strom, wenn Holz verbrannt wird"],
    ],
    mehr: [
      [
        "Liefert, wenn es dunkel ist",
        "Gas lässt sich speichern, Wind und Sonne nicht. Manche Anlagen laufen deshalb vor allem dann, wenn wenig Strom im Netz ist.",
      ],
      [
        "Holz gehört auch dazu",
        "Manche Kraftwerke verbrennen Holz unter einem Dampfkessel. Das größte auf der Karte gehört zum Zellstoffwerk in Stendal und nutzt Reste aus der Herstellung.",
      ],
      [
        "Ganz ohne CO2 geht es nicht",
        "Dünger, Traktoren und Methanverluste zählen mit. Strom aus angebauten Energiepflanzen kommt auf 160 bis 184 Gramm je Kilowattstunde.",
      ],
    ],
    q: ["ise", "lfu", "pv", "mastr", "stendal"],
  },
  wasser: {
    titel: "Wasserkraft",
    kurz: "Der Fluss wird gestaut, das Wasser fällt durch eine Turbine. Kaum eine andere Technik nutzt die Energie so gut aus.",
    schritte: [
      ["Oberwasser", "Das Wehr staut den Fluss. Je höher das Wasser steht, desto mehr Kraft hat es."],
      ["Rechen", "Gitterstäbe halten Treibholz, Müll und größere Fische von der Turbine fern."],
      ["Turbine", "Das Laufrad sieht aus wie ein Schiffspropeller. Seine Schaufeln verstellen sich je nach Wassermenge."],
      ["Generator", "Er sitzt trocken über der Turbine auf derselben Welle."],
      ["Unterwasser", "Das Wasser fließt ruhig weiter. Verbraucht wird davon nichts."],
    ],
    zahlen: [
      ["80 bis 95", "%", "der Energie macht eine Kaplan-Turbine nutzbar"],
      ["8.300", "", "Anlagen gibt es in Deutschland"],
      ["über 80", "%", "des Wasserstroms kommen aus Bayern und Baden-Württemberg"],
      ["135", "GWh", "passen mindestens in die deutschen Pumpspeicher"],
    ],
    mehr: [
      [
        "Für jedes Gefälle eine Turbine",
        "Kaplan passt für Flüsse mit wenig Gefälle, Francis für etwa 50 bis 700 Meter Fallhöhe. Im Hochgebirge schießt das Wasser aus Düsen auf die Becher einer Pelton-Turbine.",
      ],
      [
        "Wasser als Akku",
        "Pumpspeicher pumpen Wasser den Berg hinauf, wenn Strom übrig ist. Fließt es zurück, kommen bis zu 80 Prozent wieder heraus.",
      ],
      [
        "Die Fische zahlen mit",
        "Mehr als 22 Prozent der Fische, die durch eine Turbine müssen, werden tödlich verletzt. Fischtreppen und feinere Rechen sollen das ändern.",
      ],
    ],
    q: ["vde", "ubawasser", "pump"],
  },
};

/** Zeile: Name, Farbe, Wert, bis, eigener Text */
export interface Vergleich {
  t: string;
  e: string;
  max: number;
  q: Beleg[];
  hin: string;
  l: [name: string, farbe: string, von: number, bis?: number | null, text?: string][];
}

/* Vergleich: [Name, Farbe, von, bis] */
export const VERGLEICH: Vergleich[] = [
  {
    t: "So viel wird zu Strom",
    e: "%",
    max: 100,
    q: ["vde", "ise", "bdewwind", "pv"],
    hin: "Gemessen an dem, was hineingeht: Wasser, Wind, Licht oder Brennstoff.",
    l: [
      ["Wasserkraft", "bio", 80, 95],
      ["Gas mit Dampfturbine", "gas", 60],
      ["Windkraft", "wind", 45, 50],
      ["Gasturbine allein", "gas", 40],
      ["Biogas", "bio", 40],
      ["Steinkohle", "kohle", 39],
      ["Braunkohle", "kohle", 38],
      ["Holz", "bio", 33],
      ["Solar", "solar", 19],
    ],
  },
  {
    t: "So viel CO2 kommt heraus",
    e: "g/kWh",
    max: 1200,
    q: ["uba"],
    hin: "Nur beim Verbrennen, der Bau der Anlagen zählt nicht mit. Der Strommix gilt für 2025 und ist geschätzt.",
    l: [
      ["Braunkohle", "kohle", 1119],
      ["Steinkohle", "kohle", 860],
      ["Erdgas", "gas", 394],
      ["Deutscher Strommix", "rest", 344],
      ["Wind, Solar, Wasser", "bio", 0],
    ],
  },
  {
    t: "So viel Arbeit im Jahr",
    e: "Stunden",
    max: 8760,
    q: ["ise"],
    hin: "Volllaststunden: So lange müsste die Anlage mit voller Kraft laufen, um ihren Jahresstrom zu liefern. Der Balken reicht bis 8.760, ein ganzes Jahr.",
    l: [
      ["Biogas", "bio", 4000, 6300],
      ["Wind auf See", "wind", 3200, 4500],
      ["Braunkohle", "kohle", 4366],
      ["Wind an Land", "wind", 1800, 3200],
      ["Erdgas", "gas", 2241],
      ["Steinkohle", "kohle", 2050],
      ["Solar", "solar", 935, 1280],
    ],
  },
  {
    t: "So lange dauert ein Kaltstart",
    e: "Stunden",
    max: 12,
    q: ["tab"],
    hin: "Nach mehr als zwei Tagen Stillstand bis zur vollen Leistung, üblicher Wert.",
    l: [
      ["Braunkohle", "kohle", 10],
      ["Steinkohle", "kohle", 10],
      ["Gas mit Dampfturbine", "gas", 4],
      ["Gasturbine allein", "gas", 0.1, null, "unter 0,1"],
    ],
  },
];
