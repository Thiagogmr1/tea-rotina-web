import Link from "next/link";
import {
  getEstudantesVinculados,
  getTarefasDoDia,
  ApiError,
  type StatusExecucao,
  type TarefaDoDia,
} from "@/lib/api";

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

export default async function EstudantePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Data de hoje no fuso de São Paulo, no formato YYYY-MM-DD
  const hoje = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  let nomeEstudante = "Estudante";
  let erro: string | null = null;
  let tarefas: TarefaDoDia[] = [];

  try {
    // não existe GET /estudantes/{id} isolado, então pegamos o nome
    // a partir da lista de vinculados
    const estudantes = await getEstudantesVinculados();
    nomeEstudante = estudantes.find((e) => e.id === id)?.nome ?? "Estudante";

    tarefas = await getTarefasDoDia(id, hoje);
  } catch (e) {
    erro = e instanceof ApiError ? e.message : "Não foi possível carregar as tarefas.";
  }

  return (
    <div>
      <Link href="/dashboard" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Voltar
      </Link>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{nomeEstudante}</h1>
          <p className="text-sm text-slate-500">
            Tarefas de hoje ({new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })})
          </p>
        </div>
        <Link
          href={`/dashboard/estudantes/${id}/nova-tarefa`}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Nova tarefa
        </Link>
      </div>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>
      )}

      {tarefas.length === 0 && !erro && (
        <p className="text-sm text-slate-500">Nenhuma tarefa cadastrada para hoje.</p>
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
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[tarefa.status]}`}
            >
              {STATUS_LABEL[tarefa.status]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}