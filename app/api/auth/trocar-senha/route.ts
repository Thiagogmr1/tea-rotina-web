import { NextRequest, NextResponse } from "next/server";
import { trocarSenha } from "@/lib/api";
import { checarSessao, respostaDeErro } from "@/lib/api-erros";

export async function POST(request: NextRequest) {
  const semSessao = await checarSessao();
  if (semSessao) return semSessao;

  const body = await request.json();

  if (!body.senha_atual || !body.nova_senha) {
    return NextResponse.json(
      { detail: "Informe a senha atual e a nova senha." },
      { status: 400 }
    );
  }

  if (String(body.nova_senha).length < 6) {
    return NextResponse.json(
      { detail: "A nova senha deve ter no mínimo 6 caracteres." },
      { status: 400 }
    );
  }

  try {
    await trocarSenha({
      senha_atual: body.senha_atual,
      nova_senha: body.nova_senha,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respostaDeErro(e, "Erro ao trocar a senha.");
  }
}