"use client";

import { useState } from "react";
import type { CodigoVinculo } from "@/lib/api";

// "24/12/2026 às 23:30" no fuso de São Paulo.
// Se o texto vier sem fuso (sem Z ou +00:00), assume UTC.
function formatarValidade(iso: string): string {
  const temFuso = /(Z|[+-]\d{2}:\d{2})$/.test(iso);
  const data = new Date(temFuso ? iso : `${iso}Z`);
  const dia = data.toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const hora = data.toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dia} às ${hora}`;
}

export function CodigoVinculoCard({
  estudanteId,
  codigoInicial,
  erroInicial,
}: {
  estudanteId: string;
  codigoInicial: CodigoVinculo | null;
  erroInicial: string | null;
}) {
  const [codigo, setCodigo] = useState<CodigoVinculo | null>(codigoInicial);
  const [erro, setErro] = useState<string | null>(erroInicial);
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);

  async function gerar() {
    if (
      codigo &&
      !window.confirm("Gerar um novo código vai invalidar o atual. Continuar?")
    ) {
      return;
    }

    setErro(null);
    setOcupado(true);
    try {
      const res = await fetch(`/api/estudantes/${estudanteId}/codigo-vinculo`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErro(data.detail ?? "Não foi possível gerar o código.");
        return;
      }

      setCodigo(data);
    } catch {
      setErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setOcupado(false);
    }
  }

  async function copiar() {
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro("Não foi possível copiar. Selecione o código e copie manualmente.");
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-1 text-sm font-semibold text-slate-900">
        Código de vínculo da família
      </h2>
      <p className="mb-3 text-sm text-slate-500">
        Entregue este código à família (bilhete, reunião ou QR code). Cada código
        serve para um único responsável. Para vincular outro responsável, gere um
        novo.
      </p>

      {codigo ? (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="rounded-lg bg-slate-100 px-4 py-2 font-mono text-2xl font-bold tracking-widest text-slate-900">
            {codigo.codigo}
          </span>
          <div className="text-sm text-slate-500">
            <p>Válido até {formatarValidade(codigo.expira_em)}</p>
            <button
              onClick={copiar}
              className="text-slate-600 underline hover:text-slate-900"
            >
              {copiado ? "Copiado!" : "Copiar código"}
            </button>
          </div>
        </div>
      ) : (
        <p className="mb-3 text-sm text-slate-600">
          Não há código válido no momento (o último venceu ou já foi usado).
        </p>
      )}

      <button
        onClick={gerar}
        disabled={ocupado}
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {ocupado ? "Gerando..." : codigo ? "Gerar novo código" : "Gerar código"}
      </button>

      {erro && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}
    </section>
  );
}