export type Task = {
  _id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api")
  .replace(/\/+$/, "");
const TASKS_URL = `${API_URL}/tasks`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
  } catch {
    throw new Error(
      "Não foi possível conectar à API. Confira o endereço e se o backend está rodando.",
    );
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.message ?? "Não foi possível concluir a operação.");
  }

  return body as T;
}

export const tasksApi = {
  list: () => request<Task[]>(TASKS_URL),
  create: (data: Pick<Task, "title" | "description">) =>
    request<Task>(TASKS_URL, { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Pick<Task, "title" | "description" | "completed">) =>
    request<Task>(`${TASKS_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    request<{ message: string }>(`${TASKS_URL}/${id}`, { method: "DELETE" }),
};
