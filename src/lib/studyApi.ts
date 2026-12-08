import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SEVEN_DAYS_MS } from '../data/raftStudy';
import type {
  AssessmentRecord,
  AssessmentStage,
  FsmState,
  GroupSource,
  McafTurnRequest,
  McafTurnResponse,
  SessionTurn,
  StudyGroup,
  StudyMode,
  StudySession,
  UserProfile,
  UserRole,
} from '../types/aaia';

export function resolveGroupFromCode(rawCode: string): {
  group: StudyGroup;
  groupSource: GroupSource;
} {
  const normalized = rawCode.trim().toUpperCase();
  if (normalized.startsWith('AAIA')) {
    return { group: 'aaia', groupSource: 'code' };
  }
  if (normalized.startsWith('CTRL') || normalized.startsWith('CONTROLE')) {
    return { group: 'control', groupSource: 'code' };
  }
  const randomGroup: StudyGroup = Math.random() < 0.5 ? 'aaia' : 'control';
  return { group: randomGroup, groupSource: 'randomized' };
}

export function sanitizeParticipantCode(raw: string, uid: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (cleaned.length >= 2 && cleaned.length <= 24) {
    return cleaned;
  }
  return `P-${uid.slice(0, 6).toUpperCase()}`;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(params: {
  uid: string;
  participantCode: string;
  role: UserRole;
  assignedGroup: StudyGroup;
  groupSource: GroupSource;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const consentAcceptedAt = new Date().toISOString();
  const payload = {
    uid: params.uid,
    participantCode: params.participantCode,
    role: params.role,
    assignedGroup: params.assignedGroup,
    groupSource: params.groupSource,
    consentAcceptedAt,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', params.uid), payload);
    return {
      ...payload,
      createdAt: consentAcceptedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserSessions(uid: string): Promise<StudySession[]> {
  const path = 'sessions';
  try {
    const q = query(collection(db, 'sessions'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudySession, 'id'>) }));
    return items.sort((a, b) => (b.id > a.id ? 1 : -1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllSessionsForResearcher(): Promise<StudySession[]> {
  const path = 'sessions';
  try {
    const q = query(collection(db, 'sessions'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudySession, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createStudySession(params: {
  ownerUid: string;
  participantCode: string;
  group: StudyGroup;
  mode: StudyMode;
  topicId: string;
}): Promise<StudySession> {
  const sessionId = `ses-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `sessions/${sessionId}`;
  const initialFsmState: FsmState =
    params.group === 'control' ? 'DIRECT_ANSWER' : 'AGUARDANDO_SOLICITACAO';

  const payload = {
    ownerUid: params.ownerUid,
    participantCode: params.participantCode,
    group: params.group,
    mode: params.mode,
    topicId: params.topicId,
    currentFsmState: initialFsmState,
    evasionStreak: 0,
    turnCount: 0,
    status: 'pretest' as const,
    studyStartedAtMs: 0,
    studyEndedAtMs: 0,
    post7dUnlockAtMs: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sessions', sessionId), payload);
    return {
      id: sessionId,
      ownerUid: params.ownerUid,
      participantCode: params.participantCode,
      group: params.group,
      mode: params.mode,
      topicId: params.topicId,
      currentFsmState: initialFsmState,
      evasionStreak: 0,
      turnCount: 0,
      status: 'pretest',
      studyStartedAtMs: 0,
      studyEndedAtMs: 0,
      post7dUnlockAtMs: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function startStudyingStage(sessionId: string): Promise<number> {
  const path = `sessions/${sessionId}`;
  const startedAtMs = Date.now();
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'studying',
      studyStartedAtMs: startedAtMs,
      updatedAt: serverTimestamp(),
    });
    return startedAtMs;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStudyingFsmState(params: {
  sessionId: string;
  currentFsmState: FsmState;
  evasionStreak: number;
  turnCount: number;
}): Promise<void> {
  const path = `sessions/${params.sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', params.sessionId), {
      currentFsmState: params.currentFsmState,
      evasionStreak: params.evasionStreak,
      turnCount: params.turnCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishStudyingStage(sessionId: string, mode: StudyMode): Promise<{
  studyEndedAtMs: number;
  post7dUnlockAtMs: number;
}> {
  const path = `sessions/${sessionId}`;
  const endedAtMs = Date.now();
  const unlockAtMs = mode === 'self_test' ? endedAtMs : endedAtMs + SEVEN_DAYS_MS;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'post_0d',
      studyEndedAtMs: endedAtMs,
      post7dUnlockAtMs: unlockAtMs,
      updatedAt: serverTimestamp(),
    });
    return { studyEndedAtMs: endedAtMs, post7dUnlockAtMs: unlockAtMs };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moveSessionToWaiting7d(sessionId: string): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'waiting_7d',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeSession7d(sessionId: string): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function researcherUnlock7dNow(sessionId: string): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'sessions', sessionId), {
      post7dUnlockAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listSessionTurns(sessionId: string, uid?: string): Promise<SessionTurn[]> {
  const path = `sessions/${sessionId}/turns`;
  try {
    const baseRef = collection(db, 'sessions', sessionId, 'turns');
    const q = uid
      ? query(baseRef, where('ownerUid', '==', uid))
      : query(baseRef, orderBy('turnIndex', 'asc'));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SessionTurn, 'id'>) }));
    return items.sort((a, b) => a.turnIndex - b.turnIndex);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSessionTurn(turn: Omit<SessionTurn, 'id' | 'createdAt'>): Promise<SessionTurn> {
  const turnId = `trn-${String(turn.turnIndex).padStart(4, '0')}-${Date.now()}`;
  const path = `sessions/${turn.sessionId}/turns/${turnId}`;
  const safeContent = (turn.content || ' ').slice(0, 11900);
  const safeWordCount = Math.max(0, Math.min(5000, Math.floor(turn.wordCount || 0)));
  const payload = {
    ...turn,
    content: safeContent,
    wordCount: safeWordCount,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'sessions', turn.sessionId, 'turns', turnId), payload);
    return {
      id: turnId,
      ...turn,
      content: safeContent,
      wordCount: safeWordCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAssessments(uid: string): Promise<AssessmentRecord[]> {
  const path = 'assessments';
  try {
    const q = query(collection(db, 'assessments'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllAssessmentsForResearcher(): Promise<AssessmentRecord[]> {
  const path = 'assessments';
  try {
    const q = query(collection(db, 'assessments'), orderBy('createdAt', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssessmentRecord(
  record: Omit<AssessmentRecord, 'id' | 'createdAt'>
): Promise<AssessmentRecord> {
  const assessmentId = `asm-${record.stage}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `assessments/${assessmentId}`;
  const payload = {
    ...record,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'assessments', assessmentId), payload);
    return {
      id: assessmentId,
      ...record,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function requestMcafTurn(req: McafTurnRequest): Promise<McafTurnResponse> {
  const res = await fetch('/api/mcaf/turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  const rawText = await res.text();
  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json') && rawText.trimStart().startsWith('<')) {
    throw new Error(
      'O servidor retornou HTML em vez de JSON. Verifique se o backend MCAF está ativo na porta 3000.'
    );
  }

  let data: { error?: string } & Partial<McafTurnResponse>;
  try {
    data = JSON.parse(rawText) as { error?: string } & Partial<McafTurnResponse>;
  } catch {
    throw new Error(
      `Resposta inválida do servidor MCAF (HTTP ${res.status}). Tente novamente.`
    );
  }

  if (!res.ok) {
    throw new Error(data?.error || `Falha ao consultar o Middleware MCAF (HTTP ${res.status}).`);
  }
  return data as McafTurnResponse;
}

export function getAssessmentByStage(
  assessments: AssessmentRecord[],
  sessionId: string,
  stage: AssessmentStage
): AssessmentRecord | undefined {
  return assessments.find((a) => a.sessionId === sessionId && a.stage === stage);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
