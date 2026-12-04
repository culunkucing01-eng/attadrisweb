import { Link } from "react-router-dom";
import type { PublicContactSettings } from "../../lib/publicApi";
import { whatsappHref } from "../../lib/publicApi";
import { IslamicPatternBg } from "./Ornaments";
import { publicNavigation } from "./publicNavigation";

const currentYear = new Date().getFullYear();

export function Footer({ contacts }: { contacts: PublicContactSettings }) {
  const psbHref = whatsappHref(
    contacts.whatsapp_psb,
    "Assalamu'alaikum, saya ingin bertanya tentang PSB.",
  );
  const humasHref = whatsappHref(
    contacts.whatsapp_humas,
    "Assalamu'alaikum, saya ingin menghubungi Humas Pesantren Attadris.",
  );

  return (
    <footer className="relative isolate mt-20 overflow-hidden bg-[#064E3B] pb-28 text-white sm:pb-10">
      <IslamicPatternBg opacity={0.04} />
      <div className="relative z-10 mx-auto grid max-w-7xl gap-x-8 gap-y-10 px-4 py-12 sm:px-8 sm:py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <section>
          <h2 className="font-serif text-2xl font-semibold">Attadris</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-white/90">
            Pesantren di Desa Bengkel, Kecamatan Labuapi, Kabupaten Lombok
            Barat. Pembelajaran berfokus pada Tahfizh Al-Qur’an dengan metode
            Tahsin, Tashih, dan Tahfiz.
          </p>
          <div className="mt-4 border-t border-white/20 pt-3">
            <h3 className="text-sm font-semibold text-amber-200">Media sosial</h3>
            <p className="mt-1 text-sm leading-6 text-white/85">
              Tautan media sosial belum dipublikasikan.
            </p>
          </div>
        </section>

        <nav aria-label="Tautan cepat">
          <h2 className="font-serif text-lg font-semibold">Tautan cepat</h2>
          <ul className="mt-3 space-y-1">
            {[
              publicNavigation.find((item) => item.to === "/psb"),
              publicNavigation.find((item) => item.to === "/program"),
              publicNavigation.find((item) => item.to === "/galeri"),
            ].map(
              (item) =>
                item && (
                  <li key={item.to}>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-white/90 underline decoration-white/30 underline-offset-4 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                      to={item.to}
                    >
                      {item.label}
                    </Link>
                  </li>
                ),
            )}
          </ul>
        </nav>

        <nav aria-label="Informasi pesantren">
          <h2 className="font-serif text-lg font-semibold">Informasi</h2>
          <ul className="mt-3 space-y-1">
            {[
              publicNavigation.find((item) => item.to === "/profil"),
              publicNavigation.find((item) => item.to === "/tulisan"),
            ].map(
              (item) =>
                item && (
                  <li key={item.to}>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-white/90 underline decoration-white/30 underline-offset-4 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                      to={item.to}
                    >
                      {item.label}
                    </Link>
                  </li>
                ),
            )}
          </ul>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/85">
            Berlandaskan Mazhab Imam Syafi’i.
          </p>
        </nav>

        <section>
          <h2 className="font-serif text-lg font-semibold">Kontak</h2>
          <address className="mt-3 space-y-2 text-sm not-italic leading-6 text-white/90">
            <p>Desa Bengkel, Labuapi, Lombok Barat</p>
            {psbHref ? (
              <p>
                <a
                  className="underline decoration-white/40 underline-offset-4 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  href={psbHref}
                  rel="noreferrer"
                  target="_blank"
                >
                  WhatsApp PSB
                </a>
              </p>
            ) : (
              <p>WhatsApp PSB belum dikonfigurasi.</p>
            )}
            {humasHref ? (
              <p>
                <a
                  className="underline decoration-white/40 underline-offset-4 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  href={humasHref}
                  rel="noreferrer"
                  target="_blank"
                >
                  WhatsApp Humas
                </a>
              </p>
            ) : (
              <p>WhatsApp Humas belum dikonfigurasi.</p>
            )}
            <p>Email belum dipublikasikan.</p>
          </address>
        </section>
      </div>

      <div className="relative z-10 border-t border-white/20 px-4 py-4 sm:px-8">
        <p className="mx-auto max-w-7xl text-xs leading-5 text-white/80">
          © {currentYear} Pesantren Attadris. Informasi mengikuti
          publikasi pesantren.
        </p>
      </div>
    </footer>
  );
}
