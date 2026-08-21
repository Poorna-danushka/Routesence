import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  timeout: 5000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("smart_logistics_access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string | null> | null = null;
api.interceptors.response.use(undefined, async (error) => {
  const original = error.config as typeof error.config & { _retry?: boolean };
  if (
    error.response?.status !== 401 ||
    original?._retry ||
    original?.url?.includes("/auth/")
  ) {
    return Promise.reject(error);
  }
  original._retry = true;
  refreshPromise ??= api
    .post("/auth/refresh", {
      refreshToken: localStorage.getItem("smart_logistics_refresh_token"),
    })
    .then(({ data: response }) => {
      const data = unwrap(response);
      localStorage.setItem("smart_logistics_access_token", data.accessToken);
      if (data.refreshToken)
        localStorage.setItem(
          "smart_logistics_refresh_token",
          data.refreshToken,
        );
      return data.accessToken as string;
    })
    .catch(() => {
      localStorage.removeItem("smart_logistics_access_token");
      localStorage.removeItem("smart_logistics_refresh_token");
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });
  const token = await refreshPromise;
  if (!token) return Promise.reject(error);
  original.headers.Authorization = `Bearer ${token}`;
  return api(original);
});

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  isActive: boolean;
  role: { id: string; name: string };
  createdAt: string;
};
export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};
function unwrap<T>(value: T | { data: T }): T {
  return typeof value === "object" && value !== null && "data" in value
    ? (value.data as T)
    : value;
}
export const login = (email: string, password: string) =>
  api
    .post<LoginResponse>("/auth/login", { email, password })
    .then((r) => unwrap(r.data));
export const logout = () =>
  api.post("/auth/logout", {
    refreshToken: localStorage.getItem("smart_logistics_refresh_token"),
  });
export const currentUser = () =>
  api.get<User>("/auth/me").then((r) => unwrap(r.data));
export const users = (params?: Record<string, string | number>) =>
  api.get<User[]>("/users", { params }).then((r) => unwrap(r.data));
export const createUser = (data: Record<string, unknown>) =>
  api.post<User>("/users", data).then((r) => unwrap(r.data));
export const updateUser = (id: string, data: Record<string, unknown>) =>
  api.patch<User>(`/users/${id}`, data).then((r) => unwrap(r.data));
export const deactivateUser = (id: string) =>
  api.post<User>(`/users/${id}/deactivate`).then((r) => unwrap(r.data));
export const drivers = () => api.get("/drivers").then((r) => unwrap(r.data));
export const vehicles = () => api.get("/vehicles").then((r) => unwrap(r.data));
export async function healthCheck(): Promise<{
  status: string;
  service: string;
}> {
  const response = await api.get("/health");
  return response.data;
}
export default api;
