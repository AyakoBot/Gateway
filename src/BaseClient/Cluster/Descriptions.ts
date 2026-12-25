import splitByThousand from '../../Util/splitByThousand.js';

const counted = (value: number, one: string, many: string) =>
 `\`${splitByThousand(value)} ${value === 1 ? one : many}\``;

const pluginBio = (tagline: string, guilds: number, members: number, users?: number) =>
 `**${tagline}**
Installed on ${counted(guilds, 'Server', 'Servers')}${
  users === undefined ? '' : ` / ${counted(users, 'User', 'Users')}`
 }
Managing ${counted(members, 'Member', 'Members')}

https://ayakobot.com
https://support.ayakobot.com
`;

export default (
 guilds: number,
 members: number,
 // eslint-disable-next-line @typescript-eslint/naming-convention
 app?: { approximate_user_install_count?: number },
) => ({
 MAIN_TOKEN: `**Your go-to, free-to-access, management, and automation Discord Bot!**
Installed on \`${splitByThousand(guilds)} Servers\` / \`${splitByThousand(app?.approximate_user_install_count ?? 0)} Users\` 
Managing \`${splitByThousand(members)} Members\`

https://ayakobot.com
https://support.ayakobot.com
`,
 TICKET_TOKEN: pluginBio(
  'Ayako Ticketing: support tickets in channels, threads or DMs',
  guilds,
  members,
 ),
 ECONOMY_TOKEN: pluginBio(
  'Ayako Economy: a server currency with a shop and role rewards',
  guilds,
  members,
 ),
 CUSTOM_ROLES_TOKEN: pluginBio(
  'Ayako Custom Roles: members create and style their own roles',
  guilds,
  members,
 ),
 CONFESSIONS_TOKEN: pluginBio(
  'Ayako Confessions: anonymous confessions with staff review',
  guilds,
  members,
 ),
 WELCOME_TOKEN: pluginBio(
  'Ayako Welcome: welcome and goodbye messages in your own designs',
  guilds,
  members,
 ),
 INFO_TOKEN: pluginBio(
  'Ayako Info: look up users, servers, roles and more',
  guilds,
  members,
  app?.approximate_user_install_count ?? 0,
 ),
 AFK_TOKEN: pluginBio('Ayako AFK: AFK statuses that answer mentions for you', guilds, members),
 REMINDERS_TOKEN: pluginBio(
  'Ayako Reminders: reminders delivered to your DMs',
  guilds,
  members,
  app?.approximate_user_install_count ?? 0,
 ),
 BUMP_REMINDERS_TOKEN: pluginBio(
  'Ayako Bump Reminders: a ping when your server can be bumped again',
  guilds,
  members,
 ),
 GIVEAWAYS_TOKEN: pluginBio(
  'Ayako Giveaways: giveaways with personal prizes and bonus entries',
  guilds,
  members,
 ),
 RP_TOKEN: pluginBio(
  'Ayako RP: roleplay actions like hugs and pats, with anime GIFs',
  guilds,
  members,
  app?.approximate_user_install_count ?? 0,
 ),
 BOOSTERS_TOKEN: pluginBio(
  'Ayako Boosters: Booster-Roles, milestones and a leaderboard for your Server Boosters',
  guilds,
  members,
 ),
 VERIFICATION_TOKEN: pluginBio(
  'Ayako Verification: new members solve a captcha before they get in',
  guilds,
  members,
 ),
 LEVELING_TOKEN: pluginBio(
  'Ayako Levelling: XP for chatting and voice, with level roles and leaderboards',
  guilds,
  members,
 ),
 VOICE_HUBS_TOKEN: pluginBio(
  'Ayako Voice Hubs: members get their own voice channel when they join a hub',
  guilds,
  members,
 ),
 SUGGESTIONS_TOKEN: pluginBio(
  'Ayako Suggestions: members suggest, everyone votes, your team decides',
  guilds,
  members,
 ),
 AUTO_RESPONDER_TOKEN: pluginBio(
  'Ayako Auto Responder & React: replies and reactions to the words you choose',
  guilds,
  members,
 ),
 STICKY_TOKEN: pluginBio(
  'Ayako Sticky: roles that survive a rejoin and messages that stay at the bottom',
  guilds,
  members,
 ),
 LOGGING_TOKEN: pluginBio(
  'Ayako Logs: see what changes in your server and who changed it',
  guilds,
  members,
 ),
 CATEGORY_ROLES_TOKEN: pluginBio(
  'Ayako Category Roles: divider roles that keep member profiles tidy',
  guilds,
  members,
 ),
});
