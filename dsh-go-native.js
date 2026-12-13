// DSH Go native plugin integration (protocol v1) for dsh-banana-canvas.
// Mounts only when dsh-go-bridge exposes `ctx.dshGo`; desktop-only hosts ignore it.

function isEnLocale(locale) {
  return typeof locale === "string" && locale.toLowerCase().startsWith("en");
}

function t(locale, zh, en) {
  return isEnLocale(locale) ? en : zh;
}

function truncateText(raw, maxLen) {
  const clean = String(raw || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const chars = [...clean];
  return chars.length > maxLen ? `${chars.slice(0, Math.max(1, maxLen - 1)).join("")}…` : clean;
}

function extractPromptText(raw) {
  const stripped = String(raw || "")
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/^```[^\n]*\n?/, "").replace(/```$/, ""))
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return truncateText(stripped, 380);
}

function buildStripData(summary, locale) {
  if (!summary) return { text: null };
  const active = Number(summary.activeJobCount || 0);
  const images = Number(summary.imageCount || 0);
  const videos = Number(summary.videoCount || 0);
  const total = Number(summary.nodeCount || 0);

  if (active > 0) {
    const msg = isEnLocale(locale)
      ? `Canvas · ${active} generating`
      : `画布生成中 · ${active} 个任务`;
    return { text: truncateText(msg, 24), icon: "sparkle", tone: "info" };
  }
  if (total > 0) {
    const msg =
      videos > 0
        ? isEnLocale(locale)
          ? `Canvas · ${images} img ${videos} vid`
          : `画布 ${images} 图 · ${videos} 视频`
        : isEnLocale(locale)
          ? `Canvas · ${images} images`
          : `画布已有 ${images} 张作品`;
    return { text: truncateText(msg, 24), icon: "palette", tone: "good" };
  }
  return { text: null };
}

function buildCanvasPanelData(summary, locale) {
  const safe = summary || {
    imageCount: 0,
    videoCount: 0,
    activeJobCount: 0,
    frameCount: 0,
    nodes: [],
  };
  const nodes = Array.isArray(safe.nodes) ? safe.nodes.filter((n) => n && typeof n === "object") : [];
  const items = nodes
    .slice(-12)
    .reverse()
    .map((n) => {
      const w = Number(n.width) || 0;
      const h = Number(n.height) || 0;
      const dims = w > 0 && h > 0 ? `${w}×${h}` : "";
      const subParts = [n.model || n.provider || "", dims, n.isCutout ? t(locale, "已抠图", "Cutout") : ""].filter(
        Boolean,
      );
      return {
        title: truncateText(n.title || n.id || t(locale, "画布作品", "Canvas Item"), 56),
        subtitle: truncateText(subParts.join(" · ") || t(locale, "画布节点", "Canvas node"), 64),
        trailing: n.kind === "video" ? t(locale, "视频", "Video") : t(locale, "图片", "Image"),
        icon: n.kind === "video" ? "play" : "image",
        tone: n.kind === "video" ? "info" : "good",
      };
    });

  const active = Number(safe.activeJobCount || 0);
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
            `当前会话已收录 ${safe.imageCount} 张图片、${safe.videoCount} 段视频、${safe.frameCount} 个画板分组。`,
            `${safe.imageCount} image(s), ${safe.videoCount} video(s), and ${safe.frameCount} board(s) in this session.`,
          )
        : t(
            locale,
            "当前会话画布为空。点输入框「生图入画布」或长按助手提示词即可快速出图。",
            "Canvas is empty for this session. Use Gen Image or long-press a prompt message to start.",
          );

  return {
    imageCount: String(Number(safe.imageCount || 0)),
    videoCount: String(Number(safe.videoCount || 0)),
    activeJobCount: String(active),
    calloutText,
    calloutTone: active > 0 ? "info" : nodes.length > 0 ? "good" : "info",
    items,
  };
}

