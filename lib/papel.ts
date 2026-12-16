import { redirect } from "next/navigation";
import { getToken, type Papel } from "@/lib/api";
import { decodeJwtPayload } from "@/lib/jwt";

export const PAPEL_LABEL: Record<Papel, string> = {
  professor_sala: "Professor(a) de sala",
  professor_aee: "Professor(a) AEE",
  gestor: "Gestor(a)",
  responsavel: "Responsável",
  aluno: "Aluno",
};

/** Papel do usuário logado, lido do JWT (só para decidir o que mostrar na tela;
 *  quem autoriza de verdade é sempre o backend). */
export async function getPapelAtual(): Promise<Papel | null> {
  const token = await getToken();
  if (!token) return null;
  return decodeJwtPayload(token)?.papel ?? null;
}

/** Quem não é gestor volta para o dashboard. */
export async function exigirGestor() {
  if ((await getPapelAtual()) !== "gestor") {
    redirect("/dashboard");
  }
}

/** Apenas professores (sala ou AEE) podem gerenciar tarefas de estudantes vinculados. */
export function podeGerenciarTarefas(papel: Papel | null): boolean {
  return papel === "professor_sala" || papel === "professor_aee";
}