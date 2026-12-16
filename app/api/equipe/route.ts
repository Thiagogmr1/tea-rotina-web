import { NextRequest, NextResponse } from "next/server";
import { criarMembroEquipe, type Papel } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

const PAPEIS_EQUIPE: Papel[] = ["professor_sala", "professor_aee", "gestor"];

export async function POST(request: NextRequest) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const body = await request.json();

  if (
    !body.nome ||
    !body.telefone ||
    !body.senha ||
    !PAPEIS_EQUIPE.includes(body.papel)
  ) {
    return NextResponse.json(
      { detail: "Preencha nome, função, telefone e senha." },
      { status: 400 }
    );
  }

  if (String(body.senha).length < 6) {
    return NextResponse.json(
      { detail: "A senha deve ter no mínimo 6 caracteres." },
      { status: 400 }
    );
  }

  try {
    const membro = await criarMembroEquipe({
      nome: body.nome,
      papel: body.papel,
      telefone: body.telefone,
      senha: body.senha,
    });
    return NextResponse.json(membro);
  } catch (e) {
    return respostaDeErro(e, "Erro ao cadastrar membro da equipe.");
  }
}