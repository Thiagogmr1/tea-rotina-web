"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PAPEIS = [
  { valor: "professor_sala", label: "Professor(a) de sala" },
  { valor: "professor_aee", label: "Professor(a) AEE" },
  { valor: "gestor", label: "Gestor(a)" },
];

export default function NovoMembroPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [papel, setPapel] = useState("professor_sala");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const res = await fetch("/api/equipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          papel,
          // só números: o login compara o telefone exatamente como foi cadastrado
          telefone: telefone.replace(/\D/g, ""),
          senha,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.detail ?? "Não foi possível cadastrar o membro.");
        return;
      }

      // Vai direto para a página do membro, para já vincular os estudantes
      router.push(`/dashboard/equipe/${data.id}`);
      router.refresh();
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-lg font-semibold text-slate-900">Novo membro da equipe</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Nome *</label>
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Função *</label>
          <select
            value={papel}
            onChange={(e) => setPapel(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          >
            {PAPEIS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Telefone *</label>
          <input
            type="tel"
            required
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="Somente números, com DDD"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
          <p className="mt-1 text-xs text-slate-500">
            É o login da pessoa. Ela vai digitar exatamente estes números para entrar.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Senha inicial * (mínimo 6 caracteres)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        {erro && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={carregando}
            className="flex-1 rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {carregando ? "Cadastrando..." : "Cadastrar"}
          </button>
          <Link
            href="/dashboard/equipe"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}