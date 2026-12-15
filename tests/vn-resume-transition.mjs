import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Chrome aborts a cross-document view transition (pageerror "ViewTransition opt-in disabled")
// when the page being left opts in and the destination does not. Keep the résumé's opt-in
// identical to the site's, including its scripting and reduced-motion condition.
test("résumé opts into navigation transitions under the same condition as the site", async () => {
  const site = await readFile(new URL("../client/index.html", import.meta.url), "utf8");
  const resume = await readFile(new URL("../client/public/resume.html", import.meta.url), "utf8");
  const rule = site.match(/@media \(scripting: enabled\) and \(prefers-reduced-motion: no-preference\) \{ @view-transition \{ navigation: auto; \} \}/)?.[0];
  assert.ok(rule, "client/index.html no longer has the expected @view-transition opt-in; update this test with it");
  assert.equal(resume.split(rule).length - 1, 1, "resume.html must contain the site's @view-transition opt-in exactly once");
  assert.ok(resume.indexOf(rule) < resume.indexOf("</head>"), "the opt-in must be in the head, before first paint");
  assert.equal((resume.match(/@view-transition/g) || []).length, 1, "no other @view-transition rule may widen the condition");
});
