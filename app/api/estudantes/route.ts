import { NextRequest, NextResponse } from "next/server";
import { criarEstudante, ApiError } from "@/lib/api";

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body.nome || typeof body.nome !== "string") {
    return NextResponse.json(
      { detail: "Nome do estudante é obrigatório." },
      { status: 400 }
    );
  }

  try {
    const estudante = await criarEstudante({
      nome: body.nome,
      data_nascimento: body.data_nascimento || undefined,
      ano_escolar: body.ano_escolar || undefined,
      observacoes: body.observacoes || undefined,
    });
    return NextResponse.json(estudante);
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json({ detail: e.message }, { status: e.status });
    }
    return NextResponse.json(
      { detail: "Erro ao criar estudante." },
      { status: 500 }
    );
  }
}