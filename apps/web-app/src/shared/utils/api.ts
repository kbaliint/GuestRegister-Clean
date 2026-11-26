import { isDemo } from "../demo";
import { useAuthStore } from "../../stores/authstore/auth-store";
import ky from "ky";

export const api = ky.create({
  hooks: { beforeRequest: [async ({ request }) => {
    if (isDemo) request.headers.set('Authorization', 'Bearer ' + await useAuthStore().getAccessToken());
  }] },
  prefix: import.meta.env.VITE_API_URL,
})
