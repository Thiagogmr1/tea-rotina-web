import Link from "next/link";
import {
  getEstudantesVinculados,
  getTarefas,
  getTarefasDoDia,
  getCodigoVinculo,
  ApiError,
  type CodigoVinculo,
  type StatusExecucao,
  type Tarefa,
  type TarefaDoDia,
} from "@/lib/api";
import {
  getPapelAtual,
  PAPEL_LABEL,
  podeGerenciarTarefas,
} from "@/lib/papel";
import { redirecionarSeSessaoExpirada } from "@/lib/sessao";
import { GerenciarTarefas } from "@/components/gerenciar-tarefas";
import { CodigoVinculoCard } from "@/components/codigo-vinculo";

const STATUS_STYLE: Record<StatusExecucao, string> = {
  pendente: "bg-slate-100 text-slate-600",
  concluida: "bg-green-100 text-green-700",
  nao_realizada: "bg-red-100 text-red-700",
};

const STATUS_LABEL: Record<StatusExecucao, string> = {
  pendente: "Pendente",
  concluida: "Concluída",
  nao_realizada: "Não realizada",
};

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

// Soma (ou subtrai) dias de uma data YYYY-MM-DD.
// Usa meio-dia em UTC para o fuso horário nunca mudar o dia.
function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function formatarData(data: string): string {
  return new Date(`${data}T12:00:00Z`).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Converte o timestamp de conclusão para "HH:MM" no fuso de São Paulo.
// Se o texto vier sem fuso (sem Z ou +00:00), assume UTC.
function formatarHoraConclusao(iso: string): string {
  const temFuso = /(Z|[+-]\d{2}:\d{2})$/.test(iso);
  const data = new Date(temFuso ? iso : `${iso}Z`);
  return data.toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "às 16:10 · TG (Responsável)" (cada parte só aparece se existir)
function textoConclusao(tarefa: TarefaDoDia): string {
  const partes: string[] = [];
  if (tarefa.concluido_em) {
    partes.push(`às ${formatarHoraConclusao(tarefa.concluido_em)}`);
  }
  if (tarefa.concluido_por_nome) {
    const papel = tarefa.concluido_por_papel
      ? ` (${PAPEL_LABEL[tarefa.concluido_por_papel]})`
      : "";
    partes.push(`${tarefa.concluido_por_nome}${papel}`);
  }
  return partes.join(" · ");
}

export default async function EstudantePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ data?: string }>;
}) {
  const { id } = await params;
  const { data: dataParam } = await searchParams;

  // Data de hoje no fuso de São Paulo, no formato YYYY-MM-DD
  const hoje = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  // Se a data da URL for inválida, cai em hoje
  const dataSelecionada =
    dataParam && FORMATO_DATA.test(dataParam) ? dataParam : hoje;
  const ehHoje = dataSelecionada === hoje;
  const base = `/dashboard/estudantes/${id}`;

  let nomeEstudante = "Estudante";
  let estudanteVinculado = false;
  let erro: string | null = null;
  let erroTarefasCadastradas: string | null = null;
  let erroCodigo: string | null = null;
  let tarefas: TarefaDoDia[] = [];
  let tarefasCadastradas: Tarefa[] = [];
  let codigoAtivo: CodigoVinculo | null = null;

  const papel = await getPapelAtual();

  try {
    // não existe GET /estudantes/{id} isolado, então pegamos o nome
    // a partir da lista de vinculados
    const estudantes = await getEstudantesVinculados();
    const encontrado = estudantes.find((e) => e.id === id);
    estudanteVinculado = Boolean(encontrado);
    nomeEstudante = encontrado?.nome ?? "Estudante";

    tarefas = await getTarefasDoDia(id, dataSelecionada);
  } catch (e) {
    redirecionarSeSessaoExpirada(e);
    erro = e instanceof ApiError ? e.message : "Não foi possível carregar as tarefas.";
  }

  try {
    tarefasCadastradas = await getTarefas(id, "todas");
  } catch (e) {
    redirecionarSeSessaoExpirada(e);
    erroTarefasCadastradas =
      e instanceof ApiError
        ? e.message
        : "Não foi possível carregar as tarefas cadastradas.";
  }

  const podeGerenciar = podeGerenciarTarefas(papel) && estudanteVinculado;

  // Código de vínculo: professor ou gestor com vínculo ativo com o estudante
  const podeVerCodigo =
    estudanteVinculado &&
    (papel === "professor_sala" ||
      papel === "professor_aee" ||
      papel === "gestor");

  if (podeVerCodigo) {
    try {
      codigoAtivo = await getCodigoVinculo(id);
    } catch (e) {
      redirecionarSeSessaoExpirada(e);
      erroCodigo =
        e instanceof ApiError
          ? e.message
          : "Não foi possível carregar o código de vínculo.";
    }
  }

  const totalConcluidas = tarefas.filter((t) => t.status === "concluida").length;

  return (
    <div>
      <Link href="/dashboard" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Voltar
      </Link>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-700">{nomeEstudante}</h1>
          <p className="text-sm text-slate-500">
            {ehHoje ? "Tarefas de hoje" : "Tarefas do dia"} ·{" "}
            <span className="capitalize">{formatarData(dataSelecionada)}</span>
          </p>
        </div>
        {podeGerenciar && (
          <Link
            href={`${base}/nova-tarefa`}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Nova tarefa
          </Link>
        )}
      </div>

      {/* Navegação entre dias */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link
          href={`${base}?data=${somarDias(dataSelecionada, -1)}`}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-white"
        >
          ← Dia anterior
        </Link>
        <Link
          href={`${base}?data=${somarDias(dataSelecionada, 1)}`}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-white"
        >
          Próximo dia →
        </Link>
        {!ehHoje && (
          <Link
            href={base}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Hoje
          </Link>
        )}

        {/* Escolher uma data específica (formulário GET, sem JavaScript) */}
        <form method="get" className="ml-auto flex items-center gap-2">
          <input
            type="date"
            name="data"
            defaultValue={dataSelecionada}
            required
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-500"
          />
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-white"
          >
            Ir
          </button>
        </form>
      </div>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}

      {/* Resumo do dia */}
      {tarefas.length > 0 && (
        <p className="mb-3 text-sm text-slate-600">
          {totalConcluidas} de {tarefas.length}{" "}
          {tarefas.length === 1 ? "tarefa concluída" : "tarefas concluídas"}
        </p>
      )}

      {tarefas.length === 0 && !erro && (
        <p className="text-sm text-slate-500">
          Nenhuma tarefa programada para este dia.
        </p>
      )}

      <ul className="space-y-2">
        {tarefas.map((tarefa) => (
          <li
            key={tarefa.tarefa_id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <p className="font-medium text-slate-900">{tarefa.titulo}</p>
              <p className="text-sm text-slate-500">
                {tarefa.horario_previsto.slice(0, 5)} ·{" "}
                {tarefa.tipo === "rotina_casa" ? "Rotina de casa" : "Dever"}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[tarefa.status]}`}
              >
                {STATUS_LABEL[tarefa.status]}
              </span>
              {tarefa.status === "concluida" && textoConclusao(tarefa) && (
                <p className="mt-1 text-xs text-slate-500">
                  {textoConclusao(tarefa)}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <GerenciarTarefas
        estudanteId={id}
        tarefasIniciais={tarefasCadastradas}
        podeGerenciar={podeGerenciar}
        erroInicial={erroTarefasCadastradas}
      />

      {podeVerCodigo && (
        <CodigoVinculoCard
          estudanteId={id}
          codigoInicial={codigoAtivo}
          erroInicial={erroCodigo}
        />
      )}
    </div>
  );
}