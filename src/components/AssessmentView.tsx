import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  computeHakeGain,
  POST_0D_QUESTIONS,
  POST_7D_QUESTIONS,
  PRE_TEST_QUESTIONS,
  scoreQuiz,
} from '../data/raftStudy';
import type { AssessmentStage, StudySession } from '../types/aaia';

interface AssessmentViewProps {
  session: StudySession;
  stage: AssessmentStage;
  preNormalizedScore?: number;
  onSubmit: (payload: {
    answers: number[];
    rawScore: number;
    maxPossible: number;
    normalizedScore: number;
    hakeGain: number;
    leppinkIntrinsic: number;
    leppinkExtraneous: number;
    leppinkGermane: number;
    kosmynaAuthorship: number;
    kosmynaSelfEfficacy: number;
    kosmynaCognitiveDebt: number;
  }) => Promise<void>;
}

const STAGE_META: Record<
  AssessmentStage,
  { title: string; subtitle: string; cta: string }
> = {
  pre: {
    title: 'Etapa 1 · Pré-teste de Conhecimento Prévio (0d)',
    subtitle:
      'Responda às 5 questões conceituais abaixo sem consulta externa. O escore será normalizado na escala 0–10 para cálculo do ganho de aprendizagem.',
    cta: 'Concluir Pré-teste e Iniciar Sessão de Estudo',
  },
  post_0d: {
    title: 'Etapa 3 · Pós-teste Imediato (0d) e Escalas de Percepção',
    subtitle:
      'Responda às 10 questões de aplicação sem acesso ao assistente e avalie sua experiência cognitiva durante a sessão.',
    cta: 'Registrar Pós-teste Imediato (0d)',
  },
  post_7d: {
    title: 'Etapa 4 · Pós-teste Diferido (7d)',
    subtitle:
      'Reavaliação equivalente após 7 dias sem uso do assistente, para mensurar a retenção real de longo prazo.',
    cta: 'Finalizar Protocolo e Registrar Pós-teste (7d)',
  },
};

