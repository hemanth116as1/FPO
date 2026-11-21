
"use client";

import { useState } from "react";
import styles from "./AddUser.module.css";

type FormData = {
  name: string;
  mobile: string;
  role: string;
  password: string;
  email: string;
};

type FieldName = keyof FormData;
type FieldErrors = Partial<Record<FieldName, string>>;

function isFieldName(name: string): name is FieldName {
  return name === "name" || name === "mobile" || name === "role" || name === "password" || name === "email";
}

function validateField(name: FieldName, value: string) {
  if (name === "mobile") {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return "Mobile number is required.";
    }

    if (!/^[+\d\s()-]+$/.test(trimmedValue)) {
      return "Enter a valid Indian mobile number.";
    }

    const digits = trimmedValue.replace(/\D/g, "");
    const nationalNumber =
      digits.length === 12 && digits.startsWith("91")
        ? digits.slice(2)
        : digits;

    return /^[6-9]\d{9}$/.test(nationalNumber)
      ? ""
      : "Enter a valid 10-digit Indian mobile number.";
  }

  if (name === "name" && !value.trim()) {
    return "Name is required.";
  }

  if (name === "password" && !value.trim()) {
    return "Password is required.";
  }

  return "";
}

export default function AddUser() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    mobile: "",
    role: "BASIC_USER",
    password: "",
    email: "",
  });

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    if (!isFieldName(name)) {
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (hasSubmitted) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value),
      }));
    }
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setHasSubmitted(true);
    const errors: FieldErrors = {
      name: validateField("name", formData.name),
      mobile: validateField("mobile", formData.mobile),
      password: validateField("password", formData.password),
      email: validateField("email", formData.email),
    };
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error("Failed to create user");
      }
      if (response.status === 200) {
        alert("User created successfully");
      }
      else{
        alert("Unable to create user. ");
      }

      setFormData({
        name: "",
        mobile: "",
        role: "BASIC_USER",
        password: "",
        email: "",
      });
      setFieldErrors({});
      setHasSubmitted(false);
    } catch (error) {
      console.error(error);
      alert("Unable to create user");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Add user</h1>
        <p className={styles.description}>Enter the details for the new user.</p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="add-user-name">
              Name
            </label>
            <input
              className={`${styles.input} ${fieldErrors.name ? styles.invalid : ""}`}
              id="add-user-name"
              name="name"
              placeholder="Enter name"
              value={formData.name}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "add-user-name-error" : undefined}
              autoComplete="name"
            />
            {fieldErrors.name && (
              <p className={styles.error} id="add-user-name-error" role="alert">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="add-user-email">
              Email
            </label>
            <input
              className={`${styles.input} ${fieldErrors.email ? styles.invalid : ""}`}
              id="add-user-email"
              name="email"
              type="email"
              placeholder="Enter email"
              value={formData.email}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "add-user-email-error" : undefined}
              autoComplete="email"
            />
            {fieldErrors.email && (
              <p className={styles.error} id="add-user-email-error" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="add-user-mobile">
              Mobile
            </label>
            <input
              className={`${styles.input} ${fieldErrors.mobile ? styles.invalid : ""}`}
              id="add-user-mobile"
              name="mobile"
              type="tel"
              placeholder="Enter mobile number"
              value={formData.mobile}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.mobile)}
              aria-describedby={fieldErrors.mobile ? "add-user-mobile-error" : undefined}
              autoComplete="tel"
            />
            {fieldErrors.mobile && (
              <p className={styles.error} id="add-user-mobile-error" role="alert">
                {fieldErrors.mobile}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="add-user-role">
              Role
            </label>
            <select
              className={styles.input}
              id="add-user-role"
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <option value="BASIC_USER">Basic User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="add-user-password">
              Password
            </label>
            <input
              className={`${styles.input} ${fieldErrors.password ? styles.invalid : ""}`}
              id="add-user-password"
              name="password"
              type="password"
              placeholder="Enter password"
              value={formData.password}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "add-user-password-error" : undefined}
              autoComplete="street-address"
            />
            {fieldErrors.password && (
              <p className={styles.error} id="add-user-password-error" role="alert">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button className={styles.submit} type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Submit"}
          </button>
        </form>
      </div>
    </section>
  );
}
