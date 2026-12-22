import { Suspense } from "react";
import { listRoles, listStaff } from "@/lib/admin-staff";
import { can } from "@/lib/permissions";
import { getStaffSession } from "@/lib/staff";
import { RolesPanel, StaffPanel } from "./manage";
import styles from "../admin.module.css";

export default function AdminStaffPage() {
  return (
    <Suspense fallback={<p className={styles.state} aria-busy="true">Memuat staf...</p>}>
      <AdminStaff />
    </Suspense>
  );
}

async function AdminStaff() {
  const session = await getStaffSession();
  if (!session || !can(session.access, "staff.manage")) return <p className={styles.state}>Role Anda tidak bisa mengatur staf dan role.</p>;
  const [members, roles] = await Promise.all([listStaff(), listRoles()]);
  return (
    <>
      <header className={styles.header}>
        <h1>Staf dan Role</h1>
        <p>Siapa yang bisa masuk area admin, dan apa yang boleh mereka lakukan.</p>
      </header>
      <StaffPanel members={members} roles={roles} meId={session.user.id} meIsOwner={session.access.isOwner} />
      <RolesPanel roles={roles} />
    </>
  );
}
