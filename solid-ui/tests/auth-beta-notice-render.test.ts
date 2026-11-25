import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");

test("the sign-in form explains bounded Google Beta access and practical fallbacks", () => {
  assert.match(source, /OmnyID is currently in Beta/);
  assert.match(source, /Google sign-in works only for Google accounts approved as Beta testers/);
  assert.match(source, /Use email and password if your Google account is not approved/);
  assert.match(source, /Gmail and Google Calendar connections may remain unavailable/);
  assert.match(source, /some providers may offer a draft or manual step instead of sending automatically/);
  assert.match(source, /tab\(\) === "signin" && !props\.resetToken && !forgotMode\(\)/);
  assert.match(source, /max-h-\[calc\(100dvh-1rem\)\].*overflow-y-auto/);
});
