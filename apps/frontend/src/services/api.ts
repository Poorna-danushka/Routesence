import axios from "axios";

export const ACCESS_TOKEN_KEY = "routesense_access_token";
export const REFRESH_TOKEN_KEY = "routesense_refresh_token";
export const AUTH_EXPIRED_EVENT = "routesense:auth-expired";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  timeout: 5000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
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
      refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
    })
    .then(({ data: response }) => {
      const data = unwrap(response);
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
      if (data.refreshToken)
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
      return data.accessToken as string;
    })
    .catch(() => {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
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
export type DeliveryStatus =
  | "PENDING"
  | "ASSIGNED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED";
export type Delivery = {
  id: string;
  referenceNumber: string;
  customerId: string;
  driverId?: string | null;
  vehicleId?: string | null;
  pickupAddress: string;
  deliveryAddress: string;
  recipientName: string;
  recipientPhone?: string | null;
  packageDescription?: string | null;
  packageWeight?: number | null;
  scheduledAt?: string | null;
  notes?: string | null;
  status: DeliveryStatus;
  createdAt: string;
  updatedAt: string;
  customer?: { id: string; companyName?: string | null };
  driver?: {
    id: string;
    licenseNumber: string;
    user?: { firstName: string; lastName: string };
  } | null;
  vehicle?: {
    id: string;
    registrationNumber?: string | null;
    type: string;
  } | null;
};
export type DeliveryStatusHistory = {
  id: string;
  fromStatus?: DeliveryStatus | null;
  toStatus: DeliveryStatus;
  note?: string | null;
  createdAt: string;
  changedBy?: {
    firstName: string;
    lastName: string;
  } | null;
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
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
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
export const customers = () =>
  api.get("/customers").then((r) => unwrap(r.data));
export const drivers = () => api.get("/drivers").then((r) => unwrap(r.data));
export const vehicles = () => api.get("/vehicles").then((r) => unwrap(r.data));
export const deliveries = (params?: Record<string, string | number>) =>
  api.get<Delivery[]>("/deliveries", { params }).then((r) => unwrap(r.data));
export const createDelivery = (data: Record<string, unknown>) =>
  api.post<Delivery>("/deliveries", data).then((r) => unwrap(r.data));
export const updateDelivery = (id: string, data: Record<string, unknown>) =>
  api.patch<Delivery>(`/deliveries/${id}`, data).then((r) => unwrap(r.data));
export const changeDeliveryStatus = (
  id: string,
  status: DeliveryStatus,
  note?: string,
) =>
  api
    .post<Delivery>(`/deliveries/${id}/status`, { status, note })
    .then((r) => unwrap(r.data));
export const deliveryHistory = (id: string) =>
  api
    .get<DeliveryStatusHistory[]>(`/deliveries/${id}/history`)
    .then((r) => unwrap(r.data));
export async function healthCheck(): Promise<{
  status: string;
  service: string;
}> {
  const response = await api.get("/health");
  return response.data;
}
export default api;
