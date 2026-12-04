import { useEffect } from "react";
import {
  CrudManagerPage,
  type CrudManagerConfig,
} from "../../components/admin/CrudManagerPage";

const config: CrudManagerConfig = {
  path: "/site_settings",
  title: "Pengaturan situs",
  description: "Kelola nilai konfigurasi yang dipakai oleh website publik.",
  singular: "pengaturan",
  idField: "key",
  titleField: "key",
  columns: [
    { key: "key", label: "Kunci" },
    { key: "value", label: "Nilai" },
    { key: "updated_at", label: "Terakhir diubah" },
  ],
  fields: [
    {
      name: "key",
      label: "Kunci pengaturan",
      type: "text",
      required: true,
      hint: "Contoh kunci kontak publik: whatsapp_psb atau whatsapp_humas.",
    },
    { name: "value", label: "Nilai", type: "textarea", required: true },
  ],
};

export function SystemSettingsPage() {
  useEffect(() => {
    document.title = "Pengaturan Situs | Panel Attadris";
  }, []);
  return <CrudManagerPage config={config} />;
}
