# AAIA Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & Zero PII:** Every `/sessions/{sessionId}`, `/sessions/{sessionId}/turns/{turnId}`, and `/assessments/{assessmentId}` document is bound to `ownerUid == request.auth.uid` and uses only a pseudonymized `participantCode` (`^[A-Z0-9\-]{2,24}$`), never storing email or full name in Firestore documents.
2. **No Self-Assigned Researcher Privilege:** Users creating `/users/{uid}` cannot assign `role: "researcher"` unless verified as the bootstrapped researcher admin (`request.auth.token.email == 'cosme24horas@gmail.com' && request.auth.token.email_verified == true`).
3. **Immutable Group & Stage Ordering:** Once a `StudySession` is created, `ownerUid`, `participantCode`, `group`, and `createdAt` are immutable. Stage progression strictly follows `pretest -> studying -> post_0d -> waiting_7d -> completed`, and completed sessions are locked against further participant mutations.
4. **Master Gate & Immutable Telemetry:** Turns under `/sessions/{sessionId}/turns/{turnId}` require parent session ownership (`get(...)`), `status == 'studying'`, and are immutable after creation. Assessments require parent session existence/ownership and are immutable after submission.
5. **Server Timestamps & Bounded Payloads:** All `createdAt` / `updatedAt` fields must equal `request.time`; strings, document IDs, and arrays (`answers.size() <= 10`) have explicit size and type bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write:** Any operation when `request.auth == null`.
2. **Unverified email spoofing:** Write with `email: 'cosme24horas@gmail.com'` and `email_verified: false`.
3. **Self-promotion to researcher:** Creating `/users/{uid}` with `role: 'researcher'` by a non-admin UID.
4. **Shadow field injection:** Creating `/sessions/{id}` with an extra ghost key `isApproved: true`.
5. **Owner spoofing:** Creating `/sessions/{id}` with `ownerUid` set to another user's UID.
6. **ID poisoning:** Creating `/sessions/` with a 500-char or slash-containing `sessionId`.
7. **Group switching mid-study:** Updating `/sessions/{id}` to flip `group` from `'control'` to `'aaia'`.
8. **Stage skipping:** Updating `/sessions/{id}` directly from `'pretest'` to `'completed'`.
9. **Terminal state tampering:** Updating a session after `status == 'completed'`.
10. **Client-forged timestamp:** Creating a turn or session with a backdated `createdAt` instead of `request.time`.
11. **Orphaned turn/assessment:** Creating a turn for a nonexistent or unowned `sessionId`.
12. **Unbounded array / type poisoning:** Submitting `answers` with 50 items or string elements in `/assessments/{id}`.
