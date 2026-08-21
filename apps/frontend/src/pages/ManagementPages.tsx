import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createUser,
  drivers,
  updateUser,
  users,
  vehicles,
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
