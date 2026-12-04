import { useEffect, useState } from "react";
import {
  CrudManagerPage,
  type CrudManagerConfig,
} from "../../components/admin/CrudManagerPage";
import { AdminPageHeading } from "../../components/admin/AdminLayout";

const configs: Record<string, CrudManagerConfig> = {
  teachers: {
    path: "/teachers",
    title: "Asatidz",
    description: "Kelola nama, peran, biografi, dan foto pengajar.",
    singular: "asatidz",
    idField: "id",
    titleField: "name",
    columns: [
      { key: "name", label: "Nama" },
      { key: "title", label: "Peran" },
      { key: "is_published", label: "Tayang" },
    ],
    fields: [
      { name: "name", label: "Nama", type: "text", required: true },
      { name: "title", label: "Peran atau gelar", type: "text", nullable: true },
      {
        name: "biography",
        label: "Biografi",
        type: "textarea",
        nullable: true,
      },
      {
        name: "photo_key",
        label: "Foto",
        type: "file",
        nullable: true,
        hint: "Unggah foto yang mendapat persetujuan untuk ditampilkan.",
      },
      { name: "sort_order", label: "Urutan", type: "number", defaultValue: "0" },
      {
        name: "is_published",
        label: "Tampilkan di website",
        type: "checkbox",
        defaultValue: false,
      },
    ],
  },
  programs: {
    path: "/programs",
    title: "Program",
    description: "Atur ringkasan, kurikulum, jadwal, dan urutan program.",
    singular: "program",
    idField: "id",
    titleField: "title",
    columns: [
      { key: "title", label: "Program" },
      { key: "slug", label: "Slug" },
      { key: "is_published", label: "Tayang" },
    ],
    fields: [
      { name: "title", label: "Nama program", type: "text", required: true },
      {
        name: "slug",
        label: "Slug URL",
        type: "text",
        required: true,
        hint: "Gunakan huruf kecil, angka, dan tanda hubung.",
      },
      {
        name: "description",
        label: "Deskripsi",
        type: "textarea",
        required: true,
      },
      {
        name: "image_key",
        label: "Foto sampul",
        type: "file",
        nullable: true,
      },
      {
        name: "curriculum",
        label: "Kurikulum",
        type: "textarea",
        nullable: true,
      },
      {
        name: "daily_schedule_json",
        label: "Jadwal harian (JSON)",
        type: "textarea",
        nullable: true,
        hint: "Isi JSON valid sesuai format jadwal yang digunakan.",
      },
      { name: "sort_order", label: "Urutan", type: "number", defaultValue: "0" },
      {
        name: "is_published",
        label: "Tampilkan di website",
        type: "checkbox",
        defaultValue: false,
      },
    ],
  },
  testimonials: {
    path: "/testimonials",
    title: "Testimoni",
    description: "Tampilkan hanya testimoni yang benar-benar diberikan dan disetujui.",
    singular: "testimoni",
    idField: "id",
    titleField: "name",
    columns: [
      { key: "name", label: "Nama" },
      { key: "relationship", label: "Hubungan" },
      { key: "is_published", label: "Tayang" },
    ],
    fields: [
      { name: "name", label: "Nama pemberi testimoni", type: "text", required: true },
      { name: "relationship", label: "Hubungan dengan pesantren", type: "text", required: true },
      { name: "quote", label: "Isi testimoni", type: "textarea", required: true },
      { name: "photo_key", label: "Foto", type: "file", nullable: true },
      { name: "sort_order", label: "Urutan", type: "number", defaultValue: "0" },
      {
        name: "is_published",
        label: "Tampilkan di website",
        type: "checkbox",
        defaultValue: false,
      },
    ],
  },
  faqs: {
    path: "/faqs",
    title: "FAQ",
    description: "Jawab pertanyaan yang memang sering diajukan calon santri dan wali.",
    singular: "pertanyaan",
    idField: "id",
    titleField: "question",
    columns: [
      { key: "question", label: "Pertanyaan" },
      { key: "category", label: "Kategori" },
      { key: "is_published", label: "Tayang" },
    ],
    fields: [
      { name: "question", label: "Pertanyaan", type: "textarea", required: true },
      { name: "answer", label: "Jawaban", type: "textarea", required: true },
      { name: "category", label: "Kategori", type: "text", nullable: true },
      { name: "sort_order", label: "Urutan", type: "number", defaultValue: "0" },
      {
        name: "is_published",
        label: "Tampilkan di website",
        type: "checkbox",
        defaultValue: false,
      },
    ],
  },
};

const tabs = [
  { key: "teachers", label: "Asatidz" },
  { key: "programs", label: "Program" },
  { key: "testimonials", label: "Testimoni" },
  { key: "faqs", label: "FAQ" },
];

export function ProfileManagerPage() {
  const [activeTab, setActiveTab] = useState("teachers");

  useEffect(() => {
    document.title = "Profil Pesantren | Panel Attadris";
  }, []);

  return (
    <div>
      <AdminPageHeading
        description="Kelola informasi yang tampil pada halaman profil dan program pesantren."
        title="Profil pesantren"
      />
      <div
        aria-label="Jenis data profil"
        className="mb-6 flex flex-wrap gap-2 border-b border-slate-300 pb-3"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab.key}
            className={`min-h-11 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
              activeTab === tab.key
                ? "border-emerald-950 bg-white text-emerald-950"
                : "border-transparent text-slate-700 hover:border-slate-500 hover:bg-white active:bg-stone-100"
            }`}
            id={`profile-tab-${tab.key}`}
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        aria-labelledby={`profile-tab-${activeTab}`}
        id={`profile-panel-${activeTab}`}
        role="tabpanel"
      >
        <CrudManagerPage config={configs[activeTab]} heading={false} key={activeTab} />
      </div>
    </div>
  );
}
