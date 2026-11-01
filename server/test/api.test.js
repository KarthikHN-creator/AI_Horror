import { before, test } from 'node:test';
import assert from 'node:assert/strict';
process.env.NODE_ENV = 'test';
const { app } = await import('../src/index.js');
const { default: request } = await import('supertest');
let agent;
let caseId;
before(async () => {
  agent = request.agent(app);
  const created = await agent.post('/api/cases').send({ scenario: 'A family moves into an old house near the river', difficulty: 'medium', calmMode: false });
  assert.equal(created.status, 202);
  caseId = created.body.data.caseId;
});
test('health endpoint responds', async () => { const r = await request(app).get('/api/health'); assert.equal(r.status, 200); });
test('case details require warning acknowledgment and never expose secret fields', async () => {
  const blocked = await agent.get(`/api/cases/${caseId}`); assert.equal(blocked.status, 403);
  await agent.post(`/api/cases/${caseId}/acknowledge`).send({});
  const r = await agent.get(`/api/cases/${caseId}`); assert.equal(r.status, 200);
  const serialized = JSON.stringify(r.body);
  for (const secret of ['trueTheoryId', 'trueTimeline', 'explanation', 'misleading']) assert.equal(serialized.includes(secret), false);
  assert.equal(r.body.data.evidence.some(e => e.locked && e.title), false);
  const otherSession = request.agent(app);
  assert.equal((await otherSession.get(`/api/cases/${caseId}`)).status, 403);
});
test('stage two evidence stays locked until stage one is opened enough', async () => {
  let r = await agent.get(`/api/cases/${caseId}`); const locked = r.body.data.evidence.find(e => e.stage === 2); assert.equal(locked.locked, true);
  for (const e of r.body.data.evidence.filter(x => x.stage === 1).slice(0, 2)) await agent.get(`/api/cases/${caseId}/evidence/${e.id}`);
  r = await agent.get(`/api/cases/${caseId}`); assert.equal(r.body.data.evidence.some(e => e.stage === 2 && !e.locked), true);
});
test('hints stop at three and a confirmed accusation resolves only once', async () => {
  for (let i = 0; i < 3; i++) assert.equal((await agent.post(`/api/cases/${caseId}/hint`).send({})).status, 200);
  assert.equal((await agent.post(`/api/cases/${caseId}/hint`).send({})).status, 409);
  const solved = await agent.post(`/api/cases/${caseId}/accuse`).send({ theoryId: 'spirit', reasoning: 'The door opens while every person is elsewhere.' });
  assert.equal(solved.status, 200);
  assert.equal(solved.body.data.trueTheory.id, 'spirit');
  assert.equal((await agent.post(`/api/cases/${caseId}/accuse`).send({ theoryId: 'spirit', reasoning: 'This cannot be changed now.' })).status, 409);
  assert.equal((await request(app).get(`/api/cases/${caseId}/result`)).status, 200);
});
