import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apply } from "./index.js";

function createFakeBridgeCtx({ withDshGo = true } = {}) {
  const panels = new Map();
  const strips = new Map();
  const handlers = new Map();
  const effects = [];

  const dshGo = {
    v: 1,
    bridge: "test",
    panel(id, def) {
      panels.set(id, def);
      return () => panels.delete(id);
    },
    strip(id, def) {
      strips.set(id, typeof def === "function" ? def : def.data);
      return () => strips.delete(id);
    },
    on(id, handler) {
      handlers.set(id, handler);
      return () => handlers.delete(id);
    },
  };

  const ctx = {
    get(name) {
      if (name === "dshGo" && withDshGo) return dshGo;
      return null;
    },
    inject(deps, cb) {
      if (deps.includes("dshGo") && withDshGo) {
        cb({ get: (k) => (k === "dshGo" ? dshGo : null), dshGo });
      }
    },
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") effects.push(cleanup);
    },
  };

  return {
    ctx,
    panels,
    strips,
    handlers,
    dispose() {
      for (const fn of effects) fn();
    },
  };
}

test("dsh-banana-canvas package.json declares valid dshGo v1 manifest", () => {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dshGo?.v, 1);
  assert.equal(pkg.dshGo?.icon, "palette");
  assert.deepEqual(pkg.dshGo?.wants, ["draft", "message"]);
  assert.equal(pkg.dshGo?.contributes?.["composer.strip"]?.length, 1);
  assert.equal(pkg.dshGo?.contributes?.["composer.actions"]?.length, 2);
  assert.equal(pkg.dshGo?.contributes?.["message.actions"]?.length, 1);
  assert.equal(pkg.dshGo?.contributes?.panels?.length, 2);
});

test("dsh-banana-canvas stays silent on desktop host without dshGo bridge", () => {
  const dir = mkdtempSync(join(tmpdir(), "banana-native-off-"));
  try {
    const host = createFakeBridgeCtx({ withDshGo: false });
    assert.doesNotThrow(() => apply(host.ctx, { baseDir: dir }));
    assert.equal(host.panels.size, 0);
    assert.equal(host.strips.size, 0);
    assert.equal(host.handlers.size, 0);
    host.dispose();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("dsh-banana-canvas registers native strip, quick actions, message action, and panels", async () => {
  const dir = mkdtempSync(join(tmpdir(), "banana-native-on-"));
  try {
    const host = createFakeBridgeCtx({ withDshGo: true });
    let arranged = false;
    const fakeRuntime = {
      usageTracker: { getTodayUsage: () => ({ gflow: 3, gflowLimit: 20, "gemini-web": 2, localai: 1 }) },
      providerConfigStore: { getPublicConfig: () => ({ openaiProfileCount: 1 }) },
      buildCanvasSummary: (sid) => ({
        sessionId: sid,
        nodeCount: 2,
        imageCount: 1,
        videoCount: 1,
        frameCount: 1,
        activeJobCount: 0,
        nodes: [
          { id: "n1", kind: "image", title: "赛博樱花海报", width: 1024, height: 1024, model: "nano3" },
          { id: "n2", kind: "video", title: "镜头推进成片", width: 1280, height: 720, model: "veo" },
        ],
      }),
      arrangeCanvasNodes: async () => {
        arranged = true;
        return { arrangedCount: 2 };
      },
      checkHealth: async () => ({
        providers: {
          gflow: { ok: true, version: "0.9.0" },
          geminiWeb: { ok: true, latencyMs: 42 },
          openaiCompat: { ok: false },
          localai: { ok: true, presets: ["qwen21"] },
        },
      }),
      getRoutes: () => [],
      dispose() {},
    };

    apply(host.ctx, { baseDir: dir, runtime: fakeRuntime });

    assert.equal(host.strips.has("canvas-strip"), true);
    assert.equal(host.handlers.has("quick-gen"), true);
    assert.equal(host.handlers.has("prompt-to-canvas"), true);
    assert.equal(host.panels.has("canvas-panel"), true);
    assert.equal(host.panels.has("engines-panel"), true);

    const stripOut = [];
    host.strips.get("canvas-strip")({ sessionId: "s1" }, (d) => stripOut.push(d), { locale: "zh-CN" });
    assert.equal(stripOut[0].text, "画布 1 图 · 1 视频");

    const emptyDraftRes = host.handlers.get("quick-gen")({ draft: "" }, { locale: "zh-CN" });
    assert.equal(emptyDraftRes.insert, "/canvas gen ");

    const draftRes = host.handlers.get("quick-gen")({ draft: "极简风手机海报" }, { locale: "zh-CN" });
    assert.deepEqual(draftRes.command, { name: "canvas", args: "gen 极简风手机海报" });

    const msgRes = host.handlers.get("prompt-to-canvas")(
      { message: "```\n日落海边咖啡馆\n```" },
      { locale: "en-US" },
    );
    assert.deepEqual(msgRes.command, { name: "canvas", args: "gen 日落海边咖啡馆" });

    const canvasPanel = host.panels.get("canvas-panel");
    const view = canvasPanel.view({ sessionId: "s1" }, { locale: "zh-CN" });
    assert.equal(view.type, "stack");
    assert.equal(view.title, "画布审稿");

    const arrangeRes = await canvasPanel.actions.arrange({ sessionId: "s1" }, { locale: "zh-CN" });
    assert.equal(arranged, true);
    assert.match(arrangeRes.toast, /2/);
    assert.equal(arrangeRes.patch.imageCount, "1");

    const enginesPanel = host.panels.get("engines-panel");
    const probeRes = await enginesPanel.actions.probe({}, { locale: "zh-CN" });
    assert.equal(probeRes.patch.statusTone, "good");
    assert.match(probeRes.patch.statusText, /3/);

    host.dispose();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
