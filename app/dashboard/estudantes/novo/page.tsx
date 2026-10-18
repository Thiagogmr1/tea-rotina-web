"use client";

import { useState } from "react";
import Link from "next/link";
import type { EstudanteCriado } from "@/lib/api";

export default function NovoEstudantePage() {
  const [nome, setNome] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [anoEscolar, setAnoEscolar] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
const [criado, setCriado] = useState<EstudanteCriado | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const res = await fetch("/api/estudantes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          data_nascimento: dataNascimento || undefined,
          ano_escolar: anoEscolar || undefined,
          observacoes: observacoes || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.detail ?? "Não foi possível criar o estudante.");
        return;
      }

      setCriado(data);
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  async function handleCopiarCodigo() {
    if (!criado) return;
    await navigator.clipboard.writeText(criado.codigo_vinculo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  // Tela de sucesso: mostra o código pra entregar à família
  if (criado) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
          <p className="mb-1 text-sm font-medium text-green-800">
            Estudante cadastrado
          </p>
          <p className="mb-4 text-lg font-semibold text-slate-900">
            {criado.estudante.nome}
          </p>

          <p className="mb-2 text-sm text-slate-600">
            Código de vínculo (entregue à família por bilhete, reunião ou QR
            code — expira em 7 dias):
          </p>

          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="rounded-lg bg-white px-4 py-2 font-mono text-2xl font-bold tracking-widest text-slate-900">
              {criado.codigo_vinculo}
            </span>
          </div>

          <button
            onClick={handleCopiarCodigo}
            className="mb-4 text-sm text-slate-600 underline hover:text-slate-900"
          >
            {copiado ? "Copiado!" : "Copiar código"}
          </button>

          <div className="flex flex-col gap-2">
            <Link
              href={`/dashboard/estudantes/${criado.estudante.nome}`}
              className="rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Ir para o estudante (cadastrar tarefas)
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-white"
            >
              Voltar para a lista
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-lg font-semibold text-slate-900">
        Novo estudante
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Nome *
          </label>
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Data de nascimento
          </label>
          <input
            type="date"
            value={dataNascimento}
            onChange={(e) => setDataNascimento(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Ano escolar
          </label>
          <input
            placeholder="Ex.: 4º ano"
            value={anoEscolar}
            onChange={(e) => setAnoEscolar(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Observações
          </label>
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        {erro && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {erro}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={carregando}
            className="flex-1 rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {carregando ? "Criando..." : "Criar estudante"}
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}