import type { ChainableCommanderInterface } from '@ayako/utility';

const key = 'guild-members';
const seconds = 15 * 60;

export default (pipeline: ChainableCommanderInterface, servers: Map<string, number>): void => {
 servers.forEach((count, id) => pipeline.hset(key, id, String(count)));
 pipeline.hexpire(key, seconds, 'FIELDS', servers.size, ...servers.keys());
};
