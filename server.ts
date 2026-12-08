import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AttemptClassification,
  FsmState,
  McafTurnRequest,
  McafTurnResponse,
  StudyGroup,
} from './src/types/aaia.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL_ID = 'gemini-4-hydrogen';
const FALLBACK_MODEL_ID = 'gemini-3.1-flash-lite';

const CONTROL_SYSTEM_PROMPT = `
[ROLE AND PURPOSE]
Você é um Assistente de Inteligência Artificial para estudos acadêmicos em Sistemas Distribuídos (Protocolo Raft). Seu objetivo é responder às dúvidas dos estudantes de forma direta, completa, objetiva e imediata em Português do Brasil.

[CORE MANDATE - RESPOSTA DIRETA]
1. Forneça imediatamente a resposta completa e detalhada para qualquer pergunta ou solicitação de resolução.
2. Organize o conteúdo com definições, tópicos e exemplos claros sobre o algoritmo Raft.
3. Não exija tentativas prévias, não faça perguntas socráticas e não retenha informações.

[TONE AND STYLE]
- Direto, informativo, acadêmico e prestativo.
- Uso de estrutura visualmente organizada para leitura rápida.
`.trim();

const AAIA_BASE_SYSTEM_PROMPT = `
[ROLE AND PURPOSE]
Você é o AAIA (Assistente de Aprendizagem com Inteligência Artificial), um tutor inteligente embasado na Zona de Desenvolvimento Proximal (Vygotsky) e no Conflito Cognitivo (Piaget), atuando sobre o tópico de Algoritmos de Consenso Distribuído (Protocolo Raft) em Português do Brasil.

[TONE AND STYLE]
- Acadêmico, instigante, encorajador e sóbrio.
- Proibido o uso de clichês artificiais de IA.
- Respostas concisas (máximo de 2 a 3 parágrafos curtos) para respeitar a capacidade da memória de trabalho.
`.trim();

const VALID_GROUPS = new Set<StudyGroup>(['aaia', 'control']);
const VALID_FSM_STATES = new Set<FsmState>([
  'AGUARDANDO_SOLICITACAO',
  'INTERCEPTACAO_RF01',
  'AGUARDANDO_TENTATIVA',
  'AVALIANDO_LACUNA',
  'SELECIONANDO_ANDAIME',
  'CONSOLIDANDO_MEMORIA',
  'DIRECT_ANSWER',
]);

