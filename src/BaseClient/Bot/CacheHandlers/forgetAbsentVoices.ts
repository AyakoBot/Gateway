/* eslint-disable no-console */
import redis from '../Cache.js';

type VoiceSnapshot = {
 guildId: string;
 takenAt: number;
 present: Set<string>;
 unseenChannels: Set<string>;
};

const settleMs = 60000;

const forgetIfSettled = async (guildId: string, userId: string, takenAt: number) => {
 const times = await redis.voices.getTimes(guildId, userId);
 if (Math.max(...times) > takenAt - settleMs) return;

 await redis.voices.del(guildId, userId);
};

export default async ({ guildId, takenAt, present, unseenChannels }: VoiceSnapshot) => {
 try {
  const absent = (await redis.voices.getAll(guildId)).filter(
   (voice) =>
    voice.channel_id && !present.has(voice.user_id) && !unseenChannels.has(voice.channel_id),
  );

  await Promise.all(absent.map((voice) => forgetIfSettled(guildId, voice.user_id, takenAt)));
 } catch (err) {
  console.error('[Voice] Failed to forget absent members:', err);
 }
};
