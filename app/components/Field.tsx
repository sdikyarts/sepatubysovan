import { useId, type ComponentProps } from "react";
import type { Address } from "@/lib/orders";
import styles from "./field.module.css";

/** Text field with a label that stays visible while typing. */
export function Field({ label, className = "", ...input }: Readonly<{ label: string } & Omit<ComponentProps<"input">, "id">>) {
  const id = useId();
  return (
    <div className={`${styles.field} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} {...input} />
    </div>
  );
}

export const blankAddress: Address = { street: "", province: "", city: "", district: "", postalCode: "", note: "" };

/** Address fields shared by checkout and the profile page. */
export function AddressFields({ value, onChange }: Readonly<{ value: Address; onChange: (address: Address) => void }>) {
  const bind = (key: keyof Address) => ({
    value: value[key],
    onChange: (event: { target: { value: string } }) => onChange({ ...value, [key]: event.target.value }),
  });
  return (
    <div className={styles.address}>
      <Field label="Alamat Lengkap" className={styles.wide} required autoComplete="street-address" {...bind("street")} />
      <Field label="Provinsi" required autoComplete="address-level1" {...bind("province")} />
      <Field label="Kota/Kabupaten" required autoComplete="address-level2" {...bind("city")} />
      <Field label="Kecamatan" required autoComplete="address-level3" {...bind("district")} />
      <Field label="Kode Pos" required inputMode="numeric" autoComplete="postal-code" {...bind("postalCode")} />
      <Field label="Catatan untuk Kurir (opsional)" className={styles.wide} {...bind("note")} />
    </div>
  );
}
