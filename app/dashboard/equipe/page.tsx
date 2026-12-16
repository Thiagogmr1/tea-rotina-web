import Link from "next/link";
import { getEquipe, ApiError, type MembroEquipe } from "@/lib/api";
import { PAPEL_LABEL } from "@/lib/papel";
import { redirecionarSeSessaoExpirada } from "@/lib/sessao";

export default async function EquipePage() {
  let equipe: MembroEquipe[] = [];
  let erro: string | null = null;

  try {
    equipe = await getEquipe();
  } catch (e) {
    redirecionarSeSessaoExpirada(e);
    erro = e instanceof ApiError ? e.message : "Não foi possível carregar a equipe.";
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Equipe</h1>
        <Link
          href="/dashboard/equipe/novo"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Novo membro
        </Link>
      </div>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}

      {equipe.length === 0 && !erro && (
        <p className="text-sm text-slate-500">Nenhum membro cadastrado.</p>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {equipe.map((membro) => (
          <li key={membro.id}>
            <Link
              href={`/dashboard/equipe/${membro.id}`}
              className="block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm"
            >
              <p className="font-medium text-slate-900">{membro.nome}</p>
              <p className="text-sm text-slate-500">{PAPEL_LABEL[membro.papel]}</p>
              {membro.telefone && (
                <p className="text-sm text-slate-400">{membro.telefone}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}