import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GuildChange } from './GuildTracker.js';
import tagJoin from './tagJoin.js';

test('a joined server carries the id of the bot that joined', () => {
 const guild = { id: '1' };
 tagJoin(guild, GuildChange.Joined, '99');

 assert.deepEqual(guild, { id: '1', joinedBotId: '99' });
});

test('no other change is ever marked as a join', () => {
 Object.values(GuildChange)
  .filter((change) => change !== GuildChange.Joined)
  .forEach((change) => {
   const guild = { id: '1' };
   tagJoin(guild, change, '99');

   assert.deepEqual(guild, { id: '1' }, change);
  });
});
