import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");

test("the sign-in form explains bounded Google Beta access and practical fallbacks", () => {
  assert.match(source, /OmnyID is currently in Beta/);
  assert.match(source, /Guest records are temporary and will not last/);
  assert.doesNotMatch(source, /Google sign-in works only/);
  assert.match(source, /some providers may offer a draft or manual step instead of sending automatically/);
  assert.match(source, /tab\(\) === "signin" && !props\.resetToken && !forgotMode\(\)/);
});
