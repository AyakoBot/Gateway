import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GatewayDispatchEvents } from 'discord-api-types/v10';

import tagRecipient from './tagRecipient.js';

test('dm message create gets the receiving bot id', () => {
 assert.deepEqual(tagRecipient(GatewayDispatchEvents.MessageCreate, { id: '1' }, '99'), {
  id: '1',
  recipientId: '99',
 });
});

test('dm message update gets the receiving bot id', () => {
 assert.equal(
  tagRecipient(GatewayDispatchEvents.MessageUpdate, { id: '1' }, '99').recipientId,
  '99',
 );
});

test('guild messages stay untouched', () => {
 const d = { id: '1', guild_id: '5' };
 assert.equal(tagRecipient(GatewayDispatchEvents.MessageCreate, d, '99'), d);
});

test('other events stay untouched', () => {
 const d = { id: '1' };
 assert.equal(tagRecipient(GatewayDispatchEvents.ChannelCreate, d, '99'), d);
});
