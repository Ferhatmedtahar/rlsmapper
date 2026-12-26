export const INTEGRATIONS = [
  { name: "CLI", detail: "npx rlsmapper scan", href: "packages/cli" },
  { name: "Two-user test", detail: "npx rlsmapper test", href: "packages/core/src/rules/dynamic" },
  { name: "Pre-commit hook", detail: "rlsmapper scan --staged", href: "integrations/pre-commit" },
  { name: "GitHub Action", detail: "Job summary and SARIF on every pull request", href: "integrations/github-action" },
  { name: "Agent skill", detail: "One SKILL.md for AI editors", href: "integrations/skill/rlsmapper" },
];
