# Pre-commit hook

The hook runs `rlsmapper scan --staged`. It only reports findings in the files you are committing, and it adds the database checks when a migration is staged. It needs no database and no network.

A commit is blocked when a high or critical finding is certain. Skip the hook once with `git commit --no-verify`.

Install rlsmapper in your project first:

```sh
npm install --save-dev rlsmapper
```

Then pick the tool your repo already uses.

## lefthook

Copy [`lefthook.yml`](./lefthook.yml) into your repo, or add its `rlsmapper` command to your own file.

## husky

```sh
npx husky init
cp node_modules/rlsmapper/integrations/pre-commit/husky-pre-commit .husky/pre-commit
```

Or add this line to `.husky/pre-commit`:

```sh
npx --no-install rlsmapper scan --staged
```

## pre-commit framework

```yaml
repos:
  - repo: https://github.com/Ferhatmedtahar/rlsmapper
    rev: v0.1.0
    hooks:
      - id: rlsmapper
```

Removing this folder doesn't affect the CLI or the GitHub Action.
