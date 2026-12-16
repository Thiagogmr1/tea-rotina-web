import { NextRequest, NextResponse } from "next/server";
import { desvincularMembro } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; estudanteId: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id, estudanteId } = await params;

  try {
    await desvincularMembro(id, estudanteId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respostaDeErro(e, "Erro ao remover vínculo.");
  }
}