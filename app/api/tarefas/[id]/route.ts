import { NextRequest, NextResponse } from "next/server";
import { editarTarefa, getTarefa } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id } = await params;

  try {
    const tarefa = await getTarefa(id);
    return NextResponse.json(tarefa);
  } catch (e) {
    return respostaDeErro(e, "Erro ao carregar tarefa.");
  }
}

const CAMPOS_EDITAVEIS = [
  "titulo",
  "descricao",
  "horario_previsto",
  "dias_semana",
  "tipo",
] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Requisição inválida." }, { status: 400 });
  }

  // Repassa só os campos editáveis (nunca id, estudante_id ou ativo)
  const payload: Record<string, unknown> = {};
  for (const campo of CAMPOS_EDITAVEIS) {
    if (campo in body) payload[campo] = body[campo];
  }

  if (Object.keys(payload).length === 0) {
    return NextResponse.json(
      { detail: "Informe ao menos um campo para alterar." },
      { status: 400 }
    );
  }

  try {
    const tarefa = await editarTarefa(id, payload);
    return NextResponse.json(tarefa);
  } catch (e) {
    return respostaDeErro(e, "Erro ao editar tarefa.");
  }
}
