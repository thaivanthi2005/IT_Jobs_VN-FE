const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const api = "https://api.example.test";
const load = (file, globals = {}) => {
  const source = ts.transpileModule(readFileSync(resolve(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, URL, Headers, AbortSignal,
    window: { location: { origin: "https://www.example.test" } },
    require: (name) => {
      assert.equal(name, "@/config/variable");
      return { API_URL: api };
    },
    ...globals,
  });
  return exports;
};
const json = (data, status = 200) => Response.json(data, { status });

test("every mutation sends cookies and a fresh CSRF token, preserving JSON and multipart", async () => {
  const calls = [];
  let tokens = 0;
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url, options) => {
    calls.push({ url, options });
    return url.endsWith("/auth/csrf") ? json({ csrfToken: `token-${++tokens}` }) : json({ code: "success" });
  } });
  const multipart = new FormData();
  multipart.set("file", new Blob(["test"]), "cv.pdf");
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const body = method === "PATCH" ? multipart : JSON.stringify({ test: true });
    await apiFetch(`${api}/resource`, { method, body, headers: { "X-Test": "preserved" } });
    const { options } = calls.at(-1);
    assert.equal(options.headers.get("X-CSRF-Token"), `token-${tokens}`);
    assert.equal(options.headers.get("X-Test"), "preserved");
    assert.equal(options.body, body);
    assert.equal(options.credentials, "include");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
  }
  assert.equal(tokens, 4, "refresh after auth cookies may have changed");
  assert.equal(calls[0].options.cache, "no-store");
});

test("concurrent mutations share one CSRF handshake", async () => {
  let release;
  let tokens = 0;
  const handshake = new Promise((resolve) => { release = resolve; });
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url) => {
    if (url.endsWith("/auth/csrf")) { tokens += 1; await handshake; return json({ csrfToken: "shared" }); }
    return json({ code: "success" });
  } });
  const first = apiFetch(`${api}/first`, { method: "POST" });
  const second = apiFetch(`${api}/second`, { method: "DELETE" });
  release();
  await Promise.all([first, second]);
  assert.equal(tokens, 1);
});

test("retry only explicit pre-mutation CSRF rejection, once", async () => {
  let handshakes = 0;
  let mutations = 0;
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url) => {
    if (url.endsWith("/auth/csrf")) return json({ csrfToken: `token-${++handshakes}` });
    mutations += 1;
    return json({ errorCode: "CSRF_INVALID" }, 403);
  } });
  assert.equal((await apiFetch(`${api}/logout`, { method: "POST" })).status, 403);
  assert.equal(mutations, 2);
  assert.equal(handshakes, 2);
});

test("do not replay writes for access denial, server errors, or network failure", async () => {
  for (const result of [json({ errorCode: "ORIGIN_FORBIDDEN" }, 403), json({ code: "error" }, 500), new Error("connection lost")]) {
    let mutations = 0;
    const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url) => {
      if (url.endsWith("/auth/csrf")) return json({ csrfToken: "token" });
      mutations += 1;
      if (result instanceof Error) throw result;
      return result;
    } });
    if (result instanceof Error) await assert.rejects(apiFetch(`${api}/job`, { method: "POST" }), /connection lost/);
    else assert.equal((await apiFetch(`${api}/job`, { method: "POST" })).status, result.status);
    assert.equal(mutations, 1);
  }
});

test("handshake failure never sends the mutation and can recover on the next attempt", async () => {
  let requests = 0;
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url) => {
    requests += 1;
    assert.ok(url.endsWith("/auth/csrf"));
    return requests === 1 ? json({ csrfToken: "" }) : json({ code: "error" }, 503);
  } });
  await assert.rejects(apiFetch(`${api}/job`, { method: "POST" }));
  await assert.rejects(apiFetch(`${api}/job`, { method: "POST" }));
  assert.equal(requests, 2);
});

test("GET reads need no CSRF handshake; token cannot be sent to another origin", async () => {
  const calls = [];
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async (url, options) => { calls.push({ url, options }); return json({}); } });
  await apiFetch(`${api}/auth/check`);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.credentials, "include");
  for (const url of ["https://attacker.invalid/job", "https://api.example.test.attacker.invalid/job"]) {
    await assert.rejects(apiFetch(url, { method: "POST" }));
  }
  assert.equal(calls.length, 1);
});

test("an aborted form never sends a mutation", async () => {
  const controller = new AbortController();
  let calls = 0;
  const { apiFetch } = load("src/lib/api-fetch.ts", { fetch: async () => {
    calls += 1;
    controller.abort();
    return json({ csrfToken: "token" });
  } });
  await assert.rejects(apiFetch(`${api}/job`, { method: "POST", signal: controller.signal }));
  assert.equal(calls, 1);
  await assert.rejects(apiFetch(`${api}/job`, { method: "POST", signal: controller.signal }));
  assert.equal(calls, 1);
});

test("production CSP allows nonce scripts and required services, blocks inline handlers/eval/embedding", () => {
  const { contentSecurityPolicy } = load("src/lib/content-security-policy.ts", {
    process: { env: { NODE_ENV: "production", NEXT_PUBLIC_API_URL: api } },
  });
  const policy = contentSecurityPolicy("testNonce123");
  const script = policy.split("; ").find((directive) => directive.startsWith("script-src "));
  assert.ok(script.includes("'nonce-testNonce123'"));
  assert.ok(script.includes("'strict-dynamic'"));
  assert.ok(!script.includes("'unsafe-inline'"));
  assert.ok(!script.includes("'unsafe-eval'"));
  for (const directive of ["script-src-attr 'none'", "frame-ancestors 'none'", "object-src 'none'", "upgrade-insecure-requests"]) {
    assert.ok(policy.includes(directive));
  }
  assert.ok(policy.includes(api));
  assert.ok(policy.includes("https://challenges.cloudflare.com"));
  assert.ok(policy.includes("https://cdn.tiny.cloud"));
});
