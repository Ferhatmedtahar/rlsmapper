# Publishing to npm

Only one package is published: `rlsmapper` (from `packages/cli`). The core is bundled into it, so there is no `@rlsmapper/core` on npm. The name `rlsmapper` was free on npm on Dec 26, 2026.

## By hand

```sh
pnpm install
pnpm test
cd packages/cli
npm login                 # turn on 2FA for your npm account first
npm publish --dry-run     # check the file list: dist, README.md, LICENSE, package.json
npm publish
```

`npm publish` runs `prepack`, which copies the root README and LICENSE into the package and builds `dist/` with tsup.

Then check it from a clean folder:

```sh
npx rlsmapper@0.1.0 --version
```

## From GitHub Actions (optional, adds provenance)

`.github/workflows/release.yml` publishes when you run it by hand from the Actions tab. It needs an npm automation token saved as the repository secret `NPM_TOKEN`, and it signs the package with npm provenance, which shows on the npm page that it was built from this repository.

## After the first release

- Pin the GitHub Action examples to the release commit instead of `main`.
- The pre-commit framework example uses `rev: v0.1.0`, so tag the release: `git tag v0.1.0 && git push origin v0.1.0`.
- Next versions: bump `version` in `packages/cli/package.json`, then publish again.
