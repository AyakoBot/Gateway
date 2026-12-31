import { GuildChange } from './GuildTracker.js';

export default (guild: { id: string }, change: GuildChange, botId: string): void => {
 if (change === GuildChange.Joined) Object.assign(guild, { joinedBotId: botId });
};