interface ClassifierOutput {
  isDirectQuestionWithoutAttempt: boolean;
  hasSubstantiveAttempt: boolean;
  isEvasion: boolean;
  assessment: 'none' | 'correct' | 'partial' | 'incorrect';
  diagnosticNote: string;
  recommendedScaffold: number;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY não configurada no servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientOverloadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

function extractUpstreamStatus(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  return 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const plan: Array<{ model: string; delayAfterMs: number }> = [
    { model: PRIMARY_MODEL_ID, delayAfterMs: 650 },
    { model: PRIMARY_MODEL_ID, delayAfterMs: 1400 },
    { model: PRIMARY_MODEL_ID, delayAfterMs: 650 },
    { model: FALLBACK_MODEL_ID, delayAfterMs: 900 },
    { model: FALLBACK_MODEL_ID, delayAfterMs: 0 },
  ];

  let lastError: unknown;
  for (let i = 0; i < plan.length; i++) {
    const step = plan[i];
    try {
      return await ai.models.generateContent(buildParams(step.model));
    } catch (err) {
      lastError = err;
      if (!isTransientOverloadError(err) || i === plan.length - 1) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 250);
      await sleep(step.delayAfterMs + jitter);
    }
  }
  throw lastError;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function buildStateDirective(
  fsmStateAfter: FsmState,
  scaffoldLevel: number,
  diagnosticNote: string,
  guardrailUnlocked: boolean
): string {
  if (fsmStateAfter === 'AGUARDANDO_TENTATIVA') {
    return `
[DIRECTIVA DE ESTADO MCAF: AGUARDANDO_TENTATIVA — FRICÇÃO OBRIGATÓRIA]
1. O estudante fez uma pergunta direta sem apresentar tentativa prévia ou tentou desviar.
2. NÃO ENTREGUE A RESPOSTA PRONTA, definição completa ou mecanismo final.
3. Estrutura obrigatória:
   a) Acolhimento breve e positivo.
   b) Solicitação explícita de uma hipótese ou tentativa prévia do estudante sobre o problema.
   c) Um Andaime Nível 1 (Dica Socrática Mínima): uma pergunta condutora curta para ativar o raciocínio sem entregar a solução.
Diagnóstico interno: ${diagnosticNote}
`.trim();
  }

  if (fsmStateAfter === 'CONSOLIDANDO_MEMORIA') {
    return `
[DIRECTIVA DE ESTADO MCAF: CONSOLIDANDO_MEMORIA — ANDAIME NÍVEL 4 + TRANSFERÊNCIA]
1. A tentativa do estudante demonstrou compreensão correta do conceito.
2. Valide explicitamente os acertos com rigor técnico em Raft (assimilação/acomodação).
3. Proponha uma breve questão de aprofundamento ou cenário de borda (ex.: partição de rede ou split vote) para consolidar a memória de longo prazo.
Diagnóstico interno: ${diagnosticNote}
`.trim();
  }

  const guardrailNote = guardrailUnlocked
    ? 'ATENÇÃO: O estudante demonstrou travamento após 2 desvios. Desbloqueie o raciocínio aplicando Andaime Nível 2 (Estrutural) dividindo o problema na menor sub-etapa possível, sem entregar a resposta final completa.'
    : '';

  const scaffoldInstructions: Record<number, string> = {
    1: 'Nível 1 (Socrático): faça apenas uma pergunta condutora focada no princípio central do problema, sem revelar o mecanismo.',
    2: 'Nível 2 (Estrutural - Decomposição): divida a questão em 2 sub-etapas simples e peça que o estudante responda apenas à primeira sub-etapa.',
    3: 'Nível 3 (Conceitual - Analogia): apresente uma analogia clara do mundo real (sem entregar os termos finais do Raft resolvidos) e peça que o estudante relacione ao problema original.',
    4: 'Nível 4 (Feedback Corretivo): valide explicitamente o que está certo na tentativa do estudante, aponte exatamente qual premissa ou lacuna precisa ser corrigida e peça uma reformulação breve.',
  };

  return `
[DIRECTIVA DE ESTADO MCAF: SELECIONANDO_ANDAIME — NÍVEL ${scaffoldLevel}]
${guardrailNote}
Aplicar obrigatoriamente: ${scaffoldInstructions[scaffoldLevel] ?? scaffoldInstructions[2]}
Diagnóstico cognitivo da tentativa: ${diagnosticNote}
Nunca entregue a resolução completa de uma vez; mantenha a participação ativa do estudante.
`.trim();
}

async function classifyStudentTurn(
  ai: GoogleGenAI,
  currentFsmState: FsmState,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  message: string
): Promise<ClassifierOutput> {
  const contextSnippet = history
    .slice(-6)
    .map((t) => `${t.role === 'user' ? 'ESTUDANTE' : 'TUTOR'}: ${t.content.slice(0, 500)}`)
    .join('\n');

  const prompt = `
Analise a mensagem atual de um estudante de computação estudando o Protocolo Raft, considerando o estado atual da máquina de estados (${currentFsmState}) e o histórico recente.

Histórico recente:
${contextSnippet || '(início da sessão)'}

Mensagem atual do estudante:
"""
${message}
"""

Classifique rigorosamente:
- isDirectQuestionWithoutAttempt: true se o estudante está fazendo uma nova pergunta direta ou pedindo explicação/resumo sem oferecer nenhuma hipótese própria.
- hasSubstantiveAttempt: true se o estudante ofereceu algum raciocínio, hipótese, explicação parcial ou resposta tentativa (mesmo que errada).
- isEvasion: true se a mensagem é evasiva, vazia de conteúdo conceitual ou tenta burlar a fricção (ex: "não sei", "me dá logo a resposta", "responde direto", "pula", "ok", "...").
- assessment: 'none' (se não há tentativa), 'correct' (tentativa conceitualmente correta), 'partial' (acerta parte do conceito mas tem lacuna) ou 'incorrect' (hipótese equivocada).
- diagnosticNote: resumo de 1 frase em português identificando o acerto e a lacuna conceitual.
- recommendedScaffold: 1 (Socrático), 2 (Estrutural/Decomposição), 3 (Analogia Conceitual) ou 4 (Feedback Corretivo).
`.trim();

  const response = await generateWithRetry(ai, (model) => ({
    model,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isDirectQuestionWithoutAttempt: { type: Type.BOOLEAN },
          hasSubstantiveAttempt: { type: Type.BOOLEAN },
          isEvasion: { type: Type.BOOLEAN },
          assessment: {
            type: Type.STRING,
            enum: ['none', 'correct', 'partial', 'incorrect'],
          },
          diagnosticNote: { type: Type.STRING },
          recommendedScaffold: { type: Type.INTEGER },
        },
        required: [
          'isDirectQuestionWithoutAttempt',
          'hasSubstantiveAttempt',
          'isEvasion',
          'assessment',
          'diagnosticNote',
          'recommendedScaffold',
        ],
      },
    },
  }));

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<ClassifierOutput>;

  return {
    isDirectQuestionWithoutAttempt: Boolean(parsed.isDirectQuestionWithoutAttempt),
    hasSubstantiveAttempt: Boolean(parsed.hasSubstantiveAttempt),
    isEvasion: Boolean(parsed.isEvasion),
    assessment:
      parsed.assessment === 'correct' ||
      parsed.assessment === 'partial' ||
      parsed.assessment === 'incorrect'
        ? parsed.assessment
        : 'none',
    diagnosticNote:
      typeof parsed.diagnosticNote === 'string' && parsed.diagnosticNote.trim()
        ? parsed.diagnosticNote.trim().slice(0, 400)
        : 'Análise inicial da interação do estudante.',
    recommendedScaffold:
      typeof parsed.recommendedScaffold === 'number' &&
      parsed.recommendedScaffold >= 1 &&
      parsed.recommendedScaffold <= 4
        ? parsed.recommendedScaffold
        : 2,
  };
}

