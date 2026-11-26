export interface Person {
  ID: number;
  DepID: number;
  Name: string;
  Phone: string;
}

export interface Department {
  ID: number;
  StateCode: string;
  TypeCode: string;
  Code: string;
  Name: string;
  Description: string;
}

export interface PersonsResponse {
  PersonList: Person[];
}

export interface DepartmentsResponse {
  DepartmentList: Department[];
}

export interface Credential {
  ID: number;
  StockId: number;
  PrsId: number;
  EntIDXId: number;
  TypeCode: string;
  StateCode: string;
  FC_ID: number;
  Number: number;
  LongNumber: number;
  FcNumber: number;
  UID: number;
}

export interface CredentialsResponse {
  CredentialList: Credential[];
}

export interface CreateSisVisitor {
  Name: string;
  FirstName: string;
  LastName: string;
  IDCard: string;
  BirthPlace: string;
  MotherName: string;
  Address: string;
  TagID: number;
  Barcode: string;
  ValidFrom: string;
  ValidTo: string;
  EntitlementID: number;
  LicencePlate: string;
  Company: string;
  Purpose: string;
  HostDepartmentID: boolean;
  HostPersonID: number;
}
