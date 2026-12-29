// DSH Go native plugin integration (protocol v1) for dsh-banana-canvas.
// Mounts only when dsh-go-bridge exposes `ctx.dshGo`; desktop-only hosts ignore it.

const MAX_STRIP_LEN = 24;
const MAX_TOAST_LEN = 40;
const MAX_TITLE_LEN = 16;
const MAX_SESSION_ID_LEN = 256;
const MAX_PROMPT_LEN = 16 * 1024;
const ASYNC_ACTION_TIMEOUT_MS = 2_600;
const DEFAULT_DEDUPE_TTL_MS = 15_000;

function isEnLocale(locale) {
  return typeof locale === "string" && locale.toLowerCase().startsWith("en");
}

function t(locale, zh, en) {
  return isEnLocale(locale) ? en : zh;
}

function cleanControlChars(raw) {
  return String(raw ?? "").replace(/[\u0000-\u001F\u007F]+/g, " ");
}

function truncateText(raw, maxLen) {
  const clean = cleanControlChars(raw).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const chars = [...clean];
  return chars.length > maxLen ? `${chars.slice(0, Math.max(1, maxLen - 1)).join("")}…` : clean;
}

function clampToast(raw) {
  return truncateText(raw, MAX_TOAST_LEN);
}

function finiteNonNeg(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

function normalizeScope(rawScope) {
  if (!rawScope || typeof rawScope !== "object" || Array.isArray(rawScope)) {
    return {};
  }
  const out = {};
  for (const key of ["sessionId", "turnId", "messageId", "callId"]) {
    const val = rawScope[key];
    if (typeof val === "string") {
      const cleaned = cleanControlChars(val).trim();
      if (cleaned) out[key] = [...cleaned].slice(0, MAX_SESSION_ID_LEN).join("");
    }
  }
  if (typeof rawScope.draft === "string") {
    out.draftTooLong = rawScope.draft.length > MAX_PROMPT_LEN;
    out.draft = rawScope.draft.slice(0, 16 * 1024);
  }
  if (typeof rawScope.message === "string") {
    out.messageTooLong = rawScope.message.length > MAX_PROMPT_LEN;
    out.message = rawScope.message.slice(0, 16 * 1024);
  }
  return out;
}

function normalizeCaps(rawCaps) {
  if (!rawCaps || typeof rawCaps !== "object" || Array.isArray(rawCaps)) {
    return { locale: "zh-CN", protocol: 1 };
  }
  return {
    locale: typeof rawCaps.locale === "string" && rawCaps.locale.trim() ? rawCaps.locale.trim() : "zh-CN",
    protocol: typeof rawCaps.protocol === "number" ? rawCaps.protocol : 1,
  };
}

function normalizeEvent(rawEvent) {
  if (!rawEvent || typeof rawEvent !== "object" || Array.isArray(rawEvent)) {
    return { locale: "zh-CN", action: "", value: undefined, requestId: "" };
  }
  const rawReqId = rawEvent.requestId ?? rawEvent.idempotencyKey ?? rawEvent.tapId ?? "";
  const requestId =
    typeof rawReqId === "string" || typeof rawReqId === "number"
      ? cleanControlChars(rawReqId).trim().slice(0, 128)
      : "";
  return {
    locale: typeof rawEvent.locale === "string" && rawEvent.locale.trim() ? rawEvent.locale.trim() : "zh-CN",
    action: typeof rawEvent.action === "string" ? cleanControlChars(rawEvent.action).trim().slice(0, 64) : "",
    value: rawEvent.value,
    requestId,
  };
}

function extractPromptText(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return "";
  return String(raw).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

function buildStripData(summary, locale) {
  if (!summary || typeof summary !== "object") return { text: null };
  const active = finiteNonNeg(summary.activeJobCount, 0);
  const images = finiteNonNeg(summary.imageCount, 0);
  const videos = finiteNonNeg(summary.videoCount, 0);
  const notes = finiteNonNeg(summary.noteCount, 0);
  const total = finiteNonNeg(summary.nodeCount, images + videos + notes);

  if (active > 0) {
    const msg = isEnLocale(locale) ? `Canvas · ${active} generating` : `画布生成中 · ${active} 个任务`;
    return { text: truncateText(msg, MAX_STRIP_LEN), icon: "sparkle", tone: "info" };
  }
  if (total > 0) {
    if (notes > 0) {
      const msg = t(locale, `画布 ${total} 个节点 · ${notes} 条便签或文字`, `Canvas · ${total} items, ${notes} notes`);
      return { text: truncateText(msg, MAX_STRIP_LEN), icon: "palette", tone: "good" };
    }
    const msg =
      videos > 0
        ? isEnLocale(locale)
          ? `Canvas · ${images} img ${videos} vid`
          : `画布 ${images} 图 · ${videos} 视频`
        : isEnLocale(locale)
          ? `Canvas · ${images} images`
          : `画布已有 ${images} 张作品`;
    return { text: truncateText(msg, MAX_STRIP_LEN), icon: "palette", tone: "good" };
  }
  return { text: null };
}

function buildCanvasPanelData(summary, locale) {
  const safe = summary && typeof summary === "object" ? summary : {};
  const imageCount = finiteNonNeg(safe.imageCount, 0);
  const videoCount = finiteNonNeg(safe.videoCount, 0);
  const noteCount = finiteNonNeg(safe.noteCount, 0);
  const active = finiteNonNeg(safe.activeJobCount, 0);
  const frameCount = finiteNonNeg(safe.frameCount, 0);

  const nodes = Array.isArray(safe.nodes) ? safe.nodes.filter((n) => n && typeof n === "object") : [];
  const items = nodes
    .slice(-12)
    .reverse()
    .map((n) => {
      const isText = n.kind === "note" || n.kind === "text";
      const style = n.kind === "note" ? { trailing: t(locale, "便签", "Note"), icon: "pin", tone: "info" }
        : n.kind === "text" ? { trailing: t(locale, "文字", "Text"), icon: "document", tone: "muted" }
        : n.kind === "video" ? { trailing: t(locale, "视频", "Video"), icon: "play", tone: "info" }
        : { trailing: t(locale, "图片", "Image"), icon: "image", tone: "good" };
      const w = finiteNonNeg(n.width, 0);
      const h = finiteNonNeg(n.height, 0);
      const dims = w > 0 && h > 0 ? `${w}×${h}` : "";
      const subParts = isText ? [n.text] : [n.model || n.provider, dims, n.isCutout && t(locale, "已抠图", "Cutout")];
      const pending = finiteNonNeg(n.unresolvedAnnotationCount);
      if (pending > 0) subParts.unshift(t(locale, `${pending}条待改`, `${pending} pending`));
      return {
        title: truncateText(n.title || (isText && style.trailing) || n.id || t(locale, "画布作品", "Canvas Item"), 56),
        subtitle: truncateText(subParts.filter(Boolean).join(" · ") || t(locale, "画布节点", "Canvas node"), 64),
        ...style,
      };
    });

  const calloutText =
    active > 0
      ? t(
          locale,
          `当前有 ${active} 个画布生图/生视频任务正在后台运行，点击「刷新画布」可立即查看最新作品。`,
          `${active} generation job(s) running in the background. Tap Refresh to update.`,
        )
      : nodes.length > 0
        ? t(
            locale,
            `当前会话已收录 ${imageCount} 张图片、${videoCount} 段视频、${noteCount ? `${noteCount} 条便签或文字、` : ""}${frameCount} 个画板分组。`,
            `${imageCount} image(s), ${videoCount} video(s), ${noteCount ? `${noteCount} note(s) or text item(s), ` : ""}and ${frameCount} board(s) in this session.`,
          )
        : t(
            locale,
            "当前会话画布为空。点输入框「生图入画布」或长按助手提示词即可快速出图。",
            "Canvas is empty for this session. Use Gen Image or long-press a prompt message to start.",
          );

  return {
    imageCount: String(imageCount),
    videoCount: String(videoCount),
    activeJobCount: String(active),
    calloutText: truncateText(calloutText, 220),
    calloutTone: active > 0 ? "info" : nodes.length > 0 ? "good" : "info",
    items,
  };
}

function buildCanvasPanelView(locale) {
  return {
    type: "stack",
    title: truncateText(t(locale, "画布审稿", "Canvas Review"), MAX_TITLE_LEN),
    children: [
      {
        type: "row",
        children: [
          {
            type: "metric",
            label: t(locale, "图片", "Images"),
            value: { $: "data.imageCount" },
            tone: "good",
          },
          {
            type: "metric",
            label: t(locale, "视频", "Videos"),
            value: { $: "data.videoCount" },
            tone: "info",
          },
          {
            type: "metric",
            label: t(locale, "运行中", "Active"),
            value: { $: "data.activeJobCount" },
            tone: "info",
          },
        ],
      },
      {
        type: "callout",
        text: { $: "data.calloutText" },
        tone: { $: "data.calloutTone" },
      },
      {
        type: "actions",
        items: [
          { label: t(locale, "刷新画布", "Refresh"), icon: "refresh", style: "primary", action: "refresh" },
          { label: t(locale, "网格排版", "Arrange"), icon: "palette", style: "plain", action: "arrange" },
          { label: t(locale, "多比例套图", "Batch Set"), icon: "image", style: "plain", action: "batch-template" },
        ],
      },
      {
        type: "list",
        items: { $: "data.items" },
      },
    ],
  };
}

function buildStaticEnginesData(runtime, locale) {
  let usage = {};
  let cfg = {};
  try {
    const rawUsage = runtime?.usageTracker?.getTodayUsage?.();
    if (rawUsage && typeof rawUsage === "object") usage = rawUsage;
  } catch {}
  try {
    const rawCfg = runtime?.providerConfigStore?.getPublicConfig?.();
    if (rawCfg && typeof rawCfg === "object") cfg = rawCfg;
  } catch {}

  const gflowUsed = finiteNonNeg(usage.gflow, 0);
  const gflowLimit = finiteNonNeg(usage.gflowLimit, 0);
  const profileCount = finiteNonNeg(cfg.openaiProfileCount, 0);

  const rows = [
    {
      title: "Google Flow (gflow)",
      subtitle: t(locale, "多模型生图与图生视频主力", "Primary image & video engine"),
      trailing: `${gflowUsed}/${gflowLimit || "∞"}`,
      icon: "sparkle",
      tone: usage.gflowLimitReached ? "warn" : "info",
    },
    {
      title: "Gemini Web / ChatGPT Web",
      subtitle: t(locale, "网页浏览器桥接通道", "Browser web bridge channel"),
      trailing: `${finiteNonNeg(usage["gemini-web"], 0) + finiteNonNeg(usage["chatgpt-web"], 0)} ${t(locale, "次", "runs")}`,
      icon: "globe",
      tone: "info",
    },
    {
      title: "OpenAI Compatible",
      subtitle: profileCount
        ? t(locale, `已配置 ${profileCount} 个兼容通道`, `${profileCount} profile(s) configured`)
        : t(locale, "支持自定义兼容接口", "Custom OpenAI-compatible endpoints"),
      trailing: `${finiteNonNeg(usage["openai-compat"], 0)} ${t(locale, "次", "runs")}`,
      icon: "bolt",
      tone: "info",
    },
    {
      title: "LocalAI",
      subtitle: t(locale, "本机离线生图与 BiRefNet 抠图", "Local image gen & BiRefNet cutout"),
      trailing: `${finiteNonNeg(usage.localai, 0)} ${t(locale, "次", "runs")}`,
      icon: "home",
      tone: "info",
    },
  ];
  return {
    statusText: t(
      locale,
      "以下展示今日通道调用统计。点「实时探测」可检测各生图引擎当前在线状态。",
      "Showing today's channel usage. Tap Probe Engines to test live connectivity.",
    ),
    statusTone: "info",
    channels: rows,
  };
}

function buildLiveEnginesData(health, locale) {
  const p = health && typeof health === "object" && health.providers && typeof health.providers === "object"
    ? health.providers
    : {};
  const localPresets = Array.isArray(p.localai?.presets) ? p.localai.presets : [];
  const latencyMs = finiteNonNeg(p.geminiWeb?.latencyMs, 0);

  const channels = [
    {
      title: "Google Flow (gflow)",
      subtitle: p.gflow?.ok
        ? truncateText(t(locale, `已就绪 ${p.gflow.version || ""}`.trim(), `Ready ${p.gflow.version || ""}`.trim()), 64)
        : t(locale, "未检测到可用通道", "Unavailable"),
      trailing: p.gflow?.ok ? t(locale, "在线", "Online") : t(locale, "离线", "Offline"),
      icon: "sparkle",
      tone: p.gflow?.ok ? "good" : "muted",
    },
    {
      title: "Gemini Web",
      subtitle: p.geminiWeb?.ok
        ? t(locale, `响应 ${latencyMs}ms`, `${latencyMs}ms`)
        : t(locale, "未连接浏览器桥接", "Bridge offline"),
      trailing: p.geminiWeb?.ok ? t(locale, "在线", "Online") : t(locale, "离线", "Offline"),
      icon: "globe",
      tone: p.geminiWeb?.ok ? "good" : "muted",
    },
    {
      title: "OpenAI Compatible",
      subtitle: p.openaiCompat?.ok
        ? t(locale, "已配置可用接口", "Configured and ready")
        : t(locale, "未配置密钥", "Not configured"),
      trailing: p.openaiCompat?.ok ? t(locale, "在线", "Online") : t(locale, "未配", "Off"),
      icon: "bolt",
      tone: p.openaiCompat?.ok ? "good" : "muted",
    },
    {
      title: "LocalAI",
      subtitle: p.localai?.ok
        ? t(locale, `本机预设 ${localPresets.length} 个`, `${localPresets.length} preset(s)`)
        : t(locale, "本机服务未启动", "Local service off"),
      trailing: p.localai?.ok ? t(locale, "在线", "Online") : t(locale, "离线", "Offline"),
      icon: "home",
      tone: p.localai?.ok ? "good" : "muted",
    },
  ];
  const onlineCount = channels.filter((c) => c.tone === "good").length;
  return {
    statusText:
      onlineCount > 0
        ? t(locale, `探测完成：当前 ${onlineCount} 条生图通道在线可用。`, `Probe complete: ${onlineCount} channel(s) online.`)
        : t(locale, "探测完成：暂无在线通道，请检查本机服务或接口配置。", "Probe complete: no channel online."),
    statusTone: onlineCount > 0 ? "good" : "warn",
    channels,
  };
}

function buildEnginesPanelView(locale) {
  return {
    type: "stack",
    title: truncateText(t(locale, "生图引擎", "Image Engines"), MAX_TITLE_LEN),
    children: [
      {
        type: "callout",
        text: { $: "data.statusText" },
        tone: { $: "data.statusTone" },
      },
      {
        type: "list",
        items: { $: "data.channels" },
      },
      {
        type: "keyValue",
        items: [
          { label: "/canvas gen", value: t(locale, "按提示词生图并贴入画布", "Generate into canvas"), tone: "muted" },
          { label: "/canvas batch", value: t(locale, "多比例套图并发排版", "Multi-aspect batch set"), tone: "muted" },
          { label: "/canvas arrange", value: t(locale, "一键网格整齐排布", "Auto grid arrange"), tone: "muted" },
        ],
      },
      {
        type: "actions",
        items: [
          { label: t(locale, "实时探测", "Probe Engines"), icon: "refresh", style: "primary", action: "probe" },
          { label: t(locale, "输入生图指令", "Insert /canvas"), icon: "image", style: "plain", action: "insert-gen" },
        ],
      },
    ],
  };
}

function createActionGuard(nowFn = () => Date.now()) {
  const inFlight = new Set();
  const cooldownUntil = new Map();
  const seenRequests = new Map();

  const pruneSeen = (now) => {
    if (seenRequests.size <= 64) return;
    for (const [k, exp] of seenRequests) {
      if (now >= exp) seenRequests.delete(k);
    }
    while (seenRequests.size > 64) {
      const oldest = seenRequests.keys().next().value;
      if (oldest === undefined) break;
      seenRequests.delete(oldest);
    }
  };

  function prepareGuard(
    actionKey,
    requestId,
    cooldownMs,
    isCommand,
    inFlightMessage,
    cooldownMessage,
    duplicateRequestMessage,
  ) {
    const now = nowFn();
    pruneSeen(now);

    const reqKey = requestId ? `${actionKey}::req::${requestId}` : "";
    if (reqKey) {
      const cached = seenRequests.get(reqKey);
      if (cached && now < cached.expiresAt) {
        return {
          blocked: true,
          result: isCommand ? { toast: clampToast(duplicateRequestMessage) } : cached.result,
          reqKey,
        };
      }
    }

    if (inFlight.has(actionKey)) {
      return { blocked: true, result: { toast: clampToast(inFlightMessage) }, reqKey };
    }

    const until = cooldownUntil.get(actionKey) || 0;
    if (cooldownMs > 0 && now < until) {
      return { blocked: true, result: { toast: clampToast(cooldownMessage) }, reqKey };
    }

    return { blocked: false, reqKey };
  }

  function recordSuccess(actionKey, reqKey, cooldownMs, result) {
    const doneAt = nowFn();
    if (cooldownMs > 0 && result?.ok !== false) {
      cooldownUntil.set(actionKey, doneAt + cooldownMs);
    }
    if (reqKey && result && typeof result === "object") {
      seenRequests.set(reqKey, {
        result,
        expiresAt: doneAt + DEFAULT_DEDUPE_TTL_MS,
      });
    }
  }

  function runGuardedSync({
    actionKey,
    requestId = "",
    cooldownMs = 0,
    isCommand = false,
    inFlightMessage = "操作正在进行中，请稍候",
    cooldownMessage = "操作过快，请勿重复点击",
    duplicateRequestMessage = "该指令已提交，请勿重复重放",
    fn,
  }) {
    const prep = prepareGuard(
      actionKey,
      requestId,
      cooldownMs,
      isCommand,
      inFlightMessage,
      cooldownMessage,
      duplicateRequestMessage,
    );
    if (prep.blocked) return prep.result;

    inFlight.add(actionKey);
    try {
      const result = fn();
      recordSuccess(actionKey, prep.reqKey, cooldownMs, result);
      return result;
    } finally {
      inFlight.delete(actionKey);
    }
  }

  async function runGuarded({
    actionKey,
    requestId = "",
    cooldownMs = 0,
    isCommand = false,
    inFlightMessage = "操作正在进行中，请稍候",
    cooldownMessage = "操作过快，请勿重复点击",
    duplicateRequestMessage = "该指令已提交，请勿重复重放",
    fn,
  }) {
    const prep = prepareGuard(
      actionKey,
      requestId,
      cooldownMs,
      isCommand,
      inFlightMessage,
      cooldownMessage,
      duplicateRequestMessage,
    );
    if (prep.blocked) return prep.result;

    inFlight.add(actionKey);
    try {
      const result = await fn();
      recordSuccess(actionKey, prep.reqKey, cooldownMs, result);
      return result;
    } finally {
      inFlight.delete(actionKey);
    }
  }

  return { runGuarded, runGuardedSync };
}

function withTimeout(promise, ms, message) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
    timer.unref?.();
  });
  return Promise.race([Promise.resolve(promise), timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function buildFallbackView(title, message) {
  return {
    type: "stack",
    title: truncateText(title || "Error", MAX_TITLE_LEN),
    children: [{ type: "callout", text: truncateText(message, 160), tone: "bad" }],
  };
}

export function registerBananaCanvasDshGoNative(ctx, { runtime, nowFn = () => Date.now(), writeLog } = {}) {
  const cleanupHandles = [];
  let disposed = false;
  let mountedService = null;

  const cleanupMounted = () => {
    while (cleanupHandles.length > 0) {
      const off = cleanupHandles.pop();
      try { if (typeof off === "function") off(); } catch {}
    }
    mountedService = null;
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cleanupMounted();
  };

  if (!ctx || typeof ctx.inject !== "function") {
    return { dispose };
  }

  const guard = createActionGuard(nowFn);
  ctx.inject(["dshGo"], (sub) => {
    if (disposed) return;
    const dshGo = sub?.get?.("dshGo") ?? sub?.dshGo;
    if (dshGo === mountedService) return;
    cleanupMounted();
    if (!dshGo || typeof dshGo.panel !== "function") return;
    mountedService = dshGo;

    const track = (handle) => {
      if (typeof handle === "function") cleanupHandles.push(handle);
    };

    const readSummary = (sessionId) => {
      if (!runtime || typeof runtime.buildCanvasSummary !== "function") return null;
      try {
        const res = runtime.buildCanvasSummary(sessionId || "default");
        return res && typeof res === "object" ? res : null;
      } catch (err) {
        writeLog?.("banana-canvas dshGo readSummary error", String(err?.message || err));
        return null;
      }
    };

    const subscribeRuntime = (cb) => {
      if (runtime && typeof runtime.subscribeChange === "function") {
        try {
          const off = runtime.subscribeChange(cb);
          return typeof off === "function" ? off : () => {};
        } catch {
          return () => {};
        }
      }
      return () => {};
    };

    const safeView = (builder, fallbackTitle) => (_scope, rawCaps) => {
      const caps = normalizeCaps(rawCaps);
      try {
        return builder(caps.locale);
      } catch (err) {
        writeLog?.("banana-canvas dshGo view error", String(err?.message || err));
        return buildFallbackView(fallbackTitle, t(caps.locale, "面板渲染异常，请稍后重试", "Panel render error"));
      }
    };

    const safeDataStream = (computeFn) => (rawScope, emit, rawCaps) => {
      if (disposed || typeof emit !== "function") return () => {};
      const scope = normalizeScope(rawScope);
      const caps = normalizeCaps(rawCaps);
      let active = true;
      let lastHash = "";

      const push = () => {
        if (!active || disposed) return;
        try {
          const nextData = computeFn(scope, caps.locale);
          const nextHash = JSON.stringify(nextData);
          if (nextHash === lastHash) return;
          lastHash = nextHash;
          emit(nextData);
        } catch (err) {
          writeLog?.("banana-canvas dshGo emit error", String(err?.message || err));
        }
      };

      push();
      const off = subscribeRuntime(push);
      const stop = () => {
        if (!active) return;
        active = false;
        try {
          off();
        } catch {}
      };
      cleanupHandles.push(stop);
      return stop;
    };

    const safeSyncAction = (handler) => (rawScope, rawEvent) => {
      const scope = normalizeScope(rawScope);
      const event = normalizeEvent(rawEvent);
      try {
        return handler(scope, event);
      } catch (err) {
        writeLog?.("banana-canvas dshGo action error", {
          action: event.action,
          error: String(err?.message || err),
        });
        return {
          toast: clampToast(
            t(
              event.locale,
              `操作失败：${err instanceof Error ? err.message : String(err)}`,
              `Action failed: ${err instanceof Error ? err.message : String(err)}`,
            ),
          ),
        };
      }
    };

    if (typeof dshGo.strip === "function") {
      track(
        dshGo.strip(
          "canvas-strip",
          safeDataStream((scope, locale) => buildStripData(readSummary(scope.sessionId), locale)),
        ),
      );
    }

    if (typeof dshGo.on === "function") {
      track(
        dshGo.on(
          "quick-gen",
          safeSyncAction((scope, event) => {
            if (scope.draftTooLong) return { toast: clampToast(t(event.locale, "提示词过长，最多 16384 字符，未提交", "Prompt is too long; limit is 16384 characters")) };
            const prompt = extractPromptText(scope.draft || "");
            if (!prompt) {
              return {
                insert: "/canvas gen ",
                toast: clampToast(t(event.locale, "请输入画图提示词后发送", "Type a prompt after /canvas gen")),
              };
            }
            const sidKey = scope.sessionId || "default";
            return guard.runGuardedSync({
              actionKey: `quick-gen:${sidKey}`,
              requestId: event.requestId,
              cooldownMs: 1_500,
              isCommand: true,
              cooldownMessage: t(event.locale, "生图指令刚提交，请勿连点", "Generation already queued"),
              duplicateRequestMessage: t(event.locale, "生图请求已提交，请勿重放", "Duplicate request ignored"),
              fn: () => ({
                command: { name: "canvas", args: `gen ${prompt}` },
                toast: clampToast(t(event.locale, "已提交画布生图指令", "Submitted canvas generation")),
              }),
            });
          }),
        ),
      );

      track(
        dshGo.on(
          "prompt-to-canvas",
          safeSyncAction((scope, event) => {
            if (scope.messageTooLong) return { toast: clampToast(t(event.locale, "提示词过长，最多 16384 字符，未提交", "Prompt is too long; limit is 16384 characters")) };
            const prompt = extractPromptText(scope.message || "");
            if (!prompt) {
              return {
                toast: clampToast(t(event.locale, "该消息未包含可用提示词", "No usable prompt found in this message")),
              };
            }
            const sidKey = scope.sessionId || "default";
            return guard.runGuardedSync({
              actionKey: `prompt-to-canvas:${sidKey}`,
              requestId: event.requestId,
              cooldownMs: 1_500,
              isCommand: true,
              cooldownMessage: t(event.locale, "生图指令刚提交，请勿连点", "Generation already queued"),
              duplicateRequestMessage: t(event.locale, "生图请求已提交，请勿重放", "Duplicate request ignored"),
              fn: () => ({
                command: { name: "canvas", args: `gen ${prompt}` },
                toast: clampToast(t(event.locale, "已按此消息提交画布生图", "Queued canvas generation from message")),
              }),
            });
          }),
        ),
      );
    }

    track(
      dshGo.panel("canvas-panel", {
        view: safeView((locale) => buildCanvasPanelView(locale), "Canvas Review"),
        data: safeDataStream((scope, locale) => buildCanvasPanelData(readSummary(scope.sessionId), locale)),
        actions: {
          refresh: safeSyncAction((scope, event) =>
            guard.runGuardedSync({
              actionKey: `canvas-refresh:${scope.sessionId || "default"}`,
              requestId: event.requestId,
              cooldownMs: 400,
              cooldownMessage: t(event.locale, "画布刚刚刷新过，请稍候", "Refreshed just now"),
              fn: () => ({
                patch: buildCanvasPanelData(readSummary(scope.sessionId), event.locale),
                toast: clampToast(t(event.locale, "画布状态已刷新", "Canvas refreshed")),
              }),
            }),
          ),
          arrange: async (rawScope, rawEvent) => {
            const scope = normalizeScope(rawScope);
            const event = normalizeEvent(rawEvent);
            const sid = scope.sessionId || "default";
            if (!runtime || typeof runtime.arrangeCanvasNodes !== "function") {
              return { toast: clampToast(t(event.locale, "当前环境暂不支持排版", "Arrange unavailable")) };
            }
            try {
              return await guard.runGuarded({
                actionKey: `arrange:${sid}`,
                requestId: event.requestId,
                cooldownMs: 1_500,
                inFlightMessage: t(event.locale, "正在排版中，请稍候", "Arrange already in progress"),
                cooldownMessage: t(event.locale, "刚刚已排版，请稍候再试", "Arranged just now"),
                fn: async () => {
                  const res = await withTimeout(
                    runtime.arrangeCanvasNodes(sid),
                    ASYNC_ACTION_TIMEOUT_MS,
                    t(event.locale, "排版超时", "Arrange timeout"),
                  );
                  const count = finiteNonNeg(res?.arrangedCount, 0);
                  return {
                    patch: buildCanvasPanelData(readSummary(sid), event.locale),
                    toast: clampToast(
                      count > 0
                        ? t(event.locale, `已整齐排布 ${count} 个画布节点`, `Arranged ${count} node(s)`)
                        : t(event.locale, "当前画布暂无可排布节点", "No nodes to arrange"),
                    ),
                  };
                },
              });
            } catch (err) {
              return {
                toast: clampToast(
                  t(
                    event.locale,
                    `网格排版失败：${err instanceof Error ? err.message : String(err)}`,
                    `Arrange failed: ${err instanceof Error ? err.message : String(err)}`,
                  ),
                ),
              };
            }
          },
          "batch-template": safeSyncAction((_scope, event) =>
            guard.runGuardedSync({
              actionKey: "canvas-batch-template",
              requestId: event.requestId,
              cooldownMs: 400,
              cooldownMessage: t(event.locale, "已填入套图模板", "Template already inserted"),
              fn: () => ({
                insert: "/canvas batch --aspects 1:1,3:4,16:9 ",
                toast: clampToast(t(event.locale, "已填入多比例套图模板", "Inserted multi-aspect template")),
              }),
            }),
          ),
        },
      }),
    );

    track(
      dshGo.panel("engines-panel", {
        view: safeView((locale) => buildEnginesPanelView(locale), "Image Engines"),
        data: safeDataStream((_scope, locale) => buildStaticEnginesData(runtime, locale)),
        actions: {
          probe: async (rawScope, rawEvent) => {
            normalizeScope(rawScope);
            const event = normalizeEvent(rawEvent);
            if (!runtime || typeof runtime.checkHealth !== "function") {
              return { toast: clampToast(t(event.locale, "无法执行引擎探测", "Probe unavailable")) };
            }
            try {
              return await guard.runGuarded({
                actionKey: "engines-probe",
                requestId: event.requestId,
                cooldownMs: 2_000,
                inFlightMessage: t(event.locale, "正在探测生图引擎，请稍候", "Engine probe in progress"),
                cooldownMessage: t(event.locale, "刚探测过生图引擎，请稍候", "Probed just now"),
                fn: async () => {
                  const health = await withTimeout(
                    runtime.checkHealth(),
                    ASYNC_ACTION_TIMEOUT_MS,
                    t(event.locale, "引擎探测超时", "Probe timeout"),
                  );
                  return {
                    patch: buildLiveEnginesData(health, event.locale),
                    toast: clampToast(t(event.locale, "生图引擎探测完成", "Engine probe finished")),
                  };
                },
              });
            } catch (err) {
              return {
                toast: clampToast(
                  t(
                    event.locale,
                    `引擎探测失败：${err instanceof Error ? err.message : String(err)}`,
                    `Probe failed: ${err instanceof Error ? err.message : String(err)}`,
                  ),
                ),
              };
            }
          },
          "insert-gen": safeSyncAction((_scope, event) =>
            guard.runGuardedSync({
              actionKey: "engines-insert-gen",
              requestId: event.requestId,
              cooldownMs: 400,
              cooldownMessage: t(event.locale, "已填入生图指令", "Already inserted"),
              fn: () => ({
                insert: "/canvas gen ",
                toast: clampToast(t(event.locale, "已填入生图指令", "Inserted /canvas gen")),
              }),
            }),
          ),
        },
      }),
    );
  });

  if (typeof ctx.effect === "function") {
    ctx.effect(() => dispose);
  }

  return { dispose };
}

export { buildStripData, buildCanvasPanelData, buildStaticEnginesData, buildLiveEnginesData };
