import test from "node:test";
import assert from "node:assert/strict";
import { createServer as httpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createServer, loadConfigFromFile } from "vite";
import { createGatewayProxy } from "../vite.proxy";
import { API_BASE } from "../src/services/api/http";

test("dev and preview use the same TLS-verified gateway proxy, with no direct Node API fallback", async () => {
  const loaded = await loadConfigFromFile({ command: "serve", mode: "development" });
  assert.ok(loaded);
  for (const proxy of [loaded.config.server?.proxy, loaded.config.preview?.proxy]) {
    assert.ok(proxy);
    const options = proxy["/gobbler/"];
    assert.equal(typeof options, "object");
    if (typeof options === "object") {
      assert.equal(options.target, "https://gateway.megriva.com");
      assert.equal(options.secure, true);
      assert.equal(options.ws, true);
      assert.equal(options.rewrite, undefined);
    }
  }
  assert.equal(API_BASE, "");
});

test("Vite proxies login, bearer and query unchanged; same-gateway redirects stay local", async () => {
  const seen: Array<{ method?: string; path?: string; bearer?: string; body: string; host?: string }> = [];
  const upstream = httpServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const part of req) parts.push(Buffer.from(part));
    seen.push({
      method: req.method,
      path: req.url,
      bearer: req.headers.authorization,
      body: Buffer.concat(parts).toString("utf8"),
      host: req.headers.host,
    });
    if (req.url === "/gobbler/Auth/Login") {
      res.writeHead(307, {
        Location: "http://" + req.headers.host + "/gobbler/Auth/Login/",
      });
      res.end();
      return;
    }
    if (req.url === "/gobbler/redirect-external") {
      res.writeHead(302, { Location: "https://example.test/other" });
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const upstreamHost = "127.0.0.1:" + (upstream.address() as AddressInfo).port;
  let vite: Awaited<ReturnType<typeof createServer>> | undefined;
  try {
    vite = await createServer({
      configFile: false,
      logLevel: "silent",
      optimizeDeps: { noDiscovery: true, include: [] },
      server: {
        host: "127.0.0.1",
        port: 0,
        watch: null,
        hmr: false,
        proxy: createGatewayProxy("http://" + upstreamHost),
      },
    });
    await vite.listen(0);
    const origin = "http://127.0.0.1:" + (vite.httpServer!.address() as AddressInfo).port;
    const payload = JSON.stringify({ email: "test@example.test", password: "dummy" });
    const login = await fetch(origin + "/gobbler/Auth/Login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: payload,
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(login.url, origin + "/gobbler/Auth/Login/");
    assert.equal(login.headers.get("cache-control"), "no-store");
    assert.deepEqual(await login.json(), { ok: true });
    assert.deepEqual(seen.slice(0, 2).map((x) => [x.method, x.path, x.body, x.host]), [
      ["POST", "/gobbler/Auth/Login", payload, upstreamHost],
      ["POST", "/gobbler/Auth/Login/", payload, upstreamHost],
    ]);
    const path = "/gobbler/Forklift/GetList?PageRequest.Page=1&PageRequest.PageSize=20";
    const list = await fetch(origin + path, {
      headers: { Authorization: "Bearer test-token" },
      signal: AbortSignal.timeout(5000),
    });
    assert.deepEqual(await list.json(), { ok: true });
    assert.equal(seen[2].path, path);
    assert.equal(seen[2].bearer, "Bearer test-token");
    const negotiate = await fetch(origin + "/gobbler/forklift-hub/negotiate?negotiateVersion=1", {
      method: "POST",
      headers: { Authorization: "Bearer test-token" },
      signal: AbortSignal.timeout(5000),
    });
    assert.deepEqual(await negotiate.json(), { ok: true });
    assert.equal(seen[3].path, "/gobbler/forklift-hub/negotiate?negotiateVersion=1");
    const external = await fetch(origin + "/gobbler/redirect-external", {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(external.headers.get("location"), "https://example.test/other");
  } finally {
    await vite?.close();
    upstream.closeAllConnections();
    await new Promise<void>((resolve) => upstream.close(() => resolve()));
  }
});
