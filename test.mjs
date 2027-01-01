import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { EventEmitter } from "node:events";
import {
  closeSync,
  existsSync,
  ftruncateSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import test from "node:test";
import vm from "node:vm";
import {
  apply,
  buildAnnotatedEditPrompt,
  buildCompositeBlendPrompt,
  buildDisambiguatedFileName,
  buildGflowArgs,
  buildGflowVideoArgs,
  buildLayeredTransparentSvg,
  checkDshConnectionRejection,
  createBananaCanvasRuntime,
  detectImageDimensions,
  guardDshRouteHandler,
  isAllowedOrigin,
  isPathAllowedForRead,
  isValidSvgDocument,
  isValidVideoHeader,
  parseGflowJsonOutput,
  readFileHeaderBytes,
  readImageDimensionsFromFile,
} from "./index.js";
import {
  BrowserOsMcpClient,
  ProviderConfigStore,
  UsageTracker,
  buildLocalAiImageArgs,
  executeWithProviderRouter,
  isAntiBotOrRiskError,
  isQuotaExhaustedError,
  parseMcpResponseBody,
  resolveLocalAiOutputPath,
  runChatGptWebImageGeneration,
  runLocalAiImageGeneration,
  runOpenAiCompatImageGeneration,
} from "./providers.js";

// 合法的 1x1 透明 PNG
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const TINY_PNG_DATA_URL = `data:image/png;base64,${TINY_PNG_BASE64}`;

function makeMockReq(method, url, body = null, headers = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = headers;
  req.body = body;
  return req;
}

function makeMockRes() {
  const chunks = [];
  let statusCode = 0;
  let resHeaders = {};
  let resolveDone;
  const done = new Promise((r) => {
    resolveDone = r;
  });
  const res = new EventEmitter();
  res.writeHead = (code, headers = {}) => {
    statusCode = code;
    resHeaders = headers;
  };
  res.write = (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    return true;
  };
  res.end = (chunk) => {
    if (chunk !== undefined) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    resolveDone({
      status: statusCode,
      headers: resHeaders,
      body: Buffer.concat(chunks),
      text: () => Buffer.concat(chunks).toString("utf8"),
      json: () => JSON.parse(Buffer.concat(chunks).toString("utf8")),
    });
  };
  return { res, done };
}

function createFakeSpawn(outImagePath, { delayMs = 20, hang = false } = {}) {
  const calls = [];
  const spawnFn = (bin, args) => {
    calls.push({ bin, args });
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.killed = false;
    child.kill = () => {
      child.killed = true;
      setTimeout(() => child.emit("close", null), 5);
    };

    if (!hang) {
      setTimeout(() => {
        if (child.killed) return;
        const payload = {
          status: "ok",
          model: "PAPER_VOLCANO",
          project_id: "00000000-0000-4000-8000-000000000001",
          images: [
            {
              local_path: outImagePath,
              media_name: "media-uuid-001",
              dimensions: { width: 2048, height: 2048 },
            },
          ],
        };
        child.stdout.emit("data", Buffer.from(`INFO starting...\n${JSON.stringify(payload)}\n`));
        child.emit("close", 0);
      }, delayMs);
    }
    return child;
  };
  return { spawnFn, calls };
}

test("buildGflowArgs 正确构造 t2i / i2i / upscale 与思考等级参数", () => {
  const t2i = buildGflowArgs({
    mode: "t2i",
    prompt: "一只戴墨镜的橘猫",
    model: "nano3",
    aspect: "16:9",
    count: 2,
    thinkingLevel: "high",
    projectId: "proj-123",
  });
  assert.deepEqual(t2i, [
    "image",
    "t2i",
    "一只戴墨镜的橘猫",
    "--model",
    "nano3",
    "--aspect",
    "16:9",
    "-n",
    "2",
    "--json",
    "--project",
    "proj-123",
    "--thinking-level",
    "high",
  ]);

  const i2i = buildGflowArgs({
    mode: "i2i",
    prompt: "融合风格",
    refs: ["/a.png", "/b.png", "/c.png", "/d.png"],
    model: "nano2-lite", // 最多 3 张参考图
    aspect: "1:1",
    count: 1,
    thinkingLevel: "medium",
  });
  assert.equal(i2i.filter((x) => x === "--ref").length, 3);
  assert.ok(i2i.includes("--thinking-level"));
  assert.ok(i2i.includes("medium"));

  const up = buildGflowArgs({
    mode: "upscale",
    mediaId: "uuid-999",
    scale: "4k",
    projectId: "proj-123",
    outDir: "/tmp/out",
  });
  assert.deepEqual(up, [
    "image",
    "upscale",
    "uuid-999",
    "--scale",
    "4k",
    "--json",
    "--project",
    "proj-123",
    "--out",
    "/tmp/out",
  ]);
});

test("buildAnnotatedEditPrompt 生成编号局部改图提示词并包含严禁渲染红圈编号约束", () => {
  const prompt = buildAnnotatedEditPrompt({
    prompt: "整体保持自然阳光质感",
    annotations: [
      { index: 1, tool: "brush", instruction: "换成手拿冰美式咖啡" },
      { index: 2, tool: "rect", instruction: "背景墙壁改为浅灰色微水泥" },
    ],
    extraRefCount: 1,
  });
  assert.match(prompt, /参考图 1/);
  assert.match(prompt, /参考图 2/);
  assert.match(prompt, /参考图 3/);
  assert.match(prompt, /① \[涂抹区域\]：换成手拿冰美式咖啡/);
  assert.match(prompt, /② \[矩形框选区域\]：背景墙壁改为浅灰色微水泥/);
  assert.match(prompt, /整体保持自然阳光质感/);
  assert.match(prompt, /严禁将参考图 2 中的任何红圈/);
  assert.match(prompt, /NEVER render any red circles/);
});

test("isPathAllowedForRead 拦截路径穿越与非白名单文件", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-sec-"));
  try {
    const inside = join(tmp, "sessions", "s1", "assets", "ok.png");
    const traversal = join(tmp, "sessions", "..", "..", "etc", "passwd");
    const nonImage = join(tmp, "sessions", "s1", "state.json");

    assert.equal(isPathAllowedForRead(inside, { baseDir: tmp }).ok, true);
    assert.equal(isPathAllowedForRead("/etc/passwd", { baseDir: tmp }).ok, false);
    assert.equal(isPathAllowedForRead(traversal, { baseDir: tmp }).ok, false);
    assert.equal(isPathAllowedForRead(nonImage, { baseDir: tmp }).ok, false);

    const registered = new Set(["/Users/demo/custom-approved.png"]);
    assert.equal(
      isPathAllowedForRead("/Users/demo/custom-approved.png", { baseDir: tmp, registeredPaths: registered }).ok,
      true,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("状态持久化与并发写入保持原子一致不丢节点", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-state-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        rt.enqueueSessionWrite("session-concurrent", (st) => {
          st.nodes.push({ id: `n-${idx}`, x: idx * 100, y: 100 });
          return st;
        }),
      ),
    );
    const loaded = rt.loadSessionState("session-concurrent");
    assert.equal(loaded.nodes.length, 8);
    assert.deepEqual(
      loaded.nodes.map((n) => n.id),
      ["n-0", "n-1", "n-2", "n-3", "n-4", "n-5", "n-6", "n-7"],
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("画布状态协议拒绝旧版本覆盖并对损坏主备文件 fail closed", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-state-cas-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const first = rt.loadSessionState("cas");
    const saved = await rt.enqueueSessionWrite("cas", (state) => ({ ...state, nodes: [{ id: "new" }] }), first.stateRevision);
    assert.equal(saved.stateRevision, first.stateRevision + 1);
    await assert.rejects(
      rt.enqueueSessionWrite("cas", (state) => ({ ...state, nodes: [{ id: "stale" }] }), first.stateRevision),
      (err) => err.status === 409 && err.code === "CANVAS_REVISION_CONFLICT",
    );
    assert.equal(rt.loadSessionState("cas").nodes[0].id, "new");
    const stalePost = makeMockRes();
    await rt.handlers.handleState(makeMockReq("POST", "/plugins/banana-canvas/state", { sessionId: "cas", nodes: [{ id: "legacy-overwrite" }] }), stalePost.res);
    const staleOut = await stalePost.done;
    assert.equal(staleOut.status, 409);
    assert.equal(staleOut.json().code, "CANVAS_REVISION_REQUIRED");
    assert.equal(rt.loadSessionState("cas").nodes[0].id, "new");
    const corruptDir = join(tmp, "sessions", "broken");
    mkdirSync(corruptDir, { recursive: true });
    writeFileSync(join(corruptDir, "state.json"), "{");
    writeFileSync(join(corruptDir, "state.json.bak"), "not-json");
    const { res, done } = makeMockRes();
    await rt.handlers.handleState(makeMockReq("GET", "/plugins/banana-canvas/state?sessionId=broken"), res);
    const out = await done;
    assert.equal(out.status, 500);
    assert.equal(out.json().code, "CANVAS_STATE_UNRECOVERABLE");
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});


test("端到端 HTTP 路由：上传、圈选改图、血缘连线、超分、保存工作区与取消任务", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-e2e-"));
  const outImg = join(tmp, "generated-2k.png");
  writeFileSync(outImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const { spawnFn, calls } = createFakeSpawn(outImg, { delayMs: 15 });
  const revealed = [];
  const rt = createBananaCanvasRuntime({
    baseDir: tmp,
    gflowBin: process.execPath,
    spawnFn,
    execFileFn: (_bin, _args, _opts, cb) => cb(null, "gflow 0.9.9-nano3", ""),
    probeProviders: async () => ({
      geminiWeb: { ok: true, url: "http://127.0.0.1:9010/mcp", latencyMs: 12 },
      localai: { ok: true, presets: [{ preset: "qwen21", state: "offline" }] },
    }),
    revealFn: async (p) => {
      revealed.push(p);
      return { ok: true };
    },
  });

  try {
    // 1. Health
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleHealth(makeMockReq("GET", "/plugins/banana-canvas/health"), res);
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(data.ok, true);
      assert.equal(data.models[0].id, "nano3");
    }

    // 2. Upload PNG DataURL & 识别 1x1 尺寸
    let uploaded;
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleUpload(
        makeMockReq("POST", "/plugins/banana-canvas/upload", {
          sessionId: "sess-1",
          dataUrl: TINY_PNG_DATA_URL,
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      uploaded = out.json();
      assert.equal(uploaded.ok, true);
      assert.equal(uploaded.width, 1);
      assert.equal(uploaded.height, 1);
      assert.equal(existsSync(uploaded.path), true);
    }

    // 3. 保存初始父节点到状态
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleState(
        makeMockReq("POST", "/plugins/banana-canvas/state", {
          sessionId: "sess-1",
          nodes: [
            {
              id: "parent-1",
              kind: "image",
              imagePath: uploaded.path,
              url: uploaded.url,
              x: 100,
              y: 100,
              cardWidth: 280,
              cardHeight: 320,
            },
          ],
          edges: [],
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
    }

    // 4. 发起编号圈选改图任务
    let genJobId = "";
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleGenerate(
        makeMockReq("POST", "/plugins/banana-canvas/generate", {
          sessionId: "sess-1",
          provider: "gflow",
          mode: "i2i",
          prompt: "保持棚拍光线",
          model: "nano3",
          aspect: "1:1",
          count: 1,
          thinkingLevel: "high",
          sourceNodeId: "parent-1",
          sourceImagePath: uploaded.path,
          annotatedImageDataUrl: TINY_PNG_DATA_URL,
          annotations: [{ index: 1, tool: "brush", instruction: "换成金色手提包" }],
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
      const data = out.json();
      assert.equal(data.ok, true);
      genJobId = data.job.id;
    }

    // 等待异步任务完成
    await new Promise((r) => setTimeout(r, 80));

    {
      const { res, done } = makeMockRes();
      rt.handlers.handleJob(makeMockReq("GET", `/plugins/banana-canvas/job?id=${genJobId}`), res);
      const out = await done;
      const data = out.json();
      assert.equal(data.job.status, "completed");
      assert.equal(data.job.createdNodeIds.length, 1);
    }

    // 检查 gflow 参数中是否传入了 原图 + 引导图 两个 --ref
    assert.equal(calls.length, 1);
    assert.equal(calls[0].args[1], "i2i");
    assert.equal(calls[0].args.filter((x) => x === "--ref").length, 2);

    // 验证状态自动追加子节点与父子血缘连线
    const stateAfter = rt.loadSessionState("sess-1");
    assert.equal(stateAfter.nodes.length, 2);
    assert.equal(stateAfter.edges.length, 1);
    assert.equal(stateAfter.edges[0].from, "parent-1");
    assert.equal(stateAfter.edges[0].kind, "parent");
    const childNode = stateAfter.nodes[1];
    assert.ok(childNode.x > 100);

    // 5. 2K 超清放大
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleUpscale(
        makeMockReq("POST", "/plugins/banana-canvas/upscale", {
          sessionId: "sess-1",
          sourceNodeId: childNode.id,
          scale: "2k",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
    }
    await new Promise((r) => setTimeout(r, 80));
    const stateUpscaled = rt.loadSessionState("sess-1");
    assert.equal(stateUpscaled.nodes.length, 3);
    assert.equal(stateUpscaled.edges.at(-1).kind, "upscale");

    // 6. 安全读取图片与越界拒绝
    {
      const { res, done } = makeMockRes();
      rt.handlers.handleFile(
        makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(uploaded.path)}`),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      assert.equal(out.headers["Content-Type"], "image/png");
    }
    {
      const { res, done } = makeMockRes();
      rt.handlers.handleFile(makeMockReq("GET", "/plugins/banana-canvas/file?path=%2Fetc%2Fpasswd"), res);
      const out = await done;
      assert.equal(out.status, 403);
    }

    // 7. 访达显示 & 保存到工作区
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleReveal(
        makeMockReq("POST", "/plugins/banana-canvas/reveal", { path: uploaded.path }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      assert.equal(revealed.length, 1);
    }
    {
      const wsDir = join(tmp, "workspace-export");
      const { res, done } = makeMockRes();
      await rt.handlers.handleSaveToWorkspace(
        makeMockReq("POST", "/plugins/banana-canvas/save-to-workspace", {
          path: uploaded.path,
          workspaceDir: wsDir,
          fileName: "hero-shot",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(existsSync(data.destPath), true);
    }

    // 8. 取消运行中的任务
    const hangSpawn = createFakeSpawn(outImg, { hang: true });
    const rtCancel = createBananaCanvasRuntime({ baseDir: tmp, gflowBin: process.execPath, spawnFn: hangSpawn.spawnFn });
    const { job: hangJob } = rtCancel.startGenerateJob({
      sessionId: "sess-cancel",
      prompt: "测试取消",
    });
    const { res: cancelRes, done: cancelDone } = makeMockRes();
    await rtCancel.handlers.handleJobCancel(
      makeMockReq("POST", "/plugins/banana-canvas/job/cancel", { id: hangJob.id }),
      cancelRes,
    );
    const cancelOut = await cancelDone;
    assert.equal(cancelOut.status, 200);
    assert.equal(cancelOut.json().job.status, "cancelled");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("parseGflowJsonOutput 与 detectImageDimensions 解析稳健", () => {
  const parsed = parseGflowJsonOutput('warning: blah\n{"status":"ok","images":[]}');
  assert.deepEqual(parsed, { status: "ok", images: [] });
  const dims = detectImageDimensions(Buffer.from(TINY_PNG_BASE64, "base64"));
  assert.deepEqual(dims, { width: 1, height: 1 });
});

test("插件 apply 注册路由与 /canvas 斜杠命令", async () => {
  const routes = [];
  const commands = [];
  const ctx = {
    webServer: {
      register: (route) => {
        routes.push(route);
        return () => {};
      },
    },
    connection: {
      requestRejection: () => undefined,
    },
    commands: {
      register: (cmd) => {
        commands.push(cmd);
        return () => {};
      },
    },
    effect: (fn) => fn(),
  };

  apply(ctx, { enabled: true });
  assert.ok(routes.length >= 11);
  assert.ok(routes.some((r) => r.path === "/plugins/banana-canvas/generate"));
  assert.equal(commands.length, 1);
  assert.equal(commands[0].name, "canvas");

  const helpMsg = await commands[0].handler({ rawInput: "", sessionId: "test-cmd" });
  assert.match(helpMsg, /Banana 画布/);
  const statusMsg = await commands[0].handler({ rawInput: "status", sessionId: "test-cmd" });
  assert.match(statusMsg, /画布图像节点/);
});

test("client.js 语法有效并通过 window.__ModuleLoader__.load 正确导出", () => {
  const source = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def;
        },
      },
      location: { origin: "http://127.0.0.1:3000" },
    },
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(source, sandbox, { filename: "client.js" });

  assert.ok(loadedDef, "client.js 必须调用 window.__ModuleLoader__.load");
  assert.equal(loadedDef.id, "dsh-image-video-canvas-bslab");
  assert.equal(typeof loadedDef.factory, "function");

  const mod = loadedDef.factory(() => ({}));
  assert.equal(mod.name, "dsh-image-video-canvas-bslab");
  assert.deepEqual(Array.from(mod.inject), ["slots"]);
  assert.equal(typeof mod.apply, "function");
  assert.equal(typeof mod.buildBezierPath, "function");
  assert.equal(mod.QUICK_RECIPES, undefined, "已移除多余的 QUICK_RECIPES 预设标签");
  assert.equal(Array.from(mod.PROVIDER_OPTIONS).length, 6);
  assert.equal(mod.formatProviderBadge("gflow", "nano3"), "Banana 3 · GFlow");
  assert.equal(mod.formatProviderBadge("gemini-web", "nano-banana-web"), "🌐 Gemini 网页");
  assert.equal(mod.formatProviderBadge("chatgpt-web", "chatgpt-images-web"), "💬 ChatGPT 网页");
  assert.equal(mod.formatProviderBadge("openai-compat", "gpt-image-1"), "🔌 gpt-image-1");
  assert.equal(mod.formatProviderBadge("localai", "qwen21"), "🖥️ 本地 Qwen2.1");
  assert.equal(mod.formatProviderBadge("localai", "noctq-edit"), "🖥️ 本地 NoctQ V4");

  const pathStr = mod.buildBezierPath(
    { x: 0, y: 0, cardWidth: 280, cardHeight: 320 },
    { x: 400, y: 100, cardWidth: 280, cardHeight: 320 },
  );
  assert.match(pathStr, /^M 280 160 C /);
});

test("client.js 注册 documentPreviews 与 sidebar.right.tab.document 接管常见图片格式", () => {
  const source = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def;
        },
      },
      location: { origin: "http://127.0.0.1:3000" },
    },
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(source, sandbox, { filename: "client.js" });

  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (init) => [typeof init === "function" ? init() : init, () => {}],
    useEffect: (fn) => {
      try { fn(); } catch {}
    },
    useRef: (init) => ({ current: init }),
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
  };
  const mod = loadedDef.factory((id) => (id === "react" ? fakeReact : {}));

  // 1. 直接 ctx.get("documentPreviews") 模式
  const registeredDefs = [];
  const registeredSlots = [];
  const ctxDirect = {
    get: (key) => {
      if (key === "documentPreviews") {
        return {
          register: (def) => {
            registeredDefs.push(def);
            return () => {};
          },
        };
      }
      if (key === "sessions") {
        return {
          list: {
            getSnapshot: () => ({
              byId: { "sess-abc": { cwd: "/Users/demo/project" } },
            }),
          },
        };
      }
      return null;
    },
    slots: {
      inject: (_name, cb) => cb(),
      register: (opts, comp) => {
        registeredSlots.push({ opts, comp });
        return () => {};
      },
    },
    effect: (fn) => fn(),
  };

  mod.apply(ctxDirect);
  assert.equal(registeredDefs.length, 1);
  assert.equal(registeredDefs[0].id, "banana-canvas-image-doc");
  assert.equal(registeredDefs[0].priority, "extension");
  assert.equal(registeredDefs[0].loading, "renderer");
  assert.equal(registeredDefs[0].wrap, false);
  for (const ext of [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"]) {
    assert.ok(registeredDefs[0].extensions.includes(ext), `应接管 ${ext}`);
    assert.ok(registeredDefs[0].binaryExtensions.includes(ext), `binaryExtensions 应包含 ${ext}`);
  }

  const docSlot = registeredSlots.find(
    (s) => s.opts.name === "sidebar.right.tab.document" && s.opts.key === "banana-canvas-image-doc",
  );
  assert.ok(docSlot, "应注册 sidebar.right.tab.document 渲染器");
  let loadedVersion = "";
  const rendered = docSlot.comp({
    resourceAddress: "dsh-resource://file/session/sess-abc/images/%E6%B5%8B%E8%AF%95.png",
    content: {
      revision: 3,
      loaded: (v) => {
        loadedVersion = v;
      },
    },
  });
  assert.equal(loadedVersion, "3");
  assert.equal(rendered.props.initialImagePath, "/Users/demo/project/images/测试.png");
  assert.equal(rendered.props.sessionId, "sess-abc");

  // 2. 延迟 ctx.inject(["documentPreviews"], ...) 模式
  const injectedDefs = [];
  const ctxInject = {
    get: () => null,
    inject: (deps, cb) => {
      if (deps.includes("documentPreviews")) {
        cb({
          get: (k) =>
            k === "documentPreviews"
              ? {
                  register: (def) => {
                    injectedDefs.push(def);
                    return () => {};
                  },
                }
              : null,
          effect: (fn) => fn(),
        });
      }
      return { dispose: () => {} };
    },
    slots: {
      inject: (_name, cb) => cb(),
      register: () => () => {},
    },
    effect: (fn) => fn(),
  };
  mod.apply(ctxInject);
  assert.equal(injectedDefs.length, 1);
  assert.equal(injectedDefs[0].id, "banana-canvas-image-doc");

  // 3. file:// 与路径标准化
  assert.equal(
    mod.resolveDocumentImagePath(ctxDirect, { resourceAddress: "file:///Users/demo/%E5%9B%BE%E7%89%87.webp" }),
    "/Users/demo/图片.webp",
  );
});

test("POST /plugins/banana-canvas/upload 支持 localPath 直接登记本地图片且可安全读取", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-local-reg-"));
  const externalDir = join(tmp, "external-photos");
  mkdirSync(externalDir, { recursive: true });
  const localImg = join(externalDir, "hero.png");
  writeFileSync(localImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const rt = createBananaCanvasRuntime({ baseDir: join(tmp, "canvas-data") });
  try {
    // 1. 通过 localPath 直登本地图片
    const { res, done } = makeMockRes();
    await rt.handlers.handleUpload(
      makeMockReq("POST", "/plugins/banana-canvas/upload", {
        sessionId: "sess-local",
        localPath: localImg,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const data = out.json();
    assert.equal(data.ok, true);
    assert.equal(data.path, localImg, "应直接登记原路径而非重复拷贝");
    assert.equal(data.width, 1);
    assert.equal(data.height, 1);
    assert.match(data.url, /\/plugins\/banana-canvas\/file\?path=/);

    // 2. /file 接口可以安全读取已登记的外部本地图片
    const { res: fileRes, done: fileDone } = makeMockRes();
    rt.handlers.handleFile(
      makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(localImg)}`),
      fileRes,
    );
    const fileOut = await fileDone;
    assert.equal(fileOut.status, 200);
    assert.equal(fileOut.headers["Content-Type"], "image/png");
    assert.equal(fileOut.body.length, Buffer.from(TINY_PNG_BASE64, "base64").length);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("UsageTracker 计数、60 张上限判断与跨日自动归零", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-usage-"));
  try {
    let fakeDate = new Date(2026, 11, 9, 10, 0, 0);
    const tracker = new UsageTracker({
      baseDir: tmp,
      gflowDailyLimit: 60,
      nowFn: () => fakeDate,
    });

    assert.equal(tracker.isGflowDailyLimitReached(), false);
    tracker.recordUsage("gflow", 59);
    assert.equal(tracker.getTodayUsage().gflow, 59);
    assert.equal(tracker.isGflowDailyLimitReached(), false);

    tracker.recordUsage("gflow", 1);
    assert.equal(tracker.getTodayUsage().gflow, 60);
    assert.equal(tracker.isGflowDailyLimitReached(), true);

    tracker.recordUsage("gemini-web", 3);
    tracker.recordUsage("localai", 2);
    const summary = tracker.getTodayUsage();
    assert.equal(summary["gemini-web"], 3);
    assert.equal(summary.localai, 2);
    assert.equal(summary.total, 65);

    // 跨日后自动归零
    fakeDate = new Date(2026, 11, 10, 0, 5, 0);
    const nextDay = tracker.getTodayUsage();
    assert.equal(nextDay.date, "2026-12-10");
    assert.equal(nextDay.gflow, 0);
    assert.equal(nextDay["gemini-web"], 0);
    assert.equal(nextDay.localai, 0);
    assert.equal(tracker.isGflowDailyLimitReached(), false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("isQuotaExhaustedError 精准识别中英文限流与配额耗尽错误", () => {
  const positives = [
    "HTTP 429 Too Many Requests",
    "Rate limit exceeded, please retry later",
    "Daily limit reached for image generation",
    "Error: RESOURCE_EXHAUSTED: Quota exceeded",
    "Insufficient credits to complete request",
    "今日额度已用完，请明天再试",
    "触发限流，请求过于频繁",
    "日配额耗尽，已达日上限",
  ];
  for (const msg of positives) {
    assert.equal(isQuotaExhaustedError(msg), true, `应识别为配额/限流错误：${msg}`);
  }

  const negatives = [
    "ENOENT: no such file or directory",
    "提示词不能为空",
    "Invalid aspect ratio parameter",
    "Connection refused 127.0.0.1:9010",
  ];
  for (const msg of negatives) {
    assert.equal(isQuotaExhaustedError(msg), false, `不应误判为配额错误：${msg}`);
  }
});

test("isAntiBotOrRiskError 精准识别中英文反人机与风控错误", () => {
  const positives = [
    "Google reCAPTCHA challenge required",
    "Blocked by Cloudflare Turnstile captcha",
    "Unusual traffic detected from your computer network",
    "Please verify you are human before continuing",
    "触发谷歌反人机验证，请手动完成人机身份验证",
    "上传素材触发风控拦截，需要安全验证",
  ];
  for (const msg of positives) {
    assert.equal(isAntiBotOrRiskError(msg), true, `应识别为反人机/风控错误：${msg}`);
  }

  const negatives = [
    "参考图路径无效",
    "提示词不能为空",
    "Invalid aspect ratio parameter",
    "HTTP 429 Too Many Requests",
  ];
  for (const msg of negatives) {
    assert.equal(isAntiBotOrRiskError(msg), false, `不应误判为反人机错误：${msg}`);
  }
});

test("executeWithProviderRouter 智能接力：直出、满 60 张自动切、限流自动切与非限流原样报错", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-router-"));
  try {
    // 1. GFlow 正常直出
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u1"), gflowDailyLimit: 60 });
      let webCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => ({ ok: true, model: "nano3", images: [{ local_path: "/a.png" }] }),
        execGeminiWeb: async () => {
          webCalled = true;
          return { ok: true, images: [{ local_path: "/web.png" }] };
        },
      });
      assert.equal(res.provider, "gflow");
      assert.equal(res.fallbackFrom, "");
      assert.equal(webCalled, false);
      assert.equal(tracker.getTodayUsage().gflow, 1);
    }

    // 2. GFlow 已满 60 张直接切 Gemini 网页端
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u2"), gflowDailyLimit: 60 });
      tracker.recordUsage("gflow", 60);
      let gflowCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          gflowCalled = true;
          return { ok: true, images: [{ local_path: "/g.png" }] };
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web.png" }],
        }),
      });
      assert.equal(gflowCalled, false);
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /60\/60/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 3. GFlow 报 429 限流时自动无缝切 Gemini 网页端
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u3"), gflowDailyLimit: 60 });
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          throw new Error("HTTP 429: daily quota exceeded");
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-fallback.png" }],
        }),
      });
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /限流|配额/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 4. 带参考图上传时自动跳过无头 GFlow，直接无缝切 Gemini 网页端（BrowserOS neo）
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u4-refs"), gflowDailyLimit: 60 });
      let gflowCalled = false;
      const res = await executeWithProviderRouter({
        provider: "auto",
        hasRefs: true,
        usageTracker: tracker,
        execGflow: async () => {
          gflowCalled = true;
          return { ok: true, images: [{ local_path: "/g.png" }] };
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-refs.png" }],
        }),
      });
      assert.equal(gflowCalled, false);
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /参考图上传.*BrowserOS neo/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 5. GFlow 命中反人机/风控验证报错时自动无缝切 Gemini 网页端（BrowserOS neo）
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u5-antibot"), gflowDailyLimit: 60 });
      const res = await executeWithProviderRouter({
        provider: "auto",
        usageTracker: tracker,
        execGflow: async () => {
          throw new Error("reCAPTCHA challenge triggered: unusual traffic detected");
        },
        execGeminiWeb: async () => ({
          ok: true,
          model: "nano-banana-web",
          images: [{ local_path: "/web-antibot.png" }],
        }),
      });
      assert.equal(res.provider, "gemini-web");
      assert.equal(res.fallbackFrom, "gflow");
      assert.match(res.fallbackReason, /反人机\/风控.*BrowserOS neo/);
      assert.equal(tracker.getTodayUsage()["gemini-web"], 1);
    }

    // 6. GFlow 报普通错误时不静默乱切
    {
      const tracker = new UsageTracker({ baseDir: join(tmp, "u4"), gflowDailyLimit: 60 });
      let webCalled = false;
      await assert.rejects(
        () =>
          executeWithProviderRouter({
            provider: "auto",
            usageTracker: tracker,
            execGflow: async () => {
              throw new Error("参考图路径无效");
            },
            execGeminiWeb: async () => {
              webCalled = true;
              return { ok: true, images: [] };
            },
          }),
        /参考图路径无效/,
      );
      assert.equal(webCalled, false);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("BrowserOsMcpClient 支持 JSON 与 SSE 响应解析及会话握手", async () => {
  const jsonParsed = parseMcpResponseBody('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}', "application/json");
  assert.deepEqual(jsonParsed.result, { ok: true });

  const sseRaw = [
    "event: message",
    'data: {"jsonrpc":"2.0","method":"notifications/progress","params":{"p":1}}',
    "",
    "event: message",
    'data: {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"<<<DBC_GEMINI_RESULT_BEGIN>>>{\\"ok\\":true,\\"pageId\\":\\"p1\\"}<<<DBC_GEMINI_RESULT_END>>>"}]}}',
    "",
  ].join("\n");
  const sseParsed = parseMcpResponseBody(sseRaw, "text/event-stream");
  assert.equal(sseParsed.id, 2);

  const seenHeaders = [];
  const fakeFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    seenHeaders.push({ method: body.method, sid: opts.headers["mcp-session-id"] || "" });
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: new Map([
          ["content-type", "application/json"],
          ["mcp-session-id", "sid-abc-123"],
        ]),
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-03-26", serverInfo: { name: "BrowserOS neo" } } }),
      };
    }
    if (body.method === "notifications/initialized") {
      return { ok: true, status: 202, headers: new Map(), text: async () => "" };
    }
    if (body.method === "tools/list") {
      return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { tools: [{ name: "browser_open_tab" }] } }) };
    }
    return {
      ok: true,
      status: 200,
      headers: new Map([["content-type", "text/event-stream"]]),
      text: async () => sseRaw,
    };
  };

  const client = new BrowserOsMcpClient({ serverUrl: "http://127.0.0.1:9010/mcp", fetchImpl: fakeFetch });
  const result = await client.runScript("return 1;", { timeout: 20_000 });
  assert.deepEqual(result, { ok: true, pageId: "p1" });
  assert.equal(seenHeaders[0].method, "initialize");
  assert.equal(seenHeaders[1].method, "notifications/initialized");
  assert.equal(seenHeaders[2].method, "tools/list");
  assert.equal(seenHeaders[3].method, "tools/call");
  assert.equal(seenHeaders[3].sid, "sid-abc-123");
});

