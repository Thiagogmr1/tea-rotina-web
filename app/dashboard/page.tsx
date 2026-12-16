import Link from "next/link";
import { getEstudantesVinculados, ApiError, type Estudante } from "@/lib/api";
import { redirecionarSeSessaoExpirada } from "@/lib/sessao";

export default async function DashboardPage() {
  let estudantes: Estudante[] = [];
  let erro: string | null = null;

  try {
    estudantes = await getEstudantesVinculados();
  } catch (e) {
    redirecionarSeSessaoExpirada(e);
    erro = e instanceof ApiError ? e.message : "Não foi possível carregar os estudantes.";
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Meus estudantes</h1>
        <Link
          href="/dashboard/estudantes/novo"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Novo estudante
        </Link>
      </div>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}

      {estudantes.length === 0 && !erro && (
        <p className="text-sm text-slate-500">Nenhum estudante vinculado ainda.</p>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {estudantes.map((estudante) => (
          <li key={estudante.id}>
            <Link
              href={`/dashboard/estudantes/${estudante.id}`}
              className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm"
            >
              <p className="font-medium text-slate-900">{estudante.nome}</p>
              {estudante.ano_escolar && (
                <p className="text-sm text-slate-500">{estudante.ano_escolar}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}