export function AssessmentView({
  session,
  stage,
  preNormalizedScore = 0,
  onSubmit,
}: AssessmentViewProps) {
  const questions =
    stage === 'pre'
      ? PRE_TEST_QUESTIONS
      : stage === 'post_0d'
      ? POST_0D_QUESTIONS
      : POST_7D_QUESTIONS;

  const [answers, setAnswers] = useState<number[]>(() => Array(questions.length).fill(-1));
  const [leppinkIntrinsic, setLeppinkIntrinsic] = useState(5);
  const [leppinkExtraneous, setLeppinkExtraneous] = useState(3);
  const [leppinkGermane, setLeppinkGermane] = useState(7);
  const [kosmynaAuthorship, setKosmynaAuthorship] = useState(5);
  const [kosmynaSelfEfficacy, setKosmynaSelfEfficacy] = useState(5);
  const [kosmynaCognitiveDebt, setKosmynaCognitiveDebt] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const meta = STAGE_META[stage];
  const answeredCount = answers.filter((a) => a >= 0).length;

  const handleSelect = (qIndex: number, optionIndex: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = optionIndex;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (answers.some((a) => a < 0)) {
      setErrorMsg(`Responda a todas as ${questions.length} questões antes de enviar.`);
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const { rawScore, maxPossible, normalizedScore } = scoreQuiz(questions, answers);
      const hakeGain =
        stage === 'pre' ? 0 : computeHakeGain(preNormalizedScore, normalizedScore);

      await onSubmit({
        answers,
        rawScore,
        maxPossible,
        normalizedScore,
        hakeGain,
        leppinkIntrinsic: stage === 'post_0d' ? leppinkIntrinsic : 0,
        leppinkExtraneous: stage === 'post_0d' ? leppinkExtraneous : 0,
        leppinkGermane: stage === 'post_0d' ? leppinkGermane : 0,
        kosmynaAuthorship: stage === 'post_0d' ? kosmynaAuthorship : 0,
        kosmynaSelfEfficacy: stage === 'post_0d' ? kosmynaSelfEfficacy : 0,
        kosmynaCognitiveDebt: stage === 'post_0d' ? kosmynaCognitiveDebt : 0,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao salvar avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="mb-8 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569] tabular-nums">
          <span>
            Participante {session.participantCode} · Sessão {session.id.slice(-6)}
          </span>
          <span className="font-mono">
            Progresso: {answeredCount}/{questions.length} questões
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">{meta.title}</h1>
        <p className="text-sm text-[#475569] leading-relaxed">{meta.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {questions.map((q, qIdx) => (
          <div key={q.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-medium text-[#0F172A] leading-snug">
                <span className="font-mono text-xs text-[#0284C7] mr-2 tabular-nums">
                  {String(qIdx + 1).padStart(2, '0')}.
                </span>
                {q.prompt}
              </h2>
              {answers[qIdx] >= 0 && (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-1" />
              )}
            </div>

            <div className="space-y-2">
              {q.options.map((opt, optIdx) => {
                const selected = answers[qIdx] === optIdx;
                return (
                  <label
                    key={optIdx}
                    className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#F0F9FF] border-[#0284C7] text-[#0F172A]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={selected}
                      onChange={() => handleSelect(qIdx, optIdx)}
                      className="mt-0.5 h-4 w-4 text-[#0284C7] border-[#CBD5E1] focus:ring-[#0284C7]"
                    />
                    <span className="text-sm leading-relaxed">{opt}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}

        {stage === 'post_0d' && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Escala de Carga Cognitiva (Leppink et al., 0 a 10)
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                0 = Discordo totalmente · 10 = Concordo totalmente
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="leppink-intrinsic" className="text-sm text-[#0F172A]">
                    1. Carga Intrínseca: &ldquo;O tema estudado era complexo e exigente por si só.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {leppinkIntrinsic} / 10
                  </span>
                </div>
                <input
                  id="leppink-intrinsic"
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={leppinkIntrinsic}
                  onChange={(e) => setLeppinkIntrinsic(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="leppink-extraneous" className="text-sm text-[#0F172A]">
                    2. Carga Extrânea: &ldquo;As instruções da interface da IA dificultaram meu estudo.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {leppinkExtraneous} / 10
                  </span>
                </div>
                <input
                  id="leppink-extraneous"
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={leppinkExtraneous}
                  onChange={(e) => setLeppinkExtraneous(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="leppink-germane" className="text-sm text-[#0F172A]">
                    3. Carga Germânica: &ldquo;O formato da interação me forçou a integrar os conceitos e entender a fundo.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {leppinkGermane} / 10
                  </span>
                </div>
                <input
                  id="leppink-germane"
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={leppinkGermane}
                  onChange={(e) => setLeppinkGermane(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0]">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Escala de Autoria e Dívida Cognitiva (Kosmyna et al., 1 a 7)
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                1 = Discordo totalmente · 7 = Concordo totalmente
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="kosmyna-authorship" className="text-sm text-[#0F172A]">
                    1. Percepção de Autoria: &ldquo;Sinto que o raciocínio final foi construído por mim, não gerado inteiramente pela ferramenta.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {kosmynaAuthorship} / 7
                  </span>
                </div>
                <input
                  id="kosmyna-authorship"
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={kosmynaAuthorship}
                  onChange={(e) => setKosmynaAuthorship(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="kosmyna-efficacy" className="text-sm text-[#0F172A]">
                    2. Autoeficácia: &ldquo;Sinto-me confiante para explicar Raft ou resolver questões sem usar IA.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {kosmynaSelfEfficacy} / 7
                  </span>
                </div>
                <input
                  id="kosmyna-efficacy"
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={kosmynaSelfEfficacy}
                  onChange={(e) => setKosmynaSelfEfficacy(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <label htmlFor="kosmyna-debt" className="text-sm text-[#0F172A]">
                    3. Dívida Cognitiva (invertida): &ldquo;Sinto que dependeria da IA se tivesse que resolver um problema semelhante agora.&rdquo;
                  </label>
                  <span className="font-mono text-sm font-semibold text-[#0284C7] tabular-nums shrink-0">
                    {kosmynaCognitiveDebt} / 7
                  </span>
                </div>
                <input
                  id="kosmyna-debt"
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={kosmynaCognitiveDebt}
                  onChange={(e) => setKosmynaCognitiveDebt(Number(e.target.value))}
                  className="w-full accent-[#0284C7]"
                />
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="text-sm text-[#DC2626] font-medium" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {submitting ? 'Salvando avaliação...' : meta.cta}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
