import { baseKey } from '../../Cluster/bots.js';

import { DedupeVerdict } from './guildLeave.js';

export default (isShared: (guildId: string) => boolean) => ({
 addPresence: async () => undefined,
 isShared,
 presenceOf: async () => [baseKey, 'TICKET_TOKEN'],
 removePresence: async () => DedupeVerdict.Drop,
 startPresenceSync: () => undefined,
});
