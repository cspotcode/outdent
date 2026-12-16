import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as Path from "node:path";
import { describe, it } from "node:test";
import webpack from "webpack";

const require = createRequire(import.meta.url);
const repoRoot = Path.join(import.meta.dirname, "..", "..");
const fixtureDir = Path.join(import.meta.dirname, "../fixture/webpack-project");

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
    it("bundles outdent", { timeout: 4000 }, async () => {
      // Bundle into a temp dir, so test/package.json's "type": "module" doesn't apply to the CJS output.
      const outDir = fs.mkdtempSync(Path.join(os.tmpdir(), "outdent-webpack-"));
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
      assert.equal(
        require(Path.join(outDir, "main.cjs")).default,
        "Webpack output",
      );
    });
  });
});
