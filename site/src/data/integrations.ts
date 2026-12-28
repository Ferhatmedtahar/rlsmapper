export const INTEGRATIONS = [
  {
    name: "CLI",
    icon: "terminal",
    detail: "Scan the whole project and get a score out of 100.",
    command: "npx rlsmapper scan",
    href: "packages/cli",
  },
  {
    name: "Pre-commit hook",
    icon: "git",
    detail: "Blocks a commit that adds a new hole. Works with Husky, lefthook or a plain git hook.",
    command: "rlsmapper scan --staged",
    href: "integrations/pre-commit",
  },
  {
    name: "GitHub Actions",
    icon: "githubactions",
    detail: "A comment and code scanning alerts on every pull request.",
    command: "uses: Ferhatmedtahar/rlsmapper/integrations/github-action@main",
    href: "integrations/github-action",
  },
  {
    name: "GitLab CI",
    icon: "gitlab",
    detail: "Fails the pipeline when a merge request adds a hole.",
    command: "npx rlsmapper scan --fail-on high",
    href: "integrations/gitlab-ci",
  },
  {
    name: "Two-user test",
    icon: "",
    detail: "Signs in two test users on your local Supabase and tries to read each other's rows.",
    command: "npx rlsmapper test",
    href: "packages/core/src/rules/dynamic",
  },
];

export const AGENTS = [
  { name: "Claude Code", icon: "claude-color" },
  { name: "Codex", icon: "codex-color" },
  { name: "Cursor", icon: "cursor" },
  { name: "Gemini CLI", icon: "gemini-color" },
  { name: "GitHub Copilot", icon: "githubcopilot" },
  { name: "Windsurf", icon: "windsurf" },
];
