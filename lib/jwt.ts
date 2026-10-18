export interface TeaRotinaJwtPayload {
  sub: string;
  papel?: "professor_sala" | "professor_aee" | "gestor" | "responsavel" | "aluno";
  exp: number;
  [key: string]: unknown;
}

export function decodeJwtPayload(token: string): TeaRotinaJwtPayload | null {
  try {
    const [, payloadB64] = token.split(".");
    if (!payloadB64) return null;
    const json = Buffer.from(payloadB64, "base64").toString("utf-8");
    return JSON.parse(json) as TeaRotinaJwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(payload: TeaRotinaJwtPayload): boolean {
  return Date.now() >= payload.exp * 1000;
}