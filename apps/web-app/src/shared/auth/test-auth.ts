import { ref } from "vue";

const ADMIN_SESSION_KEY = "admin-test-authenticated";

export const isAdminAuthenticated = ref(
  sessionStorage.getItem(ADMIN_SESSION_KEY) === "true"
);


export function loginToAdmin(userName: string, password: string) {
  const isValid =
    userName.trim().toLowerCase() === "admin" && password === "asd123";

  if (isValid) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    isAdminAuthenticated.value = true;
  }

  return isValid;
}

export function logoutFromAdmin() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  isAdminAuthenticated.value = false;
}

