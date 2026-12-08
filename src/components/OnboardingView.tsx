import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Play, ShieldCheck } from 'lucide-react';
import type { StudyGroup, StudyMode, StudySession, UserProfile } from '../types/aaia';

interface OnboardingViewProps {
  isSignedIn: boolean;
  isResearcher: boolean;
  authLoading: boolean;
  profile: UserProfile | null;
  sessions: StudySession[];
  onSignIn: () => Promise<void>;
  onCreateProfileAndSession: (params: {
    participantCode: string;
    groupCode: string;
    mode: StudyMode;
    explicitGroup?: StudyGroup;
  }) => Promise<void>;
  onStartNewSession: (params: {
    groupCode: string;
    mode: StudyMode;
    explicitGroup?: StudyGroup;
  }) => Promise<void>;
  onResumeSession: (session: StudySession) => void;
}

const STATUS_LABELS: Record<StudySession['status'], string> = {
  pretest: 'Etapa 1 · Pré-teste pendente',
  studying: 'Etapa 2 · Estudo em andamento',
  post_0d: 'Etapa 3 · Pós-teste imediato (0d)',
  waiting_7d: 'Etapa 4 · Aguardando Pós-teste (7d)',
  completed: 'Concluído (0d + 7d)',
};

export function OnboardingView({
  isSignedIn,
  isResearcher,
  authLoading,
  profile,
  sessions,
  onSignIn,
  onCreateProfileAndSession,
  onStartNewSession,
  onResumeSession,
}: OnboardingViewProps) {
  const [consentChecked, setConsentChecked] = useState(false);
  const [participantCode, setParticipantCode] = useState('');
  const [groupCode, setGroupCode] = useState('AUTO');
  const [selectedMode, setSelectedMode] = useState<StudyMode>('pilot');
  const [explicitGroup, setExplicitGroup] = useState<StudyGroup>('aaia');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFirstSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setErrorMsg('Confirme o aceite do TCLE simplificado para continuar.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onCreateProfileAndSession({
        participantCode,
        groupCode,
        mode: isResearcher ? selectedMode : 'pilot',
        explicitGroup: isResearcher && selectedMode === 'self_test' ? explicitGroup : undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao iniciar sessão.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdditionalSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onStartNewSession({
        groupCode,
        mode: isResearcher ? selectedMode : 'pilot',
        explicitGroup: isResearcher && selectedMode === 'self_test' ? explicitGroup : undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao criar sessão.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="text-xs font-medium text-[#475569] tracking-wide">
            PPGI-UNIRIO · Informática na Educação · Protocolo Experimental
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0F172A] leading-tight [text-wrap:balance]">
            Estudo sobre Mediação Pedagógica com IA Generativa
          </h1>
          <p className="text-base text-[#475569] leading-relaxed">
            Você participará de uma atividade estruturada sobre{' '}
            <strong className="font-medium text-[#0F172A]">
              Algoritmos de Consenso Distribuído (Protocolo Raft)
            </strong>
            . O protocolo avalia como diferentes formatos de assistência por Inteligência Artificial
            influenciam a compreensão conceitual e a retenção após 7 dias.
          </p>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Etapas do Protocolo Longitudinal
            </h2>
            <ol className="space-y-3 text-sm text-[#475569]">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#0284C7] font-semibold mt-0.5 tabular-nums">
                  01
                </span>
                <span>
                  <strong className="font-medium text-[#0F172A]">Pré-teste (0d):</strong> 5 questões
                  conceituais rápidas para calibrar seu conhecimento prévio.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#0284C7] font-semibold mt-0.5 tabular-nums">
                  02
                </span>
                <span>
                  <strong className="font-medium text-[#0F172A]">Sessão de Estudo (45 min):</strong>{' '}
                  material de referência + diálogo com o assistente designado ao seu grupo.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#0284C7] font-semibold mt-0.5 tabular-nums">
                  03
                </span>
                <span>
                  <strong className="font-medium text-[#0F172A]">Pós-teste Imediato (0d):</strong>{' '}
                  10 questões de aplicação sem acesso à IA e escalas breves de percepção.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#0284C7] font-semibold mt-0.5 tabular-nums">
                  04
                </span>
                <span>
                  <strong className="font-medium text-[#0F172A]">Pós-teste Diferido (7d):</strong>{' '}
                  reavaliação equivalente após 7 dias pelo mesmo link de acesso.
                </span>
              </li>
            </ol>
          </div>

          <div className="flex items-start gap-3 text-xs text-[#475569] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <span>
              Conformidade LGPD e sigilo científico: sua conta Google é usada apenas para isolar a
              sessão entre as etapas 0d e 7d. Nomes e e-mails não são incluídos nas análises nem
              enviados aos prompts do modelo de linguagem.
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          {!isSignedIn ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 space-y-5">
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Acesso de Participante ou Pesquisador
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Entre com sua conta Google para vincular seu código pseudonimizado e permitir que
                você retome o Pós-teste Diferido após 7 dias sem perder seus registros.
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSignIn()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {authLoading ? 'Conectando...' : 'Entrar com Google para iniciar'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {sessions.length > 0 && (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-base font-semibold text-[#0F172A]">
                      Suas Sessões Registradas
                    </h2>
                    <span className="font-mono text-xs text-[#475569] tabular-nums">
                      {profile?.participantCode}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E2E8F0]">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#0F172A] truncate">
                            {STATUS_LABELS[session.status]}
                          </div>
                          <div className="text-xs text-[#475569] flex items-center gap-2 mt-0.5 tabular-nums">
                            <span>Grupo {session.group === 'aaia' ? 'AAIA' : 'Controle'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{session.mode === 'self_test' ? 'Auto-teste' : 'Piloto'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{session.turnCount} interações</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onResumeSession(session)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0284C7] border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                        >
                          {session.status === 'completed' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Ver resumo
                            </>
                          ) : session.status === 'waiting_7d' ? (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              Verificar 7d
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              Retomar
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={!profile ? handleFirstSubmit : handleAdditionalSession}
                className="bg-white border border-[#E2E8F0] rounded-xl p-8 space-y-5"
              >
                <div>
                  <h2 className="text-lg font-semibold text-[#0F172A]">
                    {!profile ? 'Consentimento e Ingresso no Estudo' : 'Iniciar Nova Sessão'}
                  </h2>
                  <p className="text-xs text-[#475569] mt-1">
                    {!profile
                      ? 'Preencha seu código pseudonimizado (opcional) e o código de grupo fornecido.'
                      : 'Você pode iniciar uma nova rodada experimental se necessário.'}
                  </p>
                </div>

                {!profile && (
                  <>
                    <label className="flex items-start gap-3 p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentChecked}
                        onChange={(e) => setConsentChecked(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-[#CBD5E1] text-[#0284C7] focus:ring-[#0284C7]"
                      />
                      <span className="text-xs text-[#475569] leading-relaxed">
                        <strong className="font-medium text-[#0F172A]">
                          TCLE Simplificado:
                        </strong>{' '}
                        Concordo voluntariamente em participar desta atividade educacional para fins
                        de pesquisa acadêmica no PPGI-UNIRIO, ciente de que meus dados serão
                        tratados de forma pseudonimizada e que posso interromper a participação a
                        qualquer momento.
                      </span>
                    </label>

                    <div>
                      <label
                        htmlFor="participantCode"
                        className="block text-xs font-medium text-[#0F172A] mb-1.5"
                      >
                        Código do Participante (opcional)
                      </label>
                      <input
                        id="participantCode"
                        type="text"
                        value={participantCode}
                        onChange={(e) => setParticipantCode(e.target.value)}
                        placeholder="Ex.: P01 (ou deixe em branco para gerar automático)"
                        maxLength={24}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0284C7]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="groupCode"
                    className="block text-xs font-medium text-[#0F172A] mb-1.5"
                  >
                    Código de Grupo ou Alocação
                  </label>
                  <input
                    id="groupCode"
                    type="text"
                    value={groupCode}
                    onChange={(e) => setGroupCode(e.target.value)}
                    placeholder="AUTO, AAIA-PILOTO ou CTRL-PILOTO"
                    maxLength={24}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0284C7]"
                  />
                  <p className="text-xs text-[#64748B] mt-1.5">
                    Use <span className="font-mono">AUTO</span> para randomização 50/50,{' '}
                    <span className="font-mono">AAIA-PILOTO</span> ou{' '}
                    <span className="font-mono">CTRL-PILOTO</span> conforme orientação.
                  </p>
                </div>

                {isResearcher && (
                  <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-3">
                    <div className="text-xs font-semibold text-[#0F172A]">
                      Opções do Pesquisador
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedMode('pilot')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          selectedMode === 'pilot'
                            ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        Modo Piloto (N=2 · 7d real)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode('self_test')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          selectedMode === 'self_test'
                            ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        Auto-teste (N=1 · FSM visível)
                      </button>
                    </div>
                    {selectedMode === 'self_test' && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-[#475569]">Condição:</span>
                        <button
                          type="button"
                          onClick={() => setExplicitGroup('aaia')}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                            explicitGroup === 'aaia'
                              ? 'bg-[#0284C7] text-white'
                              : 'bg-white border border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          Experimental (AAIA)
                        </button>
                        <button
                          type="button"
                          onClick={() => setExplicitGroup('control')}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                            explicitGroup === 'control'
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-white border border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          Controle (IA Direta)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs text-[#DC2626] font-medium" role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {submitting ? 'Preparando sessão...' : 'Iniciar Etapa 1 (Pré-teste)'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
