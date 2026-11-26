export interface PrivacyNoticeTableRow {
  label: string;
  value: string;
  bullets?: string[];
}

export interface PrivacyNoticeTableSection {
  title: string;
  rows: PrivacyNoticeTableRow[];
}

export interface PrivacyNoticeContent {
  title: string;
  introductions: string[];
  sections: PrivacyNoticeTableSection[];
  rightsIntro: string;
  rights: string[];
  closing: string[];
}

export interface PrivacyNoticeValidityPeriod {
  validFrom: string;
  validTo: string | null;
}

export interface PrivacyNoticeContentValidity {
  introductions: PrivacyNoticeValidityPeriod[];
  sections: Array<
    PrivacyNoticeValidityPeriod & {
      rows: PrivacyNoticeValidityPeriod[];
    }
  >;
  rights: PrivacyNoticeValidityPeriod[];
  closing: PrivacyNoticeValidityPeriod[];
}

export interface PrivacyNoticeRecord {
  id: number;
  contentHu: PrivacyNoticeContent;
  contentEn: PrivacyNoticeContent;
  isActive: boolean;
  updatedAt: string;
  validFrom: string;
  validTo: string | null;
  contentValidity: PrivacyNoticeContentValidity | null;
}
