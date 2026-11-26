export interface PrivacyTableRow {
  label: string;
  value: string;
  bullets?: string[];
}

export interface PrivacyTableSection {
  title: string;
  rows: PrivacyTableRow[];
}

const controller =
  "Demo Vállalat (fiktív szervezet, kizárólag az alkalmazás bemutatásához)";

const sharedRows: PrivacyTableRow[] = [
  {
    label: "Adatkezelő megnevezése:",
    value: controller,
  },
  {
    label: "A személyes adatokhoz hozzáférő személyek:",
    value:
      "Adatkezelőnél a QA (Quality Assurance) osztály meghatározott munkatársai, valamint az adatkezelő létesítményébe történő beléptetést végző személyek (portaszolgálat).",
  },
  {
    label: "A személyes adatok kezelésének időtartama:",
    value:
      "Az érintettek személyes adatait adatkezelő az adatkezelőre irányadó szabvány szerint elvárt 3 évig kezeli.",
  },
  {
    label: "Az adatkezelő jogos érdeke:",
    value:
      "Az adatkezelőt élelmiszerbiztonsági szabványmegfelelőségi kötelezettség terheli, mely előírja, hogy a létesítménybe belépők azonosításához szükséges személyes adatait – minőségbiztosítási és élelmezésegészségügyi okokból – 3 évig tárolja.",
  },
  {
    label: "Adatfeldolgozók igénybevétele:",
    value:
      "Az adatkezelő a létesítménybe történő beléptetést végző portaszolgálat, a Securitas Kft. (cégjegyzékszám: 01 09 721946, cím: 1146 Budapest, Hermina út 17. 9. emelet) beléptetést végző munkatársa.",
  },
  {
    label: "Harmadik országba történő adattovábbítás:",
    value:
      "Az adatkezelő nem továbbítja a kezelt természetes személy adatait harmadik országba.",
  },
];

export const privacyNoticeHu = {
  title:
    "Adatkezelési tájékoztató a NISSIN Foods Magyarország Kft. létesítményébe belépő természetes személy adatainak kezeléséről",
  introductions: [
    "Jelen adatkezelési tájékoztató a Nissin Foods Magyarországi Kft. (a továbbiakban mint „adatkezelő” vagy „munkáltató”), létesítményébe belépő külsős személyek, külsős munkavállalók, állásinterjúra vagy egyéb megbeszélésre érkező személyek (a továbbiakban együttesen: „látogató(k)”, vagy „érintett(ek)”) adatainak kezeléséről szól.",
    "Jelen adatkezelési tájékoztató a látogatók adatkezelő létesítményébe történő belépéséhez szükséges, a belépéskor kért nélkülözhetetlen adatokkal kapcsolatos adatkezelési tevékenységekre vonatkozik.",
  ],
  sections: [
    {
      title:
        "Belépők azonosítására és a belépőkártya kiadására vonatkozó adatkezelés",
      rows: [
        sharedRows[0],
        {
          label: "A kezelt személyes adatok köre:",
          value: "A látogató természetes személy",
          bullets: ["neve", "aláíró pad-en megadott aláírása"],
        },
        {
          label: "Adatkezelés célja:",
          value:
            "Az adatkezelő létesítményébe belépő személyek személyes adatainak rögzítése az adatkezelő szabványmegfelelésének biztosítása, valamint annak érték és vagyontárgyainak védelme érdekében.",
        },
        {
          label: "Az adatkezelés jogalapja:",
          value:
            "Az adatkezelő jogos érdeke (GDPR 6. cikk (1) bekezdés f) pont).",
        },
        ...sharedRows.slice(1),
      ],
    },
    {
      title: "Fertőző betegségekre vonatkozó adatkezelés",
      rows: [
        sharedRows[0],
        {
          label: "A kezelt személyes adatok köre:",
          value:
            "A látogató természetes személy fertőző betegségre vonatkozó adatok.",
        },
        {
          label: "Adatkezelés célja:",
          value:
            "Az adatkezelő létesítményébe belépő személyek fertőző betegségekre vonatkozó egészségügyi személyes adatainak rögzítése az adatkezelő szabványmegfelelésének és az élelmiszeregészségügyi előírásoknak biztosítása érdekében.",
        },
        {
          label: "Az adatkezelés jogalapja:",
          value:
            "Az adatkezelő jogos érdeke (GDPR 6. cikk (1) bekezdés f) pont), figyelemmel a GDPR 9. cikk (2) bekezdés i) pontjában foglaltakra.",
        },
        {
          label: "A személyes adatokhoz hozzáférő személyek:",
          value:
            "Adatkezelőnél a QA (Quality Assurance) osztály meghatározott munkatársai, valamint az adatkezelő létesítményébe történő beléptetést végző személyek (portaszolgálat). Esetleges fertőző betegségek kitörése esetén az adatok átadásra kerülhetnek a fertőzést felszámoló nemzeti hatóságok részére.",
        },
        ...sharedRows.slice(2),
      ],
    },
  ] satisfies PrivacyTableSection[],
  rightsIntro: "Az érintettnek joga van:",
  rights: [
    "kérelmezni adatkezelőtől az érintettre vonatkozó személyes adatokhoz való hozzáférést, azok helyesbítését vagy kezelésének korlátozását, törlését és tiltakozni az ilyen személyes adatok kezelése ellen;",
    "a Nemzeti Adatvédelmi és Információszabadság Hatósághoz (postacím: 1530 Budapest, Pf.: 5.) panaszt benyújtani;",
    "jogai megsértésének vélelmezése esetén a lakóhelye szerinti illetékes törvényszékhez fordulni;",
    "az adatkezelő adatvédelmi tisztviselőjétől bővebb tájékoztatást kérni az adatkezelésről.",
  ],
  closing: [
    "Az adatkezelésre vonatkozó bővebb tájékoztatást az adatkezelő adatvédelmi tisztviselője adhat.",
    "Az adatvédelmi tisztviselő minden esetben köteles egy hónapon belül elbírálni az érintettől beérkező tájékoztatási vagy jogérvényesítési kérelmet, és az elbírálásról vagy a kérelem alapján végrehajtott tevékenységekről tájékoztatni.",
    "Az adatvédelmi tisztviselő személye a Black Cell Magyarország Kft. (postacím: 1064 Budapest Vörösmarty utca 67. IV. em. 2., e-mail: dpo@blackcell.io).",
    "Az érintett a fenti tájékoztatást tudomásul vette, az adatkezelési tájékoztatót elolvasta, és az adatkezelő által biztosított technikai eszköz segítségével aláírásával hitelesítette.",
  ],
};
