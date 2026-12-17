import { cookies } from "next/headers";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

export const AUTH_COOKIE_NAME = "tea_rotina_token";

export async function getToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

class ApiError extends Error {
  status: number;
  // Erros por campo (422), ex.: { titulo: "..." }
  campos?: Record<string, string>;
  constructor(message: string, status: number, campos?: Record<string, string>) {
    super(message);
    this.status = status;
    this.campos = campos;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();

  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = res.statusText;
    let campos: Record<string, string> | undefined;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (Array.isArray(body.detail)) {
        // Erros de validação do FastAPI (422) vêm como lista de objetos
        const msgs = body.detail
          .map((d: { msg?: string }) => d.msg)
          .filter(Boolean)
          .join("; ");
        detail = msgs || detail;
        const porCampo: Record<string, string> = {};
        for (const d of body.detail as { loc?: unknown[]; msg?: string }[]) {
          const campo = d.loc?.[d.loc.length - 1];
          if (typeof campo === "string" && d.msg && !porCampo[campo]) {
            porCampo[campo] = d.msg;
          }
        }
        if (Object.keys(porCampo).length > 0) campos = porCampo;
      }
    } catch {}
    throw new ApiError(detail, res.status, campos);
  }

  const text = await res.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

export type Papel =
  | "professor_sala"
  | "professor_aee"
  | "gestor"
  | "responsavel"
  | "aluno";

// Retorno de GET /estudantes/meus, GET /estudantes (gestor) e
// GET /vinculos/equipe/{id} (EstudanteVinculadoResponse)
export interface Estudante {
  id: string;
  nome: string;
  ano_escolar: string | null;
}

// Objeto "estudante" aninhado dentro da resposta de criação (EstudanteResponse)
export interface EstudanteDetalhe {
  id: string;
  nome: string;
  data_nascimento: string | null;
  ano_escolar: string | null;
  observacoes: string | null;
}

// Retorno de POST /estudantes (EstudanteCreateResponse)
export interface EstudanteCriado {
  estudante: EstudanteDetalhe;
  codigo_vinculo: string;
  expira_em: string;
}

// Retorno de GET e POST /estudantes/{id}/codigo-vinculo (CodigoVinculoResponse)
export interface CodigoVinculo {
  codigo: string;
  expira_em: string;
}

// Retorno de GET e POST /usuarios/equipe (UsuarioResponse)
export interface MembroEquipe {
  id: string;
  nome: string;
  papel: Papel;
  telefone: string | null;
}

export type DiaSemana =
  | "seg"
  | "ter"
  | "qua"
  | "qui"
  | "sex"
  | "sab"
  | "dom";

export type TipoTarefa = "rotina_casa" | "dever";

// Retorno de GET /tarefas, GET /tarefas/{id}, POST e PATCH /tarefas (TarefaResponse)
export interface Tarefa {
  id: string;
  estudante_id: string;
  titulo: string;
  descricao: string | null;
  horario_previsto: string;
  tipo: TipoTarefa;
  dias_semana: DiaSemana[];
  ativo: boolean;
}

export type StatusExecucao = "pendente" | "concluida" | "nao_realizada";

// Retorno de GET /estudantes/{id}/tarefas-do-dia (TarefaDoDiaResponse)
export interface TarefaDoDia {
  tarefa_id: string;
  titulo: string;
  descricao: string | null;
  horario_previsto: string; // "HH:MM:SS"
  tipo: TipoTarefa;
  status: StatusExecucao;
  execucao_id: string | null;
  concluido_em: string | null;
  concluido_por_nome: string | null;
  concluido_por_papel: Papel | null;
}

// ---------- Estudantes e tarefas ----------

export function getEstudantesVinculados() {
  return apiFetch<Estudante[]>("/estudantes/meus");
}

