export type StudyGroup = 'aaia' | 'control';
export type StudyMode = 'self_test' | 'pilot' | 'dissertation';
export type UserRole = 'participant' | 'researcher';
export type GroupSource = 'code' | 'randomized' | 'self_test';

export type FsmState =
  | 'AGUARDANDO_SOLICITACAO'
  | 'INTERCEPTACAO_RF01'
  | 'AGUARDANDO_TENTATIVA'
  | 'AVALIANDO_LACUNA'
  | 'SELECIONANDO_ANDAIME'
  | 'CONSOLIDANDO_MEMORIA'
  | 'DIRECT_ANSWER';

export type AttemptClassification =
  | 'none'
  | 'question'
  | 'valid_attempt'
  | 'partial_attempt'
  | 'incorrect_attempt'
  | 'evasion'
  | 'direct_mode';

export type SessionStatus = 'pretest' | 'studying' | 'post_0d' | 'waiting_7d' | 'completed';
export type AssessmentStage = 'pre' | 'post_0d' | 'post_7d';

export interface UserProfile {
  uid: string;
  participantCode: string;
  role: UserRole;
  assignedGroup: StudyGroup;
  groupSource: GroupSource;
  consentAcceptedAt: string;
  createdAt?: unknown;
}

export interface StudySession {
  id: string;
  ownerUid: string;
  participantCode: string;
  group: StudyGroup;
  mode: StudyMode;
  topicId: string;
  currentFsmState: FsmState;
  evasionStreak: number;
  turnCount: number;
  status: SessionStatus;
  studyStartedAtMs: number;
  studyEndedAtMs: number;
  post7dUnlockAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SessionTurn {
  id: string;
  ownerUid: string;
  sessionId: string;
  turnIndex: number;
  role: 'user' | 'assistant';
  content: string;
  fsmStateBefore: FsmState;
  fsmStateAfter: FsmState;
  scaffoldLevel: number;
  reflectionLatencyMs: number;
  wordCount: number;
  attemptClassification: AttemptClassification;
  createdAt?: unknown;
}

export interface AssessmentRecord {
  id: string;
  ownerUid: string;
  sessionId: string;
  participantCode: string;
  group: StudyGroup;
  stage: AssessmentStage;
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
  createdAt?: unknown;
}

export interface McafTurnRequest {
  sessionId: string;
  group: StudyGroup;
  currentFsmState: FsmState;
  evasionStreak: number;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface McafTurnResponse {
  reply: string;
  fsmStateBefore: FsmState;
  fsmStateAfter: FsmState;
  scaffoldLevel: number;
  attemptClassification: AttemptClassification;
  diagnosticNote: string;
  evasionStreak: number;
  guardrailUnlocked: boolean;
  wordCount: number;
}
