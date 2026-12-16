"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  DiaSemana,
  SituacaoTarefa,
  Tarefa,
  TipoTarefa,
} from "@/lib/api";

const DIAS: { valor: DiaSemana; label: string }[] = [
  { valor: "seg", label: "Seg" },
  { valor: "ter", label: "Ter" },
  { valor: "qua", label: "Qua" },
  { valor: "qui", label: "Qui" },
  { valor: "sex", label: "Sex" },
  { valor: "sab", label: "Sáb" },
  { valor: "dom", label: "Dom" },
];

const ORDEM_DIAS: Record<DiaSemana, number> = {
  seg: 0,
  ter: 1,
  qua: 2,
  qui: 3,
  sex: 4,
  sab: 5,
  dom: 6,
};

const LABEL_DIA: Record<DiaSemana, string> = {
  seg: "Seg",
  ter: "Ter",
  qua: "Qua",
  qui: "Qui",
  sex: "Sex",
  sab: "Sáb",
  dom: "Dom",
};

const FILTROS: { valor: SituacaoTarefa; label: string }[] = [
  { valor: "todas", label: "Todas" },
  { valor: "ativas", label: "Ativas" },
  { valor: "inativas", label: "Inativas" },
];

const REGEX_HORARIO = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

function formatarDias(dias: DiaSemana[]): string {
  return [...dias]
    .sort((a, b) => (ORDEM_DIAS[a] ?? 99) - (ORDEM_DIAS[b] ?? 99))
    .map((d) => LABEL_DIA[d] ?? d)
    .join(", ");
}

