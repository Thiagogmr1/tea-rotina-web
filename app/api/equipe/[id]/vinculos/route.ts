import { NextRequest, NextResponse } from "next/server";
import { vincularMembro } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id } = await params;
  const body = await request.json();

  if (!body.estudante_id) {
    return NextResponse.json(
      { detail: "Selecione um estudante." },
      { status: 400 }
    );
  }

  try {
    await vincularMembro(id, body.estudante_id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respostaDeErro(e, "Erro ao vincular estudante.");
  }
}