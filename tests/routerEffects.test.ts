import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

test("Router effects return only cleanup functions or undefined even when scrollTo returns a Promise", () => {
  const effects: Array<() => unknown> = [];
  const listeners = new Map<string, unknown>();
  let scrollCalls = 0;
  const browser = {
    history: { replaceState() {} },
    location: { pathname: "/" },
    addEventListener(name: string, cb: unknown) {
      listeners.set(name, cb);
    },
    removeEventListener(name: string, cb: unknown) {
      assert.equal(listeners.get(name), cb);
      listeners.delete(name);
    },
    scrollTo() {
      scrollCalls++;
      return Promise.resolve();
    },
  };
  // Execute the actual Router implementation with deterministic browser and
  // hook stubs, exercising effect setup/cleanup without a DOM or server.
  const react = {
    createContext: () => ({ Provider: Symbol("Provider") }),
    useRef: (current: unknown) => ({ current }),
    useState: (initial: unknown) => [initial, () => {}],
    useEffect: (effect: () => unknown) => {
      effects.push(effect);
    },
  };
  const source = readFileSync(
    new URL("../src/navigation/router.tsx", import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const module = {
    exports: {} as {
      Router: (p: { initial: string; children: null }) => unknown;
    },
  };
  const requireStub = (name: string) => {
    if (name === "react") return react;
    if (name === "react/jsx-runtime") return { jsx: () => null };
    throw new Error("Unexpected module: " + name);
  };
  new Function("require", "module", "exports", "window", outputText)(
    requireStub,
    module,
    module.exports,
    browser,
  );
  module.exports.Router({ initial: "Dashboard", children: null });
  assert.equal(effects.length, 2);
  const cleanup = effects.map((effect) => effect());
  for (const returned of cleanup)
    assert.ok(
      returned === undefined || typeof returned === "function",
      "Effect returned a non-cleanup value",
    );
  cleanup.forEach((fn) => {
    if (typeof fn === "function") fn();
  });
  assert.equal(scrollCalls, 1);
  assert.equal(listeners.size, 0);
});
