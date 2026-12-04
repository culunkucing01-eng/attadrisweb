import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import type {
  PublicAnnouncement,
  PublicContactSettings,
} from "../../lib/publicApi";
import { whatsappHref } from "../../lib/publicApi";
import { publicNavigation } from "./publicNavigation";

type AnnouncementState = "loading" | "ready" | "error";

export function Navbar({
  announcements,
  announcementState,
  contacts,
  hasOpenWave,
  onReload,
}: {
  announcements: PublicAnnouncement[];
  announcementState: AnnouncementState;
  contacts: PublicContactSettings;
  hasOpenWave: boolean;
  onReload: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const psbContact = whatsappHref(
    contacts.whatsapp_psb,
    "Assalamu'alaikum, saya ingin bertanya tentang PSB.",
  );

  return (
    <>
      <div className="bg-[#0B3B24] px-4 py-2 text-sm text-white sm:px-8">
        <div className="mx-auto max-w-7xl">
          {announcementState === "loading" && (
            <p aria-live="polite" className="leading-6" role="status">
              Memuat pengumuman pesantren.
            </p>
          )}
          {announcementState === "error" && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="leading-6">Pengumuman belum dapat dimuat.</p>
              <button
                className="min-h-11 font-semibold text-amber-200 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                onClick={onReload}
                type="button"
              >
                Coba lagi
              </button>
            </div>
          )}
          {announcementState === "ready" && (
            <div aria-label="Pengumuman aktif" className="flex flex-wrap gap-x-2">
              <span className="font-semibold text-amber-200">Info Attadris</span>
              {announcements.length ? (
                announcements.map((announcement) => (
                  <p className="leading-6" key={announcement.id}>
                    <span className="font-semibold">{announcement.title}</span>
                    <span className="text-white/90">: {announcement.content}</span>
                  </p>
                ))
              ) : (
                <p className="leading-6">Belum ada pengumuman aktif.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#064E3B] px-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 py-2 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1 text-xs leading-5">
            {psbContact ? (
              <a
                className="underline decoration-white/40 underline-offset-4 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                href={psbContact}
                rel="noreferrer"
                target="_blank"
              >
                WhatsApp PSB
              </a>
            ) : (
              <span>WhatsApp belum dikonfigurasi</span>
            )}
            <span>Email belum dipublikasikan</span>
            <span>Desa Bengkel, Labuapi, Lombok Barat</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold">
            <Link
              className="min-h-11 inline-flex items-center hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              to="/profil"
            >
              Profil
            </Link>
            <Link
              className="min-h-11 inline-flex items-center hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              to="/galeri"
            >
              Galeri
            </Link>
            <Link
              className="inline-flex min-h-11 items-center bg-[#D4AF37] px-4 text-[#064E3B] transition-colors hover:bg-[#EAB308] active:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              to="/psb"
            >
              {hasOpenWave ? "PSB Dibuka" : "Informasi PSB"}
            </Link>
          </div>
        </div>
      </div>

      <header className="relative z-30 border-b border-emerald-950/10 bg-white shadow-[0_5px_18px_-16px_rgba(11,59,36,0.7)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Link
            aria-label="Attadris, beranda"
            className="min-w-0 py-1 text-[#064E3B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
            onClick={() => setMenuOpen(false)}
            to="/"
          >
            <span className="block font-serif text-2xl font-semibold tracking-tight">
              Attadris
            </span>
            <span className="block text-xs text-slate-700">
              Pesantren Tahfizh Al-Qur’an
            </span>
          </Link>

          <button
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            className="inline-flex min-h-11 items-center border border-emerald-900/40 px-4 text-sm font-semibold text-[#064E3B] hover:bg-emerald-50 active:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? "Tutup menu" : "Menu"}
          </button>

          <nav
            aria-label="Navigasi utama"
            className={`${menuOpen ? "grid" : "hidden"} absolute left-0 right-0 top-full gap-1 border-b border-slate-200 bg-white px-4 pb-4 shadow-md md:static md:flex md:flex-wrap md:items-center md:justify-end md:gap-1 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
            id="primary-navigation"
          >
            {publicNavigation.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  `flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold transition-colors hover:text-[#064E3B] active:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
                    isActive
                      ? "border-emerald-800 text-[#064E3B]"
                      : "border-transparent text-slate-700"
                  }`
                }
                end={item.to === "/"}
                key={item.to}
                onClick={() => setMenuOpen(false)}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              className="mt-2 inline-flex min-h-11 items-center justify-center bg-[#064E3B] px-4 text-sm font-semibold text-white hover:bg-[#0B3B24] active:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 md:ml-2 md:mt-0"
              onClick={() => setMenuOpen(false)}
              to="/psb"
            >
              {hasOpenWave ? "Daftar PSB" : "Info PSB"}
            </Link>
            <Link
              className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-[#064E3B] underline decoration-emerald-900/30 underline-offset-4 hover:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              onClick={() => setMenuOpen(false)}
              to="/admin/login"
            >
              Admin
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
