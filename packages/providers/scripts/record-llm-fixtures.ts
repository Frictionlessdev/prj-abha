/**
 * Regenerates packages/providers/fixtures/llm/ by running a small, fixed
 * set of synthetic requests against the live Anthropic API in 'record'
 * mode. Requires a real ANTHROPIC_API_KEY - never run in CI, only by a
 * human refreshing fixtures after a deliberate change (e.g. a new model,
 * a prompt change for one of the recorded purposes).
 *
 * Synthetic data only (CLAUDE.md rule 1) - every request here must stay
 * free of real names, phone numbers or student data, since the fixtures
 * this writes are committed to git.
 */
import Anthropic from '@anthropic-ai/sdk';
import { createLlmGateway } from '../src/gateway.js';
import { createInMemoryLedger } from '../src/ledger.js';
import { createDefaultPiiGuard } from '../src/pii-guard.js';
import { createFileFixtureStore } from '../src/record-replay.js';
import type { LlmRequest } from '../src/llm.js';

const API_KEY = process.env.ANTHROPIC_API_KEY;
if (!API_KEY || API_KEY.trim() === '') {
  throw new Error('record-llm-fixtures: ANTHROPIC_API_KEY is required - this writes real recorded responses, never run without a key.');
}

const REQUESTS: LlmRequest[] = [
  {
    purpose: 'tutor.turn',
    tier: 'small',
    system: [{ type: 'text', text: 'You are a patient, Socratic Grade 8 tutor. Never give the answer outright.' }],
    messages: [{ role: 'user', content: 'What is 2 + 2?' }],
    maxTokens: 200,
  },
  {
    purpose: 'digest.parent',
    tier: 'mid',
    system: [{ type: 'text', text: "Summarise a student's day for a parent in under 120 words, in English." }],
    messages: [
      { role: 'user', content: 'Synthetic lesson facts: covered fractions, 8/10 practice correct, struggled with mixed numbers.' },
    ],
    maxTokens: 300,
    stream: true,
  },
];

async function main(): Promise<void> {
  const ledger = createInMemoryLedger();
  const fixtureStore = createFileFixtureStore();
  const gateway = createLlmGateway({
    clientFactory: () => new Anthropic({ apiKey: API_KEY }),
    ledger,
    spendReader: ledger,
    piiGuard: createDefaultPiiGuard(),
    fixtureStore,
    clock: () => new Date(),
    providerMode: 'record',
    allowOverspend: false,
    fallbacksEnabled: false,
    inferenceGeo: 'global',
  }).withContext({ schoolId: '00000000-0000-0000-0000-000000000000' });

  for (const req of REQUESTS) {
    if (req.stream) {
      process.stdout.write(`recording stream fixture for ${req.purpose}...\n`);
      for await (const _event of gateway.stream(req)) {
        // draining the stream is what triggers the fixture write; nothing to do with each event here
      }
    } else {
      process.stdout.write(`recording complete fixture for ${req.purpose}...\n`);
      await gateway.complete(req);
    }
  }

  process.stdout.write(`done - ${REQUESTS.length} fixture(s) written to packages/providers/fixtures/llm/\n`);
}

void main();
