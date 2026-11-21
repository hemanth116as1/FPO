"use client";

import { useEffect, useState } from "react";
import styles from "../../home/Home.module.css";
import TableStructure, { type TableColumn } from "../modules/TableStructure";

type MilkRecord = {
  id: string;
  date: string;
  userName?: string;
  quantity: number;
  TimeType: "Morning" | "Evening";
  SNF:number,
  fat:number
};

type Notification = {
  id: number;
  message: string;
  type: "success" | "error";
};

const RECORDS_PER_PAGE = 10;

function isMilkRecord(value: unknown): value is MilkRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.date === "string" &&
    typeof record.quantity === "number" &&
    typeof record.SNF === "number" &&
    typeof record.fat === "number" &&
    (record.userName === undefined || typeof record.userName === "string") &&
    (record.TimeType === "Morning" || record.TimeType === "Evening")
  );
}

export default function MilkRecordsPage() {
  const [records, setRecords] = useState<MilkRecord[]>([]);
  const [showUserName, setShowUserName] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState<Notification | null>(null);
  const totalPages = Math.max(1, Math.ceil(records.length / RECORDS_PER_PAGE));
  const displayedPage = Math.min(currentPage, totalPages);
  const visibleRecords = records.slice(
    (displayedPage - 1) * RECORDS_PER_PAGE,
    displayedPage * RECORDS_PER_PAGE,
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecords() {
      try {
        const response = await fetch("/api/milkrecords/milkrecords", {
          signal: controller.signal,
          cache: "no-store",
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          const message =
            result && typeof result === "object" && "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Unable to load milk records.";
          throw new Error(message);
        }

        if (!Array.isArray(result) || !result.every(isMilkRecord)) {
          throw new Error("The milk records response was invalid.");
        }
        setRecords(result);
        setShowUserName(response.headers.get("X-Show-User-Name") === "true");
      } catch (cause) {
        if (cause instanceof Error && cause.name === "AbortError") return;
        console.error("Error loading milk records:", cause);
        setError(cause instanceof Error ? cause.message : "Unable to load milk records.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadRecords();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notification]);

  function notify(message: string, type: Notification["type"]) {
    setNotification({ id: Date.now(), message, type });
  }

  async function saveRecord(
    record: MilkRecord | null,
    formValues: Record<string, string>,
  ) {
    try {
      const response = await fetch("/api/milkrecords/milkrecords", {
        method: record ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(record ? { id: record.id } : {}),
          date: new Date(`${formValues.date}T12:00:00`).toISOString(),
          quantity: Number(formValues.quantity),
          TimeType: formValues.TimeType,
          SNF: Number(formValues.SNF),
          fat: Number(formValues.fat),
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to save this milk record.";
        throw new Error(message);
      }
      if (!isMilkRecord(result)) {
        throw new Error("The saved milk record response was invalid.");
      }

      if (!record) {
        setRecords((currentRecords) =>
          [...currentRecords, result],
        );
        setCurrentPage(Math.ceil((records.length + 1) / RECORDS_PER_PAGE));
      } else {
        setRecords((currentRecords) =>
          currentRecords.map((record) =>
            record.id === result.id ? result : record,
          ),
        );
      }
      notify(record ? "Record edited successfully." : "Record added successfully.", "success");
    } catch (cause) {
      console.error("Error saving milk record:", cause);
      throw cause;
    }
  }

  async function deleteRecord(record: MilkRecord) {
    if (!window.confirm("Delete this milk record? This action cannot be undone.")) return;

    try {
      const response = await fetch("/api/milkrecords/milkrecords", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: record.id }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to delete this milk record.";
        throw new Error(message);
      }
      setRecords((currentRecords) =>
        currentRecords.filter((currentRecord) => currentRecord.id !== record.id),
      );
      notify("Record deleted successfully.", "success");
    } catch (cause) {
      console.error("Error deleting milk record:", cause);
      notify(cause instanceof Error ? cause.message : "Unable to delete this milk record.", "error");
    }
  }

  const columns: TableColumn<MilkRecord>[] = [
    {
      key: "date",
      header: "Date",
      isEditable: true,
      inputType: "date",
      required: true,
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    ...(showUserName
      ? [{ key: "userName" as const, header: "User name", isEditable: false }]
      : []),
    {
      key: "fat",
      header: "Fat",
      isEditable: true,
      inputType: "number",
      required: true,
      min: 0,
      step: 0.01,
    },
    {
      key: "SNF",
      header: "SNF",
      isEditable: true,
      inputType: "number",
      required: true,
      min: 0,
      step: 0.01,
    },
    {
      key: "TimeType",
      header: "Milking",
      isEditable: true,
      inputType: "select",
      required: true,
      options: [
        { label: "Morning", value: "Morning" },
        { label: "Evening", value: "Evening" },
      ],
    },
    {
      key: "quantity",
      header: "Quantity",
      isEditable: true,
      inputType: "number",
      required: true,
      min: 0.01,
      step: 0.01,
      render: (value) =>
        `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })} L`,
    },
  ];

  return (
    <section className={styles.records} aria-labelledby="records-title">
      {notification && (
        <div
          key={notification.id}
          className={`${styles.toast} ${notification.type === "success" ? styles.toastSuccess : styles.toastError}`}
          role={notification.type === "error" ? "alert" : "status"}
          aria-live={notification.type === "error" ? "assertive" : "polite"}
        >
          {notification.message}
        </div>
      )}
      <p className={styles.eyebrow}><span aria-hidden="true" /> Dairy workspace</p>
      <div className={styles.recordsHeading}>
        <div>
          <h1 id="records-title">Milk records</h1>
          <p className={styles.description}>Your recent milk collection entries.</p>
        </div>
        <span className={styles.recordCount}>
          {isLoading ? "Loading..." : `${records.length} ${records.length === 1 ? "record" : "records"}`}
        </span>
      </div>

      {isLoading ? (
        <div className={styles.recordsMessage} role="status" aria-live="polite">
          <span className={styles.loadingMark} aria-hidden="true" />
          <span>Loading milk records</span>
        </div>
      ) : error ? (
        <p className={styles.recordsError} role="alert">{error}</p>
      ) : (
        <TableStructure
          data={visibleRecords}
          columns={columns}
          onCreate={(values) => saveRecord(null, values)}
          onUpdate={(record, values) => saveRecord(record, values)}
          onDelete={deleteRecord}
          emptyMessage="No milk records yet."
        />
      )}
      {!isLoading && !error && records.length > 0 && (
        <nav className={styles.pagination} aria-label="Milk records pages">
          <button
            type="button"
            className={styles.paginationButton}
            aria-label="Previous page"
            onClick={() => setCurrentPage(displayedPage - 1)}
            disabled={records.length <= RECORDS_PER_PAGE || displayedPage === 1}
          >
            &lt;
          </button>
          <span className={styles.paginationStatus} aria-live="polite">
            Page {displayedPage} of {totalPages}
          </span>
          <button
            type="button"
            className={styles.paginationButton}
            aria-label="Next page"
            onClick={() => setCurrentPage(displayedPage + 1)}
            disabled={records.length <= RECORDS_PER_PAGE || displayedPage === totalPages}
          >
            &gt;
          </button>
        </nav>
      )}
    </section>
  );
}
