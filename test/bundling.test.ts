import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as Path from "node:path";
import { pathToFileURL } from "node:url";
import * as esbuild from "esbuild";
import { describe, expect, it } from "vitest";
import webpack from "webpack";

const require = createRequire(import.meta.url);
const repoRoot = Path.join(import.meta.dirname, "..");
const fixtureDir = Path.join(import.meta.dirname, "fixture/bundler-project");
const expected = "Bundled output";

// Bundle into a temp dir, so test/package.json's "type": "module" doesn't apply to the output.
function makeOutDir(bundler: string) {
  return fs.mkdtempSync(Path.join(os.tmpdir(), `outdent-${bundler}-`));
}

function runWebpack(config: webpack.Configuration): Promise<void> {
  return new Promise((resolve, reject) => {
    webpack(config, (err, stats) => {
      if (err) return reject(err);
      if (stats!.hasErrors() || stats!.hasWarnings()) {
        const info = stats!.toJson();
        return reject(
          new Error(
            JSON.stringify(info.errors!.length ? info.errors : info.warnings),
          ),
        );
      }
      resolve();
    });
  });
}

describe("Code bundlers", () => {
  describe("Webpack", () => {
    // webpack prefers the "module" field, which exercises the harmony-modules path in src/index.ts
    // where module.exports is read-only.
    it("bundles outdent", { timeout: 10000 }, async () => {
      const outDir = makeOutDir("webpack");
      await runWebpack({
        context: fixtureDir,
        entry: "./entry",
        output: {
          libraryTarget: "commonjs",
          path: outDir,
          filename: "main.cjs",
        },
        mode: "development",
        devtool: false,
        target: "node",
        resolve: { alias: { outdent: repoRoot } },
      });
      expect(require(Path.join(outDir, "main.cjs")).default).toBe(expected);
    });
  });

  describe("esbuild", () => {
    it("bundles the CommonJS build into CommonJS output", async () => {
      const outfile = Path.join(makeOutDir("esbuild-cjs"), "main.cjs");
      const result = await esbuild.build({
        entryPoints: [Path.join(fixtureDir, "entry.js")],
        bundle: true,
        platform: "node",
        format: "cjs",
        // platform: node reads "main" first, i.e. lib/
        alias: { outdent: repoRoot },
        outfile,
        logLevel: "silent",
      });
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(require(outfile).default).toBe(expected);
    });

    it("bundles the ES module build into ES module output", async () => {
      const outfile = Path.join(makeOutDir("esbuild-esm"), "main.mjs");
      const result = await esbuild.build({
        entryPoints: [Path.join(fixtureDir, "entry.js")],
        bundle: true,
        platform: "neutral",
        format: "esm",
        // Read "module" (lib-module/), like browser-targeting bundles do
        mainFields: ["module", "main"],
        alias: { outdent: repoRoot },
        outfile,
        logLevel: "silent",
      });
      expect(result.errors).toEqual([]);
      // Known, pre-existing: lib-module/index.js keeps the guarded `module.exports = …` CommonJS interop
      // (see src/index.ts), which esbuild flags in ESM. Removing that hack is a Future task in the plan.
      // Fail on anything else.
      expect(
        result.warnings.filter(
          (w) => !w.text.startsWith('The CommonJS "module" variable'),
        ),
      ).toEqual([]);
      expect((await import(pathToFileURL(outfile).href)).default).toBe(
        expected,
      );
    });
  });
});
