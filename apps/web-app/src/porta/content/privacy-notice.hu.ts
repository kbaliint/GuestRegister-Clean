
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
      "A bemutatóalkalmazásban az adminisztrátori és portaszolgálati szerepkörrel rendelkező tesztfelhasználók.",
  },
  {
    label: "A személyes adatok kezelésének időtartama:",
    value:
      "A bemutatóban kizárólag fiktív tesztadatok szerepelnek. Az adatok a demókörnyezet visszaállításakor törölhetők.",
  },
  {
    label: "Az adatkezelő jogos érdeke:",
    value:
      "A bemutató célja a látogatóregisztráció, a beléptetés és az adatok kezeléséhez kapcsolódó alkalmazásfunkciók szemléltetése. Ez nem valós adatkezelési jogalap megjelölése.",
  },
  {
    label: "Adatfeldolgozók igénybevétele:",
    value:
      "A bemutatóalkalmazás nem vesz igénybe valós, külső portaszolgálati vagy adatfeldolgozó szervezetet.",
  },
  {
    label: "Harmadik országba történő adattovábbítás:",
    value:
      "A bemutató nem szemléltet harmadik országba történő adattovábbítást. A demókörnyezet kizárólag fiktív tesztadatok használatára szolgál.",
  },
];

export const privacyNoticeHu = {
  title:
    "Adatkezelési tájékoztató – DEMÓ (nem valódi adatkezelési dokumentum)",
  introductions: [
    "Ez a tájékoztató kizárólag a GuestRegister látogatóregisztrációs alkalmazás működésének bemutatására készült. A megnevezett szervezet fiktív, a dokumentum nem minősül valódi adatkezelési tájékoztatónak.",
    "A bemutató során a látogatóregisztrációhoz, a beléptetéshez, a nyilatkozatok elfogadásához és az elektronikus aláíráshoz kapcsolódó funkciók kizárólag kitalált tesztadatokkal szemléltethetők.",
  ],
  sections: [
    {
      title:
        "Belépők azonosítására és a belépőkártya kiadására vonatkozó adatkezelés",
      rows: [
        sharedRows[0],
        {
          label: "A kezelt adatok köre:",
          value: "Fiktív látogatói tesztadatok",
          bullets: [
            "a látogató neve",
            "a bemutató során rögzített elektronikus aláírás",
          ],
        },
        {
          label: "Adatkezelés célja:",
          value:
            "A látogató regisztrációjának, a belépési folyamatnak, a belépőkártya kiadásának és az alkalmazás dokumentumkezelési funkcióinak bemutatása.",
        },
        {
          label: "Az adatkezelés jogalapja:",
          value:
            "A dokumentum fiktív demóadatokat ismertet, ezért nem határoz meg valós adatkezelési jogalapot.",
        },
        ...sharedRows.slice(1),
      ],
    },
    {
      title: "Fertőző betegségekre vonatkozó adatkezelés – demó",
      rows: [
        sharedRows[0],
        {
          label: "A kezelt adatok köre:",
          value:
            "Kizárólag kitalált tesztadatok az alkalmazás nyilatkozatkezelési funkciójának szemléltetésére.",
        },
        {
          label: "Adatkezelés célja:",
          value:
            "Az egészségügyi témájú nyilatkozatok megjelenítésének, elfogadásának és dokumentálásának technikai bemutatása, valódi egészségügyi adatok kezelése nélkül.",
        },
        {
          label: "Az adatkezelés jogalapja:",
          value:
            "A demó nem végez valós egészségügyi adatkezelést, és nem jelöl meg tényleges GDPR-jogalapot.",
        },
        {
          label: "A személyes adatokhoz hozzáférő személyek:",
          value:
            "A demókörnyezet megfelelő jogosultságú tesztfelhasználói. Valódi egészségügyi személyes adatokat a bemutatóban nem szabad rögzíteni.",
        },
        ...sharedRows.slice(2),
      ],
    },
  ] satisfies PrivacyTableSection[],
  rightsIntro: "Tájékoztatás a demó használatáról:",
  rights: [
    "A bemutatóalkalmazásban kizárólag fiktív látogatói adatokat használj.",
    "A demókörnyezetben megjelenő nyilatkozatok és adatkezelési szövegek kizárólag szemléltetési célt szolgálnak.",
    "Valódi személyes vagy egészségügyi adatokat ne adj meg a bemutató során.",
    "Valós adatkezelés esetén külön, a tényleges körülményeknek megfelelő adatkezelési tájékoztató szükséges.",
  ],
  closing: [
    "Ez a dokumentum kizárólag oktatási és demonstrációs célra készült.",
    "A Demo Vállalat fiktív szervezet. A bemutató nem képvisel valódi vállalatot, adatkezelőt vagy adatvédelmi tisztviselőt.",
    "A demókörnyezetben megjelenő elfogadás és elektronikus aláírás kizárólag az alkalmazás funkcióit szemlélteti.",
    "A látogató a bemutató céljára szolgáló tájékoztatót megismerte.",
  ],
};
