import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { RAFT_TOPIC_ID } from './data/raftStudy';
import { auth, googleProvider, RESEARCHER_EMAIL } from './lib/firebase';
import {
  completeSession7d,
  createStudySession,
  createUserProfile,
  finishStudyingStage,
  getAssessmentByStage,
  getUserProfile,
  listSessionTurns,
  listUserAssessments,
  listUserSessions,
  moveSessionToWaiting7d,
  researcherUnlock7dNow,
  resolveGroupFromCode,
  sanitizeParticipantCode,
  saveAssessmentRecord,
  startStudyingStage,
} from './lib/studyApi';
import type {
  AssessmentRecord,
  SessionTurn,
  StudyGroup,
  StudyMode,
  StudySession,
  UserProfile,
} from './types/aaia';
import { AssessmentView } from './components/AssessmentView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingView } from './components/OnboardingView';
import { ResearcherDashboard } from './components/ResearcherDashboard';
import { SpecViewer } from './components/SpecViewer';
import { StudyWorkspace } from './components/StudyWorkspace';
import { Waiting7dView } from './components/Waiting7dView';

type AppTab = 'protocol' | 'study' | 'spec' | 'researcher';

function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [activeSession, setActiveSession] = useState<StudySession | null>(null);
  const [activeTurns, setActiveTurns] = useState<SessionTurn[]>([]);
  const [activeTab, setActiveTab] = useState<AppTab>('protocol');
  const [globalError, setGlobalError] = useState<string | null>(null);

  const isResearcher = Boolean(
    user?.email && user.emailVerified !== false && user.email === RESEARCHER_EMAIL
  );

  const loadUserState = useCallback(async (currentUser: User) => {
    const [prof, sesList, asmList] = await Promise.all([
      getUserProfile(currentUser.uid),
      listUserSessions(currentUser.uid),
      listUserAssessments(currentUser.uid),
    ]);
    setProfile(prof);
    setSessions(sesList);
    setAssessments(asmList);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadUserState(nextUser).catch((err) => {
          setGlobalError(err instanceof Error ? err.message : 'Erro ao carregar perfil.');
        });
      } else {
        setProfile(null);
        setSessions([]);
        setAssessments([]);
        setActiveSession(null);
        setActiveTurns([]);
      }
    });
    return () => unsub();
  }, [loadUserState]);

  const handleSignIn = async () => {
    setGlobalError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Falha na autenticação Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('protocol');
  };

  const handleCreateProfileAndSession = async (params: {
    participantCode: string;
    groupCode: string;
    mode: StudyMode;
    explicitGroup?: StudyGroup;
  }) => {
    if (!user) return;
    const code = sanitizeParticipantCode(params.participantCode, user.uid);
    const resolved = params.explicitGroup
      ? { group: params.explicitGroup, groupSource: 'self_test' as const }
      : resolveGroupFromCode(params.groupCode);

    const newProfile = await createUserProfile({
      uid: user.uid,
      participantCode: code,
      role: isResearcher ? 'researcher' : 'participant',
      assignedGroup: resolved.group,
      groupSource: resolved.groupSource,
    });
    setProfile(newProfile);

    const newSession = await createStudySession({
      ownerUid: user.uid,
      participantCode: newProfile.participantCode,
      group: resolved.group,
      mode: params.mode,
      topicId: RAFT_TOPIC_ID,
    });
    setSessions((prev) => [newSession, ...prev]);
    setActiveSession(newSession);
    setActiveTurns([]);
    setActiveTab('study');
  };

  const handleStartNewSession = async (params: {
    groupCode: string;
    mode: StudyMode;
    explicitGroup?: StudyGroup;
  }) => {
    if (!user || !profile) return;
    const resolved = params.explicitGroup
      ? { group: params.explicitGroup, groupSource: 'self_test' as const }
      : resolveGroupFromCode(params.groupCode);

    const newSession = await createStudySession({
      ownerUid: user.uid,
      participantCode: profile.participantCode,
      group: resolved.group,
      mode: params.mode,
      topicId: RAFT_TOPIC_ID,
    });
    setSessions((prev) => [newSession, ...prev]);
    setActiveSession(newSession);
    setActiveTurns([]);
    setActiveTab('study');
  };

  const handleResumeSession = async (session: StudySession) => {
    if (!user) return;
    setActiveSession(session);
    if (session.status === 'studying') {
      const turns = await listSessionTurns(session.id, user.uid);
      setActiveTurns(turns);
    } else {
      setActiveTurns([]);
    }
    setActiveTab('study');
  };

  const handleSubmitPretest = async (payload: {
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
  }) => {
    if (!user || !activeSession) return;
    const record = await saveAssessmentRecord({
      ownerUid: user.uid,
      sessionId: activeSession.id,
      participantCode: activeSession.participantCode,
      group: activeSession.group,
      stage: 'pre',
      ...payload,
    });
    setAssessments((prev) => [...prev, record]);
    const startedAtMs = await startStudyingStage(activeSession.id);
    const updated: StudySession = {
      ...activeSession,
      status: 'studying',
      studyStartedAtMs: startedAtMs,
    };
    setActiveSession(updated);
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleFinishStudy = async () => {
    if (!activeSession) return;
    const { studyEndedAtMs, post7dUnlockAtMs } = await finishStudyingStage(
      activeSession.id,
      activeSession.mode
    );
    const updated: StudySession = {
      ...activeSession,
      status: 'post_0d',
      studyEndedAtMs,
      post7dUnlockAtMs,
    };
    setActiveSession(updated);
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleSubmitPost0d = async (payload: {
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
  }) => {
    if (!user || !activeSession) return;
    const record = await saveAssessmentRecord({
      ownerUid: user.uid,
      sessionId: activeSession.id,
      participantCode: activeSession.participantCode,
      group: activeSession.group,
      stage: 'post_0d',
      ...payload,
    });
    setAssessments((prev) => [...prev, record]);
    await moveSessionToWaiting7d(activeSession.id);
    const updated: StudySession = {
      ...activeSession,
      status: 'waiting_7d',
    };
    setActiveSession(updated);
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleSubmitPost7d = async (payload: {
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
  }) => {
    if (!user || !activeSession) return;
    const record = await saveAssessmentRecord({
      ownerUid: user.uid,
      sessionId: activeSession.id,
      participantCode: activeSession.participantCode,
      group: activeSession.group,
      stage: 'post_7d',
      ...payload,
    });
    setAssessments((prev) => [...prev, record]);
    await completeSession7d(activeSession.id);
    const updated: StudySession = {
      ...activeSession,
      status: 'completed',
    };
    setActiveSession(updated);
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const [takingPost7d, setTakingPost7d] = useState(false);

  const renderStudyStage = () => {
    if (!activeSession) {
      return (
        <OnboardingView
          isSignedIn={Boolean(user)}
          isResearcher={isResearcher}
          authLoading={authLoading || !authReady}
          profile={profile}
          sessions={sessions}
          onSignIn={handleSignIn}
          onCreateProfileAndSession={handleCreateProfileAndSession}
          onStartNewSession={handleStartNewSession}
          onResumeSession={(s) => void handleResumeSession(s)}
        />
      );
    }

    const preRecord = getAssessmentByStage(assessments, activeSession.id, 'pre');

    if (activeSession.status === 'pretest') {
      return (
        <AssessmentView
          session={activeSession}
          stage="pre"
          onSubmit={handleSubmitPretest}
        />
      );
    }

    if (activeSession.status === 'studying') {
      return (
        <StudyWorkspace
          session={activeSession}
          initialTurns={activeTurns}
          isResearcher={isResearcher}
          onSessionUpdated={(updated) => {
            setActiveSession(updated);
            setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
          }}
          onFinishStudy={handleFinishStudy}
        />
      );
    }

    if (activeSession.status === 'post_0d') {
      return (
        <AssessmentView
          session={activeSession}
          stage="post_0d"
          preNormalizedScore={preRecord?.normalizedScore ?? 0}
          onSubmit={handleSubmitPost0d}
        />
      );
    }

    if (activeSession.status === 'waiting_7d' && takingPost7d) {
      return (
        <AssessmentView
          session={activeSession}
          stage="post_7d"
          preNormalizedScore={preRecord?.normalizedScore ?? 0}
          onSubmit={async (payload) => {
            await handleSubmitPost7d(payload);
            setTakingPost7d(false);
          }}
        />
      );
    }

    return (
      <Waiting7dView
        session={activeSession}
        assessments={assessments}
        isResearcher={isResearcher}
        onStartPost7d={() => setTakingPost7d(true)}
        onResearcherUnlockNow={async () => {
          await researcherUnlock7dNow(activeSession.id);
          const updated: StudySession = {
            ...activeSession,
            post7dUnlockAtMs: Date.now(),
          };
          setActiveSession(updated);
          setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        }}
        onBackHome={() => {
          setTakingPost7d(false);
          setActiveTab('protocol');
        }}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#protocol"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('protocol');
            }}
            className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            AAIA · UNIRIO
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => setActiveTab('protocol')}
              className={`hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'protocol' ? 'text-[#0F172A] underline underline-offset-8' : ''
              }`}
            >
              Protocolo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className={`hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'study' ? 'text-[#0F172A] underline underline-offset-8' : ''
              }`}
            >
              Sessão
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('spec')}
              className={`hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'spec' ? 'text-[#0F172A] underline underline-offset-8' : ''
              }`}
            >
              Especificação V3
            </button>
            {isResearcher && (
              <button
                type="button"
                onClick={() => setActiveTab('researcher')}
                className={`hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'researcher' ? 'text-[#0284C7] underline underline-offset-8' : ''
                }`}
              >
                Pesquisador
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-4 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                Sair
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading || !authReady}
                onClick={() => void handleSignIn()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] rounded-lg hover:bg-[#0369A1] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                Entrar com Google
              </button>
            )}
          </div>
        </div>
      </header>

      {globalError && (
        <div className="max-w-7xl mx-auto px-6 pt-4 w-full">
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#DC2626]">
            {globalError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'protocol' && (
          <OnboardingView
            isSignedIn={Boolean(user)}
            isResearcher={isResearcher}
            authLoading={authLoading || !authReady}
            profile={profile}
            sessions={sessions}
            onSignIn={handleSignIn}
            onCreateProfileAndSession={handleCreateProfileAndSession}
            onStartNewSession={handleStartNewSession}
            onResumeSession={(s) => void handleResumeSession(s)}
          />
        )}
        {activeTab === 'study' && renderStudyStage()}
        {activeTab === 'spec' && <SpecViewer />}
        {activeTab === 'researcher' && isResearcher && <ResearcherDashboard />}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>Projeto AAIA · Middleware MCAF · PPGI-UNIRIO</span>
          <span>Dados pseudonimizados em conformidade com a LGPD</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
