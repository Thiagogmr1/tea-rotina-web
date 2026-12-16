"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Estudante } from "@/lib/api";

export function VinculosEquipe({
  usuarioId,
  vinculados,
  todos,
}: {
  usuarioId: string;
  vinculados: Estudante[];
  todos: Estudante[];
}) {
  const router = useRouter();
  const [selecionado, setSelecionado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const idsVinculados = new Set(vinculados.map((e) => e.id));
  const disponiveis = todos.filter((e) => !idsVinculados.has(e.id));

  // Roda uma chamada, mostra o erro se houver e atualiza a tela se der certo.
  async function executar(chamada: () => Promise<Response>): Promise<boolean> {
    setErro(null);
    setOcupado(true);
    try {
      const res = await chamada();
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErro(data.detail ?? "Não foi possível concluir a ação.");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function vincular() {
    if (!selecionado) return;
    const ok = await executar(() =>
      fetch(`/api/equipe/${usuarioId}/vinculos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estudante_id: selecionado }),
      })
    );
    if (ok) setSelecionado("");
  }

  async function desvincular(estudante: Estudante) {
    if (!window.confirm(`Remover o vínculo com ${estudante.nome}?`)) return;
    await executar(() =>
      fetch(`/api/equipe/${usuarioId}/vinculos/${estudante.id}`, {
        method: "DELETE",
      })
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Estudantes vinculados
        </h2>

        {vinculados.length === 0 && (
          <p className="text-sm text-slate-500">Nenhum estudante vinculado ainda.</p>
        )}

        <ul className="space-y-2">
          {vinculados.map((e) => (
            <li
              key={e.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
            >
              <div>
                <p className="font-medium text-slate-900">{e.nome}</p>
                {e.ano_escolar && (
                  <p className="text-sm text-slate-500">{e.ano_escolar}</p>
                )}
              </div>
              <button
                onClick={() => desvincular(e)}
                disabled={ocupado}
                className="text-sm text-red-600 hover:text-red-800 disabled:opacity-50"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Vincular a um estudante
        </h2>

        {disponiveis.length === 0 ? (
          <p className="text-sm text-slate-500">
            Todos os estudantes cadastrados já estão vinculados.
          </p>
        ) : (
          <div className="flex gap-2">
            <select
              value={selecionado}
              onChange={(e) => setSelecionado(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
            >
              <option value="">Selecione um estudante...</option>
              {disponiveis.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                  {e.ano_escolar ? ` (${e.ano_escolar})` : ""}
                </option>
              ))}
            </select>
            <button
              onClick={vincular}
              disabled={!selecionado || ocupado}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {ocupado ? "Aguarde..." : "Vincular"}
            </button>
          </div>
        )}
      </section>

      {erro && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}
    </div>
  );
}