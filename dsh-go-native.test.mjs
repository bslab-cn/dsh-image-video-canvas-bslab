import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apply } from "./index.js";
import {
  registerBananaCanvasDshGoNative,
  buildCanvasPanelData,
  buildLiveEnginesData,
  buildStaticEnginesData,
} from "./dsh-go-native.js";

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
    assert.deepEqual(msgRes.command, { name: "canvas", args: "gen ```\n日落海边咖啡馆\n```" });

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

test("dsh-go-native guards concurrent actions, exceptions, malformed nodes, and control chars", async () => {
  const dir = mkdtempSync(join(tmpdir(), "banana-native-guard-"));
  try {
    const host = createFakeBridgeCtx({ withDshGo: true });
    let releaseArrange;
    let arrangeCalls = 0;
    let shouldThrowProbe = true;
    const fakeRuntime = {
      usageTracker: { getTodayUsage: () => ({ gflow: 0, gflowLimit: 60 }) },
      providerConfigStore: { getPublicConfig: () => ({ openaiProfileCount: 0 }) },
      buildCanvasSummary: () => ({
        imageCount: 1,
        videoCount: 0,
        activeJobCount: 0,
        frameCount: 0,
        nodes: [null, undefined, "bad-entry", { id: "ok-1", title: "正常节点", width: 512, height: 512 }],
      }),
      arrangeCanvasNodes: () =>
        new Promise((resolvePromise) => {
          arrangeCalls += 1;
          releaseArrange = () => resolvePromise({ arrangedCount: 1 });
        }),
      checkHealth: async () => {
        if (shouldThrowProbe) throw new Error("probe network down");
        return { providers: {} };
      },
      getRoutes: () => [],
      dispose() {},
    };

    apply(host.ctx, { baseDir: dir, runtime: fakeRuntime });

    // 控制字符清洗，防止污染 /canvas gen 参数
    const sanitized = host.handlers.get("quick-gen")(
      { draft: "赛博猫\u0000\u0007\n咖啡馆" },
      { locale: "zh-CN" },
    );
    assert.deepEqual(sanitized.command, { name: "canvas", args: "gen 赛博猫\n咖啡馆" });

    // 畸形 null 节点不会导致 canvas-panel data 崩掉
    const emitted = [];
    const canvasPanel = host.panels.get("canvas-panel");
    canvasPanel.data({ sessionId: "s1" }, (d) => emitted.push(d), { locale: "zh-CN" });
    assert.equal(emitted[0].items.length, 1);
    assert.equal(emitted[0].items[0].title, "正常节点");

    // arrange 并发防重入
    const firstArrangeP = canvasPanel.actions.arrange({ sessionId: "s1" }, { locale: "zh-CN" });
    const dupArrangeRes = await canvasPanel.actions.arrange({ sessionId: "s1" }, { locale: "zh-CN" });
    assert.match(dupArrangeRes.toast, /正在排版中/);
    assert.equal(arrangeCalls, 1);
    releaseArrange();
    const firstArrangeRes = await firstArrangeP;
    assert.match(firstArrangeRes.toast, /1/);

    // probe 异常容错并自动释放并发锁
    const enginesPanel = host.panels.get("engines-panel");
    const errProbe = await enginesPanel.actions.probe({}, { locale: "zh-CN" });
    assert.match(errProbe.toast, /引擎探测失败/);
    assert.ok([...errProbe.toast].length <= 40);
    shouldThrowProbe = false;
    const okProbe = await enginesPanel.actions.probe({}, { locale: "zh-CN" });
    assert.match(okProbe.toast, /探测完成/);

    host.dispose();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("dsh-banana-canvas sanitizes missing/non-finite summary metrics, bad presets, and oversized error toasts", () => {
  // Missing imageCount/videoCount/frameCount + non-finite dims must NOT render "undefined 张图片"
  const panelData = buildCanvasPanelData(
    {
      imageCount: undefined,
      videoCount: NaN,
      frameCount: Infinity,
      activeJobCount: -3,
      nodes: [{ id: "n1", width: Infinity, height: NaN }],
    },
    "zh-CN",
  );
  assert.equal(panelData.imageCount, "0");
  assert.equal(panelData.videoCount, "0");
  assert.doesNotMatch(panelData.calloutText, /undefined|NaN|Infinity/);

  // Non-array localai.presets must NOT render "undefined 个"
  const liveEngines = buildLiveEnginesData(
    {
      providers: {
        localai: { ok: true, presets: 123 },
        geminiWeb: { ok: true, latencyMs: NaN },
      },
    },
    "zh-CN",
  );
  const localRow = liveEngines.channels.find((c) => c.title === "LocalAI");
  assert.equal(localRow.subtitle, "本机预设 0 个");
  const geminiRow = liveEngines.channels.find((c) => c.title === "Gemini Web");
  assert.equal(geminiRow.subtitle, "响应 0ms");

  // Throwing usageTracker / configStore must not break static engines panel
  const staticEngines = buildStaticEnginesData(
    {
      usageTracker: {
        getTodayUsage() {
          throw new Error("usage broken");
        },
      },
      providerConfigStore: {
        getPublicConfig() {
          throw new Error("cfg broken");
        },
      },
    },
    "zh-CN",
  );
  assert.equal(staticEngines.channels.length, 4);
});

test("dsh-banana-canvas guards quick-gen/prompt-to-canvas/arrange/probe against rapid taps, requestId replay, and session lock leakage", async () => {
  let now = 5_000;
  const host = createFakeBridgeCtx({ withDshGo: true });
  const arrangeResolvers = new Map();
  const arrangedSessions = [];
  let probeCalls = 0;
  const subListeners = new Set();

  const fakeRuntime = {
    subscribeChange(cb) {
      subListeners.add(cb);
      return () => subListeners.delete(cb);
    },
    buildCanvasSummary: (sid) => ({
      sessionId: sid,
      nodeCount: 1,
      imageCount: 1,
      videoCount: 0,
      frameCount: 0,
      activeJobCount: 0,
      nodes: [{ id: "n1", title: "节点1" }],
    }),
    arrangeCanvasNodes: (sid) =>
      new Promise((resolve) => {
        arrangedSessions.push(sid);
        arrangeResolvers.set(sid, () => resolve({ arrangedCount: 1 }));
      }),
    checkHealth: async () => {
      probeCalls += 1;
      return { providers: { gflow: { ok: true } } };
    },
  };

  const bridge = registerBananaCanvasDshGoNative(host.ctx, {
    runtime: fakeRuntime,
    nowFn: () => now,
  });

  // 1. quick-gen: empty draft does not lock; valid prompt enters 1.5s cooldown + requestId dedupe
  const emptyRes = host.handlers.get("quick-gen")({ sessionId: "s1", draft: "" }, { locale: "zh-CN" });
  assert.equal(emptyRes.insert, "/canvas gen ");

  const g1 = host.handlers.get("quick-gen")(
    { sessionId: "s1", draft: "水墨山水" },
    { locale: "zh-CN", requestId: "gen-1" },
  );
  assert.deepEqual(g1.command, { name: "canvas", args: "gen 水墨山水" });

  // Same requestId replay or double-tap within cooldown must NOT emit second command
  const gReplay = host.handlers.get("quick-gen")(
    { sessionId: "s1", draft: "水墨山水" },
    { locale: "zh-CN", requestId: "gen-1" },
  );
  assert.equal(gReplay.command, undefined);
  assert.match(gReplay.toast, /请勿重放/);

  now += 400;
  const gRapid = host.handlers.get("quick-gen")(
    { sessionId: "s1", draft: "水墨山水2" },
    { locale: "zh-CN", requestId: "gen-2" },
  );
  assert.equal(gRapid.command, undefined);
  assert.match(gRapid.toast, /请勿连点/);

  // prompt-to-canvas also blocks rapid duplicate taps
  const p1 = host.handlers.get("prompt-to-canvas")(
    { sessionId: "s1", message: "复古海报" },
    { locale: "zh-CN", requestId: "pm-1" },
  );
  assert.deepEqual(p1.command, { name: "canvas", args: "gen 复古海报" });
  const p2 = host.handlers.get("prompt-to-canvas")(
    { sessionId: "s1", message: "复古海报" },
    { locale: "zh-CN", requestId: "pm-2" },
  );
  assert.equal(p2.command, undefined);

  // 2. arrange locks per-sessionId: s1 in-flight does NOT block s2
  const canvasPanel = host.panels.get("canvas-panel");
  const s1Promise = canvasPanel.actions.arrange({ sessionId: "s1" }, { locale: "zh-CN" });
  const s2Promise = canvasPanel.actions.arrange({ sessionId: "s2" }, { locale: "zh-CN" });
  assert.deepEqual(arrangedSessions, ["s1", "s2"]);
  arrangeResolvers.get("s1")();
  arrangeResolvers.get("s2")();
  await s1Promise;
  await s2Promise;

  // s1 within 1.5s post-success cooldown is throttled
  const s1Cooldown = await canvasPanel.actions.arrange({ sessionId: "s1" }, { locale: "zh-CN" });
  assert.match(s1Cooldown.toast, /请稍候/);
  assert.equal(arrangedSessions.length, 2);

  // 3. probe cooldown blocks second tap within 2000ms, recovers after
  const enginesPanel = host.panels.get("engines-panel");
  await enginesPanel.actions.probe({}, { locale: "zh-CN" });
  assert.equal(probeCalls, 1);
  const probeCooldown = await enginesPanel.actions.probe({}, { locale: "zh-CN" });
  assert.equal(probeCalls, 1);
  assert.match(probeCooldown.toast, /请稍候/);
  now += 2_100;
  await enginesPanel.actions.probe({}, { locale: "zh-CN" });
  assert.equal(probeCalls, 2);

  // 4. Subscription dedupe & dispose cleanup
  const stripUpdates = [];
  const offStrip = host.strips.get("canvas-strip")({ sessionId: "s1" }, (d) => stripUpdates.push(d), { locale: "zh-CN" });
  assert.equal(stripUpdates.length, 1);
  for (const cb of subListeners) cb();
  assert.equal(stripUpdates.length, 1); // deduplicated

  offStrip();
  assert.equal(subListeners.size, 0);
  bridge.dispose();
  host.dispose();
});

test("DSH Go 生图保留 381/500/6000 字符提示词并明确拒绝超过 16KB 的输入", () => {
  const host = createFakeBridgeCtx();
  const runtime = { buildCanvasSummary: () => ({ nodes: [], activeJobCount: 0 }) };
  registerBananaCanvasDshGoNative(host.ctx, { runtime });
  for (const len of [381, 500, 6000]) {
    const prompt = "x".repeat(len);
    const result = host.handlers.get("quick-gen")({ sessionId: `q-${len}`, draft: prompt }, { locale: "zh-CN" });
    assert.equal(result.command.args, `gen ${prompt}`);
    assert.equal(result.command.args.length, len + 4);
    const fromMessage = host.handlers.get("prompt-to-canvas")({ sessionId: `m-${len}`, message: prompt }, { locale: "zh-CN" });
    assert.equal(fromMessage.command.args, `gen ${prompt}`);
  }
  const rejected = host.handlers.get("quick-gen")({ sessionId: "too-long", draft: "x".repeat(16 * 1024 + 1) }, { locale: "zh-CN" });
  assert.equal(rejected.command, undefined);
  assert.match(rejected.toast, /16384/);
  host.dispose();
});

test("DSH Go 审稿面板区分便签、文字与图片，按节点展示待改数", () => {
  const panel = buildCanvasPanelData({
    nodeCount: 3, noteCount: 2, imageCount: 1,
    nodes: [
      { id: "n", kind: "note", text: "校对标高", annotationCount: 3, unresolvedAnnotationCount: 1 },
      { id: "t", kind: "text", text: "东立面", annotationCount: 2, unresolvedAnnotationCount: 0 },
      { id: "i", kind: "image", title: "结构图", width: 1800, height: 1020,
        annotationCount: 5, unresolvedAnnotationCount: 2 },
    ],
  }, "zh-CN");
  assert.match(panel.calloutText, /1 张图片.*2 条便签或文字/);
  const [image, title, note] = panel.items;
  assert.equal(note.trailing, "便签");
  assert.equal(note.subtitle, "1条待改 · 校对标高");
  assert.equal(title.trailing, "文字");
  assert.equal(title.subtitle, "东立面");
  assert.equal(image.trailing, "图片");
  assert.equal(image.subtitle, "2条待改 · 1800×1020");
});
