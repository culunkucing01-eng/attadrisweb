import { useEffect } from "react";
import {
  CrudManagerPage,
  type CrudManagerConfig,
} from "../../components/admin/CrudManagerPage";

const config: CrudManagerConfig = {
  path: "/announcements",
  title: "Pengumuman",
  description: "Atur informasi yang tampil di ticker website publik.",
  singular: "Pengumuman",
  idField: "id",
  titleField: "title",
  columns: [
    { key: "title", label: "Judul" },
    { key: "is_published", label: "Tayang" },
    { key: "starts_at", label: "Mulai" },
    { key: "ends_at", label: "Berakhir" },
  ],
  fields: [
    { name: "title", label: "Judul", type: "text", required: true },
    { name: "content", label: "Isi pengumuman", type: "textarea", required: true },
    {
      name: "starts_at",
      label: "Mulai ditayangkan",
      type: "datetime-local",
      nullable: true,
    },
    {
      name: "ends_at",
      label: "Akhir penayangan",
      type: "datetime-local",
      nullable: true,
    },
    {
      name: "is_published",
      label: "Tampilkan di website",
      type: "checkbox",
      defaultValue: false,
    },
  ],
};

export function AnnouncementsManagerPage() {
  useEffect(() => {
    document.title = "Pengumuman | Panel Attadris";
  }, []);
  return <CrudManagerPage config={config} />;
}
