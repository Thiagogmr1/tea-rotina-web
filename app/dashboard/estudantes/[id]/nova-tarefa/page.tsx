"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { TipoTarefa } from "@/lib/api";

const DIAS = [
  { valor: "seg", label: "Seg" },
  { valor: "ter", label: "Ter" },
  { valor: "qua", label: "Qua" },
  { valor: "qui", label: "Qui" },
  { valor: "sex", label: "Sex" },
  { valor: "sab", label: "Sáb" },
  { valor: "dom", label: "Dom" },
];

export default function NovaTarefaPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [horario, setHorario] = useState("");
  const [tipo, setTipo] = useState<TipoTarefa>("rotina_casa");
  const [diasSelecionados, setDiasSelecionados] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  function toggleDia(dia: string) {
    setDiasSelecionados((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    if (diasSelecionados.length === 0) {
      setErro("Selecione ao menos um dia da semana.");
      return;
    }

    setCarregando(true);
    try {
      const res = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estudante_id: params.id,
          titulo,
          descricao: descricao || undefined,
          horario_previsto: `${horario}:00`,
          tipo,
          dias_semana: diasSelecionados,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.detail ?? "Não foi possível criar a tarefa.");
        return;
      }

      router.push(`/dashboard/estudantes/${params.id}`);
      router.refresh();
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-lg font-semibold text-slate-900">Nova tarefa</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Título *</label>
          <input
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Tomar banho"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Descrição</label>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Horário *</label>
          <input
            type="time"
            required
            value={horario}
            onChange={(e) => setHorario(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Tipo *</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoTarefa)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          >
            <option value="rotina_casa">Rotina de casa</option>
            <option value="dever">Dever escolar</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Dias da semana *</label>
          <div className="flex flex-wrap gap-2">
            {DIAS.map((dia) => (
              <button
                type="button"
                key={dia.valor}
                onClick={() => toggleDia(dia.valor)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  diasSelecionados.includes(dia.valor)
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 text-slate-600 hover:border-slate-400"
                }`}
              >
                {dia.label}
              </button>
            ))}
          </div>
        </div>

        {erro && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {carregando ? "Criando..." : "Criar tarefa"}
        </button>
      </form>
    </div>
  );
}