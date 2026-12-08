import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, RefreshCw, Unlock, X } from 'lucide-react';
import {
  downloadTextFile,
  getAssessmentByStage,
  listAllAssessmentsForResearcher,
  listAllSessionsForResearcher,
  listSessionTurns,
  researcherUnlock7dNow,
} from '../lib/studyApi';
import type { AssessmentRecord, SessionTurn, StudySession } from '../types/aaia';

export function ResearcherDashboard() {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<StudySession | null>(null);
  const [selectedTurns, setSelectedTurns] = useState<SessionTurn[]>([]);
  const [turnsLoading, setTurnsLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sesList, asmList] = await Promise.all([
        listAllSessionsForResearcher(),
        listAllAssessmentsForResearcher(),
      ]);
      setSessions(sesList);
      setAssessments(asmList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const summary = useMemo(() => {
    const aaiaCount = sessions.filter((s) => s.group === 'aaia').length;
    const ctrlCount = sessions.filter((s) => s.group === 'control').length;
    const post7dRecords = assessments.filter((a) => a.stage === 'post_7d');
    const post0dRecords = assessments.filter((a) => a.stage === 'post_0d');
    const meanGain7d =
      post7dRecords.length > 0
        ? post7dRecords.reduce((acc, a) => acc + a.hakeGain, 0) / post7dRecords.length
        : 0;
    const meanGermane =
      post0dRecords.length > 0
        ? post0dRecords.reduce((acc, a) => acc + a.leppinkGermane, 0) / post0dRecords.length
        : 0;

    return {
      total: sessions.length,
      aaiaCount,
      ctrlCount,
      meanGain7d,
      meanGermane,
    };
  }, [sessions, assessments]);

  const handleInspectTurns = async (session: StudySession) => {
    setSelectedSession(session);
    setTurnsLoading(true);
    try {
      const turns = await listSessionTurns(session.id);
      setSelectedTurns(turns);
    } finally {
      setTurnsLoading(false);
    }
  };

  const handleUnlock7d = async (sessionId: string) => {
    await researcherUnlock7dNow(sessionId);
    await loadAll();
  };

  const handleExportCsv = () => {
    const headers = [
      'sessionId',
      'participantCode',
      'group',
      'mode',
      'status',
      'turnCount',
      'evasionStreak',
      'preScore10',
      'post0dScore10',
      'hake0d',
      'post7dScore10',
      'hake7d',
      'leppinkIntrinsic',
      'leppinkExtraneous',
      'leppinkGermane',
      'kosmynaAuthorship',
      'kosmynaSelfEfficacy',
      'kosmynaCognitiveDebt',
    ];

    const rows = sessions.map((s) => {
      const pre = getAssessmentByStage(assessments, s.id, 'pre');
      const p0 = getAssessmentByStage(assessments, s.id, 'post_0d');
      const p7 = getAssessmentByStage(assessments, s.id, 'post_7d');
      return [
        s.id,
        s.participantCode,
        s.group,
        s.mode,
        s.status,
        s.turnCount,
        s.evasionStreak,
        pre ? pre.normalizedScore : '',
        p0 ? p0.normalizedScore : '',
        p0 ? p0.hakeGain : '',
        p7 ? p7.normalizedScore : '',
        p7 ? p7.hakeGain : '',
        p0 ? p0.leppinkIntrinsic : '',
        p0 ? p0.leppinkExtraneous : '',
        p0 ? p0.leppinkGermane : '',
        p0 ? p0.kosmynaAuthorship : '',
        p0 ? p0.kosmynaSelfEfficacy : '',
        p0 ? p0.kosmynaCognitiveDebt : '',
      ].join(',');
    });

    downloadTextFile(
      `aaia-dataset-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const handleExportJson = async () => {
    const enriched = await Promise.all(
      sessions.map(async (s) => {
        const turns = await listSessionTurns(s.id);
        return {
          session: {
            id: s.id,
            participantCode: s.participantCode,
            group: s.group,
            mode: s.mode,
            status: s.status,
            turnCount: s.turnCount,
            evasionStreak: s.evasionStreak,
            currentFsmState: s.currentFsmState,
          },
          assessments: assessments.filter((a) => a.sessionId === s.id),
          turns,
        };
      })
    );
    downloadTextFile(
      `aaia-full-audit-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(enriched, null, 2),
      'application/json'
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#475569]">
            Painel do Pesquisador · Auditoria MCAF e Exportação Anonimizada
          </div>
          <h1 className="text-2xl font-semibold text-[#0F172A] mt-0.5">
            Consolidado Experimental (PPGI-UNIRIO)
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar JSON Completo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs text-[#64748B]">Sessões Registradas</div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] mt-1">
            {summary.total}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs text-[#64748B]">Distribuição (AAIA / Controle)</div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] mt-1">
            {summary.aaiaCount} / {summary.ctrlCount}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs text-[#64748B]">Ganho Hake Médio (7d)</div>
          <div className="font-mono text-2xl font-semibold text-[#0284C7] mt-1">
            {summary.meanGain7d.toFixed(3)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs text-[#64748B]">Carga Germânica Média</div>
          <div className="font-mono text-2xl font-semibold text-[#0F172A] mt-1">
            {summary.meanGermane.toFixed(1)} / 10
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <th className="py-3 px-4">Participante</th>
                <th className="py-3 px-4">Condição</th>
                <th className="py-3 px-4">Modo</th>
                <th className="py-3 px-4">Etapa</th>
                <th className="py-3 px-4 text-right">Pré</th>
                <th className="py-3 px-4 text-right">Pós 0d</th>
                <th className="py-3 px-4 text-right">Pós 7d</th>
                <th className="py-3 px-4 text-right">g (7d)</th>
                <th className="py-3 px-4 text-right">Turnos</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-sm text-[#64748B]">
                    Carregando registros do Firestore...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-sm text-[#64748B]">
                    Nenhuma sessão registrada ainda.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => {
                  const pre = getAssessmentByStage(assessments, s.id, 'pre');
                  const p0 = getAssessmentByStage(assessments, s.id, 'post_0d');
                  const p7 = getAssessmentByStage(assessments, s.id, 'post_7d');
                  return (
                    <tr key={s.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono font-medium text-[#0F172A]">
                        {s.participantCode}
                      </td>
                      <td className="py-3 px-4 text-[#0F172A]">
                        {s.group === 'aaia' ? 'AAIA' : 'Controle'}
                      </td>
                      <td className="py-3 px-4 text-[#475569]">{s.mode}</td>
                      <td className="py-3 px-4 text-[#475569]">{s.status}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        {pre ? pre.normalizedScore.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {p0 ? p0.normalizedScore.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {p7 ? p7.normalizedScore.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#0284C7] font-semibold">
                        {p7 ? p7.hakeGain.toFixed(3) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{s.turnCount}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {s.status === 'waiting_7d' && (
                            <button
                              type="button"
                              onClick={() => void handleUnlock7d(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#D97706] border border-[#E2E8F0] rounded-md hover:bg-[#FFFBEB] whitespace-nowrap"
                            >
                              <Unlock className="w-3 h-3" />
                              Liberar 7d
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleInspectTurns(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0284C7] border border-[#E2E8F0] rounded-md hover:bg-white whitespace-nowrap"
                          >
                            <Eye className="w-3 h-3" />
                            Auditar FSM
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSession && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Trilha de Auditoria FSM · {selectedSession.participantCode} (
                {selectedSession.group === 'aaia' ? 'AAIA' : 'Controle'})
              </h2>
              <p className="text-xs text-[#475569] font-mono mt-0.5">{selectedSession.id}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSession(null)}
              className="p-1.5 text-[#475569] hover:text-[#0F172A] rounded-lg"
              aria-label="Fechar auditoria"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {turnsLoading ? (
            <p className="text-sm text-[#64748B]">Carregando turnos...</p>
          ) : selectedTurns.length === 0 ? (
            <p className="text-sm text-[#64748B]">Nenhum turno registrado nesta sessão.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
              {selectedTurns.map((turn) => (
                <div
                  key={turn.id}
                  className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] font-mono tabular-nums">
                    <span className="font-semibold text-[#0F172A]">
                      #{turn.turnIndex} · {turn.role === 'user' ? 'ESTUDANTE' : 'MCAF/TUTOR'}
                    </span>
                    <span>
                      {turn.fsmStateBefore} → {turn.fsmStateAfter} · Nível {turn.scaffoldLevel} ·{' '}
                      {turn.attemptClassification} · {turn.wordCount} palavras
                      {turn.role === 'user' &&
                        ` · Δt ${(turn.reflectionLatencyMs / 1000).toFixed(1)}s`}
                    </span>
                  </div>
                  <p className="text-sm text-[#0F172A] whitespace-pre-wrap leading-relaxed">
                    {turn.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
