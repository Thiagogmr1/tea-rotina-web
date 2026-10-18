import { NextRequest, NextResponse } from "next/server";
import { criarTarefa, ApiError } from "@/lib/api";

export async function POST(request: NextRequest) {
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
      return NextResponse.json({ detail: e.message }, { status: e.status });
    }
    return NextResponse.json({ detail: "Erro ao criar tarefa." }, { status: 500 });
  }
}