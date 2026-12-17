import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEquipe,
  getEstudantesDoMembro,
  getTodosEstudantes,
  ApiError,
  type Estudante,
  type MembroEquipe,
} from "@/lib/api";
import { PAPEL_LABEL } from "@/lib/papel";
import { redirecionarSeSessaoExpirada } from "@/lib/sessao";
import { VinculosEquipe } from "@/components/vinculos-equipe";
import { RedefinirSenha } from "@/components/redefinir-senha";

export default async function MembroEquipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let membro: MembroEquipe | undefined;
  let vinculados: Estudante[] = [];
  let todos: Estudante[] = [];
  let erro: string | null = null;

  try {
    const equipe = await getEquipe();
    membro = equipe.find((m) => m.id === id);
    if (membro) {
      [vinculados, todos] = await Promise.all([
        getEstudantesDoMembro(id),
        getTodosEstudantes(),
      ]);
    }
  } catch (e) {
    redirecionarSeSessaoExpirada(e);
    erro = e instanceof ApiError ? e.message : "Não foi possível carregar os dados.";
  }

  if (!membro && !erro) notFound();

  if (!membro) {
    return (
      <div>
        <Link href="/dashboard/equipe" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
          ← Voltar
        </Link>
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      </div>
    );
  }

  return (
    <div>
      <Link href="/dashboard/equipe" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Voltar
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-700">{membro.nome}</h1>
        <p className="text-sm text-slate-500">
          {PAPEL_LABEL[membro.papel]}
          {membro.telefone ? ` · ${membro.telefone}` : ""}
        </p>
      </div>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}

      <VinculosEquipe usuarioId={membro.id} vinculados={vinculados} todos={todos} />

      <RedefinirSenha usuarioId={membro.id} nome={membro.nome} />
    </div>
  );
}