## Unreleased

* **Breaking:** the published JavaScript now targets ES2015 instead of ES5. Every supported runtime and bundler handles ES2015. Both the CommonJS (`lib/`) and ES module (`lib-module/`) builds are still published.
* Removed the fallback for environments without `WeakMap`. Every ES2015 engine has `WeakMap`, so the fallback could no longer run.
* Fix: interpolated values are now converted to strings the same way an untagged template literal does it (`toString()` is preferred over `valueOf()`). Thanks @JohnAdib! (#28)
* outdent is no longer published to [JSR](https://jsr.io/@cspotcode/outdent) or [deno.land/x](https://deno.land/x/outdent), which is now read-only. Deno users can import it from npm: `import outdent from "npm:outdent";`

## v0.8.0

<!-- Previously mislabeled v0.7.2; that version was never released. -->

* Update README
* Publish to [deno.land/x](https://deno.land/x/outdent)
* Internal: build the CommonJS and ES module outputs from one composite TypeScript build

## v0.7.1

* Fix typo in README

## v0.7.0

* Improve internal caching.  outdent will avoid re-computing indentation removal in more situations.
* Add `newline` option for normalizing newlines in template literals.

## v0.6.0

* Adds missing tsconfig files to npm packages.  These will be picked up if / when someone steps their debugger into `outdent`'s source.
* Enable declarationMap: "Go to declaration" should jump to the appropriate source code location.
* Fixes webpack bundling support.

## 0.5.0

* Adds `string` method for removing indentation from plain strings (thanks @treshugart [#8](https://github.com/cspotcode/outdent/pull/8))

---

I didn't maintain a changelog before this point, sorry!
