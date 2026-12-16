#!/usr/bin/env node
// Single entry point for every package.json script: dispatches on the npm lifecycle event name.
import fs from "node:fs";
import * as Path from "node:path";
import $ from "dax";

// Echo each command before running it, like `set -x`.
$.setPrintCommand(true);

async function run(script: string) {
  console.log(
    `${Path.relative(
      process.cwd(),
      import.meta.filename,
    )}: Running "${script}"`,
  );
  if (!allScripts.some((v) => v === script)) {
    throw new Error(`Unexpected lifecycle event: ${script}`);
  }
  await runners[script]();
}

const runners = {
  async clean() {
    // dax's built-in `rm` is cross-platform and needs no shell.
    await $`rm -rf lib lib-module tsconfig-lib.tsbuildinfo tsconfig-module.tsbuildinfo`;
  },
  async build() {
    await $`tsc --build ./tsconfig-build.json`;
    await $`rm -f lib-module/index.d.ts lib-module/index.d.ts.map`;
  },
  async test() {
    await run("build");
    await $`mocha`;
    // Temporary: both test-runner prototypes run until one is chosen.
    await run("test-vitest");
    await run("test-node");
    await $`tsc --project test/ts`;
    await run("lint");
  },
  // Prototype: vitest.
  async "test-vitest"() {
    await $`vitest run test/vitest`;
  },
  // Prototype: node's built-in test runner, with native TypeScript type-stripping.
  async "test-node"() {
    await $`node --test ${"test/node-test/**/*.test.ts"}`;
  },
  // Each array element is passed as a separate argument, without shell expansion.
  // oxfmt also skips anything in .gitignore (e.g. bundler fixture output).
  lintedPaths: ["src", "test", "scripts"],
  async lint() {
    await $`oxfmt --check ${this.lintedPaths}`;
    await $`oxlint --deny-warnings ${this.lintedPaths}`;
  },
  async format() {
    await $`oxfmt ${this.lintedPaths}`;
  },
  async prepack() {
    /*
     * Make extra-sure that we are producing a clean, valid package for publishing or otherwise.
     * Force a full clean, reinstall of deps, rebuild, and run tests.
     */
    await $`pnpm install --frozen-lockfile`;
    await run("clean");
    await run("test");
  },
  async setup() {
    const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
    pkg.scripts = {};
    allScripts.forEach((script) => {
      pkg.scripts[script] = "node ./scripts/run.ts";
    });
    fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
  },
};

const allScripts = Object.keys(runners).filter(
  (k) => typeof runners[k] === "function",
);

async function main() {
  const script = process.env.npm_lifecycle_event;
  await run(script!);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
