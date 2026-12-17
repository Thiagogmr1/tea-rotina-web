# TEA Rotina — Painel Web

Painel administrativo web do **TEA Rotina**, plataforma de apoio à rotina escolar e familiar de estudantes com Transtorno do Espectro Autista (TEA), do 1º ao 9º ano.

O ecossistema TEA Rotina é composto por três repositórios independentes:

- **Painel Web (`tea-rotina-web`)**: utilizado por professores e gestores escolares (este repositório).
- **Backend (`tea-rotina-backend`)**: API REST em Python, FastAPI e PostgreSQL.
- **Aplicativo (`tea_rotina_app`)**: aplicativo Flutter utilizado por responsáveis e estudantes para acompanhar a rotina e marcar tarefas como concluídas.

---

## Funcionalidades

### Autenticação e controle de acesso
- Login com telefone e senha e encerramento de sessão.
- Proteção das rotas `/dashboard/**` via `proxy.ts`.
- Exibição condicional de recursos conforme o papel do usuário (`professor_sala`, `professor_aee` e `gestor`), com autorização definitiva garantida pelo backend.

### Estudantes e acompanhamento diário
- Listagem de estudantes vinculados ao profissional logado.
- Cadastro de novos estudantes com geração de código de vínculo para a família.
- Acompanhamento das **tarefas do dia** por data (navegação entre dias e seletor de data), exibindo status (`Pendente`, `Concluída`, `Não realizada`), horário e responsável pela conclusão.

### Gerenciamento de tarefas (professores de sala e AEE)
- Criação de tarefas (`rotina_casa` ou `dever`) com título, descrição opcional, horário previsto e dias da semana.
- Listagem de tarefas cadastradas com filtro por situação (`Todas`, `Ativas` e `Inativas`).
- Edição de tarefas com validação de campos e envio apenas dos campos alterados.
- Desativação de tarefas com confirmação explícita (preservando o histórico de execuções; sem exclusão definitiva).
- Reativação de tarefas desativadas, retornando-as à rotina ativa do estudante.

### Gestão da equipe (exclusivo para gestores)
- Listagem e cadastro de membros da equipe (`professor_sala`, `professor_aee` e `gestor`).
- Vinculação e desvinculação de professores a estudantes.

---

## Tecnologias

- [Next.js 16](https://nextjs.org/) (App Router + Turbopack)
- [React 19](https://react.dev/)
- [TypeScript 5](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [ESLint 9](https://eslint.org/) (`eslint-config-next`)

---

## Arquitetura e Segurança

O projeto adota o padrão **BFF (Backend for Frontend)** com Next.js App Router:

- **Comunicação exclusiva pelo servidor**: o navegador nunca chama o backend FastAPI diretamente. Leitura inicial de páginas é feita em Server Components (`lib/api.ts`) e ações interativas passam pelos Route Handlers em `app/api/**`.
- **JWT em cookie `httpOnly`**: o token de autenticação é armazenado no cookie `tea_rotina_token` (não acessível via JavaScript no navegador) e anexado automaticamente no cabeçalho `Authorization: Bearer ...` pelo servidor Next.js.
- **Sessão expirada (`401`)**: requisições autenticadas que recebem `401` redirecionam para `/api/auth/sessao-expirada`, que remove o cookie e encaminha o usuário para `/login`.
- **Acessibilidade e conforto visual**: paleta suave em verde-azulado e neutros claros (`app/globals.css`), foco visível para navegação por teclado, áreas de toque confortáveis e suporte a `prefers-reduced-motion`.

---

## Estrutura do Projeto

```text
tea-rotina-web/
├── app/
│   ├── api/                        # Route Handlers (proxy autenticado para o FastAPI)
│   │   ├── auth/                   # login, logout e sessao-expirada
│   │   ├── equipe/                 # cadastro de equipe e vínculos com estudantes
│   │   ├── estudantes/             # cadastro de estudantes
│   │   └── tarefas/                # listagem, criação, detalhe, edição, desativação e reativação
│   ├── dashboard/                  # Área autenticada
│   │   ├── equipe/                 # Gestão de equipe e vínculos (somente gestor)
│   │   └── estudantes/             # Cadastro, rotina diária e gerenciamento de tarefas
│   ├── login/                      # Tela de autenticação
│   ├── globals.css                 # Tokens de cor, tipografia e acessibilidade
│   └── layout.tsx                  # Layout raiz (pt-BR, fontes Geist)
├── components/
│   ├── gerenciar-tarefas.tsx       # Listagem com filtros, edição, desativação e reativação
│   ├── logout-button.tsx           # Botão de saída
│   └── vinculos-equipe.tsx         # Gestão de vínculos professor ↔ estudante
├── lib/
│   ├── api.ts                      # Cliente HTTP server-side e tipagens da API
│   ├── api-erros.ts                # Tratamento padronizado de erros nos Route Handlers
│   ├── jwt.ts                      # Decodificação do payload do JWT (apenas leitura de UI)
│   ├── papel.ts                    # Rótulos e verificações de papel do usuário
│   └── sessao.ts                   # Redirecionamento de sessão expirada em Server Components
└── proxy.ts                        # Proteção das rotas /dashboard e /login
```

---

## Como Executar Localmente

### Pré-requisitos
- Node.js 20+
- npm
- Backend `tea-rotina-backend` em execução

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
BACKEND_URL=http://localhost:8000
```

> Caso `BACKEND_URL` não seja definida, o valor padrão utilizado é `http://localhost:8000`.

### 3. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

---

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento do Next.js |
| `npm run build` | Gera o build de produção |
| `npm run start` | Executa o build de produção |
| `npm run lint` | Executa o ESLint em todo o projeto |
| `npx tsc --noEmit` | Executa a verificação de tipos TypeScript sem gerar arquivos |

---

## Route Handlers Internos (`app/api`)

| Método | Rota Next.js | Endpoint no Backend |
| --- | --- | --- |
| `POST` | `/api/auth/login` | `POST /auth/login` |
| `POST` | `/api/auth/logout` | Remove cookie `httpOnly` |
| `GET` | `/api/auth/sessao-expirada` | Remove cookie e redireciona para `/login` |
| `POST` | `/api/estudantes` | `POST /estudantes` |
| `GET` | `/api/tarefas?estudante_id=...&situacao=...` | `GET /tarefas?estudante_id=...&situacao=...` |
| `POST` | `/api/tarefas` | `POST /tarefas` |
| `GET` | `/api/tarefas/[id]` | `GET /tarefas/{id}` |
| `PATCH` | `/api/tarefas/[id]` | `PATCH /tarefas/{id}` |
| `PATCH` | `/api/tarefas/[id]/desativar` | `PATCH /tarefas/{id}/desativar` |
| `PATCH` | `/api/tarefas/[id]/reativar` | `PATCH /tarefas/{id}/reativar` |
| `POST` | `/api/equipe` | `POST /usuarios/equipe` |
| `POST` | `/api/equipe/[id]/vinculos` | `POST /vinculos/equipe` |
| `DELETE` | `/api/equipe/[id]/vinculos/[estudanteId]` | `DELETE /vinculos/equipe/{id}/{estudanteId}` |