function buildCanvasPanelView(locale) {
  return {
    type: "stack",
    title: t(locale, "画布审稿", "Canvas Review"),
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
  const usage = runtime?.usageTracker?.getTodayUsage?.() || {};
  const cfg = runtime?.providerConfigStore?.getPublicConfig?.() || {};
  const rows = [
    {
      title: "Google Flow (gflow)",
      subtitle: t(locale, "多模型生图与图生视频主力", "Primary image & video engine"),
      trailing: `${Number(usage.gflow || 0)}/${Number(usage.gflowLimit || 0) || "∞"}`,
      icon: "sparkle",
      tone: usage.gflowLimitReached ? "warn" : "info",
    },
    {
      title: "Gemini Web / ChatGPT Web",
      subtitle: t(locale, "网页浏览器桥接通道", "Browser web bridge channel"),
      trailing: `${Number(usage["gemini-web"] || 0) + Number(usage["chatgpt-web"] || 0)} ${t(locale, "次", "runs")}`,
      icon: "globe",
      tone: "info",
    },
    {
      title: "OpenAI Compatible",
      subtitle: cfg.openaiProfileCount
        ? t(locale, `已配置 ${cfg.openaiProfileCount} 个兼容通道`, `${cfg.openaiProfileCount} profile(s) configured`)
        : t(locale, "支持自定义兼容接口", "Custom OpenAI-compatible endpoints"),
      trailing: `${Number(usage["openai-compat"] || 0)} ${t(locale, "次", "runs")}`,
      icon: "bolt",
      tone: "info",
    },
    {
      title: "LocalAI",
      subtitle: t(locale, "本机离线生图与 BiRefNet 抠图", "Local image gen & BiRefNet cutout"),
      trailing: `${Number(usage.localai || 0)} ${t(locale, "次", "runs")}`,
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
  const p = health?.providers || {};
  const channels = [
    {
      title: "Google Flow (gflow)",
      subtitle: p.gflow?.ok
        ? t(locale, `已就绪 ${p.gflow.version || ""}`.trim(), `Ready ${p.gflow.version || ""}`.trim())
        : t(locale, "未检测到可用通道", "Unavailable"),
      trailing: p.gflow?.ok ? t(locale, "在线", "Online") : t(locale, "离线", "Offline"),
      icon: "sparkle",
      tone: p.gflow?.ok ? "good" : "muted",
    },
    {
      title: "Gemini Web",
      subtitle: p.geminiWeb?.ok
        ? t(locale, `响应 ${p.geminiWeb.latencyMs || 0}ms`, `${p.geminiWeb.latencyMs || 0}ms`)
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
        ? t(locale, `本机预设 ${(p.localai.presets || []).length} 个`, `${(p.localai.presets || []).length} preset(s)`)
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
    title: t(locale, "生图引擎", "Image Engines"),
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

export function registerBananaCanvasDshGoNative(ctx, { runtime } = {}) {
  if (!ctx || typeof ctx.inject !== "function") return;

  ctx.inject(["dshGo"], (sub) => {
    const dshGo = sub?.get?.("dshGo") ?? sub?.dshGo;
    if (!dshGo || typeof dshGo.panel !== "function") return;

    const readSummary = (sessionId) => {
      if (!runtime || typeof runtime.buildCanvasSummary !== "function") return null;
      try {
        return runtime.buildCanvasSummary(sessionId || "default");
      } catch {
        return null;
      }
    };

    if (typeof dshGo.strip === "function") {
      dshGo.strip("canvas-strip", (scope, emit, caps) => {
        emit(buildStripData(readSummary(scope?.sessionId), caps?.locale));
      });
    }

    if (typeof dshGo.on === "function") {
      dshGo.on("quick-gen", (scope, event) => {
        const prompt = extractPromptText(scope?.draft || "");
        if (!prompt) {
          return {
            insert: "/canvas gen ",
            toast: t(event?.locale, "请输入画图提示词后发送", "Type a prompt after /canvas gen"),
          };
        }
        return {
          command: { name: "canvas", args: `gen ${prompt}` },
          toast: t(event?.locale, "已提交画布生图指令", "Submitted canvas generation"),
        };
      });

      dshGo.on("prompt-to-canvas", (scope, event) => {
        const prompt = extractPromptText(scope?.message || "");
        if (!prompt) {
          return {
            toast: t(event?.locale, "该消息未包含可用提示词", "No usable prompt found in this message"),
          };
        }
        return {
          command: { name: "canvas", args: `gen ${prompt}` },
          toast: t(event?.locale, "已按此消息提交画布生图", "Queued canvas generation from message"),
        };
      });
    }

    let arrangeInFlight = false;
    let probeInFlight = false;

    dshGo.panel("canvas-panel", {
      view: (_scope, caps) => buildCanvasPanelView(caps?.locale),
      data: (scope, emit, caps) => {
        emit(buildCanvasPanelData(readSummary(scope?.sessionId), caps?.locale));
      },
      actions: {
        refresh: (scope, event) => ({
          patch: buildCanvasPanelData(readSummary(scope?.sessionId), event?.locale),
          toast: t(event?.locale, "画布状态已刷新", "Canvas refreshed"),
        }),
        arrange: async (scope, event) => {
          const sid = scope?.sessionId || "default";
          if (!runtime || typeof runtime.arrangeCanvasNodes !== "function") {
            return { toast: t(event?.locale, "当前环境暂不支持排版", "Arrange unavailable") };
          }
          if (arrangeInFlight) {
            return { toast: t(event?.locale, "正在排版中，请稍候", "Arrange already in progress") };
          }
          arrangeInFlight = true;
          try {
            const res = await runtime.arrangeCanvasNodes(sid);
            const count = Number(res?.arrangedCount || 0);
            return {
              patch: buildCanvasPanelData(readSummary(sid), event?.locale),
              toast:
                count > 0
                  ? t(event?.locale, `已整齐排布 ${count} 个画布节点`, `Arranged ${count} node(s)`)
                  : t(event?.locale, "当前画布暂无可排布节点", "No nodes to arrange"),
            };
          } catch (err) {
            return {
              toast: t(
                event?.locale,
                `网格排版失败：${err instanceof Error ? err.message : String(err)}`,
                `Arrange failed: ${err instanceof Error ? err.message : String(err)}`,
              ),
            };
          } finally {
            arrangeInFlight = false;
          }
        },
        "batch-template": (_scope, event) => ({
          insert: "/canvas batch --aspects 1:1,3:4,16:9 ",
          toast: t(event?.locale, "已填入多比例套图模板", "Inserted multi-aspect template"),
        }),
      },
    });

    dshGo.panel("engines-panel", {
      view: (_scope, caps) => buildEnginesPanelView(caps?.locale),
      data: (_scope, emit, caps) => {
        emit(buildStaticEnginesData(runtime, caps?.locale));
      },
      actions: {
        probe: async (_scope, event) => {
          if (!runtime || typeof runtime.checkHealth !== "function") {
            return { toast: t(event?.locale, "无法执行引擎探测", "Probe unavailable") };
          }
          if (probeInFlight) {
            return { toast: t(event?.locale, "正在探测生图引擎，请稍候", "Engine probe in progress") };
          }
          probeInFlight = true;
          try {
            const health = await runtime.checkHealth();
            return {
              patch: buildLiveEnginesData(health, event?.locale),
              toast: t(event?.locale, "生图引擎探测完成", "Engine probe finished"),
            };
          } catch (err) {
            return {
              toast: t(
                event?.locale,
                `引擎探测失败：${err instanceof Error ? err.message : String(err)}`,
                `Probe failed: ${err instanceof Error ? err.message : String(err)}`,
              ),
            };
          } finally {
            probeInFlight = false;
          }
        },
        "insert-gen": (_scope, event) => ({
          insert: "/canvas gen ",
          toast: t(event?.locale, "已填入生图指令", "Inserted /canvas gen"),
        }),
      },
    });
  });
}
