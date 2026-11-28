"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "../../../home/Home.module.css";
import TableStructure, { type TableColumn } from "../../modules/TableStructure";

type UserRecord = {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  role: string | null;
  createdAt: string;
};

type UserFilters = {
  username: string;
  mobile: string;
};

const USERS_PER_PAGE = 10;

function isUserRecord(value: unknown): value is UserRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.email === "string" &&
    (typeof record.phoneNumber === "string" || record.phoneNumber === null) &&
    (typeof record.role === "string" || record.role === null) &&
    typeof record.createdAt === "string"
  );
}

function getErrorMessage(result: unknown) {
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return "Unable to load user records.";
}

async function readResponse(response: Response) {
  const result: unknown = await response.json();
  if (!response.ok) {
    throw new Error(getErrorMessage(result));
  }
  return result;
}

const columns: TableColumn<UserRecord>[] = [
  { key: "name", header: "Name", isEditable: true, required: true },
  { key: "email", header: "Email", isEditable: true, inputType: "email", required: true },
  {
    key: "phoneNumber",
    header: "Phone number",
    isEditable: true,
    inputType: "tel",
    required: true,
    render: (value) => String(value ?? "—"),
  },
  {
    key: "role",
    header: "Role",
    isEditable: true,
    inputType: "select",
    required: true,
    options: [
      { label: "Basic User", value: "BASIC_USER" },
      { label: "Admin", value: "ADMIN" },
    ],
    render: (value) => String(value ?? "—"),
  },
  {
    key: "createdAt",
    header: "Created",
    isEditable: false,
    render: (value) => {
      const date = new Date(String(value));
      return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
    },
  },
];

export default function UserModulePage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<UserFilters>({ username: "", mobile: "" });
  const [filterDraft, setFilterDraft] = useState<UserFilters>(filters);
  const filterDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = filterDialogRef.current;
    if (!dialog) return;

    if (isFilterOpen && !dialog.open) dialog.showModal();
    else if (!isFilterOpen && dialog.open) dialog.close();
  }, [isFilterOpen]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchUsers() {
      setIsLoading(true);
      setError("");

      try {
        const searchParams = new URLSearchParams({ page: String(page) });
        if (filters.username.trim()) {
          searchParams.set("username", filters.username.trim());
        }
        if (filters.mobile.trim()) {
          searchParams.set("mobile", filters.mobile.trim());
        }

        const response = await fetch(`/api/admin/user?${searchParams}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await readResponse(response);
        if (!Array.isArray(result) || !result.every(isUserRecord)) {
          throw new Error("The user records response was invalid.");
        }

        setUsers(result);
      } catch (cause) {
        if (cause instanceof Error && cause.name === "AbortError") return;
        console.error("Error fetching users:", cause);
        setError(
          cause instanceof Error ? cause.message : "Unable to load user records.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchUsers();
    return () => controller.abort();
  }, [filters, page]);

  function openFilters() {
    setFilterDraft(filters);
    setIsFilterOpen(true);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setFilters(filterDraft);
    setIsFilterOpen(false);
  }

  async function createUser(values: Record<string, string>) {
    const response = await fetch("/api/admin/user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        email: values.email,
        mobile: values.phoneNumber,
        role: values.role,
        password: values.password,
      }),
    });
    const result = await readResponse(response);
    if (!isUserRecord(result)) {
      throw new Error("The created user response was invalid.");
    }
    setPage(1);
    setUsers((current) => [result, ...current].slice(0, USERS_PER_PAGE));
  }

  async function updateUser(
    user: UserRecord,
    values: Record<string, string>,
  ) {
    const response = await fetch("/api/admin/user", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ids: [user.id],
        name: values.name,
        email: values.email,
        phoneNumber: values.phoneNumber,
        role: values.role,
      }),
    });
    await readResponse(response);
    setUsers((current) =>
      current.map((record) =>
        record.id === user.id
          ? {
              ...record,
              name: values.name,
              email: values.email,
              phoneNumber: values.phoneNumber || null,
              role: values.role || null,
            }
          : record,
      ),
    );
  }

  async function deleteUser(user: UserRecord) {
    if (!window.confirm(`Delete user ${user.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch("/api/admin/user", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [user.id] }),
      });
      await readResponse(response);
      setUsers((current) => current.filter((record) => record.id !== user.id));
      if (users.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
    } catch (cause) {
      console.error("Error deleting user:", cause);
      window.alert(cause instanceof Error ? cause.message : "Unable to delete user.");
    }
  }

  return (
    <section className={styles.records} aria-labelledby="users-title">
      <p className={styles.eyebrow}><span aria-hidden="true" /> Administration</p>
      <div className={styles.recordsHeading}>
        <div>
          <h1 id="users-title">User records</h1>
          <p className={styles.description}>Browse registered users.</p>
        </div>
        <span className={styles.recordCount}>
          {isLoading
            ? "Loading..."
            : `${users.length} ${users.length === 1 ? "user" : "users"}`}
        </span>
      </div>
      <button
        type="button"
        className={styles.filterButton}
        onClick={openFilters}
        disabled={isLoading}
      >
        Filter users
      </button>

      {isLoading ? (
        <div className={styles.recordsMessage} role="status" aria-live="polite">
          <span className={styles.loadingMark} aria-hidden="true" />
          <span>Loading user records</span>
        </div>
      ) : error ? (
        <p className={styles.recordsError} role="alert">{error}</p>
      ) : (
        <>
          <TableStructure
            data={users}
            columns={columns}
            addButtonLabel="Add User"
            createFields={[
              {
                key: "password",
                header: "Password",
                inputType: "password",
                required: true,
              },
            ]}
            onCreate={createUser}
            onUpdate={updateUser}
            onDelete={deleteUser}
            emptyMessage="No user records found."
          />
          <nav className={styles.pagination} aria-label="User record pages">
            <button
              type="button"
              className={styles.paginationButton}
              aria-label="Previous page"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              &lt;
            </button>
            <span className={styles.paginationStatus} aria-live="polite">
              Page {page}
            </span>
            <button
              type="button"
              className={styles.paginationButton}
              aria-label="Next page"
              onClick={() => setPage((current) => current + 1)}
              disabled={users.length < USERS_PER_PAGE}
            >
              &gt;
            </button>
          </nav>
        </>
      )}
      <dialog
        ref={filterDialogRef}
        className={styles.recordDialog}
        aria-labelledby="users-filter-title"
        onCancel={(event) => {
          event.preventDefault();
          setIsFilterOpen(false);
        }}
      >
        <form onSubmit={applyFilters}>
          <h2 id="users-filter-title">Filter users</h2>
          <div className={styles.dialogFields}>
            <label className={styles.dialogField}>
              <span>Username</span>
              <input
                className={styles.recordInput}
                type="text"
                value={filterDraft.username}
                onChange={(event) =>
                  setFilterDraft((current) => ({
                    ...current,
                    username: event.target.value,
                  }))
                }
              />
            </label>
            <label className={styles.dialogField}>
              <span>Mobile number</span>
              <input
                className={styles.recordInput}
                type="tel"
                value={filterDraft.mobile}
                onChange={(event) =>
                  setFilterDraft((current) => ({
                    ...current,
                    mobile: event.target.value,
                  }))
                }
              />
            </label>
          </div>
          <div className={styles.rowActions}>
            <button type="submit" className={styles.saveButton}>OK</button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setIsFilterOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