test("BrowserOsMcpClient 兼容 BrowserOS neo 0.0.116+ 单 run 工具、strict schema 与 neo.readOutput 分片读取", async () => {
  const seenCalls = [];
  const fullPayload = "<<<DBC_GEMINI_RESULT_BEGIN>>>" + JSON.stringify({ ok: true, dataBase64: "QUJD".repeat(20) }) + "<<<DBC_GEMINI_RESULT_END>>>";
  const mid = 50;
  const fakeFetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: new Map([
          ["content-type", "application/json"],
          ["mcp-session-id", "sid-neo-0116"],
        ]),
        text: async () =>
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: { protocolVersion: "2025-03-26", serverInfo: { name: "browseros-neo", version: "0.0.116" } },
          }),
      };
    }
    if (body.method === "notifications/initialized") {
      return { ok: true, status: 202, headers: new Map(), text: async () => "" };
    }
    if (body.method === "tools/list") {
      return {
        ok: true,
        status: 200,
        headers: new Map([["content-type", "application/json"]]),
        text: async () =>
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: {
              tools: [
                {
                  name: "run",
                  inputSchema: {
                    type: "object",
                    additionalProperties: false,
                    required: ["code"],
                    properties: { code: { type: "string" }, session: { type: "string" }, timeout: { type: "integer" } },
                  },
                },
              ],
            },
          }),
      };
    }
    if (body.method === "tools/call") {
      seenCalls.push(body.params);
      assert.equal(body.params.name, "run");
      assert.equal("maxChars" in body.params.arguments, false);
      const code = body.params.arguments.code;
      if (code.includes("neo.readOutput")) {
        const isFirst = code.includes("offset: 0");
        return {
          ok: true,
          status: 200,
          headers: new Map([["content-type", "application/json"]]),
          text: async () =>
            JSON.stringify({
              jsonrpc: "2.0",
              id: body.id,
              result: {
                content: [
                  {
                    type: "text",
                    text: JSON.stringify(
                      isFirst
                        ? { outputId: "out-12345678", part: "bytes.txt", offset: 0, nextOffset: mid, text: fullPayload.slice(0, mid) }
                        : { outputId: "out-12345678", part: "bytes.txt", offset: mid, nextOffset: null, text: fullPayload.slice(mid) },
                    ),
                  },
                ],
              },
            }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: new Map([["content-type", "application/json"]]),
        text: async () =>
          JSON.stringify({
            jsonrpc: "2.0",
            id: body.id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify({ bytes: fullPayload.length, mimeType: "text/plain", outputId: "out-12345678", part: "bytes.txt" }),
                },
                { type: "text", text: "Tip: read saved bytes with neo.readOutput." },
              ],
            },
          }),
      };
    }
    throw new Error(`unexpected method: ${body.method}`);
  };

  const client = new BrowserOsMcpClient({ serverUrl: "http://127.0.0.1:9210/mcp", fetchImpl: fakeFetch });
  const result = await client.runScript("((c) => Promise.resolve(c))({ ok: true })", { timeout: 20_000, maxChars: 8_000_000 });
  assert.equal(client.isNeoPlaywrightMode, true);
  assert.equal(client.supportsMaxChars, false);
  assert.deepEqual(result, { ok: true, dataBase64: "QUJD".repeat(20) });
  assert.equal(seenCalls.length, 3);
  assert.match(seenCalls[0].arguments.code, /^return await \(/);
  assert.match(seenCalls[1].arguments.code, /neo\.readOutput/);
  assert.match(seenCalls[2].arguments.code, /offset: 50/);
});

