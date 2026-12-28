// Every permission a staff role can hold. Shared by server checks and the admin UI.
// Labels are Indonesian because they are shown to staff.

export const PERMISSIONS = {
  "orders.view": "Lihat pesanan",
  "orders.update_status": "Ubah status pesanan",
  "orders.cancel": "Batalkan pesanan",
  "orders.edit_tracking": "Isi kurir dan nomor resi",
  "products.view": "Lihat produk",
  "products.edit": "Ubah detail dan harga produk",
  "products.stock": "Atur ukuran dan stok",
  "products.photos": "Atur foto produk",
  "products.visibility": "Tampilkan atau sembunyikan produk",
  "promos.view": "Lihat kode promo",
  "promos.manage": "Buat dan ubah kode promo",
  "customers.view": "Lihat data customer",
  "staff.manage": "Atur staf dan role",
  "overview.view": "Lihat angka penjualan",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const PERMISSION_GROUPS: { title: string; permissions: Permission[] }[] = [
  { title: "Pesanan", permissions: ["orders.view", "orders.update_status", "orders.cancel", "orders.edit_tracking"] },
  { title: "Produk", permissions: ["products.view", "products.edit", "products.stock", "products.photos", "products.visibility"] },
  { title: "Promo", permissions: ["promos.view", "promos.manage"] },
  { title: "Customer",permissions: ["customers.view"] },
  { title: "Staf", permissions: ["staff.manage"] },
  { title: "Ringkasan", permissions: ["overview.view"] },
];

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export type StaffAccess = {
  roleId: string;
  roleName: string;
  isOwner: boolean;
  permissions: Permission[];
};

export function can(access: StaffAccess | null, permission: Permission) {
  return Boolean(access && (access.isOwner || access.permissions.includes(permission)));
}
