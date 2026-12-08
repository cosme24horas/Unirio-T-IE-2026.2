# Projeto AAIA — Tutor Experimental & Middleware MCAF

Plataforma experimental de aprendizagem com Inteligência Artificial Generativa desenvolvida no âmbito do **PPGI-UNIRIO** (Disciplina de Informática na Educação). O sistema implementa o **Middleware MCAF (Middleware de Fricção e Andaimamento Configurável)** sobre a API Gemini e coleta dados longitudinais em protocolo quadripartido (**Pré-teste → Sessão de Estudo → Pós-teste 0d + Escalas → Pós-teste Diferido 7d**).

## Arquitetura e Tecnologias

- **Frontend:** React 19, TypeScript, Vite e Tailwind CSS v4.
- **Backend (Middleware MCAF):** Express (`server.ts`) utilizando `@google/genai` (`gemini-4-hydrogen` com fallback automático para `gemini-3.1-flash-lite`) exclusivamente no servidor.
- **Persistência e Autenticação:** Firebase Authentication (Google Sign-In) e Cloud Firestore com regras declarativas em `firestore.rules` e modelo em `firebase-blueprint.json`.
- **Especificação Completa:** Consulte [`docs/AAIA-UNIRIO-SPEC-2026-V3.md`](docs/AAIA-UNIRIO-SPEC-2026-V3.md).

## Condições Experimentais e Protocolo

1. **Grupo Experimental (AAIA):** Interceptação de solicitações diretas (`RF-01`), exigência de tentativa prévia (`RF-02`), validação semântica em JSON (`RF-03`) com regra anti-frustração ($k=2$) e 4 níveis progressivos de andaime adaptativo (`RF-04`).
2. **Grupo Controle (IA Direta):** Resposta imediata e completa sem mediação socrática.
3. **Métricas Registradas:** Ganho Normalizado de Hake ($g$ na escala 0–10), Carga Cognitiva de Leppink et al. (Intrínseca, Extrânea e Germânica), Autoria e Dívida Cognitiva de Kosmyna et al., Latência de Reflexão ($\Delta t_{refl}$) e Volume Autônomo ($V_{aut}$).

## Execução Local

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Crie um arquivo `.env` a partir de `.env.example` e defina sua chave da API Gemini:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="sua-chave-gemini"
   ```
3. Inicie o servidor full-stack em desenvolvimento (porta `3000`):
   ```bash
   npm run dev
   ```

## Build e Deploy em Produção (Google Cloud Run)

O repositório já inclui `Dockerfile` e `.dockerignore` prontos para containerização:

```bash
npm run build
npm start
```

Para publicar diretamente no Google Cloud Run:

```bash
gcloud run deploy aaia-mcaf \
  --source . \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,GEMINI_API_KEY=sua-chave-gemini
```

> Após publicar em uma nova URL, adicione o domínio gerado em **Firebase Console → Authentication → Settings → Authorized domains**.