function mesmosDias(a: DiaSemana[], b: DiaSemana[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((d) => setA.has(d));
}

function horaCurta(horario: string): string {
  return horario.slice(0, 5);
}

interface RespostaErro {
  detail?: string;
  campos?: Record<string, string>;
}

export function GerenciarTarefas({
  estudanteId,
  tarefasIniciais,
  podeGerenciar,
  erroInicial = null,
}: {
  estudanteId: string;
  tarefasIniciais: Tarefa[];
  podeGerenciar: boolean;
  erroInicial?: string | null;
}) {
  const router = useRouter();

  const [tarefas, setTarefas] = useState<Tarefa[]>(tarefasIniciais);
  const [situacao, setSituacao] = useState<SituacaoTarefa>("todas");
  const [carregandoLista, setCarregandoLista] = useState(false);

  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [mensagemErro, setMensagemErro] = useState<string | null>(erroInicial);

  // Estado de ação em andamento por tarefa (desativar / reativar / abrir edição)
  const [processandoId, setProcessandoId] = useState<string | null>(null);

  // Modal de edição
  const [tarefaEmEdicao, setTarefaEmEdicao] = useState<Tarefa | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [horario, setHorario] = useState("");
  const [tipo, setTipo] = useState<TipoTarefa>("rotina_casa");
  const [diasSelecionados, setDiasSelecionados] = useState<DiaSemana[]>([]);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<Record<string, string>>({});

  // Modal de confirmação de desativação
  const [tarefaParaDesativar, setTarefaParaDesativar] = useState<Tarefa | null>(
    null
  );
  const [desativando, setDesativando] = useState(false);

  function redirecionarSessaoExpirada() {
    window.location.assign("/api/auth/sessao-expirada");
  }

  async function carregarTarefas(filtro: SituacaoTarefa) {
    setCarregandoLista(true);
    try {
      const res = await fetch(
        `/api/tarefas?estudante_id=${encodeURIComponent(estudanteId)}&situacao=${filtro}`,
        { cache: "no-store" }
      );

      if (res.status === 401) {
        redirecionarSessaoExpirada();
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMensagemErro(
          (data as RespostaErro | null)?.detail ??
            "Não foi possível carregar as tarefas."
        );
        return;
      }

      setTarefas(Array.isArray(data) ? (data as Tarefa[]) : []);
    } catch {
      setMensagemErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setCarregandoLista(false);
    }
  }

  async function alterarFiltro(novoFiltro: SituacaoTarefa) {
    if (novoFiltro === situacao || carregandoLista) return;
    setSituacao(novoFiltro);
    setMensagemErro(null);
    await carregarTarefas(novoFiltro);
  }

  function preencherFormularioEdicao(tarefa: Tarefa) {
    setTarefaEmEdicao(tarefa);
    setTitulo(tarefa.titulo);
    setDescricao(tarefa.descricao ?? "");
    setHorario(horaCurta(tarefa.horario_previsto));
    setTipo(tarefa.tipo);
    setDiasSelecionados([...tarefa.dias_semana]);
    setErroEdicao(null);
    setErrosCampo({});
  }

  async function abrirEdicao(tarefa: Tarefa) {
    setMensagemErro(null);
    setMensagemSucesso(null);
    setProcessandoId(tarefa.id);

    try {
      const res = await fetch(`/api/tarefas/${encodeURIComponent(tarefa.id)}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        redirecionarSessaoExpirada();
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.status === 403) {
        setMensagemErro(
          (data as RespostaErro).detail ??
            "Você não tem permissão para gerenciar esta tarefa."
        );
        return;
      }

      if (res.status === 404) {
        setMensagemErro("Tarefa não encontrada. A listagem foi atualizada.");
        await carregarTarefas(situacao);
        router.refresh();
        return;
      }

      if (!res.ok) {
        setMensagemErro(
          (data as RespostaErro).detail ??
            "Não foi possível carregar os dados da tarefa."
        );
        return;
      }

      preencherFormularioEdicao(data as Tarefa);
    } catch {
      setMensagemErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setProcessandoId(null);
    }
  }

  function fecharEdicao() {
    if (salvandoEdicao) return;
    setTarefaEmEdicao(null);
    setErroEdicao(null);
    setErrosCampo({});
  }

  function toggleDia(dia: DiaSemana) {
    setDiasSelecionados((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
    setErrosCampo((prev) => {
      if (!prev.dias_semana) return prev;
      const proximo = { ...prev };
      delete proximo.dias_semana;
      return proximo;
    });
  }

  function validarFormularioEdicao(): Record<string, string> {
    const erros: Record<string, string> = {};
    const tituloLimpo = titulo.trim();

    if (tituloLimpo.length < 1 || tituloLimpo.length > 150) {
      erros.titulo = "O título deve ter entre 1 e 150 caracteres.";
    }

    if (!horario || !REGEX_HORARIO.test(horario)) {
      erros.horario_previsto = "Informe um horário válido no formato HH:MM.";
    }

    if (tipo !== "rotina_casa" && tipo !== "dever") {
      erros.tipo = "Selecione um tipo de tarefa válido.";
    }

    if (diasSelecionados.length === 0) {
      erros.dias_semana = "Selecione pelo menos um dia da semana.";
    }

    return erros;
  }

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (!tarefaEmEdicao) return;

    setErroEdicao(null);
    const errosValidacao = validarFormularioEdicao();
    setErrosCampo(errosValidacao);

    if (Object.keys(errosValidacao).length > 0) {
      return;
    }

    const tituloLimpo = titulo.trim();
    const descricaoNormalizada = descricao.trim() === "" ? null : descricao.trim();
    const descricaoOriginal = tarefaEmEdicao.descricao ?? null;

    // Envia somente os campos alterados (nunca id, estudante_id ou ativo)
    const payload: Partial<{
      titulo: string;
      descricao: string | null;
      horario_previsto: string;
      dias_semana: DiaSemana[];
      tipo: TipoTarefa;
    }> = {};

    if (tituloLimpo !== tarefaEmEdicao.titulo) {
      payload.titulo = tituloLimpo;
    }
    if (descricaoNormalizada !== descricaoOriginal) {
      payload.descricao = descricaoNormalizada;
    }
    if (horaCurta(horario) !== horaCurta(tarefaEmEdicao.horario_previsto)) {
      payload.horario_previsto = horario;
    }
    if (tipo !== tarefaEmEdicao.tipo) {
      payload.tipo = tipo;
    }
    if (!mesmosDias(diasSelecionados, tarefaEmEdicao.dias_semana)) {
      payload.dias_semana = diasSelecionados;
    }

    if (Object.keys(payload).length === 0) {
      setErroEdicao("Nenhuma alteração foi feita nos dados da tarefa.");
      return;
    }

    setSalvandoEdicao(true);
    try {
      const res = await fetch(
        `/api/tarefas/${encodeURIComponent(tarefaEmEdicao.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (res.status === 401) {
        redirecionarSessaoExpirada();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as RespostaErro;

      if (res.status === 403) {
        setErroEdicao(
          data.detail ?? "Você não tem permissão para editar esta tarefa."
        );
        return;
      }

      if (res.status === 404) {
        setTarefaEmEdicao(null);
        setMensagemErro("Tarefa não encontrada. A listagem foi atualizada.");
        await carregarTarefas(situacao);
        router.refresh();
        return;
      }

      if (res.status === 422) {
        if (data.campos) {
          setErrosCampo(data.campos);
        }
        setErroEdicao(
          data.detail ?? "Verifique os campos destacados e tente novamente."
        );
        return;
      }

      if (!res.ok) {
        setErroEdicao(data.detail ?? "Não foi possível salvar as alterações.");
        return;
      }

      setTarefaEmEdicao(null);
      setMensagemErro(null);
      setMensagemSucesso("Tarefa atualizada com sucesso.");
      await carregarTarefas(situacao);
      router.refresh();
    } catch {
      setErroEdicao("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function confirmarDesativacao() {
    if (!tarefaParaDesativar) return;

    const tarefaAlvo = tarefaParaDesativar;
    setDesativando(true);
    setProcessandoId(tarefaAlvo.id);
    setMensagemErro(null);
    setMensagemSucesso(null);

    try {
      const res = await fetch(
        `/api/tarefas/${encodeURIComponent(tarefaAlvo.id)}/desativar`,
        { method: "PATCH" }
      );

      if (res.status === 401) {
        redirecionarSessaoExpirada();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as RespostaErro;

      if (res.status === 403) {
        setTarefaParaDesativar(null);
        setMensagemErro(
          data.detail ?? "Você não tem permissão para desativar esta tarefa."
        );
        return;
      }

      if (res.status === 404) {
        setTarefaParaDesativar(null);
        setMensagemErro("Tarefa não encontrada. A listagem foi atualizada.");
        await carregarTarefas(situacao);
        router.refresh();
        return;
      }

      if (!res.ok) {
        setTarefaParaDesativar(null);
        setMensagemErro(data.detail ?? "Não foi possível desativar a tarefa.");
        return;
      }

      setTarefaParaDesativar(null);
      setMensagemSucesso(
        `Tarefa "${tarefaAlvo.titulo}" desativada. O histórico de execuções foi preservado.`
      );
      await carregarTarefas(situacao);
      router.refresh();
    } catch {
      setTarefaParaDesativar(null);
      setMensagemErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setDesativando(false);
      setProcessandoId(null);
    }
  }

  async function handleReativar(tarefa: Tarefa) {
    setProcessandoId(tarefa.id);
    setMensagemErro(null);
    setMensagemSucesso(null);

    try {
      const res = await fetch(
        `/api/tarefas/${encodeURIComponent(tarefa.id)}/reativar`,
        { method: "PATCH" }
      );

      if (res.status === 401) {
        redirecionarSessaoExpirada();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as RespostaErro;

      if (res.status === 403) {
        setMensagemErro(
          data.detail ?? "Você não tem permissão para reativar esta tarefa."
        );
        return;
      }

      if (res.status === 404) {
        setMensagemErro("Tarefa não encontrada. A listagem foi atualizada.");
        await carregarTarefas(situacao);
        router.refresh();
        return;
      }

      if (!res.ok) {
        setMensagemErro(data.detail ?? "Não foi possível reativar a tarefa.");
        return;
      }

      setMensagemSucesso(`Tarefa "${tarefa.titulo}" reativada com sucesso.`);
      await carregarTarefas(situacao);
      router.refresh();
    } catch {
      setMensagemErro("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setProcessandoId(null);
    }
  }

  return (
    <section className="mt-10 border-t border-slate-200 pt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-700">
            Tarefas cadastradas
          </h2>
          <p className="text-sm text-slate-500">
            Consulte e gerencie a programação semanal deste estudante.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filtrar tarefas por situação"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >
          {FILTROS.map((f) => {
            const ativo = situacao === f.valor;
            return (
              <button
                key={f.valor}
                type="button"
                aria-pressed={ativo}
                disabled={carregandoLista}
                onClick={() => alterarFiltro(f.valor)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  ativo
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-brand-soft hover:text-slate-800"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {mensagemSucesso && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3 text-sm text-slate-800"
        >
          <span>{mensagemSucesso}</span>
          <button
            type="button"
            onClick={() => setMensagemSucesso(null)}
            aria-label="Fechar aviso"
            className="min-h-0 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Fechar
          </button>
        </div>
      )}

      {mensagemErro && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {mensagemErro}
        </div>
      )}

      {carregandoLista ? (
        <p className="py-6 text-sm text-slate-500">Carregando tarefas...</p>
      ) : tarefas.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
          {situacao === "inativas"
            ? "Nenhuma tarefa desativada encontrada."
            : situacao === "ativas"
              ? "Nenhuma tarefa ativa cadastrada."
              : "Nenhuma tarefa cadastrada para este estudante."}
        </p>
      ) : (
        <ul className="space-y-3">
          {tarefas.map((tarefa) => {
            const ocupada = processandoId === tarefa.id;
            return (
              <li
                key={tarefa.id}
                className={`rounded-xl border p-4 transition ${
                  tarefa.ativo
                    ? "border-slate-200 bg-white"
                    : "border-dashed border-slate-300 bg-slate-100/70"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`font-semibold ${
                          tarefa.ativo ? "text-slate-700" : "text-slate-500"
                        }`}
                      >
                        {tarefa.titulo}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          tarefa.ativo
                            ? "bg-brand-soft text-slate-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {tarefa.ativo ? "Ativa" : "Inativa"}
                      </span>
                    </div>

                    {tarefa.descricao && (
                      <p className="text-sm text-slate-600">
                        {tarefa.descricao}
                      </p>
                    )}

                    <p className="text-sm text-slate-500">
                      {horaCurta(tarefa.horario_previsto)} ·{" "}
                      {tarefa.tipo === "rotina_casa"
                        ? "Rotina de casa"
                        : "Dever escolar"}{" "}
                      · {formatarDias(tarefa.dias_semana)}
                    </p>
                  </div>

                  {podeGerenciar && (
                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <button
                        type="button"
                        disabled={ocupada || processandoId !== null}
                        onClick={() => abrirEdicao(tarefa)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        {ocupada ? "Carregando..." : "Editar"}
                      </button>

                      {tarefa.ativo ? (
                        <button
                          type="button"
                          disabled={ocupada || processandoId !== null}
                          onClick={() => {
                            setMensagemErro(null);
                            setMensagemSucesso(null);
                            setTarefaParaDesativar(tarefa);
                          }}
                          className="rounded-lg border border-red-600/30 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          Desativar
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={ocupada || processandoId !== null}
                          onClick={() => handleReativar(tarefa)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {ocupada ? "Reativando..." : "Reativar"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Modal de edição */}
      {tarefaEmEdicao && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-editar"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-700/40 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="titulo-modal-editar"
                  className="text-xl font-bold text-slate-700"
                >
                  Editar tarefa
                </h3>
                <p className="text-sm text-slate-500">
                  Altere os campos desejados e salve para atualizar a rotina.
                </p>
              </div>
              <button
                type="button"
                onClick={fecharEdicao}
                disabled={salvandoEdicao}
                aria-label="Fechar janela de edição"
                className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarEdicao} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="editar-titulo"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Título *
                </label>
                <input
                  id="editar-titulo"
                  required
                  maxLength={150}
                  value={titulo}
                  onChange={(e) => {
                    setTitulo(e.target.value);
                    if (errosCampo.titulo) {
                      setErrosCampo((prev) => {
                        const next = { ...prev };
                        delete next.titulo;
                        return next;
                      });
                    }
                  }}
                  aria-invalid={Boolean(errosCampo.titulo)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                />
                {errosCampo.titulo && (
                  <p className="mt-1 text-xs text-red-700">
                    {errosCampo.titulo}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="editar-descricao"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Descrição
                </label>
                <textarea
                  id="editar-descricao"
                  value={descricao}
                  onChange={(e) => {
                    setDescricao(e.target.value);
                    if (errosCampo.descricao) {
                      setErrosCampo((prev) => {
                        const next = { ...prev };
                        delete next.descricao;
                        return next;
                      });
                    }
                  }}
                  rows={3}
                  placeholder="Orientações adicionais (opcional)"
                  aria-invalid={Boolean(errosCampo.descricao)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                />
                {errosCampo.descricao && (
                  <p className="mt-1 text-xs text-red-700">
                    {errosCampo.descricao}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="editar-horario"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Horário previsto *
                  </label>
                  <input
                    id="editar-horario"
                    type="time"
                    required
                    value={horario}
                    onChange={(e) => {
                      setHorario(e.target.value);
                      if (errosCampo.horario_previsto) {
                        setErrosCampo((prev) => {
                          const next = { ...prev };
                          delete next.horario_previsto;
                          return next;
                        });
                      }
                    }}
                    aria-invalid={Boolean(errosCampo.horario_previsto)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                  />
                  {errosCampo.horario_previsto && (
                    <p className="mt-1 text-xs text-red-700">
                      {errosCampo.horario_previsto}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="editar-tipo"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Tipo *
                  </label>
                  <select
                    id="editar-tipo"
                    value={tipo}
                    onChange={(e) => {
                      setTipo(e.target.value as TipoTarefa);
                      if (errosCampo.tipo) {
                        setErrosCampo((prev) => {
                          const next = { ...prev };
                          delete next.tipo;
                          return next;
                        });
                      }
                    }}
                    aria-invalid={Boolean(errosCampo.tipo)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                  >
                    <option value="rotina_casa">Rotina de casa</option>
                    <option value="dever">Dever escolar</option>
                  </select>
                  {errosCampo.tipo && (
                    <p className="mt-1 text-xs text-red-700">
                      {errosCampo.tipo}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Dias da semana *
                </span>
                <div className="flex flex-wrap gap-2">
                  {DIAS.map((dia) => {
                    const selecionado = diasSelecionados.includes(dia.valor);
                    return (
                      <button
                        type="button"
                        key={dia.valor}
                        aria-pressed={selecionado}
                        onClick={() => toggleDia(dia.valor)}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                          selecionado
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                        }`}
                      >
                        {dia.label}
                      </button>
                    );
                  })}
                </div>
                {errosCampo.dias_semana && (
                  <p className="mt-1 text-xs text-red-700">
                    {errosCampo.dias_semana}
                  </p>
                )}
              </div>

              {erroEdicao && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {erroEdicao}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={fecharEdicao}
                  disabled={salvandoEdicao}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoEdicao}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {salvandoEdicao ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmação de desativação */}
      {tarefaParaDesativar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-desativar"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-700/40 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3
              id="titulo-modal-desativar"
              className="mb-2 text-lg font-bold text-slate-700"
            >
              Desativar tarefa
            </h3>

            <p className="mb-3 text-sm text-slate-600">
              Tem certeza que deseja desativar{" "}
              <strong className="font-semibold text-slate-700">
                {tarefaParaDesativar.titulo}
              </strong>
              ?
            </p>

            <div className="mb-5 space-y-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <p>
                • Esta tarefa deixará de aparecer na rotina atual do aluno e da
                família.
              </p>
              <p>
                • O histórico de execuções já registradas será preservado e você
                poderá reativá-la quando precisar.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setTarefaParaDesativar(null)}
                disabled={desativando}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarDesativacao}
                disabled={desativando}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {desativando ? "Desativando..." : "Confirmar desativação"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
