
import type { PrivacyTableRow, PrivacyTableSection } from "./privacy-notice.hu";

const controller =
  "Demo Company (fictional organization used solely for application demonstration)";

const sharedRows: PrivacyTableRow[] = [
  {
    label: "Name of the data controller:",
    value: controller,
  },
  {
    label: "Persons with access to the personal data:",
    value:
      "Test users with administrator and security desk roles in the demonstration application.",
  },
  {
    label: "Retention period for personal data:",
    value:
      "The demonstration uses fictional test data only. Test records can be deleted when the demo environment is reset.",
  },
  {
    label: "Legitimate interest of the data controller:",
    value:
      "The demonstration illustrates visitor registration, access control, and data management features. This statement does not establish a legal basis for real personal data processing.",
  },
  {
    label: "Use of data processors:",
    value:
      "The demonstration application does not involve any real external security service or data processing organization.",
  },
  {
    label: "Transfers to third countries:",
    value:
      "The demonstration does not simulate transfers of personal data to third countries. The demo environment is intended for fictional test data only.",
  },
];

export const privacyNoticeEn = {
  title:
    "Privacy Notice – DEMO (not a real privacy notice)",
  introductions: [
    "This notice was prepared solely to demonstrate the functionality of the GuestRegister visitor registration application. The organization mentioned is fictional, and this document is not a real privacy notice.",
    "The demonstration illustrates visitor registration, access control, acceptance of declarations, and electronic signature functionality using fictional test data only.",
  ],
  sections: [
    {
      title:
        "Processing related to the identification of entrants and the issuance of access cards",
      rows: [
        sharedRows[0],
        {
          label: "Categories of data processed:",
          value: "Fictional visitor test data",
          bullets: [
            "visitor's name",
            "electronic signature recorded during the demonstration",
          ],
        },
        {
          label: "Purpose of processing:",
          value:
            "To demonstrate visitor registration, entry procedures, access card issuance, and the application's document management functionality.",
        },
        {
          label: "Legal basis for processing:",
          value:
            "This document describes fictional demonstration data and does not establish a legal basis for actual personal data processing.",
        },
        ...sharedRows.slice(1),
      ],
    },
    {
      title: "Processing of data relating to infectious diseases – demo",
      rows: [
        sharedRows[0],
        {
          label: "Categories of data processed:",
          value:
            "Fictional test data used solely to demonstrate the application's declaration management functionality.",
        },
        {
          label: "Purpose of processing:",
          value:
            "To demonstrate the display, acceptance, and documentation of health-related declarations without processing real health information.",
        },
        {
          label: "Legal basis for processing:",
          value:
            "The demo does not perform real health data processing and does not establish an actual legal basis under the GDPR.",
        },
        {
          label: "Persons with access to the personal data:",
          value:
            "Authorized test users in the demo environment. Real personal health information must not be entered during the demonstration.",
        },
        ...sharedRows.slice(2),
      ],
    },
  ] satisfies PrivacyTableSection[],
  rightsIntro: "Information about using the demo:",
  rights: [
    "Use fictional visitor information only when operating the demonstration application.",
    "Declarations and privacy-related texts displayed in the demo are intended solely to illustrate application functionality.",
    "Do not enter real personal information or health data during the demonstration.",
    "Actual personal data processing would require a separate privacy notice reflecting the real processing activities and circumstances.",
  ],
  closing: [
    "This document was created for educational and demonstration purposes only.",
    "Demo Company is a fictional organization. The demonstration does not represent any real company, data controller, or Data Protection Officer.",
    "Acceptance and electronic signatures recorded in the demo environment serve solely to demonstrate application functionality.",
    "The visitor acknowledges that they have reviewed this demonstration notice.",
  ],
};
