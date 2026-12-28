# rlsmapper agent skill

[`rlsmapper/SKILL.md`](rlsmapper/SKILL.md) teaches your coding agent the rules that keep Supabase RLS in force, and to run `npx rlsmapper scan` before it finishes a change that touches Supabase queries, routes or migrations.

## Add it with one command

```sh
npx skills add Ferhatmedtahar/rlsmapper
```

The [skills](https://skills.sh) installer asks which agents you use, such as Claude Code, Codex or Cursor, and puts the skill where each one looks.

## Or copy the file

Save [`rlsmapper/SKILL.md`](rlsmapper/SKILL.md) as `.claude/skills/rlsmapper/SKILL.md` in your project for Claude Code, or as `.agents/skills/rlsmapper/SKILL.md` for agents that read that folder.

## Or paste a few lines into AGENTS.md

For an agent that doesn't read skills, add this to `AGENTS.md` or `CLAUDE.md`:

```md
## Supabase security
- The secret (service role) key skips RLS. Any code that uses it must check the user with `supabase.auth.getUser()` and filter by their id first.
- Never take a user id from params, the body or form data. Use `user.id` from the session.
- Before you finish a change that touches Supabase queries, routes or migrations, run `npx rlsmapper scan` and fix every ✖ finding.
```
