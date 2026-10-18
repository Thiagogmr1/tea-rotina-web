import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/api";
import { decodeJwtPayload } from "@/lib/jwt";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

const PAPEIS_PERMITIDOS_NO_PAINEL = ["professor_sala", "professor_aee", "gestor"];

export async function POST(request: NextRequest) {
  const { telefone, senha } = await request.json();

  if (!telefone || !senha) {
    return NextResponse.json(
      { detail: "Telefone e senha são obrigatórios." },
      { status: 400 }
    );
  }

  const backendRes = await fetch(`${BACKEND_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ telefone, senha }),
  });

  if (!backendRes.ok) {
    const body = await backendRes.json().catch(() => ({}));
    return NextResponse.json(
      { detail: body.detail ?? "Telefone ou senha inválidos." },
      { status: backendRes.status }
    );
  }

  const { access_token } = await backendRes.json();

  const payload = decodeJwtPayload(access_token);
  if (!payload?.papel || !PAPEIS_PERMITIDOS_NO_PAINEL.includes(payload.papel)) {
    return NextResponse.json(
      { detail: "Este painel é exclusivo para professores e gestores. Famílias devem usar o app." },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ ok: true, papel: payload.papel });

  response.cookies.set(AUTH_COOKIE_NAME, access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: payload.exp
      ? Math.max(payload.exp - Math.floor(Date.now() / 1000), 0)
      : 60 * 60 * 8,
  });

  return response;
}