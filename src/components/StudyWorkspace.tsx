import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Send,
  Sparkles,
} from 'lucide-react';
import { RAFT_REFERENCE_MATERIAL, RAFT_TOPIC_TITLE, STUDY_DURATION_MS } from '../data/raftStudy';
import {
  requestMcafTurn,
  saveSessionTurn,
  updateStudyingFsmState,
} from '../lib/studyApi';
import type { SessionTurn, StudySession } from '../types/aaia';

interface StudyWorkspaceProps {
  session: StudySession;
  initialTurns: SessionTurn[];
  isResearcher: boolean;
  onSessionUpdated: (updated: StudySession) => void;
  onFinishStudy: () => Promise<void>;
}

const FSM_LABELS: Record<StudySession['currentFsmState'], string> = {
  AGUARDANDO_SOLICITACAO: 'Aguardando solicitação inicial',
  INTERCEPTACAO_RF01: 'Interceptação RF-01',
  AGUARDANDO_TENTATIVA: 'Fricção ativa · Aguardando tentativa prévia',
  AVALIANDO_LACUNA: 'Avaliando lacuna cognitiva',
  SELECIONANDO_ANDAIME: 'Andaimamento adaptativo ativo',
  CONSOLIDANDO_MEMORIA: 'Consolidação e transferência',
  DIRECT_ANSWER: 'Modo Controle · Resposta direta',
};

const SCAFFOLD_NAMES: Record<number, string> = {
  0: 'Sem andaime (Direto)',
  1: 'Nível 1 · Socrático',
  2: 'Nível 2 · Estrutural',
  3: 'Nível 3 · Conceitual (Analogia)',
  4: 'Nível 4 · Feedback Corretivo',
};

function formatRemainingMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudyWorkspace({
  session,
  initialTurns,
  isResearcher,
  onSessionUpdated,
  onFinishStudy,
}: StudyWorkspaceProps) {
  const [turns, setTurns] = useState<SessionTurn[]>(initialTurns);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<'material' | 'mcaf'>('material');
  const [lastDiagnostic, setLastDiagnostic] = useState<string>('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const promptShownAtRef = useRef<number>(Date.now());
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const showMcafPanel = session.mode === 'self_test' || isResearcher;

  useEffect(() => {
    setTurns(initialTurns);
  }, [initialTurns]);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length]);

  const remainingMs = useMemo(() => {
    const started = session.studyStartedAtMs || Date.now();
    return started + STUDY_DURATION_MS - nowMs;
  }, [session.studyStartedAtMs, nowMs]);

  const latestAssistantTurn = useMemo(
    () => [...turns].reverse().find((t) => t.role === 'assistant'),
    [turns]
  );

  const liveWordCount = useMemo(() => {
    const trimmed = input.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [input]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    setSending(true);
    const reflectionLatencyMs = Math.max(0, Date.now() - promptShownAtRef.current);

    try {
      const history = turns.map((t) => ({ role: t.role, content: t.content }));
      const mcafRes = await requestMcafTurn({
        sessionId: session.id,
        group: session.group,
        currentFsmState: session.currentFsmState,
        evasionStreak: session.evasionStreak,
        message: trimmed,
        history,
      });

      const userTurnIndex = turns.length + 1;
      const assistantTurnIndex = turns.length + 2;

      const userTurn = await saveSessionTurn({
        ownerUid: session.ownerUid,
        sessionId: session.id,
        turnIndex: userTurnIndex,
        role: 'user',
        content: trimmed,
        fsmStateBefore: mcafRes.fsmStateBefore,
        fsmStateAfter: mcafRes.fsmStateAfter,
        scaffoldLevel: mcafRes.scaffoldLevel,
        reflectionLatencyMs,
        wordCount: mcafRes.wordCount,
        attemptClassification: mcafRes.attemptClassification,
      });

      const assistantWordCount = mcafRes.reply.trim().split(/\s+/).length;
      const assistantTurn = await saveSessionTurn({
        ownerUid: session.ownerUid,
        sessionId: session.id,
        turnIndex: assistantTurnIndex,
        role: 'assistant',
        content: mcafRes.reply,
        fsmStateBefore: mcafRes.fsmStateBefore,
        fsmStateAfter: mcafRes.fsmStateAfter,
        scaffoldLevel: mcafRes.scaffoldLevel,
        reflectionLatencyMs: 0,
        wordCount: assistantWordCount,
        attemptClassification: mcafRes.attemptClassification,
      });

      const nextTurnCount = session.turnCount + 2;
      await updateStudyingFsmState({
        sessionId: session.id,
        currentFsmState: mcafRes.fsmStateAfter,
        evasionStreak: mcafRes.evasionStreak,
        turnCount: nextTurnCount,
      });

      setTurns((prev) => [...prev, userTurn, assistantTurn]);
      setLastDiagnostic(mcafRes.diagnosticNote);
      onSessionUpdated({
        ...session,
        currentFsmState: mcafRes.fsmStateAfter,
        evasionStreak: mcafRes.evasionStreak,
        turnCount: nextTurnCount,
      });
      setInput('');
      promptShownAtRef.current = Date.now();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar mensagem.');
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleFinish = async () => {
    setFinishing(true);
    try {
      await onFinishStudy();
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="text-xs text-[#475569] tabular-nums">
            Etapa 2 · Participante {session.participantCode} · Condição{' '}
            {session.group === 'aaia' ? 'Experimental (AAIA)' : 'Controle (IA Direta)'}
          </div>
          <h1 className="text-xl font-semibold text-[#0F172A] mt-0.5">{RAFT_TOPIC_TITLE}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-xs text-[#0F172A]">
            <Clock className="w-4 h-4 text-[#0284C7]" />
            <span className="text-[#475569]">Tempo restante:</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatRemainingMs(remainingMs)}
            </span>
          </div>

          <button
            type="button"
            disabled={finishing}
            onClick={() => void handleFinish()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            {finishing ? 'Encerrando...' : 'Concluir Sessão e Ir para Pós-teste 0d'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Dialogue Stage (65%) */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl flex flex-col h-[680px]">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div className="text-sm font-semibold text-[#0F172A]">
              {session.group === 'aaia'
                ? 'Tutor AAIA (Tentativa Prévia & Andaimamento)'
                : 'Assistente de Estudo (Resposta Direta)'}
            </div>
            {session.group === 'aaia' && session.currentFsmState === 'AGUARDANDO_TENTATIVA' && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#D97706]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Sua tentativa prévia é necessária antes do andaime</span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {turns.length === 0 && (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <p className="text-sm text-[#475569] leading-relaxed">
                  Leia os tópicos do material de apoio ao lado e faça perguntas ou teste hipóteses
                  sobre o funcionamento do Protocolo Raft.
                </p>
                <div>
                  <div className="text-xs font-medium text-[#475569] mb-2">
                    Sugestão de pergunta inicial (cenário Raft do protocolo):
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInput(
                        'Como o algoritmo Raft garante que dois nós não sejam eleitos líderes ao mesmo tempo?'
                      )
                    }
                    className="text-left text-xs text-[#0284C7] hover:underline font-medium"
                  >
                    &ldquo;Como o algoritmo Raft garante que dois nós não sejam eleitos líderes ao
                    mesmo tempo?&rdquo;
                  </button>
                </div>
              </div>
            )}

            {turns.map((turn) => {
              const isUser = turn.role === 'user';
              return (
                <div
                  key={turn.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-xs text-[#64748B] mb-1 flex items-center gap-2 tabular-nums">
                    <span className="font-medium text-[#0F172A]">
                      {isUser
                        ? `Você (${session.participantCode})`
                        : session.group === 'aaia'
                        ? 'Tutor AAIA'
                        : 'Assistente IA'}
                    </span>
                    {!isUser && showMcafPanel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {SCAFFOLD_NAMES[turn.scaffoldLevel] ?? `Nível ${turn.scaffoldLevel}`}
                        </span>
                      </>
                    )}
                    {isUser && showMcafPanel && turn.reflectionLatencyMs > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {(turn.reflectionLatencyMs / 1000).toFixed(1)}s
                        </span>
                      </>
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#0284C7] text-white'
                        : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]'
                    }`}
                  >
                    {turn.content}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="text-xs text-[#475569] italic">
                Processando interação no Middleware MCAF...
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form onSubmit={handleFormSubmit} className="p-4 border-t border-[#E2E8F0] space-y-2">
            {errorMsg && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#DC2626]"
                role="alert"
              >
                <span>{errorMsg}</span>
                {input.trim() && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(input)}
                    className="font-semibold underline hover:no-underline whitespace-nowrap shrink-0"
                  >
                    Tentar novamente
                  </button>
                )}
              </div>
            )}
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage(input);
                    }
                  }}
                  placeholder={
                    session.group === 'aaia' &&
                    session.currentFsmState === 'AGUARDANDO_TENTATIVA'
                      ? 'Escreva sua hipótese ou tentativa de raciocínio antes do próximo andaime...'
                      : 'Digite sua dúvida ou hipótese sobre o Protocolo Raft...'
                  }
                  maxLength={4000}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg resize-none focus:outline-none focus:border-[#0284C7] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                Enviar
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#64748B] tabular-nums">
              <span>Enter para enviar · Shift+Enter para nova linha</span>
              <span className="font-mono">{liveWordCount} palavras</span>
            </div>
          </form>
        </div>

        {/* Right Zone: Reference Material & Optional MCAF Inspector (35%) */}
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5 h-[680px] overflow-y-auto">
          {showMcafPanel && (
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              <button
                type="button"
                onClick={() => setSideTab('material')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sideTab === 'material'
                    ? 'bg-white text-[#0F172A]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Material Raft
              </button>
              <button
                type="button"
                onClick={() => setSideTab('mcaf')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sideTab === 'mcaf'
                    ? 'bg-white text-[#0F172A]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                Inspetor MCAF
              </button>
            </div>
          )}

          {sideTab === 'material' ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Texto-Base Padronizado
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Referência conceitual idêntica para ambos os grupos durante a sessão.
                </p>
              </div>
              <div className="divide-y divide-[#E2E8F0] space-y-4">
                {RAFT_REFERENCE_MATERIAL.map((section) => (
                  <div key={section.id} className="pt-4 first:pt-0 space-y-2">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{section.title}</h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{section.summary}</p>
                    <ul className="space-y-1.5 pl-4 list-disc text-xs text-[#334155] leading-relaxed">
                      {section.keyPoints.map((pt, idx) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0284C7]" />
                  Telemetria da FSM em Tempo Real
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Visível apenas em modo Auto-teste ou perfil de Pesquisador.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                  <div className="text-[#64748B]">Estado Atual da FSM</div>
                  <div className="font-mono font-semibold text-[#0F172A] mt-1">
                    {session.currentFsmState}
                  </div>
                  <div className="text-[#475569] mt-0.5">
                    {FSM_LABELS[session.currentFsmState]}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 tabular-nums">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="text-[#64748B]">Andaime Ativo</div>
                    <div className="font-mono font-semibold text-[#0F172A] mt-1">
                      {latestAssistantTurn
                        ? SCAFFOLD_NAMES[latestAssistantTurn.scaffoldLevel]
                        : 'Inicial'}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="text-[#64748B]">Evasões Seguidas</div>
                    <div className="font-mono font-semibold text-[#0F172A] mt-1">
                      {session.evasionStreak} / 2
                    </div>
                  </div>
                </div>

                {lastDiagnostic && (
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="text-[#64748B]">Último Diagnóstico Semântico</div>
                    <div className="text-[#0F172A] mt-1 leading-relaxed">{lastDiagnostic}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
