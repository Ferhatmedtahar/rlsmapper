export const SKILL_TABS = [
  {
    id: "command",
    label: "One command",
    note: "The skills installer asks which agents you use and puts the skill where each one looks.",
    lang: "bash",
    code: "npx skills add Ferhatmedtahar/rlsmapper",
  },
  {
    id: "file",
    label: "Copy the file",
    note: "Save SKILL.md in your agent's skills folder, for example in Claude Code:",
    lang: "bash",
    code: "mkdir -p .claude/skills/rlsmapper\ncurl -o .claude/skills/rlsmapper/SKILL.md \\\n  https://raw.githubusercontent.com/Ferhatmedtahar/rlsmapper/main/skills/rlsmapper/SKILL.md",
  },
  {
    id: "agents",
    label: "AGENTS.md",
    note: "For an agent that doesn't read skills, paste this into AGENTS.md or CLAUDE.md:",
    lang: "md",
    code: `## Supabase security
- The secret (service role) key skips RLS. Any code that uses it must check the user with \`supabase.auth.getUser()\` and filter by their id first.
- Never take a user id from params, the body or form data. Use \`user.id\` from the session.
- Before you finish a change that touches Supabase queries, routes or migrations, run \`npx rlsmapper scan\` and fix every ✖ finding.`,
  },
];
