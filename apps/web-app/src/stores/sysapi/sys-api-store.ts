import { defineStore } from "pinia";
import { ref } from "vue";
import { api } from "../../shared/utils/api";
import type { Department, Person, PersonsResponse, DepartmentsResponse } from "./types/sys-api";

export const useSysApiStore = defineStore("sysapi", () => {
  const persons = ref<Person[]>([]);
  const departments = ref<Department[]>([]);
  const personsLoading = ref(false);
  const departmentsLoading = ref(false);
  const personsError = ref<string | null>(null);
  const departmentsError = ref<string | null>(null);

  let personsRequest: Promise<Person[]> | null = null;
  let departmentsRequest: Promise<Department[]> | null = null;

  function fetchPersons(): Promise<Person[]> {
    if (personsRequest) return personsRequest;

    personsLoading.value = true;
    personsError.value = null;
    personsRequest = api
      .get("sysapi/persons")
      .json<PersonsResponse>()
      .then((data) => {
        if (!Array.isArray(data.PersonList)) {
          throw new Error("Invalid persons response");
        }
        persons.value = data.PersonList;
        return data.PersonList;
      })
      .catch((error: unknown) => {
        personsError.value =
          error instanceof Error ? error.message : "Failed to fetch persons";
        throw error;
      })
      .finally(() => {
        personsLoading.value = false;
        personsRequest = null;
      });

    return personsRequest;
  }

  function fetchDepartments(): Promise<Department[]> {
    if (departmentsRequest) return departmentsRequest;

    departmentsLoading.value = true;
    departmentsError.value = null;
    departmentsRequest = api
      .get("sysapi/departments")
      .json<DepartmentsResponse>()
      .then((data) => {
        if (!Array.isArray(data.DepartmentList)) {
          throw new Error("Invalid departments response");
        }
        departments.value = data.DepartmentList;
        return data.DepartmentList;
      })
      .catch((error: unknown) => {
        departmentsError.value =
          error instanceof Error
            ? error.message
            : "Failed to fetch departments";
        throw error;
      })
      .finally(() => {
        departmentsLoading.value = false;
        departmentsRequest = null;
      });

    return departmentsRequest;
  }

  return {
    persons,
    departments,
    personsLoading,
    departmentsLoading,
    personsError,
    departmentsError,
    fetchPersons,
    fetchDepartments,
  };
});
