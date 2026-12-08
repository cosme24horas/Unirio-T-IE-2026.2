import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Unlock } from 'lucide-react';
import { getAssessmentByStage } from '../lib/studyApi';
import type { AssessmentRecord, StudySession } from '../types/aaia';

interface Waiting7dViewProps {
  session: StudySession;
  assessments: AssessmentRecord[];
  isResearcher: boolean;
  onStartPost7d: () => void;
  onResearcherUnlockNow: () => Promise<void>;
  onBackHome: () => void;
}

export function Waiting7dView({
  session,
  assessments,
  isResearcher,
  onStartPost7d,
  onResearcherUnlockNow,
  onBackHome,
}: Waiting7dViewProps) {
  const [unlocking, setUnlocking] = useState(false);

  const pre = getAssessmentByStage(assessments, session.id, 'pre');
  const post0d = getAssessmentByStage(assessments, session.id, 'post_0d');
  const post7d = getAssessmentByStage(assessments, session.id, 'post_7d');

  const isUnlocked =
    session.mode === 'self_test' ||
    session.post7dUnlockAtMs <= 0 ||
    Date.now() >= session.post7dUnlockAtMs;

  const unlockDateStr = session.post7dUnlockAtMs
    ? new Date(session.post7dUnlockAtMs).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Imediato';

  const handleUnlock = async () => {
    setUnlocking(true);
    try {
      await onResearcherUnlockNow();
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 space-y-5">
        <div className="flex items-center gap-3">
          {session.status === 'completed' ? (
            <CheckCircle2 className="w-6 h-6 text-[#059669] shrink-0" />
          ) : (
            <Clock className="w-6 h-6 text-[#0284C7] shrink-0" />
          )}
          <div>
            <div className="text-xs text-[#475569] tabular-nums">
              Participante {session.participantCode} · Grupo{' '}
              {session.group === 'aaia' ? 'Experimental (AAIA)' : 'Controle (IA Direta)'}
            </div>
            <h1 className="text-xl font-semibold text-[#0F172A]">
              {session.status === 'completed'
                ? 'Protocolo Longitudinal Concluído'
                : 'Etapa 3 Concluída · Janela de Retenção (7d)'}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 tabular-nums">
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Pré-teste (0d)</div>
            <div className="font-mono text-xl font-semibold text-[#0F172A] mt-1">
              {pre ? `${pre.normalizedScore.toFixed(1)} / 10` : '—'}
            </div>
          </div>
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Pós-teste Imediato (0d)</div>
            <div className="font-mono text-xl font-semibold text-[#0F172A] mt-1">
              {post0d ? `${post0d.normalizedScore.toFixed(1)} / 10` : '—'}
            </div>
          </div>
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Pós-teste Diferido (7d)</div>
            <div className="font-mono text-xl font-semibold text-[#0F172A] mt-1">
              {post7d ? `${post7d.normalizedScore.toFixed(1)} / 10` : 'Pendente'}
            </div>
          </div>
        </div>

        {session.status === 'waiting_7d' && (
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2 text-sm text-[#475569]">
            <p>
              Para medir a retenção real de longo prazo sem ilusão de competência, o Pós-teste
              Diferido (10 questões equivalentes) é liberado após a janela de 7 dias.
            </p>
            <p className="text-xs text-[#0F172A] font-medium tabular-nums">
              Liberação prevista: <span className="font-mono">{unlockDateStr}</span>
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={onBackHome}
            className="px-4 py-2 text-sm font-medium text-[#475569] border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            Voltar ao Início
          </button>

          <div className="flex items-center gap-3">
            {session.status === 'waiting_7d' && !isUnlocked && isResearcher && (
              <button
                type="button"
                disabled={unlocking}
                onClick={() => void handleUnlock()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#D97706] border border-[#F59E0B]/40 bg-[#FFFBEB] rounded-lg hover:bg-[#FEF3C7] transition-colors whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" />
                {unlocking ? 'Liberando...' : 'Liberar 7d agora (Pesquisador)'}
              </button>
            )}

            {session.status === 'waiting_7d' && isUnlocked && (
              <button
                type="button"
                onClick={onStartPost7d}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] transition-colors whitespace-nowrap"
              >
                Iniciar Pós-teste Diferido (7d)
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
