import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";

/**
 * Chamar dentro do catch das páginas (Server Components).
 * Se o backend respondeu 401, limpa a sessão e manda para o login.
 * Para qualquer outro erro, não faz nada e o fluxo segue normal.
 */
export function redirecionarSeSessaoExpirada(e: unknown) {
  if (e instanceof ApiError && e.status === 401) {
    redirect("/api/auth/sessao-expirada");
  }
}