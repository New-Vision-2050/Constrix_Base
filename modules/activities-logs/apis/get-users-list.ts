import { apiClient } from "@/config/axios-config";

// API response type
type ResponseT = {
  code: string;
  message: string;
  payload: { id: string; name: string }[];
};

// Lightweight id + name list (GET /users returns full user records with roles and branches).
export default async function getUsersList() {
  const res = await apiClient.get<ResponseT>(`/users/names`);

  return res.data.payload;
}
