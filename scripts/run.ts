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
  /** The full gate (CI on ubuntu, prepack, np): runtime tests + static checks. Requires deno. */
  async test() {
    await run("build");
    await unitTests();
    await e2eTests();
    await run("typecheck");
    await run("lint");
  },
  /** For contributors without deno: the full gate minus the runtime smoke tests. */
  async "test:unit"() {
    await run("build");
    await unitTests();
    await run("typecheck");
    await run("lint");
  },
  /** Runtime smoke tests against the built package. */
  async "test:e2e"() {
    await run("build");
    await e2eTests();
  },
  /**
   * Only the tests that execute code: no typecheck, no lint, since those are platform-independent.
   * CI runs this on Windows; the full `test` runs on ubuntu.
   */
  async "test:runtime"() {
    await run("build");
    await unitTests();
    await e2eTests();
  },
  async typecheck() {
    // Compile-only test of our published type declarations, as a consumer sees them
    await $`tsc --project test/ts`;
    // Code that the build never compiles: dev scripts and vitest tests
    await $`tsc --project scripts`;
    await $`tsc --project test`;
  },
  // Each array element is passed as a separate argument, without shell expansion.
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

async function unitTests() {
  // vitest: specs, module-format and bundler compat tests
  await $`vitest run`;
}

async function e2eTests() {
  if (!(await $.commandExists("deno"))) {
    throw new Error(
      "deno is required for the e2e tests. Install it with `mise install` (see mise.toml), " +
        "or run `pnpm run test:unit` to skip the runtime smoke tests.",
    );
  }
  await $`deno run --no-prompt --allow-read test/e2e/deno/smoke.ts`;
}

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