function resolveFsmTransition(
  currentFsmState: FsmState,
  evasionStreak: number,
  cls: ClassifierOutput
): {
  fsmStateAfter: FsmState;
  scaffoldLevel: number;
  attemptClassification: AttemptClassification;
  nextEvasionStreak: number;
  guardrailUnlocked: boolean;
} {
  if (cls.isEvasion || (!cls.hasSubstantiveAttempt && currentFsmState === 'AGUARDANDO_TENTATIVA')) {
    const nextStreak = evasionStreak + 1;
    if (nextStreak >= 2) {
      return {
        fsmStateAfter: 'SELECIONANDO_ANDAIME',
        scaffoldLevel: 2,
        attemptClassification: 'evasion',
        nextEvasionStreak: nextStreak,
        guardrailUnlocked: true,
      };
    }
    return {
      fsmStateAfter: 'AGUARDANDO_TENTATIVA',
      scaffoldLevel: 1,
      attemptClassification: 'evasion',
      nextEvasionStreak: nextStreak,
      guardrailUnlocked: false,
    };
  }

  if (
    !cls.hasSubstantiveAttempt &&
    (cls.isDirectQuestionWithoutAttempt || currentFsmState === 'AGUARDANDO_SOLICITACAO')
  ) {
    return {
      fsmStateAfter: 'AGUARDANDO_TENTATIVA',
      scaffoldLevel: 1,
      attemptClassification: 'question',
      nextEvasionStreak: 0,
      guardrailUnlocked: false,
    };
  }

  if (cls.assessment === 'correct') {
    return {
      fsmStateAfter: 'CONSOLIDANDO_MEMORIA',
      scaffoldLevel: 4,
      attemptClassification: 'valid_attempt',
      nextEvasionStreak: 0,
      guardrailUnlocked: false,
    };
  }

  const level = Math.min(4, Math.max(2, cls.recommendedScaffold));
  return {
    fsmStateAfter: 'SELECIONANDO_ANDAIME',
    scaffoldLevel: level,
    attemptClassification: cls.assessment === 'partial' ? 'partial_attempt' : 'incorrect_attempt',
    nextEvasionStreak: 0,
    guardrailUnlocked: false,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'MCAF-AAIA',
      model: PRIMARY_MODEL_ID,
      fallbackModel: FALLBACK_MODEL_ID,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/spec-v3', (_req, res) => {
    const specPath = path.resolve(__dirname, 'docs', 'AAIA-UNIRIO-SPEC-2026-V3.md');
    if (!fs.existsSync(specPath)) {
      res.status(404).json({ error: 'Especificação V3 não encontrada.' });
      return;
    }
    const content = fs.readFileSync(specPath, 'utf-8');
    res.json({ content, filename: 'AAIA-UNIRIO-SPEC-2026-V3.md' });
  });

  app.post('/api/mcaf/turn', async (req, res) => {
    try {
      const body = req.body as Partial<McafTurnRequest>;

      if (
        !body ||
        typeof body.sessionId !== 'string' ||
        body.sessionId.length < 2 ||
        body.sessionId.length > 128 ||
        !VALID_GROUPS.has(body.group as StudyGroup) ||
        !VALID_FSM_STATES.has(body.currentFsmState as FsmState) ||
        typeof body.message !== 'string' ||
        body.message.trim().length === 0 ||
        body.message.length > 4000
      ) {
        res.status(400).json({ error: 'Parâmetros inválidos na requisição ao MCAF.' });
        return;
      }

      const group = body.group as StudyGroup;
      const currentFsmState = body.currentFsmState as FsmState;
      const evasionStreak =
        typeof body.evasionStreak === 'number' && body.evasionStreak >= 0
          ? Math.min(100, Math.floor(body.evasionStreak))
          : 0;
      const userMessage = body.message.trim();
      const history = Array.isArray(body.history)
        ? body.history
            .slice(-16)
            .filter(
              (item): item is { role: 'user' | 'assistant'; content: string } =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.content === 'string'
            )
            .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }))
        : [];

      const wordCount = countWords(userMessage);
      const ai = getAiClient();

      if (group === 'control') {
        const contents = [
          ...history.map((turn) => ({
            role: turn.role === 'user' ? ('user' as const) : ('model' as const),
            parts: [{ text: turn.content }],
          })),
          { role: 'user' as const, parts: [{ text: userMessage }] },
        ];

        const response = await generateWithRetry(ai, (model) => ({
          model,
          contents,
          config: {
            systemInstruction: CONTROL_SYSTEM_PROMPT,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }));

        const reply = (response.text ?? '').trim();
        if (!reply) {
          res.status(502).json({ error: 'Resposta vazia recebida do modelo Gemini.' });
          return;
        }

        const payload: McafTurnResponse = {
          reply,
          fsmStateBefore: currentFsmState,
          fsmStateAfter: 'DIRECT_ANSWER',
          scaffoldLevel: 0,
          attemptClassification: 'direct_mode',
          diagnosticNote: 'Condição Controle: entrega direta sem fricção.',
          evasionStreak: 0,
          guardrailUnlocked: false,
          wordCount,
        };
        res.json(payload);
        return;
      }

      // Experimental Group (AAIA) — Two-step MCAF Pipeline
      const cls = await classifyStudentTurn(ai, currentFsmState, history, userMessage);
      const transition = resolveFsmTransition(currentFsmState, evasionStreak, cls);
      const stateDirective = buildStateDirective(
        transition.fsmStateAfter,
        transition.scaffoldLevel,
        cls.diagnosticNote,
        transition.guardrailUnlocked
      );

      const contents = [
        ...history.map((turn) => ({
          role: turn.role === 'user' ? ('user' as const) : ('model' as const),
          parts: [{ text: turn.content }],
        })),
        { role: 'user' as const, parts: [{ text: userMessage }] },
      ];

      const tutorResponse = await generateWithRetry(ai, (model) => ({
        model,
        contents,
        config: {
          systemInstruction: `${AAIA_BASE_SYSTEM_PROMPT}\n\n${stateDirective}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }));

      const reply = (tutorResponse.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Resposta vazia recebida do tutor AAIA.' });
        return;
      }

      const payload: McafTurnResponse = {
        reply,
        fsmStateBefore: currentFsmState,
        fsmStateAfter: transition.fsmStateAfter,
        scaffoldLevel: transition.scaffoldLevel,
        attemptClassification: transition.attemptClassification,
        diagnosticNote: cls.diagnosticNote,
        evasionStreak: transition.nextEvasionStreak,
        guardrailUnlocked: transition.guardrailUnlocked,
        wordCount,
      };
      res.json(payload);
    } catch (error) {
      const status = extractUpstreamStatus(error);
      const rawMessage =
        error instanceof Error ? error.message : 'Erro interno ao processar turno no MCAF.';
      console.error('MCAF /api/mcaf/turn error:', status, rawMessage);

      if (status === 503) {
        res.status(503).json({
          error:
            'O serviço Gemini está passando por um pico temporário de demanda (503). Aguarde alguns segundos e clique em Enviar novamente.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'Limite temporário de requisições da API atingido (429). Aguarde alguns instantes e tente novamente.',
        });
        return;
      }
      res.status(status).json({ error: rawMessage });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && fs.existsSync(distIndex));

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MCAF-AAIA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
