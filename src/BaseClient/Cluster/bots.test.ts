import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GatewayIntentBits } from 'discord-api-types/v10';

import { baseKey, bots, DedupeLens, listsMembers, priorityOf } from './bots.js';

test('message events let the content bot beat a members-only bot', () => {
 assert.ok(
  priorityOf('TICKET_TOKEN', DedupeLens.Content) <
   priorityOf('CUSTOM_ROLES_TOKEN', DedupeLens.Content),
 );
});

test('member events keep the members bot ahead of the content bot', () => {
 assert.ok(
  priorityOf('CUSTOM_ROLES_TOKEN', DedupeLens.Members) <
   priorityOf('TICKET_TOKEN', DedupeLens.Members),
 );
});

test('the main bot outranks every plugin bot under both lenses', () => {
 [DedupeLens.Members, DedupeLens.Content].forEach((lens) => {
  assert.equal(priorityOf(baseKey, lens), 0);
  assert.ok(priorityOf('TICKET_TOKEN', lens) > 0);
 });
});

test('every bot receives direct messages', () => {
 bots.forEach((bot) =>
  assert.ok((bot.intents & GatewayIntentBits.DirectMessages) !== 0, bot.key),
 );
});

test('no two bots share a priority, so a shared server publishes each event once', () => {
 Object.values(DedupeLens).forEach((lens) => {
  const priorities = bots.map((bot) => bot.priority[lens]);

  assert.equal(new Set(priorities).size, bots.length, lens);
 });
});

test('every plugin bot logs its joins and leaves in a thread of its own', () => {
 const threads = bots.filter((bot) => bot.key !== baseKey).map((bot) => bot.guildLogThread);

 assert.equal(threads.filter(Boolean).length, bots.length - 1);
 assert.equal(new Set(threads).size, bots.length - 1);
});

test('only bots that may list members claim the member list of a server', () => {
 assert.equal(listsMembers(GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers), true);
 assert.equal(listsMembers(GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages), false);
});
