import { NextRequest, NextResponse } from "next/server";
import { desativarTarefa } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id } = await params;

  try {
    const tarefa = await desativarTarefa(id);
    return NextResponse.json(tarefa);
  } catch (e) {
    return respostaDeErro(e, "Erro ao desativar tarefa.");
  }
}
