import { describe, expect, it } from 'vitest';
import { ContextPacket } from './context.js';
import { invalidContextPacketFixtures, validContextPacketFixture } from '../fixtures/context.js';

describe('ContextPacket', () => {
  it('parses the valid fixture', () => {
    expect(ContextPacket.parse(validContextPacketFixture)).toEqual(validContextPacketFixture);
  });

  it.each(Object.entries(invalidContextPacketFixtures))('rejects %s', (_name, fixture) => {
    expect(() => ContextPacket.parse(fixture)).toThrow();
  });
});
