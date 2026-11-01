import { randomUUID } from 'node:crypto';
import { makeMockCase } from '../fixtures/mockCase.js';
const cases = new Map();
const stages = [1, 2, 3];
export function createCase(input, sessionId) { const c = makeMockCase({ id: randomUUID(), sessionId, ...input }); cases.set(c.id, c); return c; }
export function getCase(id) { return cases.get(id); }
export function listCases(sessionId) { return [...cases.values()].filter(c => c.sessionId === sessionId).map(c => ({ id: c.id, title: c.publicCase.title, status: c.status, createdAt: c.createdAt })); }
export function owns(c, sessionId) { return c && c.sessionId === sessionId; }
export function stageUnlocked(c, stage) { if (stage === 1) return true; const prev = stages[stage - 2]; const available = c.evidence.filter(x => x.stage === prev && x.status !== 'failed'); const opened = available.filter(x => c.progress.openedEvidenceIds.includes(x.id)); return opened.length >= Math.ceil(available.length * .6); }
export function dread(c) { const ready = c.evidence.filter(x => x.status !== 'failed'); const opened = ready.filter(x => c.progress.openedEvidenceIds.includes(x.id)); const total = ready.reduce((s, x) => s + x.dreadLevel, 0); return total ? Math.round(100 * opened.reduce((s, x) => s + x.dreadLevel, 0) / total) : 0; }
export function publicCase(c) { return { id: c.id, status: c.status, generationStep: c.generationStep, publicCase: c.publicCase, evidence: c.evidence.map(x => stageUnlocked(c, x.stage) ? { id: x.id, type: x.type, stage: x.stage, dreadLevel: x.dreadLevel, title: x.title, description: x.description, foundAt: x.foundAt, opened: c.progress.openedEvidenceIds.includes(x.id), locked: false } : { id: x.id, type: x.type, stage: x.stage, locked: true }), dread: dread(c), hintsUsed: c.progress.hintsUsed, calmMode: c.calmMode }; }
export function resultPayload(c, attempt = null, surrendered = false) { const correct = surrendered ? false : attempt?.correct; const clueIds = attempt?.cluesReferenced ?? []; return { caseId: c.id, status: surrendered ? 'surrendered' : 'solved', correct, theoryId: attempt?.theoryId ?? null, score: surrendered ? 0 : attempt?.score ?? 0, trueTheory: c.publicCase.theories.find(t => t.id === c.secret.trueTheoryId), explanation: c.secret.explanation, trueTimeline: c.secret.trueTimeline, cluesFound: c.secret.keyClues.filter(k => clueIds.includes(k.clueId)), cluesMissed: c.secret.keyClues.filter(k => !clueIds.includes(k.clueId)), misleading: c.secret.misleading, epilogue: c.secret.epilogue } ; }
export function clearForTests() { cases.clear(); }
