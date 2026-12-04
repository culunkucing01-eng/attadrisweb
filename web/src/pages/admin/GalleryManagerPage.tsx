import { useEffect } from "react";
import {
  CrudManagerPage,
  type CrudManagerConfig,
} from "../../components/admin/CrudManagerPage";

const config: CrudManagerConfig = {
  path: "/gallery",
  title: "Galeri",
  description: "Kelola foto, video YouTube, keterangan, dan urutan tampil.",
  singular: "item galeri",
  idField: "id",
  titleField: "title",
  columns: [
    { key: "title", label: "Judul" },
    { key: "media_type", label: "Jenis" },
    { key: "category", label: "Kategori" },
    { key: "is_published", label: "Tayang" },
  ],
  fields: [
    { name: "title", label: "Judul", type: "text", required: true },
    {
      name: "media_type",
      label: "Jenis media",
      type: "select",
      required: true,
      defaultValue: "photo",
      options: [
        { value: "photo", label: "Foto" },
        { value: "video", label: "Video YouTube" },
      ],
    },
    {
      name: "image_key",
      label: "Foto atau thumbnail",
      type: "file",
      required: true,
      hint: "Gambar akan dioptimalkan ke WebP sebelum dikirim.",
    },
    {
      name: "video_url",
      label: "URL video YouTube",
      type: "url",
      nullable: true,
      hint: "Isi untuk item video. Item foto dapat dikosongkan.",
    },
    { name: "alt_text", label: "Teks alternatif", type: "text", nullable: true },
    { name: "description", label: "Keterangan", type: "textarea", nullable: true },
    { name: "category", label: "Kategori", type: "text", nullable: true },
    {
      name: "sort_order",
      label: "Urutan",
      type: "number",
      defaultValue: "0",
    },
    {
      name: "is_published",
      label: "Tampilkan di website",
      type: "checkbox",
      defaultValue: false,
    },
  ],
};

export function GalleryManagerPage() {
  useEffect(() => {
    document.title = "Galeri | Panel Attadris";
  }, []);
  return <CrudManagerPage config={config} />;
}
