export interface VisitPurpose {
  id: number;
  nameHu: string;
  nameEn: string;
}

export interface HostDepartment {
  id: number;
  nameHu: string;
  nameEn: string;
  organizationCode: string;
}

export interface GuestVisitFormData {
  lastName: string;
  firstName: string;
  companyName: string;
  phoneNumber: string;
  arrivalAt: Date;
  departureAt: Date;
  visitPurposeId: number | null;
  hostDepartmentId: number | null;
  requiresWorkwear: boolean;
  requiresParking: boolean;
  licensePlate: string;
  requiresPlantAccess: boolean;
  requiresVisitorCorridor: boolean;
}

export interface CreatedGuestVisit {
  id: number;
}
