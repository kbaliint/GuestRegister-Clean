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
