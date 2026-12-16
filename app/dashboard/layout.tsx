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
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <nav className="flex items-center gap-6">
            <Link href="/dashboard" className="font-semibold text-slate-900">
              TEA Rotina
            </Link>
            <Link
              href="/dashboard"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              Estudantes
            </Link>
            {papel === "gestor" && (
              <Link
                href="/dashboard/equipe"
                className="text-sm text-slate-600 hover:text-slate-900"
              >
                Equipe
              </Link>
            )}
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}