import { useState } from "react";
import { Outlet } from "react-router-dom";
import type {
  PublicContactSettings,
  PublicHomeData,
  RegistrationWave,
} from "../../lib/publicApi";
import { usePublicData, whatsappHref } from "../../lib/publicApi";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

function ContactDock({ contacts }: { contacts: PublicContactSettings }) {
  const [isOpen, setIsOpen] = useState(false);
  const psbLink = whatsappHref(
    contacts.whatsapp_psb,
    "Assalamu'alaikum, saya ingin bertanya tentang PSB.",
  );
  const humasLink = whatsappHref(
    contacts.whatsapp_humas,
    "Assalamu'alaikum, saya ingin menghubungi Humas Pesantren Attadris.",
  );

  return (
    <aside className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      <div
        aria-label="Pilihan kontak WhatsApp"
        className="mb-3 w-[min(19rem,calc(100vw-2rem))] border border-emerald-900/30 bg-white p-4 shadow-xl"
        hidden={!isOpen}
        id="contact-options"
      >
        <h2 className="font-semibold text-slate-950">Hubungi Attadris</h2>
        <p className="mt-1 text-sm leading-6 text-slate-700">
          Pilih kontak yang sesuai.
        </p>
        <div className="mt-3 grid gap-2">
          {psbLink ? (
            <a
              className="flex min-h-11 items-center justify-center bg-[#064E3B] px-4 text-sm font-semibold text-white hover:bg-[#0B3B24] active:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              href={psbLink}
              rel="noreferrer"
              target="_blank"
            >
              Admin PSB
            </a>
          ) : (
            <p className="border border-slate-400 px-3 py-2 text-sm text-slate-700">
              Admin PSB: nomor belum dikonfigurasi.
            </p>
          )}
          {humasLink ? (
            <a
              className="flex min-h-11 items-center justify-center border border-emerald-900 px-4 text-sm font-semibold text-[#064E3B] hover:bg-emerald-50 active:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              href={humasLink}
              rel="noreferrer"
              target="_blank"
            >
              Humas
            </a>
          ) : (
            <p className="border border-slate-400 px-3 py-2 text-sm text-slate-700">
              Humas: nomor belum dikonfigurasi.
            </p>
          )}
        </div>
      </div>
      <button
        aria-controls="contact-options"
        aria-expanded={isOpen}
        className="min-h-12 border border-emerald-950 bg-[#064E3B] px-5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#0B3B24] active:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {isOpen ? "Tutup kontak" : "WhatsApp"}
      </button>
    </aside>
  );
}

export function PublicLayout() {
  const { state, reload } = usePublicData<PublicHomeData>("/api/home");
  const { state: waveState } = usePublicData<{ data: RegistrationWave[] }>(
    "/api/psb/waves",
  );
  const contacts =
    state.status === "ready" ? state.data.contacts ?? {} : {};
  const announcements =
    state.status === "ready" ? state.data.announcements : [];
  const hasOpenWave =
    waveState.status === "ready" && waveState.data.data.length > 0;

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <a
        className="sr-only z-50 bg-white p-3 text-[#064E3B] focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        href="#main-content"
      >
        Lewati ke isi
      </a>
      <Navbar
        announcementState={state.status}
        announcements={announcements}
        contacts={contacts}
        hasOpenWave={hasOpenWave}
        onReload={reload}
      />
      <main className="pb-20 sm:pb-0" id="main-content">
        <Outlet context={{ contacts }} />
      </main>
      <Footer contacts={contacts} />
      <ContactDock contacts={contacts} />
    </div>
  );
}