export function criarEstudante(payload: {
  nome: string;
  data_nascimento?: string;
  ano_escolar?: string;
  observacoes?: string;
}) {
  return apiFetch<EstudanteCriado>("/estudantes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ---------- Código de vínculo (professor/gestor vinculado ao estudante) ----------

// Código ainda válido (não usado e não expirado) ou null
export function getCodigoVinculo(estudanteId: string) {
  return apiFetch<CodigoVinculo | null>(
    `/estudantes/${encodeURIComponent(estudanteId)}/codigo-vinculo`
  );
}

// Gera um código novo (7 dias) e expira os anteriores ainda não usados
export function gerarCodigoVinculo(estudanteId: string) {
  return apiFetch<CodigoVinculo>(
    `/estudantes/${encodeURIComponent(estudanteId)}/codigo-vinculo`,
    { method: "POST" }
  );
}

export function getTarefasDoDia(estudanteId: string, data: string) {
  return apiFetch<TarefaDoDia[]>(
    `/estudantes/${estudanteId}/tarefas-do-dia?data=${data}`
  );
}

export function criarTarefa(payload: {
  estudante_id: string;
  titulo: string;
  descricao?: string;
  horario_previsto: string;
  tipo: TipoTarefa;
  dias_semana: DiaSemana[];
}) {
  return apiFetch<Tarefa>("/tarefas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type SituacaoTarefa = "ativas" | "inativas" | "todas";

export function getTarefas(estudanteId: string, situacao: SituacaoTarefa = "todas") {
  return apiFetch<Tarefa[]>(
    `/tarefas?estudante_id=${encodeURIComponent(estudanteId)}&situacao=${situacao}`
  );
}

export function getTarefa(id: string) {
  return apiFetch<Tarefa>(`/tarefas/${encodeURIComponent(id)}`);
}

export function editarTarefa(
  id: string,
  payload: Partial<{
    titulo: string;
    descricao: string | null;
    horario_previsto: string;
    dias_semana: DiaSemana[];
    tipo: TipoTarefa;
  }>
) {
  return apiFetch<Tarefa>(`/tarefas/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function desativarTarefa(id: string) {
  return apiFetch<Tarefa>(`/tarefas/${encodeURIComponent(id)}/desativar`, {
    method: "PATCH",
  });
}

export function reativarTarefa(id: string) {
  return apiFetch<Tarefa>(`/tarefas/${encodeURIComponent(id)}/reativar`, {
    method: "PATCH",
  });
}

// ---------- Senha ----------

// O próprio usuário logado troca a senha (informa a atual). Resposta 204.
export function trocarSenha(payload: {
  senha_atual: string;
  nova_senha: string;
}) {
  return apiFetch<void>("/auth/trocar-senha", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Gestor define nova senha para professor/gestor. Resposta 204.
export function redefinirSenhaMembro(usuarioId: string, novaSenha: string) {
  return apiFetch<void>(
    `/usuarios/equipe/${encodeURIComponent(usuarioId)}/redefinir-senha`,
    {
      method: "POST",
      body: JSON.stringify({ nova_senha: novaSenha }),
    }
  );
}

// ---------- Equipe (só gestor) ----------

export function getEquipe() {
  return apiFetch<MembroEquipe[]>("/usuarios/equipe");
}

export function criarMembroEquipe(payload: {
  nome: string;
  papel: Papel;
  telefone: string;
  senha: string;
}) {
  return apiFetch<MembroEquipe>("/usuarios/equipe", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getTodosEstudantes() {
  return apiFetch<Estudante[]>("/estudantes");
}

export function getEstudantesDoMembro(usuarioId: string) {
  return apiFetch<Estudante[]>(`/vinculos/equipe/${usuarioId}`);
}

export function vincularMembro(usuarioId: string, estudanteId: string) {
  return apiFetch<unknown>("/vinculos/equipe", {
    method: "POST",
    body: JSON.stringify({ usuario_id: usuarioId, estudante_id: estudanteId }),
  });
}

export function desvincularMembro(usuarioId: string, estudanteId: string) {
  return apiFetch<void>(`/vinculos/equipe/${usuarioId}/${estudanteId}`, {
    method: "DELETE",
  });
}

export { ApiError };