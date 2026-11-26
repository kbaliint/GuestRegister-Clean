import { isDemo, isMockAuth } from "../shared/demo";
import DemoLogin from "../demo/DemoLogin.vue";
import AdminEmailList from "../admin/views/AdminEmailList.vue";
import { createRouter, createWebHistory } from "vue-router";

import AdminMasterData from "../admin/views/AdminMasterData.vue";
import GuestRegistration from "../vendegregisztracio/views/GuestRegistration.vue";
import PortaView from "../porta/views/PortaView.vue";
import AdminGuests from "../admin/views/AdminGuests.vue";
import { useAuthStore } from "../stores/authstore/auth-store.ts";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...(isMockAuth ? [{ path: "/login", name: "demo-login", component: DemoLogin }] : []),
    { path: "/admin/email-list", name: "admin-email-list", ...(isDemo ? { redirect: "/admin" } : { component: AdminEmailList }), meta: { allowedRoles: ["admin", "superadmin"] } },
    {
      path: "/",
      name: "guest-registration",
      component: GuestRegistration,
    },
    {
      path: "/porta",
      name: "porta",
      component: PortaView,
      meta: { allowedRoles: ["porta", "admin", "superadmin"] },
    },
    {
      path: "/admin",
      name: "admin",
      component: AdminGuests,
      meta: { allowedRoles: ["admin", "superadmin"] },
    },
    {
      path: "/overview",
      redirect: "/admin",
    },
    {
      path: "/data-admin",
      name: "admin-editor",
      component: AdminMasterData,
      meta: { allowedRoles: ["admin", "superadmin"] },
    },
  ],
});
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  if (!authStore.disableAuth) {
    await authStore.init();
  }

  if (isMockAuth && !authStore.isAuthenticated) return to.path === '/login' ? true : '/login';
  if (isDemo && to.path === '/login') return authStore.user?.roles?.includes('admin') ? '/' : '/porta';

  const userRoles =
    authStore.user?.roles?.map((role) => role.toLowerCase()) ?? [];
  const isAdmin = userRoles.some((role) =>
    ["admin", "superadmin"].includes(role),
  );
  const isPortaOnly = userRoles.includes("porta") && !isAdmin;

  if (to.path === "/" && isPortaOnly) {
    return "/porta";
  }

  const allowedRoles = to.meta.allowedRoles as string[] | undefined;

  if (allowedRoles && !allowedRoles.some((role) => userRoles.includes(role))) {
    return isPortaOnly ? "/porta" : "/";
  }

  return true;
});
  
