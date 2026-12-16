import { NextResponse } from "next/server";
import { ApiError, getToken } from "@/lib/api";

const SESSAO_EXPIRADA = { detail: "Sua sessão expirou. Saia e entre novamente." };

/** Se não houver cookie de sessão, devolve a resposta 401. Senão, devolve null. */
export async function checarSessao(): Promise<NextResponse | null> {
  if (!(await getToken())) {
    return NextResponse.json(SESSAO_EXPIRADA, { status: 401 });
  }
  return null;
}

/** Converte um erro vindo do backend na resposta que os formulários entendem. */
export function respostaDeErro(e: unknown, mensagemPadrao: string) {
  if (e instanceof ApiError) {
    if (e.status === 401) {
      return NextResponse.json(SESSAO_EXPIRADA, { status: 401 });
    }
    return NextResponse.json(
      e.campos ? { detail: e.message, campos: e.campos } : { detail: e.message },
      { status: e.status }
    );
  }
  return NextResponse.json({ detail: mensagemPadrao }, { status: 500 });
}