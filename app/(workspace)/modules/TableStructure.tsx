"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import styles from "../../home/Home.module.css";
import TableRecord from "./TableRecord";

export type TableColumn<T extends { id: string }> = {
  key: keyof T & string;
  header: string;
  isEditable: boolean;
  inputType?: "text" | "password" | "email" | "tel" | "number" | "date" | "select";
  options?: { label: string; value: string }[];
  required?: boolean;
  min?: number;
  step?: number;
  initiallyVisible?: boolean;
  render?: (value: T[keyof T], record: T) => ReactNode;
  editorAction?: {
    label: string;
    onOpen: (setValue: (key: string, value: string) => void) => void;
  };
};

type TableStructureProps<T extends { id: string }> = {
  data: T[];
  columns: TableColumn<T>[];
  onCreate?: (values: Record<string, string>) => Promise<void>;
  onUpdate?: (record: T, values: Record<string, string>) => Promise<void>;
  onDelete?: (record: T) => void | Promise<void>;
  addButtonLabel?: string;
  createFields?: {
    key: string;
    header: string;
    inputType?: "text" | "password" | "email" | "tel";
    required?: boolean;
  }[];
  emptyMessage?: string;
  onCreateOpen?: () => void;
  onEditOpen?: (record: T) => void;
};

type EditorState<T> =
  | { mode: "create" }
  | { mode: "edit"; record: T }
  | null;

function localDateValue(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayDateValue() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function getInputValue<T extends { id: string }>(
  column: TableColumn<T>,
  record?: T,
) {
  if (!record) {
    if (column.inputType === "date") return todayDateValue();
    return column.options?.[0]?.value ?? "";
  }

  const value = record[column.key];
  if (value === null || value === undefined) return "";
  if (column.inputType === "date") return localDateValue(String(value));
  return String(value);
}

export default function TableStructure<T extends { id: string }>({
  data,
  columns,
  onCreate,
  onUpdate,
  onDelete,
  addButtonLabel = "Add record",
  createFields = [],
  emptyMessage = "No records yet.",
  onCreateOpen,
  onEditOpen,
}: TableStructureProps<T>) {
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(
    () => new Set(columns.filter((column) => column.initiallyVisible === false).map((column) => column.key)),
  );
  const [editor, setEditor] = useState<EditorState<T>>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (editor && !dialog.open) {
      dialog.showModal();
    } else if (!editor && dialog.open) {
      dialog.close();
    }
  }, [editor]);

  const visibleColumns = columns.filter((column) => !hiddenColumns.has(column.key));
  const hasActions = Boolean(onUpdate || onDelete);

  function toggleColumn(key: string) {
    setHiddenColumns((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function openCreate() {
    onCreateOpen?.();
    setValues(
      Object.fromEntries([
        ...columns.map((column) => [column.key, getInputValue(column)]),
        ...createFields.map((field) => [field.key, ""]),
      ]),
    );
    setFormError("");
    setEditor({ mode: "create" });
  }

  function openEdit(record: T) {
    onEditOpen?.(record);
    setValues(
      Object.fromEntries(
        columns.map((column) => [column.key, getInputValue(column, record)]),
      ),
    );
    setFormError("");
    setEditor({ mode: "edit", record });
  }

  function closeEditor() {
    if (isSaving) return;
    setEditor(null);
    setFormError("");
  }

  async function submitEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;

    setIsSaving(true);
    setFormError("");
    try {
      if (editor.mode === "create") {
        await onCreate?.(values);
      } else {
        await onUpdate?.(editor.record, values);
      }
      setEditor(null);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Unable to save this record.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const editorColumns = columns.filter(
    (column) => editor?.mode === "edit" || column.isEditable,
  );

  return (
    <div>
      {onCreate && (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={openCreate}
          disabled={isSaving || editor !== null}
        >
          <span aria-hidden="true">+</span>
          {addButtonLabel}
        </button>
      )}

      <details className={styles.columnVisibility}>
        <summary>Choose columns</summary>
        <fieldset>
          <legend>Visible columns</legend>
          {columns.map((column) => (
            <label key={column.key}>
              <input
                type="checkbox"
                checked={!hiddenColumns.has(column.key)}
                onChange={() => toggleColumn(column.key)}
              />
              {column.header}
            </label>
          ))}
        </fieldset>
      </details>

      {data.length === 0 ? (
        <p className={styles.recordsMessage}>{emptyMessage}</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.recordsTable}>
            <thead>
              <tr>
                {visibleColumns.map((column) => (
                  <th key={column.key} scope="col">{column.header}</th>
                ))}
                {hasActions && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((record) => (
                <TableRecord
                  key={record.id}
                  record={record}
                  columns={visibleColumns}
                  onEdit={onUpdate ? () => openEdit(record) : undefined}
                  onDelete={onDelete ? () => onDelete(record) : undefined}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className={styles.recordDialog}
        aria-labelledby="record-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeEditor();
        }}
      >
        {editor && (
          <form onSubmit={(event) => void submitEditor(event)}>
            <h2 id="record-dialog-title">
              {editor.mode === "create" ? "Add record" : "Edit record"}
            </h2>
            <div className={styles.dialogFields}>
              {editorColumns.map((column) => {
                const value = values[column.key] ?? "";
                return (
                  <label className={styles.dialogField} key={column.key}>
                    <span>{column.header}</span>
                    {!column.isEditable ? (
                      <span className={styles.readOnlyValue}>
                        {editor.mode === "edit"
                          ? column.render
                            ? column.render(editor.record[column.key], editor.record)
                            : String(editor.record[column.key] ?? "")
                          : "Set automatically"}
                      </span>
                    ) : column.inputType === "select" ? (
                      <select
                        className={styles.recordInput}
                        value={value}
                        required={column.required}
                        disabled={isSaving}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            [column.key]: event.target.value,
                          }))
                        }
                      >
                        {column.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className={styles.editorInputRow}>
                        <input
                          className={styles.recordInput}
                          type={column.inputType ?? "text"}
                          value={value}
                          required={column.required}
                          min={column.min}
                          step={column.step}
                          disabled={isSaving}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [column.key]: event.target.value,
                            }))
                          }
                        />
                        {editor.mode === "create" && column.editorAction && (
                          <button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={() =>
                              column.editorAction?.onOpen((key, nextValue) =>
                                setValues((current) => ({
                                  ...current,
                                  [key]: nextValue,
                                })),
                              )
                            }
                            disabled={isSaving}
                          >
                            {column.editorAction.label}
                          </button>
                        )}
                      </div>
                    )}
                  </label>
                );
              })}
              {editor.mode === "create" &&
                createFields.map((field) => (
                  <label className={styles.dialogField} key={field.key}>
                    <span>{field.header}</span>
                    <input
                      className={styles.recordInput}
                      type={field.inputType ?? "text"}
                      value={values[field.key] ?? ""}
                      required={field.required}
                      disabled={isSaving}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  </label>
                ))}
            </div>
            {formError && <p className={styles.validationError} role="alert">{formError}</p>}
            <div className={styles.rowActions}>
              <button type="submit" className={styles.saveButton} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeEditor}
                disabled={isSaving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
