"use client";

import { useState } from "react";

export function RedefinirSenha({
  usuarioId,
  nome,
}: {
  usuarioId: string;
  nome: string;
}) {
  const [novaSenha, setNovaSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function redefinir(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    if (novaSenha.length < 6) {
      setErro("A senha deve ter no mínimo 6 caracteres.");
      return;
    }
    if (
      !window.confirm(
        `Definir uma nova senha para ${nome}? A senha atual deixa de funcionar nos próximos acessos.`
      )
    ) {
      return;
    }

    setOcupado(true);
    try {
      const res = await fetch(`/api/equipe/${usuarioId}/redefinir-senha`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nova_senha: novaSenha }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErro(data.detail ?? "Não foi possível redefinir a senha.");
        return;
      }

      setNovaSenha("");
      setMostrar(false);
      setSucesso(
        `Senha de ${nome} redefinida. Informe a nova senha a essa pessoa e peça que a altere no primeiro acesso.`
      );
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-1 text-sm font-semibold text-slate-900">
        Senha de acesso
      </h2>
      <p className="mb-3 text-sm text-slate-500">
        Se {nome} esqueceu a senha, defina uma nova aqui e repasse pessoalmente.
      </p>

      <form onSubmit={redefinir} className="space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Nova senha (mínimo 6 caracteres)
          </label>
          <input
            type={mostrar ? "text" : "password"}
            autoComplete="off"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={mostrar}
            onChange={(e) => setMostrar(e.target.checked)}
          />
          Mostrar senha
        </label>

        <button
          type="submit"
          disabled={ocupado || novaSenha.length === 0}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {ocupado ? "Salvando..." : "Redefinir senha"}
        </button>
      </form>

      {erro && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}
      {sucesso && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {sucesso}
        </p>
      )}
    </section>
  );
}