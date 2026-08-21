import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeDeliveryStatus,
  customers,
  createUser,
  createDelivery,
  deliveries,
  deliveryHistory,
  drivers,
  updateUser,
  users,
  vehicles,
  updateDelivery,
  type Delivery,
  type DeliveryStatus,
  type User,
} from "../services/api";
function Shell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </section>
  );
}
export function UsersPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<User | null>(null);
  const query = useQuery({
    queryKey: ["users", search],
    queryFn: () => users({ search }),
  });
  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      draft ? updateUser(draft.id, data) : createUser(data),
    onSuccess: () => {
      setDraft(null);
      void client.invalidateQueries({ queryKey: ["users"] });
    },
  });
  return (
    <Shell title="User management">
      <div className="my-6 flex gap-3">
        <input
          placeholder="Search users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border p-3"
        />
        <button
          onClick={() =>
            setDraft({
              id: "",
              email: "",
              firstName: "",
              lastName: "",
              isActive: true,
              role: { id: "", name: "CUSTOMER" },
              createdAt: "",
            })
          }
          className="rounded-lg bg-blue-600 px-4 text-white"
        >
          Create user
        </button>
      </div>
      <div className="overflow-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-sm text-slate-500">
              <th className="p-3">Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {query.data?.map((user) => (
              <tr key={user.id} className="border-b">
                <td className="p-3">
                  {user.firstName} {user.lastName}
                </td>
                <td>{user.email}</td>
                <td>{user.role.name}</td>
                <td>{user.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <button
                    className="text-blue-600"
                    onClick={() => setDraft(user)}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && (
        <UserForm
          user={draft}
          onCancel={() => setDraft(null)}
          onSubmit={(data) => mutation.mutate(data)}
        />
      )}
    </Shell>
  );
}
function UserForm({
  user,
  onCancel,
  onSubmit,
}: {
  user: User;
  onCancel: () => void;
  onSubmit: (data: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role.name,
    password: "",
  });
  return (
    <div className="mt-8 rounded-xl bg-slate-50 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(form).map(([key, value]) => (
          <input
            key={key}
            type={key === "password" ? "password" : "text"}
            placeholder={key}
            value={value}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className="rounded-lg border p-3"
          />
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <button
          onClick={() => onSubmit(form)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Save
        </button>
        <button onClick={onCancel} className="rounded-lg border px-4 py-2">
          Cancel
        </button>
      </div>
    </div>
  );
}
export function DriversPage() {
  const query = useQuery({ queryKey: ["drivers"], queryFn: drivers });
  return (
    <Shell title="Drivers">
      <pre className="mt-6 overflow-auto text-sm">
        {JSON.stringify(query.data ?? [], null, 2)}
      </pre>
    </Shell>
  );
}
export function CustomersPage() {
  const query = useQuery({ queryKey: ["customers"], queryFn: customers });
  return (
    <Shell title="Customers">
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {(
          query.data as
            Array<{ id: string; companyName?: string | null }> | undefined
        )?.map((customer) => (
          <article key={customer.id} className="rounded-xl border p-4">
            <p className="font-semibold">
              {customer.companyName || "Individual customer"}
            </p>
            <p className="mt-1 text-sm text-slate-500">{customer.id}</p>
          </article>
        ))}
      </div>
    </Shell>
  );
}
export function VehiclesPage() {
  const query = useQuery({ queryKey: ["vehicles"], queryFn: vehicles });
  return (
    <Shell title="Vehicles">
      <pre className="mt-6 overflow-auto text-sm">
        {JSON.stringify(query.data ?? [], null, 2)}
      </pre>
    </Shell>
  );
}

const nextStatuses: Record<DeliveryStatus, DeliveryStatus[]> = {
  PENDING: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["PICKED_UP", "PENDING", "CANCELLED"],
  PICKED_UP: ["IN_TRANSIT", "FAILED"],
  IN_TRANSIT: ["DELIVERED", "FAILED"],
  DELIVERED: [],
  FAILED: ["PENDING", "CANCELLED"],
  CANCELLED: [],
};
function StatusBadge({ status }: { status: DeliveryStatus }) {
  return (
    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">
      {status.replace("_", " ")}
    </span>
  );
}
export function DeliveriesPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Delivery | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["deliveries", search],
    queryFn: () => deliveries(search ? { search } : undefined),
  });
  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      draft ? updateDelivery(draft.id, data) : createDelivery(data),
    onSuccess: () => {
      setDraft(null);
      void client.invalidateQueries({ queryKey: ["deliveries"] });
    },
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: DeliveryStatus }) =>
      changeDeliveryStatus(id, status),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["deliveries"] });
    },
  });
  const history = useQuery({
    queryKey: ["delivery-history", selected],
    queryFn: () => deliveryHistory(selected!),
    enabled: Boolean(selected),
  });
  return (
    <Shell title="Delivery management">
      <div className="my-6 flex flex-wrap gap-3">
        <input
          placeholder="Search reference, recipient, or address"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-64 flex-1 rounded-lg border p-3"
        />
        <button
          onClick={() =>
            setDraft({
              id: "",
              referenceNumber: "",
              customerId: "",
              pickupAddress: "",
              deliveryAddress: "",
              recipientName: "",
              status: "PENDING",
              createdAt: "",
              updatedAt: "",
            })
          }
          className="rounded-lg bg-blue-600 px-4 text-white"
        >
          Create delivery
        </button>
      </div>
      {mutation.error instanceof Error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {mutation.error.message}
        </p>
      )}
      <div className="overflow-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b text-sm text-slate-500">
              <th className="p-3">Reference</th>
              <th>Recipient</th>
              <th>Customer</th>
              <th>Schedule</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {query.data?.map((delivery) => (
              <tr key={delivery.id} className="border-b align-top">
                <td className="p-3 font-semibold">
                  {delivery.referenceNumber}
                </td>
                <td>
                  {delivery.recipientName}
                  <div className="text-xs text-slate-500">
                    {delivery.deliveryAddress}
                  </div>
                </td>
                <td>{delivery.customer?.companyName ?? delivery.customerId}</td>
                <td>
                  {delivery.scheduledAt
                    ? new Date(delivery.scheduledAt).toLocaleString()
                    : "Unscheduled"}
                </td>
                <td>
                  <StatusBadge status={delivery.status} />
                  {nextStatuses[delivery.status].length > 0 && (
                    <select
                      className="ml-2 rounded border p-1 text-xs"
                      value=""
                      onChange={(event) => {
                        if (event.target.value)
                          statusMutation.mutate({
                            id: delivery.id,
                            status: event.target.value as DeliveryStatus,
                          });
                      }}
                    >
                      <option value="">Change</option>
                      {nextStatuses[delivery.status].map((status) => (
                        <option key={status} value={status}>
                          {status.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="space-x-3">
                  <button
                    className="text-blue-600"
                    onClick={() => setDraft(delivery)}
                  >
                    Edit
                  </button>
                  <button
                    className="text-slate-600"
                    onClick={() => setSelected(delivery.id)}
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && (
        <DeliveryForm
          delivery={draft}
          onCancel={() => setDraft(null)}
          onSubmit={(data) => mutation.mutate(data)}
        />
      )}
      {selected && (
        <div className="mt-8 rounded-xl bg-slate-50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Status history</h2>
            <button
              className="text-sm text-slate-500"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>
          <ol className="mt-4 space-y-3">
            {history.data?.map((entry) => (
              <li
                key={entry.id}
                className="border-l-2 border-blue-200 pl-3 text-sm"
              >
                <StatusBadge status={entry.toStatus} />
                <span className="ml-2 text-slate-500">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
                {entry.note && (
                  <p className="mt-1 text-slate-600">{entry.note}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Shell>
  );
}

function DeliveryForm({
  delivery,
  onCancel,
  onSubmit,
}: {
  delivery: Delivery;
  onCancel: () => void;
  onSubmit: (data: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    referenceNumber: delivery.referenceNumber,
    customerId: delivery.customerId,
    pickupAddress: delivery.pickupAddress,
    deliveryAddress: delivery.deliveryAddress,
    recipientName: delivery.recipientName,
    recipientPhone: delivery.recipientPhone ?? "",
    packageDescription: delivery.packageDescription ?? "",
    packageWeight: delivery.packageWeight?.toString() ?? "",
    scheduledAt: delivery.scheduledAt
      ? new Date(delivery.scheduledAt).toISOString().slice(0, 16)
      : "",
    notes: delivery.notes ?? "",
  });
  const set = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = () =>
    onSubmit({
      ...form,
      packageWeight: form.packageWeight
        ? Number(form.packageWeight)
        : undefined,
      scheduledAt: form.scheduledAt || undefined,
    });
  return (
    <div className="mt-8 rounded-xl bg-slate-50 p-5">
      <h2 className="font-semibold">
        {delivery.id ? "Edit delivery" : "Create delivery"}
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {(
          [
            ["referenceNumber", "Reference number"],
            ["customerId", "Customer ID"],
            ["pickupAddress", "Pickup address"],
            ["deliveryAddress", "Delivery address"],
            ["recipientName", "Recipient name"],
            ["recipientPhone", "Recipient phone"],
            ["packageDescription", "Package description"],
            ["packageWeight", "Package weight"],
            ["scheduledAt", "Scheduled at"],
            ["notes", "Notes"],
          ] as const
        ).map(([key, label]) => (
          <input
            key={key}
            type={key === "scheduledAt" ? "datetime-local" : "text"}
            placeholder={label}
            value={form[key]}
            onChange={(event) => set(key, event.target.value)}
            className="rounded-lg border p-3"
          />
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <button
          onClick={submit}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Save
        </button>
        <button onClick={onCancel} className="rounded-lg border px-4 py-2">
          Cancel
        </button>
      </div>
    </div>
  );
}
