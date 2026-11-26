import { api } from "./api";
import { useAuthStore } from "../../stores/authstore/auth-store";

export async function pdfAuthHeaders() {
  const token = await useAuthStore().getAccessToken();
  return { Authorization: `Bearer ${token}` };
}

export async function savePdf(id: number, pdf: Blob): Promise<Blob> {
  return api
    .put(`guest-visits/${id}/pdf`, {
      body: pdf,
      headers: {
        ...(await pdfAuthHeaders()),
        "Content-Type": "application/pdf",
      },
    })
    .blob();
}
