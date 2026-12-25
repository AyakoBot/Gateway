import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { ChannelFlags, GatewayDispatchEvents, MessageFlags } from 'discord-api-types/v10';

import * as bots from '../../Cluster/bots.js';

import dedupeKey from './dedupeKey.js';
import { DedupeVerdict } from './guildLeave.js';
import fakePresence from './presence.fake.js';

const markers = new Map<string, string>();

mock.module('../Cache.js', () => ({
 default: {
  cacheDb: {
   set: async (key: string, value: string, ...args: unknown[]) => {
    if (args.includes('NX') && markers.has(key)) return null;
    markers.set(key, value);
    return 'OK';
   },
  },
 },
}));
const actAs = (key: string) =>
 mock.module('../../Cluster/bots.js', () => ({
  ...bots,
  dedupeEnabled: true,
  currentKey: key,
  currentBot: bots.byKey(key),
 }));

actAs(bots.baseKey);
mock.module('./presence.js', () => fakePresence(() => true));

const { dedupe } = await import('./index.js');

const event = (t: GatewayDispatchEvents, d: object) =>
 // eslint-disable-next-line @typescript-eslint/naming-convention
 ({ t, d: { id: 'c', guild_id: 'g', ...d } }) as never;

const full = { name: 'general', flags: 0 };
const hidden = { name: '___hidden___', flags: ChannelFlags.ChannelObfuscated };

/* eslint-disable @typescript-eslint/naming-convention */
const link = {
 edited_timestamp: null,
 flags: 0,
 content: 'a link',
 embeds: [{ title: 'its preview' }],
 referenced_message: { id: 'r', content: 'the question', attachments: [{ id: 'a' }] },
};
const textless = {
 ...link,
 content: '',
 embeds: [],
 referenced_message: { id: 'r', content: '', attachments: [] },
};
/* eslint-enable @typescript-eslint/naming-convention */

beforeEach(() => {
 markers.clear();
 actAs(bots.baseKey);
});

for (const t of [GatewayDispatchEvents.ChannelCreate, GatewayDispatchEvents.ChannelDelete]) {
 test(`${t} counts once, whatever each bot may see of the channel`, () => {
  assert.equal(dedupeKey(event(t, full)), dedupeKey(event(t, hidden)));
 });

 test(`${t} from a bot that cannot see the channel waits for a better one`, async () => {
  const verdict = dedupe(event(t, hidden));
  setTimeout(() => markers.set(`gw:dedupe:${t}:c`, 'TICKET_TOKEN'), 1500);

  assert.equal(await verdict, DedupeVerdict.Drop);
 });

 test(`${t} still arrives when no bot can see the channel`, async () => {
  assert.equal(await dedupe(event(t, hidden)), DedupeVerdict.Process);
 });
}

test('both versions of a channel update get through', () => {
 const t = GatewayDispatchEvents.ChannelUpdate;
 assert.notEqual(dedupeKey(event(t, full)), dedupeKey(event(t, hidden)));
});

test('a message update counts once, whether or not a bot may read the text', () => {
 const t = GatewayDispatchEvents.MessageUpdate;
 assert.equal(dedupeKey(event(t, link)), dedupeKey(event(t, textless)));
});

test('the next change of the same message is an event of its own', () => {
 const t = GatewayDispatchEvents.MessageUpdate;
 const first = dedupeKey(event(t, link));

 assert.notEqual(first, dedupeKey(event(t, { ...link, flags: MessageFlags.HasThread })));
 assert.notEqual(first, dedupeKey(event(t, { ...link, pinned: true })));
});

test('a bot that may not read the text lets a slower one that may go first', async () => {
 actAs('AFK_TOKEN');
 const t = GatewayDispatchEvents.MessageCreate;
 const verdict = dedupe(event(t, { ...textless, id: 'seen' }));
 setTimeout(() => markers.set(`gw:dedupe:${t}:seen`, 'TICKET_TOKEN'), 300);

 assert.equal(await verdict, DedupeVerdict.Drop);
});

test('a bot that may read the text does not wait that long', async () => {
 actAs('TICKET_TOKEN');
 const t = GatewayDispatchEvents.MessageCreate;
 const verdict = dedupe(event(t, { ...link, id: 'read' }));
 setTimeout(() => markers.set(`gw:dedupe:${t}:read`, 'AFK_TOKEN'), 300);

 assert.equal(await verdict, DedupeVerdict.Process);
});

test('a message without its text still arrives when no other bot sees the channel', async () => {
 actAs('AFK_TOKEN');
 const verdict = await dedupe(
  event(GatewayDispatchEvents.MessageCreate, { ...textless, id: 'alone' }),
 );

 assert.equal(verdict, DedupeVerdict.Process);
});

test('an interaction belongs to one bot and has nothing to wait for', () => {
 assert.equal(dedupeKey(event(GatewayDispatchEvents.InteractionCreate, {})), null);
});
