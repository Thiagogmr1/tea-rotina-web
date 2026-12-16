import { NextRequest, NextResponse } from "next/server";
import {
  criarTarefa,
  getTarefas,
  getToken,
  ApiError,
  type SituacaoTarefa,
} from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

const SESSAO_EXPIRADA = { detail: "Sua sessão expirou. Saia e entre novamente." };
const SITUACOES_VALIDAS = new Set<SituacaoTarefa>(["ativas", "inativas", "todas"]);

export async function GET(request: NextRequest) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { searchParams } = new URL(request.url);
  const estudanteId = searchParams.get("estudante_id");
  const situacaoParam = searchParams.get("situacao") ?? "todas";

  if (!estudanteId) {
    return NextResponse.json(
      { detail: "Informe o estudante_id para listar as tarefas." },
      { status: 400 }
    );
  }

  if (!SITUACOES_VALIDAS.has(situacaoParam as SituacaoTarefa)) {
    return NextResponse.json(
      { detail: "Parâmetro situacao inválido. Use ativas, inativas ou todas." },
      { status: 400 }
    );
  }

  try {
    const tarefas = await getTarefas(estudanteId, situacaoParam as SituacaoTarefa);
    return NextResponse.json(tarefas);
  } catch (e) {
    return respostaDeErro(e, "Erro ao carregar tarefas.");
  }
}

export async function POST(request: NextRequest) {
  if (!(await getToken())) {
    return NextResponse.json(SESSAO_EXPIRADA, { status: 401 });
  }

  const body = await request.json();

  if (!body.estudante_id || !body.titulo || !body.horario_previsto || !body.dias_semana?.length) {
    return NextResponse.json(
      { detail: "Preencha estudante, título, horário e ao menos um dia da semana." },
      { status: 400 }
    );
  }

  try {
    const tarefa = await criarTarefa({
      estudante_id: body.estudante_id,
      titulo: body.titulo,
      descricao: body.descricao || undefined,
      horario_previsto: body.horario_previsto,
      tipo: body.tipo,
      dias_semana: body.dias_semana,
    });
    return NextResponse.json(tarefa);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 401) {
        return NextResponse.json(SESSAO_EXPIRADA, { status: 401 });
      }
      return NextResponse.json({ detail: e.message }, { status: e.status });
    }
    return NextResponse.json({ detail: "Erro ao criar tarefa." }, { status: 500 });
  }
}