test("LocalAI 参数构造、样张单发与 8192 保护性报错原样透传", async () => {
  const t2i = buildLocalAiImageArgs({
    brokerPath: "/fake/media_broker.py",
    preset: "qwen21",
    prompt: "一杯冰美式咖啡",
    aspect: "16:9",
  });
  assert.deepEqual(t2i.args, [
    "/fake/media_broker.py",
    "image",
    "--preset",
    "qwen21",
    "--prompt",
    "一杯冰美式咖啡",
    "--width",
    "1344",
    "--height",
    "768",
  ]);
  assert.equal(t2i.args.includes("--batch"), false);

  const edit = buildLocalAiImageArgs({
    brokerPath: "/fake/media_broker.py",
    preset: "qwen21",
    prompt: "换成红色包装",
    aspect: "3:4",
    inputRelativePath: "canvas-edit/123-demo.png",
  });
  assert.equal(edit.preset, "edit21");
  assert.ok(edit.args.includes("--input"));
  assert.ok(edit.args.includes("--denoise"));
  assert.equal(edit.args[edit.args.indexOf("--denoise") + 1], "1");

  const tmp = mkdtempSync(join(tmpdir(), "dbc-localai-"));
  try {
    const outDir = join(tmp, "assets");
    const inboxDir = join(tmp, "inbox");
    const outputsDir = join(tmp, "outputs");
    const fakeOutFile = join(outputsDir, "qwen21_0001.png");
    const fakeRefFile = join(tmp, "src.png");
    writeFileSync(fakeRefFile, Buffer.from(TINY_PNG_BASE64, "base64"));

    // 1. 8192 保护性报错原样透传
    const protectiveMsg = "8192 保护性拦截：已有同底图样张任务正在运行，请等待出图确认后再提交";
    await assert.rejects(
      () =>
        runLocalAiImageGeneration({
          prompt: "测试保护性报错",
          aspect: "1:1",
          refPaths: [fakeRefFile],
          preset: "qwen21",
          outputDir: outDir,
          inboxDir,
          outputsDir,
          execFileFn: (_bin, _args, _opts, cb) =>
            cb(
              new Error("exit 1"),
              JSON.stringify({ ok: false, error: protectiveMsg, status: "not_submitted" }),
              "",
            ),
        }),
      (err) => err.message === protectiveMsg,
    );

    // 2. 正常提交 -> 轮询 status -> 复制成品到会话 assets
    mkdirSync(outputsDir, { recursive: true });
    writeFileSync(fakeOutFile, Buffer.from(TINY_PNG_BASE64, "base64"));
    let statusCalls = 0;
    const okRes = await runLocalAiImageGeneration({
      prompt: "一杯咖啡",
      aspect: "1:1",
      preset: "noctq",
      outputDir: outDir,
      inboxDir,
      outputsDir,
      pollIntervalMs: 10,
      execFileFn: (_bin, args, _opts, cb) => {
        if (args[1] === "image") {
          cb(null, JSON.stringify({ ok: true, job: { id: "img-job-88", status: "queued" } }), "");
          return;
        }
        if (args[1] === "status" && args[2] === "img-job-88") {
          statusCalls += 1;
          if (statusCalls === 1) {
            cb(null, JSON.stringify({ ok: true, job: { id: "img-job-88", status: "running" } }), "");
          } else {
            cb(
              null,
              JSON.stringify({
                ok: true,
                job: { id: "img-job-88", status: "done", outputs: [{ filename: "qwen21_0001.png", subfolder: "" }] },
              }),
              "",
            );
          }
          return;
        }
        cb(new Error("unexpected"), "", "");
      },
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.provider, "localai");
    assert.equal(okRes.model, "noctq");
    assert.equal(okRes.images.length, 1);
    assert.equal(existsSync(okRes.images[0].local_path), true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("端到端 HTTP 路由：health 多通道状态与 generate 自动接力落盘", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-multi-e2e-"));
  const webImg = join(tmp, "web-out.png");
  writeFileSync(webImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  const rt = createBananaCanvasRuntime({
    baseDir: tmp,
    gflowBin: process.execPath,
    gflowDailyLimit: 60,
    execFileFn: (_bin, _args, _opts, cb) => cb(null, "gflow 1.0.0", ""),
    probeProviders: async () => ({
      geminiWeb: { ok: true, url: "http://127.0.0.1:9010/mcp", latencyMs: 18 },
      localai: { ok: true, presets: [{ preset: "qwen21", state: "offline" }, { preset: "noctq", state: "offline" }] },
    }),
    execGflow: async () => {
      throw new Error("HTTP 429: daily limit reached");
    },
    execGeminiWeb: async () => ({
      ok: true,
      provider: "gemini-web",
      model: "nano-banana-web",
      images: [{ local_path: webImg, width: 1024, height: 1024 }],
    }),
  });

  try {
    // 1. Health 包含 providers 与 usage 且兼容原有字段
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleHealth(makeMockReq("GET", "/plugins/banana-canvas/health"), res);
      const out = await done;
      assert.equal(out.status, 200);
      const data = out.json();
      assert.equal(data.ok, true);
      assert.equal(data.providers.gflow.ok, true);
      assert.equal(data.providers.gflow.dailyLimit, 60);
      assert.equal(data.providers.geminiWeb.ok, true);
      assert.equal(data.providers.localai.ok, true);
      assert.equal(data.usage.gflow, 0);
    }

    // 2. Generate 触发 GFlow 限流 -> 自动接力 Gemini 网页端
    let jobId = "";
    {
      const { res, done } = makeMockRes();
      await rt.handlers.handleGenerate(
        makeMockReq("POST", "/plugins/banana-canvas/generate", {
          sessionId: "sess-multi",
          provider: "auto",
          prompt: "一只在月光下的白猫",
          aspect: "1:1",
        }),
        res,
      );
      const out = await done;
      assert.equal(out.status, 202);
      jobId = out.json().job.id;
    }

    await new Promise((r) => setTimeout(r, 60));

    const job = rt.getJob(jobId);
    assert.equal(job.status, "completed");
    assert.equal(job.provider, "gemini-web");
    assert.equal(job.fallbackFrom, "gflow");
    assert.match(job.fallbackReason, /限流|配额/);

    const st = rt.loadSessionState("sess-multi");
    assert.equal(st.nodes.length, 1);
    assert.equal(st.nodes[0].provider, "gemini-web");
    assert.equal(st.nodes[0].fallbackFrom, "gflow");
    assert.equal(rt.usageTracker.getTodayUsage()["gemini-web"], 1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("ProviderConfigStore 支持多预设持久化、密钥掩码保护与留空沿用", () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cfg-"));
  try {
    const store = new ProviderConfigStore(tmp);
    const initial = store.getPublicConfig();
    assert.ok(initial.openaiProfiles.length >= 3);
    assert.equal(initial.openaiProfiles[0].id, "openai-gpt-image");

    // 写入明文密钥后，公开读取仅返回掩码
    const saved = store.save({
      activeOpenAiProfileId: "openai-gpt-image",
      openaiProfiles: [
        {
          id: "openai-gpt-image",
          name: "OpenAI 官方",
          baseUrl: "https://api.openai.com/v1/",
          model: "gpt-image-1",
          apiKey: "sk-test-1234567890abcd",
          supportsEdit: true,
        },
      ],
    });
    assert.equal(saved.openaiProfiles[0].hasApiKey, true);
    assert.equal(saved.openaiProfiles[0].apiKeyMasked, "sk-t***abcd");
    assert.equal(saved.openaiProfiles[0].apiKey, undefined);

    // 再次保存时留空 apiKey，必须自动保留原密钥
    store.save({
      openaiProfiles: [
        {
          id: "openai-gpt-image",
          name: "OpenAI 官方新版",
          baseUrl: "https://api.openai.com/v1",
          model: "gpt-image-1.5",
          apiKey: "",
          supportsEdit: true,
        },
      ],
    });
    const raw = store.getActiveOpenAiProfile("openai-gpt-image");
    assert.equal(raw.apiKey, "sk-test-1234567890abcd");
    assert.equal(raw.model, "gpt-image-1.5");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("runOpenAiCompatImageGeneration 支持文生图(b64_json)与参考图改图(FormData + url下载)", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-oai-"));
  const outDir = join(tmp, "out");
  const refImg = join(tmp, "ref.png");
  writeFileSync(refImg, Buffer.from(TINY_PNG_BASE64, "base64"));

  try {
    // 1. 文生图走 /images/generations，解析 b64_json
    const calls = [];
    const t2iRes = await runOpenAiCompatImageGeneration({
      prompt: "赛博朋克雨夜茶馆",
      aspect: "16:9",
      count: 1,
      profile: {
        id: "openai-gpt-image",
        name: "OpenAI GPT Image",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-image-1",
        apiKey: "sk-demo-key",
        supportsEdit: true,
      },
      outputDir: outDir,
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ data: [{ b64_json: TINY_PNG_BASE64 }] }),
        };
      },
    });
    assert.equal(t2iRes.ok, true);
    assert.equal(t2iRes.provider, "openai-compat");
    assert.equal(t2iRes.images.length, 1);
    assert.equal(existsSync(t2iRes.images[0].local_path), true);
    assert.equal(calls[0].url, "https://api.example.test/v1/images/generations");

    // 2. 带参考图走 /images/edits，解析 url 并下载落盘
    const editCalls = [];
    const editRes = await runOpenAiCompatImageGeneration({
      prompt: "把背景换成雪山",
      aspect: "1:1",
      count: 1,
      refPaths: [refImg],
      profile: {
        id: "openai-gpt-image",
        name: "OpenAI GPT Image",
        baseUrl: "https://api.example.test/v1",
        model: "gpt-image-1",
        apiKey: "sk-demo-key",
        supportsEdit: true,
      },
      outputDir: outDir,
      fetchImpl: async (url, init) => {
        editCalls.push({ url, init });
        if (String(url).endsWith("/images/edits")) {
          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ data: [{ url: "https://cdn.example.test/out.png" }] }),
          };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => "image/png" },
          arrayBuffer: async () => Buffer.from(TINY_PNG_BASE64, "base64"),
        };
      },
    });
    assert.equal(editRes.ok, true);
    assert.equal(editCalls[0].url, "https://api.example.test/v1/images/edits");
    assert.equal(existsSync(editRes.images[0].local_path), true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("runChatGptWebImageGeneration 三阶段落盘与 /providers-config 路由验收", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cgpt-"));
  const outDir = join(tmp, "out");
  try {
    let stage = 0;
    const fakeMcp = {
      async runScript() {
        stage += 1;
        if (stage === 1) return { ok: true, pageId: "pg-99", baselineSrcs: [] };
        if (stage === 2) return { ok: true, ready: true, src: "https://chatgpt.com/img/1.png", width: 1024, height: 1024 };
        if (stage === 3) return { ok: true, mimeType: "image/png", dataBase64: TINY_PNG_BASE64, width: 1024, height: 1024 };
        return { ok: true };
      },
    };
    const res = await runChatGptWebImageGeneration({
      prompt: "水彩风格的杭州西湖断桥",
      aspect: "16:9",
      outputDir: outDir,
      mcpClient: fakeMcp,
    });
    assert.equal(res.ok, true);
    assert.equal(res.provider, "chatgpt-web");
    assert.equal(existsSync(res.images[0].local_path), true);

    // HTTP 路由校验：providers-config 读写
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const route = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/providers-config");
    assert.ok(route, "应注册 /plugins/banana-canvas/providers-config 路由");
    const { res: postRes, done: postDone } = makeMockRes();
    route.handler(
      makeMockReq("POST", "/plugins/banana-canvas/providers-config", {
        activeOpenAiProfileId: "openai-gpt-image",
        openaiProfiles: [
          {
            id: "openai-gpt-image",
            name: "GPT Image 1",
            baseUrl: "https://api.openai.com/v1",
            model: "gpt-image-1",
            apiKey: "sk-live-abcdef1234",
            supportsEdit: true,
          },
        ],
      }),
      postRes,
    );
    const postOut = await postDone;
    assert.equal(postOut.status, 200);
    assert.equal(postOut.json().config.openaiProfiles[0].hasApiKey, true);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("openBananaCanvasEntry 传对象给 betterSidebar.openTab 并注册文件树与图片右键动作", () => {
  const clientCode = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const mockReact = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: (v) => [typeof v === "function" ? v() : v, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
  };
  const sandbox = {
    window: {
      __ModuleLoader__: { load: (def) => { loadedDef = def; } },
      location: { origin: "http://127.0.0.1:50052", pathname: "/", search: "" },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
      React: mockReact,
    },
    console,
    URL,
    CustomEvent: class CustomEvent {
      constructor(type, init) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(clientCode, sandbox);
  const mod = loadedDef.factory((id) => (id === "react" ? mockReact : {}));

  const openCalls = [];
  const fileActions = [];
  const tabActions = [];
  const fakeBs = {
    registerTab: () => () => {},
    registerFileAction: (d) => { fileActions.push(d); return () => {}; },
    registerTabAction: (d) => { tabActions.push(d); return () => {}; },
    openTab: (seed, scope) => { openCalls.push({ seed, scope }); },
  };
  const ctx = {
    get: (k) => (k === "betterSidebar" ? fakeBs : null),
    slots: { inject: () => () => {}, register: () => () => {} },
    effect: (fn) => fn(),
  };
  mod.apply(ctx);

  assert.equal(fileActions.length, 1);
  assert.equal(fileActions[0].when({ path: "/tmp/demo.png", isDir: false }), true);
  assert.equal(fileActions[0].when({ path: "/tmp/readme.md", isDir: false }), false);
  assert.equal(tabActions.length, 1);

  mod.openBananaCanvasEntry("sess-99", { imagePath: "/tmp/hero.png" });
  assert.equal(openCalls.length, 1);
  assert.equal(typeof openCalls[0].seed, "object");
  assert.equal(openCalls[0].seed.type, "banana-canvas");
  assert.equal(openCalls[0].seed.path, "/tmp/hero.png");
  assert.equal(openCalls[0].scope.sessionId, "sess-99");

  assert.equal(
    mod.extractLocalPathFromUrlOrRaw("http://127.0.0.1:50052/plugins/finder-reveal/view?path=%2Ftmp%2F%E6%B5%8B%E8%AF%95.jpg"),
    "/tmp/测试.jpg",
  );
  assert.equal(
    mod.extractLocalPathFromUrlOrRaw("/plugins/agy-link/media?path=%2FUsers%2Fdemo%2Fa.png"),
    "/Users/demo/a.png",
  );
});

test("buildCompositeBlendPrompt 包含前景位置/文字/Logo 100% 保真与光影融合约束", () => {
  const promptSingle = buildCompositeBlendPrompt({ prompt: "暖阳午后窗边柔光", foregroundCount: 1 });
  assert.match(promptSingle, /参考图 1/);
  assert.match(promptSingle, /参考图 2/);
  assert.match(promptSingle, /参考图 3/);
  assert.match(promptSingle, /位置|比例/);
  assert.match(promptSingle, /包装印刷文字|Logo/);
  assert.match(promptSingle, /接触阴影|contact shadows/);
  assert.match(promptSingle, /边缘融光|edge light wrap/);
  assert.match(promptSingle, /暖阳午后窗边柔光/);

  const promptMulti = buildCompositeBlendPrompt({ foregroundCount: 2 });
  assert.match(promptMulti, /参考图 2 至 图 3/);
  assert.match(promptMulti, /参考图 4/);
});

test("POST /plugins/banana-canvas/cutout 生成透明子节点与 cutout 连线，未安装工具时优雅回退", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-cutout-"));
  try {
    const cutoutCalls = [];
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      cutoutBin: join(tmp, "nonexistent-cutout.py"),
      execCutout: async ({ inputPath, outputPath, despill }) => {
        cutoutCalls.push({ inputPath, outputPath, despill });
        writeFileSync(outputPath, Buffer.from(TINY_PNG_BASE64, "base64"));
      },
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });

    // 先上传一张源图并写入节点
    const uploaded = rt.saveDataUrlToAssets("sess-cut", TINY_PNG_DATA_URL, "src");
    await rt.enqueueSessionWrite("sess-cut", (st) => {
      st.nodes.push({
        id: "node-src-1",
        kind: "image",
        title: "精华液瓶子",
        imagePath: uploaded.path,
        url: uploaded.url,
        width: 1,
        height: 1,
        x: 100,
        y: 120,
        cardWidth: 280,
        cardHeight: 280,
      });
      return st;
    });

    // 1. 正常调用 mock 离线抠图器
    const cutoutRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/cutout");
    assert.ok(cutoutRoute, "应注册 /plugins/banana-canvas/cutout 路由");

    const { res, done } = makeMockRes();
    cutoutRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "sess-cut",
        sourceNodeId: "node-src-1",
        sourceImagePath: uploaded.path,
        despill: true,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.engine, "local-birefnet");
    assert.equal(cutoutCalls.length, 1);
    assert.equal(cutoutCalls[0].despill, true);
    assert.equal(body.node.isCutout, true);
    assert.equal(body.node.hasAlpha, true);
    assert.equal(body.node.parentId, "node-src-1");
    assert.equal(existsSync(body.node.imagePath), true);
    assert.equal(body.edge.from, "node-src-1");
    assert.equal(body.edge.to, body.node.id);
    assert.equal(body.edge.kind, "cutout");

    const savedState = rt.loadSessionState("sess-cut");
    assert.equal(savedState.nodes.length, 2);
    assert.equal(savedState.edges.length, 1);

    // 2. 未安装本地工具且无 mock 时优雅回退不崩溃，同时 health 正确上报 capabilities.localCutout
    const rtMissing = createBananaCanvasRuntime({
      baseDir: tmp,
      cutoutBin: join(tmp, "does-not-exist-cutout.py"),
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });
    const health = await rtMissing.checkHealth();
    assert.equal(health.capabilities.localCutout, false);

    const missingRoute = rtMissing.getRoutes().find((r) => r.path === "/plugins/banana-canvas/cutout");
    const { res: res2, done: done2 } = makeMockRes();
    missingRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "sess-cut",
        sourceNodeId: "node-src-1",
        sourceImagePath: uploaded.path,
      }),
      res2,
    );
    const out2 = await done2;
    assert.equal(out2.status, 200);
    const body2 = out2.json();
    assert.equal(body2.ok, false);
    assert.equal(body2.fallbackSuggested, "banana-alpha");
    assert.match(body2.error, /未检测到本地离线抠图工具/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("POST /plugins/banana-canvas/generate (mode: blend) 落盘布局引导图、组装多参考图并建立双血缘连线", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-blend-"));
  try {
    const capturedCalls = [];
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execGflow: async ({ job, refs, outputDir }) => {
        capturedCalls.push({ job, refs });
        const outFile = join(outputDir, "blended-out.png");
        writeFileSync(outFile, Buffer.from(TINY_PNG_BASE64, "base64"));
        return {
          ok: true,
          provider: "gflow",
          model: job.model,
          images: [{ local_path: outFile, width: 1024, height: 1024 }],
        };
      },
      probeProviders: async () => ({
        geminiWeb: { ok: false, url: "http://127.0.0.1:9000/mcp" },
        localai: { ok: false, presets: [] },
      }),
    });

    const bgAsset = rt.saveDataUrlToAssets("sess-blend", TINY_PNG_DATA_URL, "bg");
    const fgAsset = rt.saveDataUrlToAssets("sess-blend", TINY_PNG_DATA_URL, "fg");
    await rt.enqueueSessionWrite("sess-blend", (st) => {
      st.nodes.push(
        {
          id: "node-bg",
          kind: "image",
          title: "木桌背景",
          imagePath: bgAsset.path,
          url: bgAsset.url,
          width: 1024,
          height: 1024,
          x: 100,
          y: 100,
          cardWidth: 320,
          cardHeight: 320,
        },
        {
          id: "node-fg",
          kind: "image",
          title: "透明商品",
          imagePath: fgAsset.path,
          url: fgAsset.url,
          width: 512,
          height: 512,
          x: 160,
          y: 180,
          cardWidth: 160,
          cardHeight: 160,
          isCutout: true,
          hasAlpha: true,
        },
      );
      return st;
    });

    const genRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/generate");
    const { res, done } = makeMockRes();
    genRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/generate", {
        sessionId: "sess-blend",
        mode: "blend",
        provider: "gflow",
        prompt: "清晨柔光与木桌自然倒影",
        sourceNodeId: "node-bg",
        backgroundImagePath: bgAsset.path,
        foregroundPaths: [fgAsset.path],
        extraRefNodeIds: ["node-fg"],
        compositeLayoutDataUrl: TINY_PNG_DATA_URL,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 202);
    const jobId = out.json().job.id;

    await new Promise((r) => setTimeout(r, 60));

    const job = rt.getJob(jobId);
    assert.equal(job.status, "completed");
    assert.equal(job.mode, "blend");
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0].refs.length, 3);
    assert.equal(existsSync(capturedCalls[0].refs[0]), true, "拼贴布局引导图应落盘");
    assert.equal(capturedCalls[0].refs[1], fgAsset.path);
    assert.equal(capturedCalls[0].refs[2], bgAsset.path);
    assert.match(capturedCalls[0].job.finalPrompt, /接触阴影|contact shadows/);

    const st = rt.loadSessionState("sess-blend");
    assert.equal(st.nodes.length, 3);
    const blendedNode = st.nodes.find((n) => n.mode === "blend");
    assert.ok(blendedNode, "应创建 mode=blend 的融合节点");
    const bgEdge = st.edges.find((e) => e.from === "node-bg" && e.to === blendedNode.id);
    const fgEdge = st.edges.find((e) => e.from === "node-fg" && e.to === blendedNode.id);
    assert.ok(bgEdge, "应建立背景节点到融合节点的血缘连线");
    assert.ok(fgEdge, "应建立前景节点到融合节点的血缘连线");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("POST /plugins/banana-canvas/stitch-save 落盘羽化回贴图、保留 rawGeneratedPath 并标记 pixelLocked", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-stitch-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const rawAsset = rt.saveDataUrlToAssets("sess-stitch", TINY_PNG_DATA_URL, "raw-gen");
    await rt.enqueueSessionWrite("sess-stitch", (st) => {
      st.nodes.push({
        id: "node-gen-1",
        kind: "image",
        title: "局部改图结果",
        imagePath: rawAsset.path,
        url: rawAsset.url,
        width: 1,
        height: 1,
        x: 420,
        y: 120,
        cardWidth: 280,
        cardHeight: 280,
      });
      return st;
    });

    const stitchRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/stitch-save");
    assert.ok(stitchRoute, "应注册 /plugins/banana-canvas/stitch-save 路由");

    const { res, done } = makeMockRes();
    stitchRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/stitch-save", {
        sessionId: "sess-stitch",
        nodeId: "node-gen-1",
        stitchedDataUrl: TINY_PNG_DATA_URL,
        featherPx: 14,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.node.pixelLocked, true);
    assert.equal(body.node.featherPx, 14);
    assert.equal(body.node.rawGeneratedPath, rawAsset.path);
    assert.notEqual(body.node.imagePath, rawAsset.path);
    assert.equal(existsSync(body.node.imagePath), true);

    const saved = rt.loadSessionState("sess-stitch");
    const nodeInState = saved.nodes.find((n) => n.id === "node-gen-1");
    assert.equal(nodeInState.pixelLocked, true);
    assert.equal(nodeInState.rawGeneratedPath, rawAsset.path);
    assert.equal(nodeInState.imagePath, body.node.imagePath);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("buildGflowVideoArgs 正确构造单首帧、首尾帧、模型与时长限制", () => {
  const single = buildGflowVideoArgs({
    prompt: "镜头缓慢推进，海风吹拂",
    startImagePath: "/tmp/start.png",
    model: "omni-1.2-flash",
    aspect: "16:9",
    duration: 14,
    projectId: "proj-v1",
  });
  assert.deepEqual(single, [
    "video",
    "i2v",
    "--initial-frame",
    "/tmp/start.png",
    "镜头缓慢推进，海风吹拂",
    "--model",
    "omni-1.2-flash",
    "--aspect",
    "16:9",
    "--duration",
    "14",
    "--project",
    "proj-v1",
    "--json",
  ]);

  // 带尾帧时 omni-1.2-flash 最多限制为 10 秒
  const withEnd = buildGflowVideoArgs({
    prompt: "丝滑过渡到夜景",
    startImagePath: "/tmp/a.png",
    endImagePath: "/tmp/b.png",
    model: "omni-1.2-flash",
    aspect: "9:16",
    duration: 15,
  });
  assert.deepEqual(withEnd, [
    "video",
    "i2v",
    "--initial-frame",
    "/tmp/a.png",
    "--end-frame",
    "/tmp/b.png",
    "丝滑过渡到夜景",
    "--model",
    "omni-1.2-flash",
    "--aspect",
    "9:16",
    "--duration",
    "10",
    "--json",
  ]);

  // veo-lite 仅允许 4/6/8 秒
  const veo = buildGflowVideoArgs({
    prompt: "人物微笑挥手",
    startImagePath: "/tmp/a.png",
    model: "veo-lite",
    aspect: "16:9",
    duration: 7,
  });
  assert.ok(veo.includes("veo-lite"));
  const durIdx = veo.indexOf("--duration");
  assert.ok(["4", "6", "8"].includes(veo[durIdx + 1]));

  // omni-flash 仅允许 4/6/8/10 秒
  const omniFlash = buildGflowVideoArgs({
    prompt: "镜头环绕旋转",
    startImagePath: "/tmp/a.png",
    model: "omni-flash",
    duration: 12,
  });
  assert.equal(omniFlash[omniFlash.indexOf("--duration") + 1], "10");

  assert.throws(() => buildGflowVideoArgs({ prompt: "无首帧", startImagePath: "" }), /startImagePath/);
  assert.throws(() => buildGflowVideoArgs({ prompt: "", startImagePath: "/tmp/a.png" }), /动作描述/);
});

test("POST /plugins/banana-canvas/video 创建视频节点双血缘连线，且 /file 支持 Range 206 分片读取", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-video-"));
  try {
    const capturedVideoArgs = [];
    const fakeMp4Content = Buffer.from("0000ftypisom0000FAKE-MP4-DATA");
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execGflowVideo: async ({ args }) => {
        capturedVideoArgs.push(args);
        const outMp4 = join(tmp, "sessions", "sess-vid", "assets", "demo-out.mp4");
        mkdirSync(join(tmp, "sessions", "sess-vid", "assets"), { recursive: true });
        writeFileSync(outMp4, fakeMp4Content);
        return {
          ok: true,
          video: { local_path: outMp4, duration: 5 },
          project_id: "proj-v",
        };
      },
    });

    const startImg = rt.saveDataUrlToAssets("sess-vid", TINY_PNG_DATA_URL, "start");
    const endImg = rt.saveDataUrlToAssets("sess-vid", TINY_PNG_DATA_URL, "end");
    await rt.enqueueSessionWrite("sess-vid", (st) => {
      st.nodes.push(
        { id: "n-start", kind: "image", title: "首帧", imagePath: startImg.path, url: startImg.url, x: 100, y: 100, cardWidth: 280, cardHeight: 280 },
        { id: "n-end", kind: "image", title: "尾帧", imagePath: endImg.path, url: endImg.url, x: 100, y: 420, cardWidth: 280, cardHeight: 280 },
      );
      return st;
    });

    const videoRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/video");
    const jobRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/job");
    const fileRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/file");
    assert.ok(videoRoute);

    const { res, done } = makeMockRes();
    videoRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/video", {
        sessionId: "sess-vid",
        prompt: "镜头缓缓拉远",
        startNodeId: "n-start",
        endNodeId: "n-end",
        model: "omni-1.2-flash",
        aspect: "16:9",
        duration: 5,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 202);
    const jobId = out.json().job.id;

    // 等待异步任务完成
    let jobState = null;
    for (let i = 0; i < 30; i++) {
      const { res: jr, done: jd } = makeMockRes();
      jobRoute.handler(makeMockReq("GET", `/plugins/banana-canvas/job?id=${encodeURIComponent(jobId)}`), jr);
      jobState = (await jd).json().job;
      if (jobState.status === "completed" || jobState.status === "failed") break;
      await new Promise((r) => setTimeout(r, 20));
    }
    assert.equal(jobState.status, "completed");
    assert.equal(capturedVideoArgs.length, 1);
    assert.ok(capturedVideoArgs[0].includes("--end-frame"));

    const saved = rt.loadSessionState("sess-vid");
    const vidNode = saved.nodes.find((n) => n.kind === "video");
    assert.ok(vidNode, "应自动写入 video 节点");
    assert.equal(vidNode.parentId, "n-start");
    assert.equal(vidNode.endParentId, "n-end");
    assert.equal(vidNode.duration, 5);
    assert.equal(saved.edges.filter((e) => e.kind === "video").length, 2);
    assert.ok(saved.edges.some((e) => e.from === "n-start" && e.role === "start"));
    assert.ok(saved.edges.some((e) => e.from === "n-end" && e.role === "end"));

    // 验证 /file 支持 Range 206 分片响应
    const { res: fr, done: fd } = makeMockRes();
    fileRoute.handler(
      makeMockReq(
        "GET",
        `/plugins/banana-canvas/file?path=${encodeURIComponent(vidNode.videoPath)}`,
        null,
        { range: "bytes=0-9" },
      ),
      fr,
    );
    const fOut = await fd;
    assert.equal(fOut.status, 206);
    assert.equal(fOut.headers["Content-Type"], "video/mp4");
    assert.equal(fOut.headers["Accept-Ranges"], "bytes");
    assert.equal(fOut.headers["Content-Range"], `bytes 0-9/${fakeMp4Content.length}`);
    assert.equal(fOut.headers["Content-Length"], "10");
    assert.equal(fOut.body.toString("utf8"), fakeMp4Content.subarray(0, 10).toString("utf8"));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("GET /summary、POST /arrange、/canvas list|arrange|batch 与原生工具注册完整贯通", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-ai-"));
  try {
    const registeredTools = [];
    const registeredCommands = [];
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execGflow: async ({ job, outputDir }) => {
        const outFile = join(outputDir, `batch-${job.aspect.replace(":", "x")}-${Date.now()}.png`);
        writeFileSync(outFile, Buffer.from(TINY_PNG_BASE64, "base64"));
        return {
          ok: true,
          provider: "gflow",
          model: job.model,
          images: [{ local_path: outFile, width: 1024, height: 1024 }],
        };
      },
    });

    const ctx = {
      commands: {
        register: (cmd) => {
          registeredCommands.push(cmd);
          return () => {};
        },
      },
      tools: {
        register: (t) => {
          registeredTools.push(t);
          return () => {};
        },
      },
      webServer: {
        register: () => () => {},
      },
      connection: {
        requestRejection: () => undefined,
      },
      effect: () => {},
    };
    apply(ctx, { runtime: rt });

    // 校验 4 个原生工具注册（含自由积木 banana_canvas_to_svg）
    assert.deepEqual(
      registeredTools.map((t) => t.name).sort(),
      ["banana_canvas_arrange", "banana_canvas_generate", "banana_canvas_inspect", "banana_canvas_to_svg"],
    );

    const canvasCmd = registeredCommands.find((c) => c.name === "canvas");
    assert.ok(canvasCmd);

    // 1. /canvas batch 并发生成 3 个比例并自动排布
    const batchReply = await canvasCmd.handler({
      rawInput: "batch --aspects 1:1,3:4,16:9 赛博橘猫宇航员",
      session: { id: "sess-batch" },
    });
    assert.match(batchReply, /批量套图完成/);
    assert.match(batchReply, /1:1/);
    assert.match(batchReply, /3:4/);
    assert.match(batchReply, /16:9/);

    // 2. /canvas list 列出全部 3 张节点
    const listReply = await canvasCmd.handler({
      rawInput: "list",
      session: { id: "sess-batch" },
    });
    assert.match(listReply, /共 3 个节点/);

    // 3. GET /summary 返回完整结构化摘要
    const summaryRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/summary");
    const { res: sr, done: sd } = makeMockRes();
    summaryRoute.handler(makeMockReq("GET", "/plugins/banana-canvas/summary?sessionId=sess-batch"), sr);
    const sumBody = (await sd).json();
    assert.equal(sumBody.ok, true);
    assert.equal(sumBody.summary.nodeCount, 3);
    assert.equal(sumBody.summary.imageCount, 3);

    // 4. POST /arrange 自动网格对齐
    const arrangeRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/arrange");
    const { res: ar, done: ad } = makeMockRes();
    arrangeRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/arrange", { sessionId: "sess-batch", cols: 2 }),
      ar,
    );
    const arrBody = (await ad).json();
    assert.equal(arrBody.ok, true);
    assert.equal(arrBody.arrangedCount, 3);
    assert.equal(arrBody.nodes[0].x, 100);
    assert.equal(arrBody.nodes[0].y, 100);
    assert.ok(arrBody.nodes[1].x > arrBody.nodes[0].x);
    assert.ok(arrBody.nodes[2].y > arrBody.nodes[0].y);

    // 5. /canvas arrange 命令
    const arrangeReply = await canvasCmd.handler({
      rawInput: "arrange",
      session: { id: "sess-batch" },
    });
    assert.match(arrangeReply, /已为当前会话.*排布 \*\*3\*\* 个画布节点/);

    // 6. 原生工具 banana_canvas_inspect 可直接执行
    const inspectTool = registeredTools.find((t) => t.name === "banana_canvas_inspect");
    const inspected = await inspectTool.execute({ sessionId: "sess-batch" });
    assert.equal(inspected.nodeCount, 3);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("POST /plugins/banana-canvas/export-zip 校验白名单并打包返回 zipPath 与 fileCount", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-zip-"));
  try {
    const zipCalls = [];
    const revealed = [];
    const downloadsDir = join(tmp, "downloads");
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      downloadsDir,
      execZip: async ({ zipPath, filePaths }) => {
        zipCalls.push({ zipPath, filePaths });
        writeFileSync(zipPath, Buffer.from("PK\x05\x06" + "\x00".repeat(18)));
      },
      revealFn: async (p) => {
        revealed.push(p);
        return { ok: true };
      },
    });

    const a1 = rt.saveDataUrlToAssets("sess-zip", TINY_PNG_DATA_URL, "a1");
    const a2 = rt.saveDataUrlToAssets("sess-zip", TINY_PNG_DATA_URL, "a2");
    await rt.enqueueSessionWrite("sess-zip", (st) => {
      st.nodes.push(
        { id: "z1", kind: "image", title: "图1", imagePath: a1.path, url: a1.url, x: 0, y: 0, cardWidth: 280, cardHeight: 280 },
        { id: "z2", kind: "image", title: "图2", imagePath: a2.path, url: a2.url, x: 320, y: 0, cardWidth: 280, cardHeight: 280 },
        { id: "z-bad", kind: "image", title: "非法路径", imagePath: "/etc/passwd", url: "", x: 640, y: 0, cardWidth: 280, cardHeight: 280 },
      );
      return st;
    });

    const zipRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/export-zip");
    assert.ok(zipRoute);

    // 1. 合法白名单节点打包成功
    const { res, done } = makeMockRes();
    zipRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/export-zip", {
        sessionId: "sess-zip",
        nodeIds: ["z1", "z2"],
        title: "春日海报套图",
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.fileCount, 2);
    assert.ok(body.zipPath.startsWith(downloadsDir));
    assert.ok(body.zipPath.endsWith(".zip"));
    assert.equal(zipCalls.length, 1);
    assert.equal(revealed.length, 1);

    // 2. 包含越界非法路径的节点被 403 拦截
    const { res: badRes, done: badDone } = makeMockRes();
    zipRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/export-zip", {
        sessionId: "sess-zip",
        nodeIds: ["z-bad"],
        title: "越界测试",
      }),
      badRes,
    );
    const badOut = await badDone;
    assert.equal(badOut.status, 403);
    assert.equal(badOut.json().ok, false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("state.frames 画板分组框持久化读写与老版本状态兼容", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-frames-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    const stateRoute = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/state");

    // 1. 模拟老版本 state.json（没有 frames 字段），读取时自动补齐空数组
    const legacyDir = join(tmp, "sessions", "sess-legacy");
    mkdirSync(join(legacyDir, "assets"), { recursive: true });
    writeFileSync(
      join(legacyDir, "state.json"),
      JSON.stringify({ version: 1, sessionId: "sess-legacy", viewport: { x: 0, y: 0, zoom: 1 }, nodes: [], edges: [] }),
      "utf8",
    );
    const loadedLegacy = rt.loadSessionState("sess-legacy");
    assert.deepEqual(loadedLegacy.frames, []);

    // 2. 通过 POST /state 写入画板 frames 并持久读回
    const sampleFrames = [
      { id: "frame-1", title: "主视觉方案 A", x: 60, y: 40, width: 680, height: 420, color: "#facc15" },
    ];
    const { res, done } = makeMockRes();
    stateRoute.handler(
      makeMockReq("POST", "/plugins/banana-canvas/state", {
        sessionId: "sess-legacy",
        frames: sampleFrames,
      }),
      res,
    );
    const out = await done;
    assert.equal(out.status, 200);
    assert.deepEqual(out.json().state.frames, sampleFrames);

    // 3. 重新加载核验落盘一致
    const reloaded = rt.loadSessionState("sess-legacy");
    assert.equal(reloaded.frames.length, 1);
    assert.equal(reloaded.frames[0].title, "主视觉方案 A");
    assert.equal(reloaded.frames[0].width, 680);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("HTTP 路由强制通过 DSH connection 准入校验（requestRejection / admit）并默认拒绝裸奔", () => {
  // 1) 缺少 connection 服务时不挂载 HTTP 路由
  const unguarded = [];
  apply({
    webServer: { register: (r) => { unguarded.push(r); return () => {}; } },
    effect: (fn) => fn(),
  });
  assert.equal(unguarded.length, 0);

  // 2) 通过 ctx.inject(["webServer", "connection"]) 挂载后，未认证(401)/跨站(403)直接拦下
  const mounted = [];
  let injectDeps = null;
  let currentRejection = 401;
  apply({
    inject(deps, cb) {
      injectDeps = deps;
      cb({
        webServer: { register: (r) => { mounted.push(r); return () => {}; } },
        connection: { requestRejection: () => currentRejection },
        effect: (fn) => fn(),
      });
    },
    effect: (fn) => fn(),
  });

  assert.deepEqual(injectDeps, ["webServer", "connection"]);
  assert.ok(mounted.length >= 11);

  for (const r of mounted) {
    let status = 0;
    let body = "";
    r.handler(
      { method: "GET", url: r.path, headers: {} },
      {
        writeHead(code) { status = code; },
        end(chunk = "") { body += String(chunk); },
      },
    );
    assert.equal(status, 401, `${r.path} 必须拒绝 401 未认证请求`);
    assert.equal(body, "unauthorized");
  }

  currentRejection = 403;
  let st403 = 0;
  let body403 = "";
  mounted[0].handler(
    { method: "POST", url: mounted[0].path, headers: {} },
    {
      writeHead(code) { st403 = code; },
      end(chunk = "") { body403 += String(chunk); },
    },
  );
  assert.equal(st403, 403);
  assert.equal(body403, "forbidden");

  // 3) 兼容仅实现 admit 的宿主与正常放行
  assert.equal(checkDshConnectionRejection({ admit: () => ({ rejection: 403 }) }, {}), 403);
  assert.equal(checkDshConnectionRejection({ admit: () => ({ peer: {} }) }, {}), undefined);
  let passed = false;
  guardDshRouteHandler({ requestRejection: () => undefined }, () => { passed = true; })(
    {},
    { writeHead() {}, end() {} },
  );
  assert.equal(passed, true);
});

test("自由积木：buildLayeredTransparentSvg 与 /plugins/banana-canvas/to-svg 端到端自动抠底转分层透明 SVG", async () => {
  const pngBuf = Buffer.from(TINY_PNG_BASE64, "base64");
  const svgStr = buildLayeredTransparentSvg({
    imageBuffer: pngBuf,
    mime: "image/png",
    width: 800,
    height: 600,
    title: "氛围主图 <测试>",
    overlayText: "可编辑标题",
  });
  assert.match(svgStr, /viewBox="0 0 800 600"/);
  assert.match(svgStr, /id="layer-backdrop"/);
  assert.match(svgStr, /id="layer-subject"/);
  assert.match(svgStr, /id="layer-text"/);
  assert.match(svgStr, /氛围主图 &lt;测试&gt;/);
  assert.match(svgStr, /可编辑标题/);
  assert.deepEqual(detectImageDimensions(Buffer.from(svgStr, "utf8")), { width: 800, height: 600 });

  const tmp = mkdtempSync(join(tmpdir(), "banana-svg-"));
  try {
    const srcImg = join(tmp, "chatgpt-poster.png");
    writeFileSync(srcImg, pngBuf);

    let cutoutCalled = 0;
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      execCutout: async ({ inputPath, outputPath }) => {
        cutoutCalled += 1;
        writeFileSync(outputPath, readFileSync(inputPath));
      },
    });
    rt.registerLocalImage("sess-svg", srcImg);

    await rt.enqueueSessionWrite("sess-svg", (state) => {
      state.nodes.push({
        id: "node-src-1",
        kind: "image",
        title: "ChatGPT 氛围图",
        imagePath: srcImg,
        width: 512,
        height: 512,
        x: 100,
        y: 100,
        cardWidth: 280,
        cardHeight: 280,
      });
      return state;
    });

    const route = rt.getRoutes().find((r) => r.path === "/plugins/banana-canvas/to-svg");
    assert.ok(route, "应注册 /plugins/banana-canvas/to-svg 路由");

    const req = makeMockReq("POST", "/plugins/banana-canvas/to-svg", {
      sessionId: "sess-svg",
      sourceNodeId: "node-src-1",
      autoCutout: true,
      overlayText: "海报活字",
    });
    const { res, done } = makeMockRes();
    route.handler(req, res);
    const out = await done;
    assert.equal(out.status, 200);
    const body = out.json();
    assert.equal(body.ok, true);
    assert.equal(body.usedCutout, true);
    assert.equal(cutoutCalled, 1);
    assert.equal(body.node.isSvg, true);
    assert.equal(body.node.hasAlpha, true);
    assert.equal(body.edge.kind, "svg");
    assert.equal(body.edge.from, "node-src-1");
    assert.ok(body.node.imagePath.endsWith(".svg"));
    assert.ok(existsSync(body.node.imagePath));

    const writtenSvg = readFileSync(body.node.imagePath, "utf8");
    assert.match(writtenSvg, /id="layer-subject"/);
    assert.match(writtenSvg, /海报活字/);

    // 校验 .svg 文件可被 /file 安全放行读取
    const readCheck = isPathAllowedForRead(body.node.imagePath, {
      baseDir: tmp,
      allowedRoots: [tmp],
    });
    assert.equal(readCheck.ok, true);
    assert.equal(readCheck.mime, "image/svg+xml");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("可靠性加固：透明分层 SVG 严格 XML 转义、非法输入/尺寸护栏、孤儿抠图清理与并发防重入", async () => {
  const pngBuf = Buffer.from(TINY_PNG_BASE64, "base64");

  // 1. XML 控制字符清洗、多行活字转义、超大尺寸 clamp 到 8192
  const safeSvg = buildLayeredTransparentSvg({
    imageBuffer: pngBuf,
    mime: "image/png",
    width: 999999,
    height: -50,
    title: "恶意\u0000标题<script>alert(1)</script>",
    overlayText: "第一行 & <tag>\n第二行 \"引号\"\u0007",
  });
  assert.match(safeSvg, /viewBox="0 0 8192 1024"/);
  assert.doesNotMatch(safeSvg, /[\u0000\u0007]/);
  assert.match(safeSvg, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(safeSvg, /<tspan[^>]*>第一行 &amp; &lt;tag&gt;<\/tspan>/);
  assert.match(safeSvg, /<tspan[^>]*>第二行 &quot;引号&quot;<\/tspan>/);

  // 2. 空缓冲与伪造位图魔数拒绝封装
  assert.throws(() => buildLayeredTransparentSvg({ imageBuffer: Buffer.alloc(0) }), /缺少有效的源图像数据/);
  assert.throws(
    () => buildLayeredTransparentSvg({ imageBuffer: Buffer.from("not-a-png-file"), mime: "image/png" }),
    /文件头损坏或并非有效的位图格式/,
  );

  // 3. 端到端 /to-svg：清理临时 svg-cutout 文件、并发防重入(409)与损坏图拦截
  const tmp = mkdtempSync(join(tmpdir(), "dbc-svg-hard-"));
  try {
    const srcImg = join(tmp, "origin.png");
    const corruptImg = join(tmp, "broken.png");
    writeFileSync(srcImg, pngBuf);
    writeFileSync(corruptImg, Buffer.from("corrupted-bytes"));

    let releaseCutout;
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      execCutout: ({ inputPath, outputPath }) =>
        new Promise((resolvePromise) => {
          writeFileSync(outputPath, readFileSync(inputPath));
          releaseCutout = resolvePromise;
        }),
    });
    rt.registerLocalImage("sess-svg-h", srcImg);
    rt.registerLocalImage("sess-svg-h", corruptImg);

    await rt.enqueueSessionWrite("sess-svg-h", (st) => {
      st.nodes.push({ id: "n-ok", kind: "image", title: "正常图", imagePath: srcImg, width: 1, height: 1 });
      st.nodes.push({ id: "n-bad", kind: "image", title: "坏图", imagePath: corruptImg, width: 1, height: 1 });
      return st;
    });

    const p1 = rt.convertNodeToLayeredSvg({ sessionId: "sess-svg-h", sourceNodeId: "n-ok", autoCutout: true });
    // 等待 execCutout 启动
    await new Promise((r) => setTimeout(r, 15));
    const pDup = await rt.convertNodeToLayeredSvg({ sessionId: "sess-svg-h", sourceNodeId: "n-ok", autoCutout: true });
    assert.equal(pDup.ok, false);
    assert.equal(pDup.status, 409);

    releaseCutout();
    const res1 = await p1;
    assert.equal(res1.ok, true);
    assert.equal(res1.usedCutout, true);

    const assetsDir = join(tmp, "sessions", "sess-svg-h", "assets");
    const leftOrphans = readdirSync(assetsDir).filter((f) => f.startsWith("svg-cutout-"));
    assert.equal(leftOrphans.length, 0, "临时抠图文件应在封装 SVG 后彻底清理，不留孤儿 PNG");

    const badRes = await rt.convertNodeToLayeredSvg({
      sessionId: "sess-svg-h",
      sourceNodeId: "n-bad",
      autoCutout: false,
    });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.status, 400);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("可靠性加固：状态与配置损坏时抢救现场并从 .bak 备份自愈恢复", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-backup-heal-"));
  try {
    const rt = createBananaCanvasRuntime({ baseDir: tmp });
    await rt.enqueueSessionWrite("sess-heal", (st) => {
      st.nodes.push({ id: "n-v1", kind: "image", title: "版本1" });
      return st;
    });
    await rt.enqueueSessionWrite("sess-heal", (st) => {
      st.nodes.push({ id: "n-v2", kind: "image", title: "版本2" });
      st.frames.push({ id: "f-1", title: "关键画板", x: 10, y: 20, width: 300, height: 200 });
      return st;
    });

    const sessionDir = join(tmp, "sessions", "sess-heal");
    const statePath = join(sessionDir, "state.json");
    assert.equal(existsSync(`${statePath}.bak`), true, "应生成 state.json.bak 备份");

    // 破坏主 state.json
    writeFileSync(statePath, '{"nodes": [BROKEN_TRUNCATED', "utf8");
    const recovered = rt.loadSessionState("sess-heal");
    assert.ok(recovered.nodes.length >= 1, "损坏后应从 .bak 恢复用户节点而不返回空画布");
    const corruptBackups = readdirSync(sessionDir).filter((f) => f.startsWith("state.json.corrupt."));
    assert.equal(corruptBackups.length, 1, "应抢救保留损坏现场文件");
    // 验证主文件已被自愈写回为合法 JSON
    assert.doesNotThrow(() => JSON.parse(readFileSync(statePath, "utf8")));

    // 验证 ProviderConfigStore & UsageTracker 的 .bak 自愈
    const store = new ProviderConfigStore(tmp);
    store.save({
      openaiProfiles: [{ id: "custom-1", name: "测试", baseUrl: "https://api.example.com/v1", model: "m1", apiKey: "sk-secret-9988" }],
    });
    store.save({ activeOpenAiProfileId: "custom-1" });
    writeFileSync(store.filePath, "{broken-json", "utf8");
    const pubAfterHeal = store.getPublicConfig();
    assert.equal(pubAfterHeal.openaiProfiles[0].hasApiKey, true, "配置损坏应从 .bak 恢复 API Key");

    const tracker = new UsageTracker({ baseDir: tmp });
    tracker.recordUsage("gflow", 3);
    tracker.recordUsage("gflow", 2);
    writeFileSync(tracker.filePath, "{corrupt", "utf8");
    const healedUsage = tracker.getTodayUsage();
    assert.ok(healedUsage.gflow >= 3, "用量计数损坏应从 .bak 恢复");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("可靠性加固：Symlink 符号链接逃逸拦截、越界参考图拒绝、工作区穿越防御与大文件头 OOM 防护", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-sec-hard-"));
  try {
    const outsideDir = join(tmp, "outside-secret");
    const baseDir = join(tmp, "canvas-base");
    mkdirSync(outsideDir, { recursive: true });
    const secretPng = join(outsideDir, "secret.png");
    writeFileSync(secretPng, Buffer.from(TINY_PNG_BASE64, "base64"));

    const rt = createBananaCanvasRuntime({ baseDir });
    const assetsDir = join(baseDir, "sessions", "sess-sec", "assets");
    mkdirSync(assetsDir, { recursive: true });

    // 1. 在白名单 assets 内建软链接指向白名单外的文件
    const evilSymlink = join(assetsDir, "evil-link.png");
    symlinkSync(secretPng, evilSymlink);
    const symCheck = isPathAllowedForRead(evilSymlink, { baseDir });
    assert.equal(symCheck.ok, false, "应拦截指向白名单外目标的符号链接");

    const { res: fileRes, done: fileDone } = makeMockRes();
    rt.handlers.handleFile(
      makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(evilSymlink)}`),
      fileRes,
    );
    const fileOut = await fileDone;
    assert.equal(fileOut.status, 403);

    // 2. startGenerateJob 传入白名单外路径必须拒绝，不能泄漏给外部通道
    assert.throws(
      () =>
        rt.startGenerateJob({
          sessionId: "sess-sec",
          prompt: "改图",
          sourceImagePath: secretPng,
        }),
      /白名单/,
    );

    // 3. save-to-workspace 拦截 ".." 路径穿越
    const okPng = join(assetsDir, "ok.png");
    writeFileSync(okPng, Buffer.from(TINY_PNG_BASE64, "base64"));
    const wsDir = join(tmp, "ws");
    const { res: wsRes, done: wsDone } = makeMockRes();
    await rt.handlers.handleSaveToWorkspace(
      makeMockReq("POST", "/plugins/banana-canvas/save-to-workspace", {
        path: okPng,
        workspaceDir: wsDir,
        fileName: "..",
      }),
      wsRes,
    );
    const wsOut = await wsDone;
    assert.equal(wsOut.status, 200);
    assert.ok(wsOut.json().destPath.startsWith(wsDir));

    // 4. 大稀疏文件仅读头部 64KB 解析宽高，不 OOM
    const sparsePng = join(assetsDir, "huge-sparse.png");
    const fd = openSync(sparsePng, "w");
    try {
      const pngHead = Buffer.from(TINY_PNG_BASE64, "base64");
      writeFileSync(sparsePng, pngHead);
      ftruncateSync(fd, 32 * 1024 * 1024); // 32 MiB 稀疏文件
    } finally {
      closeSync(fd);
    }
    const dims = readImageDimensionsFromFile(sparsePng);
    assert.deepEqual(dims, { width: 1, height: 1 });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("可靠性加固：Abort 中断阻断错误接力、孤儿引导图/临时文件回收与任务超时强制中止", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-pipeline-hard-"));
  try {
    // 1. executeWithProviderRouter 在 signal 中止后绝对不能继续接力到后续通道
    const abortCtrl = new AbortController();
    let webCalled = false;
    let openaiCalled = false;
    await assert.rejects(
      () =>
        executeWithProviderRouter({
          provider: "auto",
          signal: abortCtrl.signal,
          execGflow: async () => {
            abortCtrl.abort(new Error("用户已取消任务"));
            throw new Error("429 quota exceeded");
          },
          execGeminiWeb: async () => {
            webCalled = true;
            return { images: [] };
          },
          execOpenAiCompat: async () => {
            openaiCalled = true;
            return { images: [] };
          },
          allowOpenAiFallback: true,
        }),
      /用户已取消任务/,
    );
    assert.equal(webCalled, false);
    assert.equal(openaiCalled, false);

    // 2. 失败任务自动回收落盘的 guide-*.png 孤儿引导图
    const rtFail = createBananaCanvasRuntime({
      baseDir: tmp,
      execGflow: async () => {
        throw new Error("模拟生图失败");
      },
      execGeminiWeb: async () => {
        throw new Error("模拟网页端失败");
      },
    });
    const srcSaved = rtFail.saveDataUrlToAssets("sess-orphan", TINY_PNG_DATA_URL, "src");
    const { promise: failPromise } = rtFail.startGenerateJob({
      sessionId: "sess-orphan",
      provider: "gflow",
      prompt: "局部修改",
      sourceImagePath: srcSaved.path,
      annotatedImageDataUrl: TINY_PNG_DATA_URL,
      annotations: [{ index: 1, tool: "brush", instruction: "修改区域" }],
    });
    const failJob = await failPromise;
    assert.equal(failJob.status, "failed");
    const assetsList = readdirSync(join(tmp, "sessions", "sess-orphan", "assets"));
    assert.equal(assetsList.some((f) => f.startsWith("guide-")), false, "失败任务的孤儿引导图应被自动回收");

    // 3. gflow 子进程超时强制中止
    const hangSpawn = createFakeSpawn(join(tmp, "never.png"), { hang: true });
    const rtTimeout = createBananaCanvasRuntime({
      baseDir: tmp,
      gflowBin: process.execPath,
      spawnFn: hangSpawn.spawnFn,
      imageJobTimeoutMs: 60,
    });
    const { promise: timeoutPromise } = rtTimeout.startGenerateJob({
      sessionId: "sess-timeout",
      provider: "gflow",
      prompt: "测试超时",
    });
    const timeoutJob = await timeoutPromise;
    assert.equal(timeoutJob.status, "failed");
    assert.match(timeoutJob.error || "", /超时/);

    // 4. LocalAI 失败时回收 inboxDir/canvas-edit 临时副本 & 拦截输出路径穿越
    assert.throws(
      () => resolveLocalAiOutputPath({ filename: "../../etc/passwd" }, join(tmp, "outputs")),
      /越界/,
    );
    const inboxDir = join(tmp, "inbox");
    const refFile = join(tmp, "ref.png");
    writeFileSync(refFile, Buffer.from(TINY_PNG_BASE64, "base64"));
    await assert.rejects(
      () =>
        runLocalAiImageGeneration({
          prompt: "改图",
          refPaths: [refFile],
          outputDir: join(tmp, "out"),
          inboxDir,
          execFileFn: (_bin, _args, _opts, cb) =>
            cb(new Error("broker error"), JSON.stringify({ ok: false, error: "模拟 8192 繁忙" }), ""),
        }),
      /模拟 8192 繁忙/,
    );
    const leftInboxFiles = readdirSync(join(inboxDir, "canvas-edit"));
    assert.equal(leftInboxFiles.length, 0, "LocalAI 失败后应清理 inbox 中的临时参考图");

    // 5. OpenAI 兼容多图下载第 2 张失败时回滚清理第 1 张已落盘孤儿图片
    const oaiOutDir = join(tmp, "oai-out");
    await assert.rejects(
      () =>
        runOpenAiCompatImageGeneration({
          prompt: "双图",
          count: 2,
          profile: { id: "p1", name: "Test", baseUrl: "https://api.example.com/v1", model: "m1", apiKey: "sk-test" },
          outputDir: oaiOutDir,
          fetchImpl: async (url) => {
            if (String(url).includes("/images/generations")) {
              return new Response(
                JSON.stringify({
                  data: [
                    { b64_json: TINY_PNG_BASE64 },
                    { url: "https://cdn.example.com/fail-2.png" },
                  ],
                }),
                { status: 200 },
              );
            }
            return new Response("not found", { status: 404 });
          },
        }),
      /HTTP 404/,
    );
    const leftOaiFiles = existsSync(oaiOutDir) ? readdirSync(oaiOutDir) : [];
    assert.equal(leftOaiFiles.length, 0, "多图下载部分失败时应回滚清理已写盘的孤儿图片");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});


test("第5轮：画布 SVG 同源 XSS 拦截、文件服务 CSP 沙箱头与离线抠图并发去重锁", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-r5-"));
  let releaseCutout = null;
  try {
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execCutout: async ({ outputPath }) => {
        await new Promise((r) => { releaseCutout = r; });
        writeFileSync(outputPath, Buffer.from(TINY_PNG_BASE64, "base64"));
      },
    });

    // 1. 恶意 SVG (<script> / onload=) 上传必被拦截
    const evilSvgB64 = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>').toString("base64");
    const uploadEvil = makeMockRes();
    await rt.handlers.handleUpload(
      makeMockReq("POST", "/plugins/banana-canvas/upload", {
        sessionId: "s-r5",
        dataUrl: `data:image/svg+xml;base64,${evilSvgB64}`,
        title: "evil",
      }),
      uploadEvil.res,
    );
    const evilOut = await uploadEvil.done;
    assert.equal(evilOut.status, 400);
    assert.match(evilOut.json().error || "", /不安全脚本|事件处理器/);

    // 2. 合法透明分层 SVG 文件返回强制带 sandbox CSP + nosniff
    const pngPath = join(tmp, "sessions", "s-r5", "assets", "src.png");
    mkdirSync(join(tmp, "sessions", "s-r5", "assets"), { recursive: true });
    writeFileSync(pngPath, Buffer.from(TINY_PNG_BASE64, "base64"));
    const safeSvgPath = join(tmp, "sessions", "s-r5", "assets", "safe.svg");
    writeFileSync(safeSvgPath, '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"></svg>');

    const fileReq = makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(safeSvgPath)}`);
    const fileRes = makeMockRes();
    rt.handlers.handleFile(fileReq, fileRes.res);
    const fileOut = await fileRes.done;
    assert.equal(fileOut.status, 200);
    assert.equal(fileOut.headers["X-Content-Type-Options"], "nosniff");
    assert.match(String(fileOut.headers["Content-Security-Policy"] || ""), /sandbox/);

    // 3. 离线抠图同一素材防并发连点（409 拒绝重复拉起 BiRefNet）
    const res1 = makeMockRes();
    const p1 = rt.handlers.handleCutout(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "s-r5",
        sourceImagePath: pngPath,
      }),
      res1.res,
    );
    await new Promise((r) => setTimeout(r, 20));
    const res2 = makeMockRes();
    await rt.handlers.handleCutout(
      makeMockReq("POST", "/plugins/banana-canvas/cutout", {
        sessionId: "s-r5",
        sourceImagePath: pngPath,
      }),
      res2.res,
    );
    const out2 = await res2.done;
    assert.equal(out2.status, 409);
    releaseCutout?.();
    const out1 = await res1.done;
    await p1;
    assert.equal(out1.status, 200);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("第7轮安全攻防：Origin:null/cross-site拦截、localPath恶意SVG/软链拦截、save-to-workspace敏感目录与软链覆写防御、URL协议护栏与413响应", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-r7-"));
  try {
    // 1. Origin: null 与 Sec-Fetch-Site: cross-site 必须拦截
    assert.equal(isAllowedOrigin({ headers: { origin: "null" } }), false);
    assert.equal(isAllowedOrigin({ headers: { "sec-fetch-site": "cross-site" } }), false);
    assert.equal(isAllowedOrigin({ headers: { origin: "https://evil.example" } }), false);
    assert.equal(isAllowedOrigin({ headers: { origin: "http://127.0.0.1:4100" } }), true);
    assert.equal(isAllowedOrigin({ headers: { origin: "dsh-app://main" } }), true);

    const rt = createBananaCanvasRuntime({ baseDir: tmp });

    const csrfRes = makeMockRes();
    await rt.handlers.handleState(
      makeMockReq("POST", "/plugins/banana-canvas/state", {}, { origin: "null" }),
      csrfRes.res,
    );
    const csrfOut = await csrfRes.done;
    assert.equal(csrfOut.status, 403);
    assert.equal(csrfOut.headers["X-Content-Type-Options"], "nosniff");

    // 2. upload localPath/path 导入恶意 SVG 或指向敏感目录的软链必须被拦截
    const evilSvgFile = join(tmp, "evil-local.svg");
    writeFileSync(evilSvgFile, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "utf8");
    const upEvilSvg = makeMockRes();
    await rt.handlers.handleUpload(
      makeMockReq("POST", "/plugins/banana-canvas/upload", { sessionId: "s-r7", localPath: evilSvgFile }),
      upEvilSvg.res,
    );
    const upEvilSvgOut = await upEvilSvg.done;
    assert.equal(upEvilSvgOut.status, 400);
    assert.match(upEvilSvgOut.json().error || "", /不安全脚本|事件处理器/);

    const credDummy = join(tmp, ".credentials.yaml");
    writeFileSync(credDummy, "api_key: secret\n", "utf8");
    const credLink = join(tmp, "fake-photo.png");
    symlinkSync(credDummy, credLink);
    const upSymCred = makeMockRes();
    await rt.handlers.handleUpload(
      makeMockReq("POST", "/plugins/banana-canvas/upload", { sessionId: "s-r7", localPath: credLink }),
      upSymCred.res,
    );
    const upSymCredOut = await upSymCred.done;
    assert.equal(upSymCredOut.status, 400);

    // 3. save-to-workspace 拦截敏感目录（~/.ssh）及目标符号链接穿透覆写
    const okPng = join(tmp, "sessions", "s-r7", "assets", "ok.png");
    mkdirSync(join(tmp, "sessions", "s-r7", "assets"), { recursive: true });
    writeFileSync(okPng, Buffer.from(TINY_PNG_BASE64, "base64"));

    const sshWsRes = makeMockRes();
    await rt.handlers.handleSaveToWorkspace(
      makeMockReq("POST", "/plugins/banana-canvas/save-to-workspace", {
        path: okPng,
        workspaceDir: join(homedir(), ".ssh"),
        fileName: "out.png",
      }),
      sshWsRes.res,
    );
    assert.equal((await sshWsRes.done).status, 403);

    const safeWs = join(tmp, "safe-ws");
    mkdirSync(safeWs, { recursive: true });
    const targetVictim = join(tmp, "victim.txt");
    writeFileSync(targetVictim, "DO_NOT_OVERWRITE", "utf8");
    const destSymlink = join(safeWs, "overwrite.png");
    symlinkSync(targetVictim, destSymlink);

    const symWsRes = makeMockRes();
    await rt.handlers.handleSaveToWorkspace(
      makeMockReq("POST", "/plugins/banana-canvas/save-to-workspace", {
        path: okPng,
        workspaceDir: safeWs,
        fileName: "overwrite.png",
      }),
      symWsRes.res,
    );
    assert.equal((await symWsRes.done).status, 403);
    assert.equal(readFileSync(targetVictim, "utf8"), "DO_NOT_OVERWRITE");

    // 4. buildGflowArgs 拒绝 - 开头 mediaId 参数注入
    assert.throws(() => buildGflowArgs({ mode: "upscale", mediaId: "--help" }), /非法/);

    // 5. providers.js 拒绝非 http(s) baseUrl / 下载 URL（防 file:// SSRF）与 - 开头 brokerJobId
    const store = new ProviderConfigStore(tmp);
    const savedCfg = store.save({
      openaiProfiles: [{ id: "p-sec", name: "Sec", baseUrl: "file:///etc/passwd", model: "m1", apiKey: "sk-123" }],
    });
    assert.equal(savedCfg.openaiProfiles[0].baseUrl, "https://api.openai.com/v1");

    await assert.rejects(
      () =>
        runOpenAiCompatImageGeneration({
          prompt: "test",
          outputDir: tmp,
          profile: { id: "p", name: "p", baseUrl: "https://api.example.com/v1", model: "m1", apiKey: "sk-1" },
          fetchImpl: async () =>
            new Response(JSON.stringify({ data: [{ url: "file:///etc/passwd" }] }), {
              status: 200,
              headers: { "content-type": "application/json" },
            }),
        }),
      /协议非法/,
    );

    await assert.rejects(
      () =>
        runLocalAiImageGeneration({
          prompt: "test",
          outputDir: tmp,
          execFileFn: (_bin, _args, _opts, cb) => cb(null, JSON.stringify({ ok: true, job: { id: "--evil" } }), ""),
        }),
      /非法的任务 ID/,
    );

    // 6. 超大 POST 请求体返回 413 Payload Too Large（通过流分片检测，不需真传 48MB）
    const oversizedReq = Readable.from([
      Buffer.alloc(25 * 1024 * 1024, 0x61),
      Buffer.alloc(25 * 1024 * 1024, 0x62),
    ]);
    oversizedReq.method = "POST";
    oversizedReq.url = "/plugins/banana-canvas/state";
    oversizedReq.headers = { origin: "http://127.0.0.1:4100" };
    const overRes = makeMockRes();
    await rt.handlers.handleState(oversizedReq, overRes.res);
    const overOut = await overRes.done;
    assert.equal(overOut.status, 413);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("v2.1.2 体验修复：BrowserOS 9200/9010 候选端口、零空壳 TCP 探测、进度透传与失败诊断留痕", async () => {
  const { buildBrowserOsCandidateUrls, probeGeminiWeb } = await import("./providers.js");
  assert.deepEqual(buildBrowserOsCandidateUrls("http://127.0.0.1:9200/mcp"), [
    "http://127.0.0.1:9200/mcp",
    "http://127.0.0.1:9210/mcp",
    "http://127.0.0.1:9010/mcp",
  ]);
  assert.deepEqual(buildBrowserOsCandidateUrls("http://127.0.0.1:9210/mcp"), [
    "http://127.0.0.1:9210/mcp",
    "http://127.0.0.1:9200/mcp",
    "http://127.0.0.1:9010/mcp",
  ]);
  assert.deepEqual(buildBrowserOsCandidateUrls("http://127.0.0.1:9010/mcp"), [
    "http://127.0.0.1:9010/mcp",
    "http://127.0.0.1:9200/mcp",
    "http://127.0.0.1:9210/mcp",
  ]);

  const probeFail = await probeGeminiWeb({
    serverUrl: "http://127.0.0.1:1/mcp",
    timeoutMs: 400,
  });
  assert.equal(probeFail.ok, false);
  assert.match(probeFail.error || "", /BrowserOS neo/);
  for (const body of ["<html>not mcp</html>", "{}", JSON.stringify({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-03-26", serverInfo: { name: "unrelated" } } })]) {
    const wrongService = await probeGeminiWeb({
      serverUrl: "http://127.0.0.1:9200/mcp",
      fetchImpl: async () => ({ ok: true, status: 200, headers: new Map([["content-type", "application/json"]]), text: async () => body }),
      timeoutMs: 100,
    });
    assert.equal(wrongService.ok, false);
    assert.match(wrongService.error || "", /BrowserOS|MCP/);
  }

  const tmp = mkdtempSync(join(tmpdir(), "dbc-v212-"));
  try {
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      execGeminiWeb: async ({ onProgress }) => {
        onProgress?.("正在连接 BrowserOS neo 打开 Gemini 网页端后台标签页…");
        throw new Error("未登录 Gemini 网页端");
      },
    });
    const { job, promise } = rt.startGenerateJob({
      sessionId: "sess-progress",
      provider: "gemini-web",
      prompt: "一只在星空下的橘猫",
    });
    const finalJob = await promise;
    assert.equal(finalJob.status, "failed");
    assert.match(finalJob.progressText || "", /BrowserOS neo/);
    assert.match(finalJob.error || "", /未登录/);
    const fetched = rt.getJob(job.id);
    assert.equal(fetched.progressText, finalJob.progressText);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  const clientSrc = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  assert.match(clientSrc, /dbc-placeholder--failed/);
  assert.match(clientSrc, /dbc-placeholder-progress/);
  assert.match(clientSrc, /dbc-neo-banner/);
  assert.match(clientSrc, /填回提示词/);
});

test("client.js 全局粘贴与空格平移不劫持富文本编辑器与画布外焦点", () => {
  const clientCode = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let loadedDef = null;
  const mockReact = {
    createElement: () => null,
    Fragment: Symbol("Fragment"),
    useState: (init) => [typeof init === "function" ? init() : init, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
  };
  const sandbox = {
    window: {
      __ModuleLoader__: { load: (def) => { loadedDef = def; } },
      location: { origin: "http://127.0.0.1:50052", pathname: "/", search: "" },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
      React: mockReact,
    },
    console,
    URL,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };
  vm.runInNewContext(clientCode, sandbox);
  const mod = loadedDef.factory((id) => (id === "react" ? mockReact : {}));
  assert.equal(typeof mod.isEditableEventTarget, "function");
  assert.equal(typeof mod.shouldCanvasHandleGlobalEvent, "function");

  const makeEl = ({ tagName = "DIV", isContentEditable = false, attrs = {}, closestMatch = false } = {}) => ({
    tagName,
    isContentEditable,
    getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
    closest: (sel) => (closestMatch && /contenteditable|textbox/.test(sel) ? { tagName: "DIV" } : null),
  });

  // 各类可编辑目标一律放行
  assert.equal(mod.isEditableEventTarget(makeEl({ tagName: "INPUT" }), null), true);
  assert.equal(mod.isEditableEventTarget(makeEl({ tagName: "TEXTAREA" }), null), true);
  assert.equal(mod.isEditableEventTarget(makeEl({ tagName: "SELECT" }), null), true);
  assert.equal(mod.isEditableEventTarget(makeEl({ isContentEditable: true }), null), true);
  assert.equal(mod.isEditableEventTarget(null, makeEl({ attrs: { contenteditable: "true" } })), true);
  assert.equal(mod.isEditableEventTarget(null, makeEl({ attrs: { contenteditable: "" } })), true);
  assert.equal(mod.isEditableEventTarget(makeEl({ tagName: "SPAN", closestMatch: true }), null), true);

  // 画布内与画布外焦点隔离
  const bodyEl = makeEl({ tagName: "BODY" });
  const docEl = makeEl({ tagName: "HTML" });
  const doc = { body: bodyEl, documentElement: docEl };
  const insideNode = makeEl({ tagName: "DIV" });
  const outsideDialogBtn = makeEl({ tagName: "BUTTON" });
  const outsideTextbox = makeEl({ tagName: "DIV", attrs: { role: "textbox" } });
  const canvasRoot = {
    contains: (el) => el === canvasRoot || el === insideNode,
  };

  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: outsideTextbox, activeEl: bodyEl, canvasRoot, doc }), false);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: bodyEl, activeEl: outsideTextbox, canvasRoot, doc }), false);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: outsideDialogBtn, activeEl: outsideDialogBtn, canvasRoot, doc }), false);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: bodyEl, activeEl: bodyEl, canvasRoot, doc }), true);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: insideNode, activeEl: insideNode, canvasRoot, doc }), true);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: canvasRoot, activeEl: bodyEl, canvasRoot, doc }), true);
  assert.equal(mod.shouldCanvasHandleGlobalEvent({ target: makeEl({ tagName: "TEXTAREA" }), activeEl: insideNode, canvasRoot, doc }), false);

  assert.match(clientCode, /shouldCanvasHandleGlobalEvent\(/);
});

