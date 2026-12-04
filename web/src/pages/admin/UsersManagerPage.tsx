import { useEffect } from "react";
import {
  CrudManagerPage,
  type CrudManagerConfig,
} from "../../components/admin/CrudManagerPage";

const config: CrudManagerConfig = {
  path: "/users",
  title: "Pengguna panel",
  description: "Buat akun staf dan atur role yang memberi akses ke menu panel.",
  singular: "pengguna",
  idField: "id",
  titleField: "name",
  columns: [
    { key: "name", label: "Nama" },
    { key: "email", label: "Email" },
    { key: "role", label: "Role" },
    { key: "is_active", label: "Aktif" },
  ],
  fields: [
    { name: "name", label: "Nama", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    {
      name: "password",
      label: "Kata sandi",
      type: "password",
      required: true,
      omitWhenEmpty: true,
      hint: "Minimal 12 karakter. Saat mengubah akun, kosongkan bila tidak mengganti kata sandi.",
    },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: [
        { value: "super_admin", label: "Super Admin" },
        { value: "admin_media", label: "Admin Media" },
        { value: "admin_psb", label: "Admin PSB" },
      ],
    },
    {
      name: "is_active",
      label: "Akun aktif",
      type: "checkbox",
      defaultValue: true,
    },
  ],
};

export function UsersManagerPage() {
  useEffect(() => {
    document.title = "Pengguna | Panel Attadris";
  }, []);
  return <CrudManagerPage config={config} />;
}
