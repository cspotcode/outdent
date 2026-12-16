# Contributing

## Setup

You need Node.js, pnpm, and Deno. Deno is only used by the end-to-end runtime smoke test. The versions are declared in
`package.json` (`devEngines.runtime`, `packageManager`) and in `mise.toml`.

With [mise](https://mise.jdx.dev), which reads those files:

```shell
mise install
pnpm install
```

mise is optional. Installing the same versions any other way works too.

## Common tasks

| Command                 | What it does                                                                |
| ----------------------- | --------------------------------------------------------------------------- |
| `pnpm test`             | Full check: build, vitest, Deno e2e smoke test, typecheck, lint.            |
| `pnpm run test:unit`    | Same, but without the Deno smoke test (no Deno needed).                     |
| `pnpm run test:e2e`     | Only the runtime smoke tests against the built package.                     |
| `pnpm run test:runtime` | Only tests that execute code (build, vitest, e2e). CI uses this on Windows. |
| `pnpm run typecheck`    | Type declaration test (`test/ts`), plus typecheck `scripts/` and the tests. |
| `pnpm run lint`         | oxfmt check and oxlint.                                                     |
| `pnpm run format`       | Format with oxfmt.                                                          |
| `pnpm run build`        | Compile `src/` to `lib/` (CommonJS) and `lib-module/` (ES modules).         |

All package.json scripts go through [`scripts/run.ts`](scripts/run.ts). Node runs it directly with its built-in
TypeScript support. To add a script, add a runner there and then run `pnpm run setup` to regenerate the package.json
`scripts` block.

To hide formatting-only commits from `git blame`:

```shell
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Changelog

Every PR with a user-visible change adds a bullet under `## Unreleased` at the top of [CHANGELOG.md](CHANGELOG.md).

## Releasing (maintainers)

1. In CHANGELOG.md, rename `## Unreleased` to `## vX.Y.Z (YYYY-MM-DD)` and commit. np requires a clean tree.
2. Run `pnpm exec np <patch|minor|major|X.Y.Z>`. np checks the git state, reinstalls dependencies, runs `pnpm test`,
   bumps the version, tags `vX.Y.Z`, publishes to npm, and pushes. `prepack` also runs the full test suite.
3. np opens a prefilled GitHub release draft. Paste the CHANGELOG section into it and publish.
4. Add a fresh, empty `## Unreleased` section to CHANGELOG.md.
