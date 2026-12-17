import { NextRequest, NextResponse } from "next/server";
import { gerarCodigoVinculo } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const { id } = await params;

  try {
    const codigo = await gerarCodigoVinculo(id);
    return NextResponse.json(codigo);
  } catch (e) {
    return respostaDeErro(e, "Erro ao gerar novo código.");
  }
}