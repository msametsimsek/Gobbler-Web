import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { catalog } from "../src/domain/catalog";

test("Login showcase advances without controls, pauses on hover, honors reduced motion and cleans up", () => {
  type Cleanup = () => unknown;
  type Setter = (value: unknown) => void;
  type Node = { type?: unknown; props?: Record<string, unknown> };
  const state: unknown[] = [];
  const effects: Array<() => unknown> = [];
  let cursor = 0;
  let tick: (() => void) | undefined;
  const listeners = new Map<string, () => void>();
  const react = {
    useState(initial: unknown) {
      const i = cursor++;
      if (!(i in state)) state[i] = initial;
      return [
        state[i],
        ((value: unknown) => {
          state[i] = typeof value === "function" ? value(state[i]) : value;
        }) satisfies Setter,
      ];
    },
    useEffect(effect: () => unknown) {
      effects.push(effect);
    },
  };
  const media = {
    matches: false,
    addEventListener(_: string, fn: () => void) {
      listeners.set("media", fn);
    },
    removeEventListener(_: string, fn: () => void) {
      assert.equal(fn, listeners.get("media"));
      listeners.delete("media");
    },
  };
  const browser = {
    matchMedia: () => media,
    setInterval(fn: () => void, delay: number) {
      assert.equal(delay, 6500);
      tick = fn;
      return 7;
    },
    clearInterval(id: number) {
      assert.equal(id, 7);
      tick = undefined;
    },
  };
  const document = {
    visibilityState: "visible",
    addEventListener(_: string, fn: () => void) {
      listeners.set("visibility", fn);
    },
    removeEventListener(_: string, fn: () => void) {
      assert.equal(fn, listeners.get("visibility"));
      listeners.delete("visibility");
    },
  };
  const source = readFileSync(
    new URL("../src/web/LoginShowcase.tsx", import.meta.url),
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
    exports: {} as { LoginShowcase: (p: { brand: null }) => Node },
  };
  const jsx = (type: unknown, props: Record<string, unknown>) => ({ type, props });
  function requireStub(name: string) {
    if (name === "react") return react;
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    if (name === "../domain/catalog") return { catalog };
    if (name.endsWith(".jpg")) return { default: name };
    throw new Error("Unexpected module: " + name);
  }
  new Function(
    "require",
    "module",
    "exports",
    "window",
    "document",
    outputText,
  )(requireStub, module, module.exports, browser, document);
  function render() {
    cursor = 0;
    effects.length = 0;
    return module.exports.LoginShowcase({ brand: null });
  }
  function find(node: unknown, label: string): Node | undefined {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node))
      return node.map((n) => find(n, label)).find(Boolean);
    const props = (node as Node).props;
    if (props?.["aria-label"] === label) return node as Node;
    return find(props?.children, label);
  }
  render();
  assert.equal(effects[1](), undefined, "No motion before preference check");
  const cleanup = effects[0]() as Cleanup;
  let tree = render();
  const stop = effects[1]() as Cleanup;
  assert.equal(typeof stop, "function");
  assert.equal(typeof tick, "function");
  (tick as unknown as () => void)();
  assert.equal(state[0], 1);
  (tick as unknown as () => void)();
  assert.equal(state[0], 2);
  (tick as unknown as () => void)();
  assert.equal(state[0], 0, "Carousel wraps to the first slide");
  assert.equal(find(tree, "Önceki makine"), undefined);
  assert.equal(find(tree, "Sonraki makine"), undefined);
  assert.equal(find(tree, "Otomatik görsel geçişini duraklat"), undefined);
  const gallery = find(tree, "Göbbler katalog modelleri");
  assert.ok(gallery);
  const enter = gallery.props?.onPointerEnter as (e: { pointerType: string }) => void;
  const leave = gallery.props?.onPointerLeave as () => void;
  enter({ pointerType: "touch" });
  assert.equal(state[3], false, "Touch should not suspend rotation");
  enter({ pointerType: "mouse" });
  stop();
  assert.equal(tick, undefined);
  render();
  assert.equal(effects[1](), undefined, "Mouse hover pauses timer");
  leave();
  render();
  const stopResumed = effects[1]() as Cleanup;
  assert.equal(typeof tick, "function", "Leaving resumes rotation");
  stopResumed();
  document.visibilityState = "hidden";
  listeners.get("visibility")?.();
  render();
  assert.equal(effects[1](), undefined, "Hidden tabs do not rotate");
  document.visibilityState = "visible";
  listeners.get("visibility")?.();
  media.matches = true;
  listeners.get("media")?.();
  tree = render();
  assert.equal(effects[1](), undefined, "Reduced motion disables timer");
  assert.equal(find(tree, "Otomatik görsel geçişini duraklat"), undefined);
  cleanup();
  assert.equal(listeners.size, 0);
});
