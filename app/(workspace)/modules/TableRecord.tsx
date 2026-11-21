"use client";

import styles from "../../home/Home.module.css";
import type { TableColumn } from "./TableStructure";

type TableRecordProps<T extends { id: string }> = {
  record: T;
  columns: TableColumn<T>[];
  onEdit?: () => void;
  onDelete?: () => void | Promise<void>;
};

export default function TableRecord<T extends { id: string }>({
  record,
  columns,
  onEdit,
  onDelete,
}: TableRecordProps<T>) {
  return (
    <tr>
      {columns.map((column) => (
        <td key={column.key}>
          {column.render
            ? column.render(record[column.key], record)
            : String(record[column.key] ?? "")}
        </td>
      ))}
      {(onEdit || onDelete) && (
        <td>
          <div className={styles.rowActions}>
            {onEdit && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={onEdit}
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className={styles.deleteButton}
                onClick={() => void onDelete()}
              >
                Delete
              </button>
            )}
          </div>
        </td>
      )}
    </tr>
  );
}
