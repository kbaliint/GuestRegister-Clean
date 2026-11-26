export type PdfPoint = {
  id: number;
  textHu: string;
  textEn: string;
  usage: "PDF" | "BOTH" | "NDA";
  section: string;
  sortOrder: number;
  isExternalWorkerDirection: boolean;
};

export type PdfData = {
  sysApiID: number | null;
  id: number;
  lastName: string;
  firstName: string;
  companyName: string;
  arrivalAt: string;
  departureAt: string | null;
  requiresNda: boolean;
  includeExternalWorkerDirections: boolean;
  signature: string;
  signedAt: string;
  visitPurpose: { nameHu: string; nameEn: string };
  hostDepartment: { nameHu: string; nameEn: string };
  pdfPoints: PdfPoint[];
};