test("exportNodesToZip 支持无 XML 声明/BOM/DOCTYPE 的合法 SVG 并拦截危险或截断 SVG", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-zip-svg-"));
  try {
    const downloadsDir = join(tmp, "downloads");
    const svgPlain = join(tmp, "plain.svg");
    const svgBomDoctype = join(tmp, "bom-doctype.svg");
    const svgEvil = join(tmp, "evil.svg");
    const svgTruncated = join(tmp, "truncated.svg");
    writeFileSync(svgPlain, '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16"/></svg>', "utf8");
    writeFileSync(
      svgBomDoctype,
      '\uFEFF<!-- header --><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><!-- c --><svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>',
      "utf8",
    );
    writeFileSync(svgEvil, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "utf8");
    writeFileSync(svgTruncated, '<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/>', "utf8");

    assert.equal(isValidSvgDocument(readFileSync(svgPlain, "utf8")), true);
    assert.equal(isValidSvgDocument(readFileSync(svgBomDoctype, "utf8")), true);
    assert.equal(isValidSvgDocument(readFileSync(svgEvil, "utf8")), false);
    assert.equal(isValidSvgDocument(readFileSync(svgTruncated, "utf8")), false);

    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      downloadsDir,
      revealFn: async () => ({ ok: true }),
      execZip: async ({ zipPath }) => writeFileSync(zipPath, Buffer.from("PK\x05\x06" + "\x00".repeat(18))),
    });
    await rt.enqueueSessionWrite("sess-svg", (st) => {
      st.nodes.push(
        { id: "s-plain", kind: "image", title: "plain", imagePath: svgPlain },
        { id: "s-bom", kind: "image", title: "bom", imagePath: svgBomDoctype },
        { id: "s-evil", kind: "image", title: "evil", imagePath: svgEvil },
        { id: "s-trunc", kind: "image", title: "trunc", imagePath: svgTruncated },
      );
      return st;
    });

    const okRes = await rt.exportNodesToZip({ sessionId: "sess-svg", nodeIds: ["s-plain", "s-bom"], reveal: false });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.fileCount, 2);

    const evilRes = await rt.exportNodesToZip({ sessionId: "sess-svg", nodeIds: ["s-evil"], reveal: false });
    assert.equal(evilRes.ok, false);
    assert.equal(evilRes.status, 400);
    assert.match(evilRes.error, /SVG 文件无效/);

    const truncRes = await rt.exportNodesToZip({ sessionId: "sess-svg", nodeIds: ["s-trunc"], reveal: false });
    assert.equal(truncRes.ok, false);
    assert.equal(truncRes.status, 400);
    assert.match(truncRes.error, /SVG 文件无效/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("exportNodesToZip 识别 MP4/MOV/WebM/MKV/AVI 合法视频魔数并拒绝损坏视频", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-zip-video-"));
  try {
    const downloadsDir = join(tmp, "downloads");
    const mp4 = join(tmp, "clip.mp4");
    const mov = join(tmp, "clip.mov");
    const webm = join(tmp, "clip.webm");
    const mkv = join(tmp, "clip.mkv");
    const avi = join(tmp, "clip.avi");
    const bad = join(tmp, "broken.mp4");
    writeFileSync(mp4, Buffer.concat([Buffer.from([0x00, 0x00, 0x00, 0x18]), Buffer.from("ftypisom")]));
    writeFileSync(mov, Buffer.concat([Buffer.from([0x00, 0x00, 0x00, 0x14]), Buffer.from("ftypqt  ")]));
    writeFileSync(webm, Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]));
    writeFileSync(mkv, Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]));
    writeFileSync(avi, Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x20, 0x00, 0x00, 0x00]), Buffer.from("AVI list")]));
    writeFileSync(bad, Buffer.from("NOT_A_VALID_VIDEO_HEADER"));

    assert.equal(isValidVideoHeader(readFileSync(webm), "video/webm"), true);
    assert.equal(isValidVideoHeader(readFileSync(mkv), "video/x-matroska"), true);
    assert.equal(isValidVideoHeader(readFileSync(avi), "video/x-msvideo"), true);
    assert.equal(isValidVideoHeader(readFileSync(bad), "video/mp4"), false);

    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      downloadsDir,
      revealFn: async () => ({ ok: true }),
      execZip: async ({ zipPath }) => writeFileSync(zipPath, Buffer.from("PK\x05\x06" + "\x00".repeat(18))),
    });
    await rt.enqueueSessionWrite("sess-vid", (st) => {
      st.nodes.push(
        { id: "v-mp4", kind: "video", title: "mp4", videoPath: mp4 },
        { id: "v-mov", kind: "video", title: "mov", videoPath: mov },
        { id: "v-webm", kind: "video", title: "webm", videoPath: webm },
        { id: "v-mkv", kind: "video", title: "mkv", videoPath: mkv },
        { id: "v-avi", kind: "video", title: "avi", videoPath: avi },
        { id: "v-bad", kind: "video", title: "bad", videoPath: bad },
      );
      return st;
    });

    const okRes = await rt.exportNodesToZip({
      sessionId: "sess-vid",
      nodeIds: ["v-mp4", "v-mov", "v-webm", "v-mkv", "v-avi"],
      reveal: false,
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.fileCount, 5);

    const badRes = await rt.exportNodesToZip({ sessionId: "sess-vid", nodeIds: ["v-bad"], reveal: false });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.status, 400);
    assert.match(badRes.error, /视频文件无效/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("exportNodesToZip 通过临时 staging 目录自动消歧跨目录同名文件并成功打入同一 ZIP", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-zip-dup-"));
  try {
    const dirA = join(tmp, "a");
    const dirB = join(tmp, "b");
    const dirC = join(tmp, "c");
    const downloadsDir = join(tmp, "downloads");
    mkdirSync(dirA, { recursive: true });
    mkdirSync(dirB, { recursive: true });
    mkdirSync(dirC, { recursive: true });

    const pngBuf = Buffer.from(TINY_PNG_BASE64, "base64");
    const p1 = join(dirA, "shot.png");
    const p2 = join(dirB, "shot.png");
    const p3 = join(dirC, "shot.png");
    writeFileSync(p1, pngBuf);
    writeFileSync(p2, pngBuf);
    writeFileSync(p3, pngBuf);

    const used = new Set();
    assert.equal(buildDisambiguatedFileName("shot.png", used), "shot.png");
    used.add("shot.png");
    assert.equal(buildDisambiguatedFileName("shot.png", used), "shot-2.png");
    used.add("shot-2.png");
    assert.equal(buildDisambiguatedFileName("Shot.png", used), "Shot-3.png");

    let capturedStagingDir = "";
    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      downloadsDir,
      revealFn: async () => ({ ok: true }),
      execFileFn: (bin, args, opts, cb) => {
        const dashDash = args.indexOf("--");
        const firstStaged = dashDash >= 0 ? args[dashDash + 1] : "";
        if (firstStaged) capturedStagingDir = firstStaged.slice(0, firstStaged.lastIndexOf("/"));
        try {
          execFileSync(bin, args, { timeout: opts?.timeout || 15_000 });
          cb(null, "", "");
        } catch (err) {
          cb(err, "", err?.stderr?.toString?.() || err.message);
        }
      },
    });
    await rt.enqueueSessionWrite("sess-dup", (st) => {
      st.nodes.push(
        { id: "d1", kind: "image", title: "1", imagePath: p1 },
        { id: "d2", kind: "image", title: "2", imagePath: p2 },
        { id: "d3", kind: "image", title: "3", imagePath: p3 },
      );
      return st;
    });

    const out = await rt.exportNodesToZip({ sessionId: "sess-dup", nodeIds: ["d1", "d2", "d3"], reveal: false });
    assert.equal(out.ok, true);
    assert.equal(out.fileCount, 3);
    assert.ok(existsSync(out.zipPath));
    assert.ok(capturedStagingDir && !existsSync(capturedStagingDir), "临时 staging 目录必须在 finally 中清理");

    const entries = execFileSync("unzip", ["-Z1", out.zipPath], { encoding: "utf8" })
      .trim()
      .split(/\r?\n/)
      .sort();
    assert.deepEqual(entries, ["shot-2.png", "shot-3.png", "shot.png"]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("readFileHeaderBytes 仅读取定长文件头，稀疏大媒体校验不整包 readFileSync", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "dbc-head-read-"));
  try {
    const bigVideo = join(tmp, "huge.mp4");
    const fd = openSync(bigVideo, "w");
    ftruncateSync(fd, 256 * 1024 * 1024);
    closeSync(fd);
    const rw = openSync(bigVideo, "r+");
    try {
      const header = Buffer.concat([Buffer.from([0x00, 0x00, 0x00, 0x18]), Buffer.from("ftypisom")]);
      const buf = Buffer.alloc(64);
      header.copy(buf, 0);
      writeFileSync(join(tmp, "tiny.bin"), buf);
      // 覆盖前 12 字节保持 256MB 逻辑体积
      const { writeSync } = await import("node:fs");
      writeSync(rw, header, 0, header.length, 0);
    } finally {
      closeSync(rw);
    }

    const head = readFileHeaderBytes(bigVideo, 64);
    assert.equal(head.length, 64);
    assert.equal(isValidVideoHeader(head, "video/mp4"), true);

    const pngBuf = Buffer.from(TINY_PNG_BASE64, "base64");
    const bigPng = join(tmp, "huge.png");
    const fd2 = openSync(bigPng, "w");
    ftruncateSync(fd2, 64 * 1024 * 1024);
    closeSync(fd2);
    const rw2 = openSync(bigPng, "r+");
    try {
      const { writeSync } = await import("node:fs");
      writeSync(rw2, pngBuf, 0, pngBuf.length, 0);
    } finally {
      closeSync(rw2);
    }

    const rt = createBananaCanvasRuntime({
      baseDir: tmp,
      allowedRoots: [tmp],
      downloadsDir: join(tmp, "downloads"),
      revealFn: async () => ({ ok: true }),
      execZip: async ({ zipPath }) => writeFileSync(zipPath, Buffer.from("PK\x05\x06" + "\x00".repeat(18))),
    });
    await rt.enqueueSessionWrite("sess-big", (st) => {
      st.nodes.push(
        { id: "bv", kind: "video", title: "big-v", videoPath: bigVideo },
        { id: "bi", kind: "image", title: "big-i", imagePath: bigPng },
      );
      return st;
    });
    const zipOut = await rt.exportNodesToZip({ sessionId: "sess-big", nodeIds: ["bv", "bi"], reveal: false });
    assert.equal(zipOut.ok, true);
    assert.equal(zipOut.fileCount, 2);

    const indexSrc = readFileSync(new URL("./index.js", import.meta.url), "utf8");
    assert.match(indexSrc, /readFileHeaderBytes\(normalizedPath,\s*64\)/);
    assert.match(indexSrc, /readFileHeaderBytes\(check\.path,\s*64\)/);
    assert.doesNotMatch(indexSrc, /isValidRasterImageHeader\(readFileSync\(check\.path\)/);
    rt.dispose();
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("冷启动未完成后台预热前第 0 毫秒访问历史会话外部图片不 403，未登记路径仍 403", async () => {
  const baseDir = mkdtempSync(join(tmpdir(), "dbc-lazy-base-"));
  const extDir = mkdtempSync(join(tmpdir(), "dbc-lazy-ext-"));
  try {
    const pngBuf = Buffer.from(TINY_PNG_BASE64, "base64");
    const registeredExternal = join(extDir, "hist.png");
    const unregisteredExternal = join(extDir, "nope.png");
    writeFileSync(registeredExternal, pngBuf);
    writeFileSync(unregisteredExternal, pngBuf);

    const histSessionDir = join(baseDir, "sessions", "sess-hist-001");
    mkdirSync(join(histSessionDir, "assets"), { recursive: true });
    writeFileSync(
      join(histSessionDir, "state.json"),
      JSON.stringify({
        version: 2,
        sessionId: "sess-hist-001",
        nodes: [{ id: "h1", kind: "image", imagePath: registeredExternal }],
        edges: [],
        frames: [],
      }),
      "utf8",
    );

    const rt = createBananaCanvasRuntime({ baseDir });
    try {
      // 第 0 毫秒直接请求 /file（不等待后台定时器、不预调 loadSessionState）
      const okMock = makeMockRes();
      rt.handlers.handleFile(
        makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(registeredExternal)}`),
        okMock.res,
      );
      const okOut = await okMock.done;
      assert.equal(okOut.status, 200);
      assert.deepEqual(okOut.body, pngBuf);

      const badMock = makeMockRes();
      rt.handlers.handleFile(
        makeMockReq("GET", `/plugins/banana-canvas/file?path=${encodeURIComponent(unregisteredExternal)}`),
        badMock.res,
      );
      const badOut = await badMock.done;
      assert.equal(badOut.status, 403);
    } finally {
      rt.dispose();
    }
  } finally {
    rmSync(baseDir, { recursive: true, force: true });
    rmSync(extDir, { recursive: true, force: true });
  }
});

test("后台分批异步预热清理过期孤儿临时文件，且冷启动不阻塞、dispose 可安全中止", async () => {
  const baseDir = mkdtempSync(join(tmpdir(), "dbc-bg-clean-"));
  const baseDirDisposed = mkdtempSync(join(tmpdir(), "dbc-bg-dispose-"));
  try {
    const staleTmpFiles = [];
    const staleCutoutFiles = [];
    const oldTmpTime = new Date(Date.now() - 30 * 60 * 60 * 1000);
    const oldCutoutTime = new Date(Date.now() - 2 * 60 * 60 * 1000);

    for (let i = 0; i < 6; i += 1) {
      const sDir = join(baseDir, "sessions", `sess-b-${i}`);
      const aDir = join(sDir, "assets");
      mkdirSync(aDir, { recursive: true });
      writeFileSync(join(sDir, "state.json"), JSON.stringify({ version: 2, sessionId: `sess-b-${i}`, nodes: [], edges: [], frames: [] }));
      const tmpFile = join(sDir, `state.json.tmp.${i}`);
      const cutoutFile = join(aDir, `svg-cutout-${i}.png`);
      writeFileSync(tmpFile, "stale");
      writeFileSync(cutoutFile, "stale");
      utimesSync(tmpFile, oldTmpTime, oldTmpTime);
      utimesSync(cutoutFile, oldCutoutTime, oldCutoutTime);
      staleTmpFiles.push(tmpFile);
      staleCutoutFiles.push(cutoutFile);
    }

    const rt = createBananaCanvasRuntime({ baseDir });
    // 冷启动同步阶段不应立刻扫盘删除孤儿文件
    assert.equal(existsSync(staleTmpFiles[0]), true);
    assert.equal(existsSync(staleCutoutFiles[0]), true);

    // 等待后台多批异步预热完成
    const deadline = Date.now() + 2000;
    while (Date.now() < deadline && (staleTmpFiles.some(existsSync) || staleCutoutFiles.some(existsSync))) {
      await new Promise((r) => setTimeout(r, 15));
    }
    for (const f of [...staleTmpFiles, ...staleCutoutFiles]) {
      assert.equal(existsSync(f), false, `过期孤儿文件应被后台异步清理：${f}`);
    }
    rt.dispose();

    // 验证 dispose 能安全中止后台预热清理
    const dDir = join(baseDirDisposed, "sessions", "sess-d-0");
    mkdirSync(join(dDir, "assets"), { recursive: true });
    const dTmp = join(dDir, "state.json.tmp.abort");
    writeFileSync(dTmp, "keep");
    utimesSync(dTmp, oldTmpTime, oldTmpTime);
    const rtDisposed = createBananaCanvasRuntime({ baseDir: baseDirDisposed });
    rtDisposed.dispose();
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(existsSync(dTmp), true, "dispose 后不应继续执行后台孤儿清理");
  } finally {
    rmSync(baseDir, { recursive: true, force: true });
    rmSync(baseDirDisposed, { recursive: true, force: true });
  }
});

import { crc32, deflateSync } from "node:zlib";
import { sanitizeNodeAnnotations } from "./index.js";

test("sanitizeNodeAnnotations 仅接受七种工具，过滤控制字符并约束颜色、坐标和笔宽", () => {
  const tools = ["pin", "rect", "ellipse", "arrow", "brush", "highlighter", "text"];
  const raw = tools.map((tool) => ({ tool, color: "#A0b1c2" }));
  const list = sanitizeNodeAnnotations([null, ...raw, [], {
    id: "a\x01b", tool: "eraser", color: "red", strokeWidth: 99,
    instruction: "修\x00订\n第二行\x7f", text: "文\x0b字", label: "标\x1f签",
    point: { x: -1, y: 1.5 }, start: { x: NaN, y: "0.25" }, end: { x: 2, y: -4 },
    box: { x: -1, y: 0.5, w: 2, h: NaN }, points: [{ x: NaN, y: 2 }],
  }, { tool: "constructor" }]);
  assert.deepEqual(list.map((a) => a.tool), [...tools, "pin", "pin"]);
  assert.deepEqual(list.map((a) => a.index), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(list[0].color, "#A0b1c2");
  const fallback = list[7];
  assert.equal(fallback.id, "ab");
  assert.equal(fallback.color, "#ef4444");
  assert.equal(fallback.strokeWidth, 48);
  assert.equal(fallback.instruction, "修订\n第二行");
  assert.equal(fallback.text, "文字");
  assert.equal(fallback.label, "标签");
  assert.deepEqual(fallback.point, { x: 0, y: 1 });
  assert.deepEqual(fallback.start, { x: 0, y: 0.25 });
  assert.deepEqual(fallback.end, { x: 1, y: 0 });
  assert.deepEqual(fallback.box, { x: 0, y: 0.5, w: 1, h: 0 });
  assert.deepEqual(fallback.points, [{ x: 0, y: 1 }]);
  assert.deepEqual(sanitizeNodeAnnotations({}), []);
});

test("sanitizeNodeAnnotations 最多保存 100 条批注，每条最多 600 个点", () => {
  const points = Array.from({ length: 610 }, (_, i) => ({ x: i / 610, y: 0.5 }));
  const list = sanitizeNodeAnnotations([
    { tool: "brush", points },
    ...Array.from({ length: 105 }, (_, i) => ({ id: "pin-" + i, tool: "pin" })),
  ]);
  assert.equal(list.length, 100);
  assert.equal(list.at(-1).id, "pin-98");
  assert.equal(list[0].points.length, 600);
  assert.deepEqual(list[0].points[0], points[0]);
  assert.equal(points.length, 610);
});

test("buildAnnotatedEditPrompt 按原编号描述图钉、椭圆、荧光笔和文字，排除已解决项", () => {
  const prompt = buildAnnotatedEditPrompt({ annotations: [
    { tool: "pin", instruction: "校正轴线" },
    { tool: "rect", instruction: "已改的尺寸", resolved: true },
    { tool: "ellipse", instruction: "圈内去噪" },
    { tool: "highlighter", label: "加深线条" },
    { tool: "text", text: "改为北立面" },
  ] });
  assert.deepEqual(prompt.split("\n").filter((line) => /^[①-⑤] /.test(line)), [
    "① [图钉标错位置]：校正轴线",
    "③ [椭圆圈选区域]：圈内去噪",
    "④ [荧光笔高亮区域]：加深线条",
    "⑤ [文字标注位置]：改为北立面",
  ]);
  assert.doesNotMatch(prompt, /已改的尺寸/);
});

// 生成同尺寸的灰度底图和带矩形标注的 PNG，校验保存、读取全程没有缩图或覆盖底图。
function drawingPng(marked) {
  const width = 1800, height = 1020;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  const rows = Buffer.alloc((width + 1) * height);
  if (marked) {
    for (let y = height / 4; y < height / 2; y++) {
      const left = y * (width + 1) + 1 + width / 4;
      rows.fill(255, left, left + width / 4);
    }
  }
  function chunk(type, bytes) {
    const result = Buffer.alloc(12 + bytes.length);
    result.writeUInt32BE(bytes.length);
    result.write(type, 4);
    bytes.copy(result, 8);
    result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
    return result;
  }
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

function reviewFixture(t, rejection) {
  const baseDir = mkdtempSync(join(tmpdir(), "dbc-review-"));
  const sessionId = "review";
  const rt = createBananaCanvasRuntime({ baseDir, downloadsDir: join(baseDir, "downloads") });
  const routes = new Map(), commands = new Map(), disposers = [];
  t.after(() => {
    for (const dispose of disposers.reverse()) dispose();
    rmSync(baseDir, { recursive: true, force: true });
  });
  // 通过宿主注册入口取得实际带准入校验的路由和斜杠命令。
  apply({
    connection: { requestRejection: () => rejection },
    webServer: { register({ path, handler }) { routes.set(path, handler); return () => routes.delete(path); } },
    commands: { register({ name, handler }) { commands.set(name, handler); return () => commands.delete(name); } },
    effect(start) {
      const dispose = start();
      if (typeof dispose === "function") disposers.push(dispose);
    },
  }, { runtime: rt });
  function request(method, url, body) {
    const handler = routes.get(url.split("?")[0]);
    assert.ok(handler, "未注册路由 " + url);
    const { res, done } = makeMockRes();
    handler(makeMockReq(method, url, body), res);
    return done;
  }
  return {
    rt, sessionId, request, commands,
    assetsDir: join(baseDir, "sessions", sessionId, "assets"),
    seed: (nodes) => rt.enqueueSessionWrite(sessionId, (state) => ({ ...state, nodes })),
    save: (body) => request("POST", "/plugins/banana-canvas/annotations-save", { sessionId, nodeId: "sheet", ...body }),
  };
}

test("POST annotations-save 持久化批注和高清 PNG，/file 可读，清空后不再引用预览图", async (t) => {
  const { rt, sessionId, assetsDir, seed, request, save } = reviewFixture(t);
  const original = drawingPng(false), preview = drawingPng(true);
  const image = rt.saveDataUrlToAssets(sessionId, "data:image/png;base64," + original.toString("base64"));
  const initial = await seed([{ id: "sheet", kind: "image", imagePath: image.path, width: image.width, height: image.height }]);
  const box = { x: 0.25, y: 0.25, w: 0.25, h: 0.25 };
  const saved = await save({
    expectedRevision: initial.stateRevision,
    annotations: [{ id: "r", tool: "rect", box, instruction: "修正标高\x00" }],
    annotatedPreviewDataUrl: "data:image/png;base64," + preview.toString("base64"),
  });
  assert.equal(saved.status, 200);
  const data = saved.json();
  assert.equal(data.ok, true);
  assert.equal(data.stateRevision, initial.stateRevision + 1);
  const [node] = rt.loadSessionState(sessionId).nodes;
  assert.deepEqual(node, data.node);
  assert.equal(node.annotations.length, 1);
  assert.equal(node.annotations[0].instruction, "修正标高");
  assert.deepEqual(node.annotations[0].box, box);
  assert.equal(node.annotatedPreviewPath, data.annotatedPreviewPath);
  assert.ok(node.annotatedPreviewPath.startsWith(assetsDir + "/"));
  assert.match(node.annotatedPreviewPath, /\.png$/);
  assert.deepEqual(readImageDimensionsFromFile(node.annotatedPreviewPath), { width: 1800, height: 1020 });
  assert.deepEqual(readFileSync(node.annotatedPreviewPath), preview);
  assert.deepEqual(readFileSync(image.path), original);
  assert.match(data.annotatedPreviewUrl, /^\/plugins\/banana-canvas\/file\?path=/);
  const file = await request("GET", data.annotatedPreviewUrl);
  assert.equal(file.status, 200);
  assert.equal(file.headers["Content-Type"], "image/png");
  assert.deepEqual(file.body, preview);

  const cleared = await save({ expectedRevision: data.stateRevision, annotations: [] });
  assert.equal(cleared.status, 200);
  const [empty] = rt.loadSessionState(sessionId).nodes;
  assert.deepEqual(empty.annotations, []);
  assert.equal(empty.annotatedPreviewPath, "");
  assert.equal(empty.annotatedPreviewUrl, "");
  assert.equal(empty.imagePath, image.path);
});

for (const [status, reason] of [[409, "版本冲突"], [404, "未知节点"], [401, "未经认证"]]) {
  test("POST annotations-save " + reason + "返回 " + status + "，保留原状态且不残留预览文件", async (t) => {
    const { rt, sessionId, assetsDir, seed, save } = reviewFixture(t, status === 401 ? 401 : undefined);
    const image = rt.saveDataUrlToAssets(sessionId, TINY_PNG_DATA_URL);
    const initial = await seed([{ id: "sheet", kind: "image", imagePath: image.path, annotations: [] }]);
    const files = readdirSync(assetsDir);
    const response = await save({
      nodeId: status === 404 ? "missing" : "sheet",
      expectedRevision: initial.stateRevision - (status === 409 ? 1 : 0),
      annotations: [{ tool: "pin", point: { x: 0.3, y: 0.4 } }],
      annotatedPreviewDataUrl: TINY_PNG_DATA_URL,
    });
    assert.equal(response.status, status);
    if (status === 409) assert.equal(response.json().code, "CANVAS_REVISION_CONFLICT");
    if (status === 401) assert.equal(response.text(), "unauthorized");
    assert.deepEqual(readdirSync(assetsDir), files);
    assert.deepEqual(rt.loadSessionState(sessionId), initial);
  });
}

test("buildCanvasSummary 区分便签、文字和媒体，精简清单省略笔迹且统计全部批注", async (t) => {
  const { rt, sessionId, seed } = reviewFixture(t);
  const annotations = Array.from({ length: 52 }, (_, i) => ({
    id: "a" + i, tool: "brush", instruction: "线条 " + i, resolved: i !== 0 && i !== 51,
    points: [{ x: 0.2, y: 0.3 }, { x: 0.7, y: 0.8 }],
  }));
  await seed([
    { id: "note", kind: "note", text: "检查尺寸", bgColor: "#fef3bc", locked: true },
    { id: "title", kind: "text", text: "南立面" },
    { id: "sheet", kind: "image", annotations, annotatedPreviewPath: "/plan/review.png" },
    { id: "clip", kind: "video" },
  ]);
  const summary = rt.buildCanvasSummary(sessionId);
  assert.equal(summary.nodeCount, 4);
  assert.equal(summary.noteCount, 2);
  assert.equal(summary.imageCount, 1);
  assert.equal(summary.videoCount, 1);
  assert.equal(summary.totalAnnotationCount, 52);
  assert.equal(summary.unresolvedAnnotationCount, 2);
  const [note, title, sheet] = summary.nodes;
  assert.deepEqual([note.kind, note.text, note.bgColor, note.locked, note.path], ["note", "检查尺寸", "#fef3bc", true, ""]);
  assert.deepEqual([title.kind, title.text, title.path], ["text", "南立面", ""]);
  assert.equal(sheet.annotatedPreviewPath, "/plan/review.png");
  assert.equal(sheet.annotationCount, 52);
  assert.equal(sheet.unresolvedAnnotationCount, 2);
  assert.equal(sheet.annotations.length, 50);
  assert.equal(sheet.annotations[0].instruction, "线条 0");
  assert.equal(sheet.annotations[1].resolved, true);
  assert.ok(sheet.annotations.every((a) => !Object.hasOwn(a, "points")));
  assert.deepEqual(rt.loadSessionState(sessionId).nodes[2].annotations, annotations);
});

test("/canvas list 正确标注便签和文字，仅给有待改项的图片显示待改数", async (t) => {
  const { seed, sessionId, commands } = reviewFixture(t);
  await seed([
    { id: "n", kind: "note", title: "修改要求" },
    { id: "t", kind: "text", title: "图纸名" },
    { id: "i", kind: "image", title: "立面图", imagePath: "/plan/front.png",
      annotations: [{ tool: "pin" }, { tool: "arrow", resolved: true }, { tool: "rect" }] },
  ]);
  const reply = await commands.get("canvas")({ rawInput: "list", session: { id: sessionId } });
  assert.match(reply, /共 3 个节点/);
  assert.match(reply, /便签.*修改要求/);
  assert.match(reply, /文字.*图纸名/);
  assert.match(reply, /图片.*立面图.*2条待改.*front\.png/);
  assert.doesNotMatch(reply, /无路径|0条待改/);
});

test("arrangeCanvasNodes 跳过锁定节点，便签和文字按自身高度排布且锁定节点不占格", async (t) => {
  const { rt, seed, sessionId } = reviewFixture(t);
  const locked = { id: "sheet", kind: "image", locked: true, x: -210, y: 413, createdAt: 1 };
  await seed([
    locked,
    { id: "n", kind: "note", x: 0, y: 0, cardHeight: 165, width: 900, height: 900, createdAt: 2 },
    { id: "t", kind: "text", x: 1, y: 1, cardHeight: 70, createdAt: 3 },
  ]);
  const result = await rt.arrangeCanvasNodes(sessionId, { cols: 1, startX: 30, startY: 20, gapY: 10 });
  assert.equal(result.arrangedCount, 2);
  const [sheet, note, title] = rt.loadSessionState(sessionId).nodes;
  assert.deepEqual(sheet, locked);
  assert.deepEqual([note.x, note.y], [30, 20]);
  assert.deepEqual([title.x, title.y], [30, 195]);
});

test("exportNodesToZip 忽略便签和文字的残留媒体路径，纯便签选择返回 400", async (t) => {
  const { rt, seed, sessionId } = reviewFixture(t);
  const image = rt.saveDataUrlToAssets(sessionId, TINY_PNG_DATA_URL, "sheet");
  const other = rt.saveDataUrlToAssets(sessionId, TINY_PNG_DATA_URL, "unused");
  await seed([
    { id: "note", kind: "note", text: "修改", imagePath: other.path },
    { id: "text", kind: "text", text: "标题", imagePath: other.path },
    { id: "image", kind: "image", imagePath: image.path },
  ]);
  const result = await rt.exportNodesToZip({ sessionId, reveal: false });
  assert.equal(result.ok, true);
  assert.equal(result.fileCount, 1);
  const entries = execFileSync("unzip", ["-Z1", result.zipPath], { encoding: "utf8" }).trim();
  assert.equal(entries, image.path.split("/").at(-1));
  for (const nodeIds of [["note"], ["note", "text"]]) {
    const skipped = await rt.exportNodesToZip({ sessionId, nodeIds, reveal: false });
    assert.equal(skipped.ok, false);
    assert.equal(skipped.status, 400);
  }
});

const reviewClientSource = readFileSync(new URL("./client.js", import.meta.url), "utf8");

function loadReviewClient(globals = {}) {
  let definition;
  const window = {
    devicePixelRatio: 2, location: { origin: "http://127.0.0.1" },
    __ModuleLoader__: { load(module) { definition = module; } },
    ...globals.window,
  };
  vm.runInNewContext(reviewClientSource, { ...globals, window }, { filename: "client.js" });
  return definition.factory((id) => id === "react" ? window.React : {});
}

const reviewClient = loadReviewClient();

test("client.js 画布容器不做整体缩放或 transform 预合成，图片按内容比例显示", () => {
  const css = reviewClientSource.match(/\.dbc-world\s*\{([^}]*)\}/)?.[1];
  const props = reviewClientSource.match(/className:\s*"dbc-world"([\s\S]*?)\n\s*\},/)?.[1];
  assert.ok(css && props !== undefined, "缺少画布容器或其样式");
  assert.doesNotMatch(css + props, /will-?change\s*:\s*[^;}\n]*transform|\bscale(?:3d|x|y)?\s*\(/i);
  assert.match(reviewClientSource, /\.dbc-node-img\s*\{[^}]*object-fit:\s*contain/);
});

test("computeInitialCardWidth 和 computeOneToOneZoom 按原图 CSS 像素计算，Retina 不折半", () => {
  const { computeInitialCardWidth, computeOneToOneZoom, nodeRect } = reviewClient;
  assert.equal(computeInitialCardWidth(1800, 1020), 560);
  assert.equal(computeInitialCardWidth(1024, 768), 440);
  assert.equal(computeInitialCardWidth(800, 600), 340);
  const node = { width: 1800, height: 1020, cardWidth: 320 };
  assert.equal(computeOneToOneZoom(node), 5.625);
  assert.equal(computeOneToOneZoom(node, 2), 5.625);
  const large = { ...node, cardWidth: 560 };
  const zoom = computeOneToOneZoom(large, 3);
  assert.equal(zoom, 1800 / 560);
  assert.equal(nodeRect({ x: 0, y: 0, zoom }, large).width, 1800);
  assert.equal(computeOneToOneZoom({ width: 16, cardWidth: 340 }), 0.25);
  assert.equal(computeOneToOneZoom({ width: 8000, cardWidth: 560 }), 10);
  assert.equal(computeOneToOneZoom({}), 1);
});

test("zoomAt 在 10% 至 1000% 内缩放，截断到上下限时鼠标下的画布点也不漂移", () => {
  const view = { x: -37.5, y: 142, zoom: 1.75 };
  const x = 347, y = 91;
  const wx = (x - view.x) / view.zoom, wy = (y - view.y) / view.zoom;
  for (const [requested, zoom] of [[0.001, 0.1], [0.18, 0.18], [5.625, 5.625], [40, 10]]) {
    const next = reviewClient.zoomAt(view, x, y, requested);
    assert.equal(next.zoom, zoom);
    assert.ok(Math.abs(next.x + wx * zoom - x) < 1e-9);
    assert.ok(Math.abs(next.y + wy * zoom - y) < 1e-9);
  }
});

test("getCardHeight 保留宽图、长图比例及便签和文字的自定高度", () => {
  const { getCardHeight, imageContentRect } = reviewClient;
  assert.equal(getCardHeight({ width: 4000, height: 600, cardWidth: 400 }), 60);
  assert.equal(getCardHeight({ width: 600, height: 4000, cardWidth: 300 }), 2000);
  for (const kind of ["note", "text"]) {
    assert.equal(getCardHeight({ kind, cardHeight: 127, width: 900, height: 600 }), 127);
  }
  const panorama = { width: 8000, height: 400, cardWidth: 400 };
  const box = imageContentRect(panorama, panorama.cardWidth, getCardHeight(panorama));
  assert.deepEqual(structuredClone(box), { left: 0, top: 14, width: 400, height: 20 });
});

test("marqueeIds 选中部分相交或包围选框的节点，排除贴边和锁定节点，保留已有选择", () => {
  const view = { x: 10, y: -10, zoom: 2 };
  const rect = { left: 110, top: 90, width: 100, height: 100 };
  const node = (id, x, y, size = 50) => ({ id, x, y, kind: "note", cardWidth: size, cardHeight: size });
  const nodes = [
    node("corner", 1, 1), node("partial", 99, 99), node("inside", 60, 60, 20), node("around", 40, 40, 80),
    node("left", 0, 50), node("right", 100, 50), node("top", 50, 0), node("bottom", 50, 100),
    { ...node("locked", 50, 50), locked: true },
  ];
  const ids = reviewClient.marqueeIds(nodes, view, rect, ["previous", "inside"]);
  assert.deepEqual([...ids], ["previous", "inside", "corner", "partial", "around"]);
});

test("translateNodes 从拖拽起点联合平移，锁定和未选节点保持原位", () => {
  const nodes = [
    { id: "a", x: 30, y: 40 }, { id: "b", x: 80, y: 90 },
    { id: "fixed", x: 0, y: 0, locked: true }, { id: "other", x: 9, y: 8 },
  ];
  const origins = new Map(nodes.slice(0, 3).map((node) => [node.id, node]));
  const first = reviewClient.translateNodes(nodes, origins, 5, -3);
  const moved = reviewClient.translateNodes(first, origins, 10.3, -20.2);
  assert.deepEqual([moved[0].x, moved[0].y, moved[1].x, moved[1].y], [40, 20, 90, 70]);
  assert.equal(moved[2], nodes[2]);
  assert.equal(moved[3], nodes[3]);
  assert.equal(nodes[0].x, 30);
});

test("recordHistory 和 stepHistory 合并连续编辑、撤销重做，并在新编辑后清空重做栈", () => {
  const { recordHistory, stepHistory } = reviewClient;
  const history = { past: [], future: [] };
  const start = { text: "" }, typing = { text: "校" }, typed = { text: "校对" }, moved = { ...typed, x: 10 };
  assert.equal(stepHistory(history, start), null);
  recordHistory(history, start, "text-a");
  recordHistory(history, typing, "text-a");
  recordHistory(history, typed, "move-a");
  assert.equal(stepHistory(history, moved), typed);
  assert.equal(stepHistory(history, typed), start);
  assert.equal(stepHistory(history, start, true), typed);
  assert.equal(stepHistory(history, typed, true), moved);
  assert.equal(stepHistory(history, moved), typed);
  recordHistory(history, typed, "move-a");
  assert.equal(stepHistory(history, { ...typed, x: 99 }, true), null);
  assert.equal(stepHistory(history, { ...typed, x: 99 }), typed);
});

test("normalizeAnnotationsForStorage 保留归一化坐标、迁移旧像素坐标并消除重复 ID", () => {
  const original = { id: "same", tool: "pin", point: { x: 0.25, y: 0.75 }, resolved: true };
  const raw = [
    original,
    { id: "same", tool: "arrow", start: { x: 1, y: 1 }, end: { x: 900, y: 255 } },
    { id: "same-1", tool: "ellipse", box: { x: 450, y: 510, w: 900, h: 255 } },
    { id: "same", tool: "text", text: "标注", point: { x: 1800, y: 1020 } },
  ];
  const list = structuredClone(reviewClient.normalizeAnnotationsForStorage(raw, 1800, 1020));
  assert.equal(list.length, 4);
  assert.equal(new Set(list.map((item) => item.id)).size, 4);
  assert.deepEqual(list.map((item) => item.index), [1, 2, 3, 4]);
  assert.deepEqual(list[0].point, original.point);
  assert.equal(list[0].resolved, true);
  assert.deepEqual(list[1].start, { x: 1 / 1800, y: 1 / 1020 });
  assert.deepEqual(list[1].end, { x: 0.5, y: 0.25 });
  assert.deepEqual(list[2].box, { x: 0.25, y: 0.5, w: 0.5, h: 0.25 });
  assert.deepEqual(list[3].point, { x: 1, y: 1 });
  assert.deepEqual(structuredClone(reviewClient.normalizeAnnotationsForStorage(list, 1800, 1020)), list);
});

test("normalizeAnnotationsForStorage 将长笔迹抽稀至 600 点，保留首尾和中段", () => {
  const points = Array.from({ length: 1201 }, (_, i) => ({ x: i, y: 600 - i / 2 }));
  const [line] = reviewClient.normalizeAnnotationsForStorage([{ tool: "brush", points }], 1200, 600);
  assert.equal(line.points.length, 600);
  assert.deepEqual(structuredClone(line.points[0]), { x: 0, y: 1 });
  assert.ok(Math.abs(line.points[300].x - 0.5) < 0.005);
  assert.deepEqual(structuredClone(line.points.at(-1)), { x: 1, y: 0 });
  assert.equal(points.length, 1201);
});

test("moveAnnotation 将整条笔迹和选框限制在图内，保持形状与原对象不变", () => {
  const { moveAnnotation } = reviewClient;
  const box = { x: 0.25, y: 0.25, w: 0.5, h: 0.25 };
  const rect = moveAnnotation({ tool: "rect", box }, 2, -1);
  assert.deepEqual(structuredClone(rect.box), { x: 0.5, y: 0, w: 0.5, h: 0.25 });
  assert.equal(box.x, 0.25);
  const points = [{ x: 0.125, y: 0.25 }, { x: 0.625, y: 0.75 }];
  const line = moveAnnotation({ tool: "brush", points }, -1, 2);
  assert.deepEqual(structuredClone(line.points), [{ x: 0, y: 0.5 }, { x: 0.5, y: 1 }]);
  assert.deepEqual(points[0], { x: 0.125, y: 0.25 });
});

test("hitAnnotation 区分矩形与椭圆，命中图钉、箭头、折线笔迹、荧光笔及文字底板", () => {
  const box = { x: 0.2, y: 0.2, w: 0.6, h: 0.6 };
  const points = [{ x: 0.1, y: 0.3 }, { x: 0.5, y: 0.3 }, { x: 0.5, y: 0.9 }];
  const ctx = { measureText: () => ({ width: 120 }) };
  const hit = (items, x, y) => reviewClient.hitAnnotation(items, { x, y }, 1200, 720, 3, ctx);
  const cases = [
    [{ tool: "pin", point: { x: 0.5, y: 0.5 } }, [0.51, 0.5], [0.55, 0.5]],
    [{ tool: "rect", box }, [0.78, 0.78], [0.9, 0.5]],
    [{ tool: "ellipse", box }, [0.5, 0.79], [0.78, 0.78]],
    [{ tool: "arrow", start: { x: 0.1, y: 0.1 }, end: { x: 0.7, y: 0.7 } }, [0.4, 0.4], [0.9, 0.9]],
    [{ tool: "brush", points }, [0.5, 0.65], [0.3, 0.6]],
    [{ tool: "highlighter", points }, [0.51, 0.65], [0.55, 0.65]],
    [{ tool: "text", point: { x: 0.4, y: 0.4 }, strokeWidth: 4, text: "尺寸" }, [0.48, 0.4], [0.6, 0.4]],
  ];
  for (const [item, inside, outside] of cases) {
    assert.equal(hit([item], ...inside), item, item.tool + " 应命中");
    assert.equal(hit([item], ...outside), null, item.tool + " 不应命中");
  }
  const [rect, ellipse] = [cases[1][0], cases[2][0]];
  assert.equal(hit([rect, ellipse], 0.5, 0.5), ellipse);
});

test("buildReviewChatMessage 列出原图与审稿图路径，按原编号和方位输出待改项", () => {
  const text = reviewClient.buildReviewChatMessage({
    imagePath: "/图纸/原图.png", annotatedPreviewPath: "/图纸/审稿图.png", width: 1800, height: 1020,
    annotations: [
      { tool: "pin", point: { x: 0.1, y: 0.2 }, instruction: "核对轴号" },
      { tool: "ellipse", box: { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }, instruction: "减淡阴影" },
      { tool: "arrow", start: { x: 0, y: 0 }, end: { x: 0.9, y: 0.8 }, label: "标出尺寸" },
      { tool: "pin", point: { x: 0.5, y: 0.1 }, resolved: true, instruction: "已修的标高" },
      { tool: "text", point: { x: 0.9, y: 0.1 }, text: "补图名" },
    ],
  });
  assert.match(text, /原图：.*\/图纸\/原图\.png/);
  assert.match(text, /带批注审稿图：.*\/图纸\/审稿图\.png/);
  assert.deepEqual(text.split("### 待改清单\n")[1].split("\n"), [
    "- ① 【左上 · 图钉】核对轴号",
    "- ② 【中央 · 椭圆】减淡阴影",
    "- ③ 【右下 · 箭头】标出尺寸",
    "- ⑤ 【右上 · 文字】补图名",
  ]);
  assert.doesNotMatch(text, /④|已修的标高/);
});

// 浅渲染组件，保留各次渲染的状态和 ref。只在挂载时执行副作用，所有请求均在内存中响应。
async function reviewPanel(nodes, { width = 1100, height = 750, ...browser } = {}) {
  const stage = {
    clientWidth: width, clientHeight: height,
    getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; },
    addEventListener(name, fn) { this[name] = fn; },
  };
  const elements = [];
  let root, slots, cursor, effects;
  const React = {
    Fragment: Symbol("Fragment"),
    createElement(type, props, ...children) {
      if (/^dbc-(review-)?stage\b/.test(props?.className)) props.ref.current = stage;
      const el = { type, props: props || {}, children };
      elements.push(el);
      return el;
    },
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial;
      return [slots[i], (value) => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }];
    },
    useRef: (current) => React.useState({ current })[0],
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useEffect: (fn) => effects?.push(fn),
    useLayoutEffect: (fn) => effects?.push(fn),
  };
  const client = loadReviewClient({
    window: { React, addEventListener() {} },
    document: { getElementById: () => ({}), createElement: browser.createElement },
    AbortController, ResizeObserver: class { observe() {} },
    setTimeout() {}, clearTimeout() {},
    fetch: async () => ({ ok: true, json: async () => ({
      ok: true, state: { sessionId: "review", viewport: { x: 48, y: 48, zoom: 1 }, nodes },
    }) }),
    ...browser,
  });
  function render(component) {
    if (component) {
      root = component;
      slots = [];
      effects = [];
    }
    cursor = 0;
    elements.length = 0;
    root.type(root.props);
    effects?.forEach((setup) => setup());
    effects = null;
  }
  function find(name) {
    return elements.find((el) => el.props.className?.split(" ").includes(name) || el.children[0] === name);
  }
  function click(label) {
    const button = find(label);
    assert.ok(button && !button.props.disabled, "按钮不可用 " + label);
    button.props.onClick();
    render();
  }
  function menu(id) {
    const node = elements.find((el) => el.props.key === id && el.props.onContextMenu);
    node.props.onContextMenu({ clientX: 220, clientY: 150, preventDefault() {}, stopPropagation() {} });
    render();
  }
  render({ type: client.createBananaCanvasComponent(), props: { sessionId: "review" } });
  await new Promise(setImmediate);
  render();
  return { elements, stage, render, find, click, menu };
}

test("Retina 下主画布与审图台 1:1 显示原图，适应返回 59%，滚轮限制在 10% 至 800%", async () => {
  const sheet = { id: "sheet", imagePath: "/plan.png", width: 1800, height: 1020, cardWidth: 560, x: 0, y: 0 };
  const { elements, stage, render, find, click, menu } = await reviewPanel([sheet]);
  click("1:1 原图");
  assert.equal(find("dbc-node").props.style.width, 1800);
  menu("sheet");
  click("📌 批注审图");
  render(elements.find((el) => el.type?.name === "AnnotationReviewStudio"));
  elements.find((el) => el.type === "img").props.onLoad({ currentTarget: { naturalWidth: 1800, naturalHeight: 1020 } });
  render();
  function checkView(percent, width, height) {
    assert.ok(find(percent), "审图台应显示 " + percent);
    const style = find("dbc-review-image").props.style;
    assert.deepEqual([style.width, style.height], [width, height]);
    assert.equal(style.left, Math.round((stage.clientWidth - width) / 2));
    assert.equal(style.top, Math.round((stage.clientHeight - height) / 2));
  }
  checkView("59%", 1064, 603);
  click("1:1");
  checkView("100%", 1800, 1020);
  for (const [deltaY, label, w, h] of [[10000, "10%", 180, 102], [-10000, "800%", 14400, 8160]]) {
    stage.wheel({ clientX: 550, clientY: 375, deltaY, preventDefault() {} });
    render();
    checkView(label, w, h);
  }
  click("适应");
  checkView("59%", 1064, 603);
});

test("图片右键和更多菜单复制原尺寸 PNG、复用提示词，失败有提示，便签不展示图片操作", async () => {
  const drawn = [], marks = [], writes = [];
  const ctx = {
    drawImage(img, x, y, w, h) { drawn.push([img.path, w, h]); },
    fillText(text, x, y) { marks.push([text, x, y]); },
    save() {}, restore() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
  };
  const clipboard = { async write([item]) { writes.push(await item.data["image/png"]); } };
  const annotations = [{ tool: "pin", point: { x: 0.5, y: 0.25 } }];
  const { click, menu, find, render } = await reviewPanel([
    { id: "plain", imagePath: "/plain.jpg" },
    { id: "marked", imagePath: "/original.png", annotatedPreviewPath: "/review.png", annotations, prompt: "立面图" },
    { id: "fallback", imagePath: "/original.png", annotatedPreviewPath: "/missing.png", annotations },
    { id: "note", kind: "note", prompt: "无图片" },
  ], {
    Image: class {
      set src(url) {
        this.path = new URL(url).searchParams.get("path");
        this.naturalWidth = 1800;
        this.naturalHeight = 1020;
        queueMicrotask(() => this.path === "/missing.png" ? this.onerror() : this.onload());
      }
    },
    createElement: () => ({
      getContext: () => ctx,
      toBlob(done, type) { done(new Blob(["test"], { type })); },
    }),
    navigator: { clipboard },
    ClipboardItem: class { constructor(data) { this.data = data; } },
  });
  async function copy() {
    click("📋 复制图");
    await new Promise(setImmediate);
    render();
  }
  menu("plain");
  assert.equal(find("✨ 复用提示词"), undefined);
  await copy();
  assert.equal(writes[0].type, "image/png");
  assert.deepEqual(drawn[0], ["/plain.jpg", 1800, 1020]);
  menu("marked");
  await copy();
  assert.deepEqual(drawn[1], ["/review.png", 1800, 1020]);
  assert.deepEqual(marks, [], "已合成的审稿图不能重复描画批注");
  click("⋯ 更多");
  assert.ok(find("📋 复制图"));
  click("✨ 复用提示词");
  assert.equal(find("dbc-textarea").props.value, "立面图");
  menu("fallback");
  await copy();
  assert.deepEqual(drawn[2], ["/original.png", 1800, 1020]);
  assert.deepEqual(marks, [["1", 900, 255]]);
  assert.equal(writes.length, 3);
  clipboard.write = async () => { throw new Error("denied"); };
  menu("plain");
  await copy();
  assert.match(find("dbc-toast").children[0], /未能复制.*剪贴板权限/);
  menu("note");
  assert.equal(find("📋 复制图"), undefined);
  assert.equal(find("✨ 复用提示词"), undefined);
});

test("renderMinimap 在舞台尚未测量且边界退化为单点时仍能绘制有效矩形", async () => {
  // 视口原点为 (-48, -48)，极小的非零宽高与该坐标相加后仍等于原点。
  const point = { id: "point", kind: "note", x: -48, y: -48, cardWidth: Number.EPSILON, cardHeight: Number.EPSILON };
  const { find, click } = await reviewPanel([point], { width: 0, height: 0 });
  click("🗺️");
  const rects = find("dbc-minimap").children.flat();
  assert.equal(rects.length, 2);
  for (const { props } of rects) {
    assert.deepEqual([props.x, props.y, props.width, props.height], [82, 55, 1, 1]);
  }
});
