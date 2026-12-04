import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

interface LoginLocationState {
  from?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Masuk Admin | Attadris";
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      const requestedPath = (location.state as LoginLocationState | null)?.from;
      const destination =
        requestedPath?.startsWith("/admin/") && requestedPath !== "/admin/login"
          ? requestedPath
          : "/admin";
      navigate(destination, { replace: true });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Tidak dapat masuk. Silakan coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f5f4ed] px-5 py-12 text-slate-900">
      <section className="grid w-full max-w-5xl border border-slate-300 bg-white lg:grid-cols-[1fr_0.9fr]">
        <div className="flex flex-col justify-between bg-emerald-950 px-7 py-9 text-white sm:px-10 sm:py-12">
          <div>
            <Link
              className="font-serif text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              to="/"
            >
              Attadris
            </Link>
            <p className="mt-1 text-sm text-emerald-100/85">
              Panel pengelolaan pesantren
            </p>
          </div>
          <div className="mt-12 max-w-md lg:mt-20">
            <p className="text-xs font-semibold tracking-[0.12em] text-amber-300">
              RUANG KERJA STAF
            </p>
            <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
              Kelola informasi Attadris dari satu tempat.
            </h1>
            <p className="mt-4 text-sm leading-6 text-emerald-50/90">
              Masuk menggunakan akun yang telah dibuat oleh Super Admin.
            </p>
          </div>
          <p className="mt-12 border-t border-white/20 pt-4 text-xs leading-5 text-emerald-100/75">
            Akses menu mengikuti role akun yang digunakan.
          </p>
        </div>

        <div className="px-6 py-9 sm:px-10 sm:py-12">
          <p className="text-xs font-semibold tracking-[0.12em] text-emerald-900">
            PANEL ADMIN
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-950">
            Masuk ke panel
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Gunakan email dan kata sandi akun admin Anda.
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-2 block text-sm font-semibold text-slate-900"
                htmlFor="email"
              >
                Email
              </label>
              <input
                autoComplete="username"
                className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950 placeholder:text-slate-600 hover:border-slate-600 focus-visible:border-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-900"
                id="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@domain.id"
                required
                type="email"
                value={email}
              />
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-semibold text-slate-900"
                htmlFor="password"
              >
                Kata sandi
              </label>
              <input
                autoComplete="current-password"
                className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950 hover:border-slate-600 focus-visible:border-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-900"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </div>

            {error && (
              <p
                aria-live="assertive"
                className="border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              className="inline-flex min-h-12 w-full items-center justify-center border border-emerald-950 bg-emerald-950 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 active:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Memeriksa..." : "Masuk"}
            </button>
          </form>

          <Link
            className="mt-7 inline-flex min-h-11 items-center text-sm font-medium text-emerald-950 underline decoration-emerald-900/40 underline-offset-4 hover:text-emerald-800 active:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            to="/"
          >
            Kembali ke beranda
          </Link>
        </div>
      </section>
    </main>
  );
}
