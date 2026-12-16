import { NextRequest, NextResponse } from "next/server";
import { criarTarefa, getToken, ApiError } from "@/lib/api";

const SESSAO_EXPIRADA = { detail: "Sua sessão expirou. Saia e entre novamente." };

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