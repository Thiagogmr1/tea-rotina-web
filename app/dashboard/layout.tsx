import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { getPapelAtual } from "@/lib/papel";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const papel = await getPapelAtual();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link
              href="/dashboard"
              className="mr-2 flex items-center gap-2 text-lg font-bold text-slate-700"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-sm text-white"
              >
                T
              </span>
              TEA Rotina
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-brand-soft hover:text-slate-800"
            >
              Estudantes
            </Link>
            {papel === "gestor" && (
              <Link
                href="/dashboard/equipe"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-brand-soft hover:text-slate-800"
              >
                Equipe
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/dashboard/senha"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-brand-soft hover:text-slate-800"
            >
              Alterar senha
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}