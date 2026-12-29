window.__ModuleLoader__.load({
  id: "dsh-image-video-canvas-bslab",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const name = "dsh-image-video-canvas-bslab";
    const inject = ["slots"];

    const STYLE_ID = "dsh-banana-canvas-style";
    const OVERLAY_ROOT_ID = "dsh-banana-canvas-overlay-root";
    const BETTER_SIDEBAR_TAB_ID = "banana-canvas";
    const NATIVE_TAB_ID = "dsh-banana-canvas-tab";
    const NATIVE_TAB_KIND = "banana-canvas";
    const DOC_PREVIEW_ID = "banana-canvas-image-doc";
    const DOC_PREVIEW_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"];

    const CIRCLED_NUMS = [
      "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩",
      "⑪", "⑫", "⑬", "⑭", "⑮", "⑯", "⑰", "⑱", "⑲", "⑳",
    ];

    const DEFAULT_MODELS = [
      { id: "nano3", label: "Banana 3", shortLabel: "Banana 3", maxRefs: 14 },
      { id: "nano2.1", label: "Banana 2.1", shortLabel: "Banana 2.1", maxRefs: 10 },
      { id: "nano-pro", label: "Banana Pro", shortLabel: "Banana Pro", maxRefs: 10 },
      { id: "nano2-lite", label: "Banana 2 Lite", shortLabel: "Banana 2 Lite", maxRefs: 3 },
    ];

    const ASPECT_OPTIONS = ["1:1", "16:9", "9:16", "4:3", "3:4"];
    const VIDEO_MODEL_OPTIONS = [
      { id: "omni-1.2-flash", label: "Omni 1.2 Flash" },
      { id: "veo-lite", label: "Veo 3.1 Lite" },
      { id: "omni-flash", label: "Omni Flash" },
    ];
    const VIDEO_ASPECT_OPTIONS = ["16:9", "9:16"];
    const VIDEO_DURATION_OPTIONS = [4, 5, 8, 10];
    const CROP_RATIO_OPTIONS = [
      { id: "free", label: "自由", ratio: 0 },
      { id: "1:1", label: "1:1", ratio: 1 },
      { id: "3:4", label: "3:4", ratio: 3 / 4 },
      { id: "4:3", label: "4:3", ratio: 4 / 3 },
      { id: "16:9", label: "16:9", ratio: 16 / 9 },
      { id: "9:16", label: "9:16", ratio: 9 / 16 },
    ];
    const THINKING_OPTIONS = [
      { id: "", label: "思考 · 默认" },
      { id: "low", label: "低" },
      { id: "medium", label: "中" },
      { id: "high", label: "高" },
    ];

    const PROVIDER_OPTIONS = [
      { id: "auto", label: "⚡ 智能接力", shortLabel: "智能接力" },
      { id: "gflow", label: "GFlow", shortLabel: "GFlow" },
      { id: "gemini-web", label: "Gemini 网页", shortLabel: "Gemini 网页" },
      { id: "chatgpt-web", label: "ChatGPT 网页", shortLabel: "ChatGPT 网页" },
      { id: "openai-compat", label: "OpenAI 兼容接口", shortLabel: "OpenAI 兼容" },
      { id: "localai", label: "本地 LocalAI", shortLabel: "本地 LocalAI" },
    ];

    const LOCALAI_PRESET_OPTIONS = [
      { id: "qwen21", label: "Qwen 2.1" },
      { id: "noctq", label: "NoctQ V4" },
    ];

    const ANNOT_COLORS = [
      { id: "#ef4444", label: "红" },
      { id: "#f97316", label: "橙" },
      { id: "#facc15", label: "黄" },
      { id: "#3b82f6", label: "蓝" },
      { id: "#22c55e", label: "绿" },
    ];

    function formatProviderBadge(provider, model) {
      const p = String(provider || "").toLowerCase();
      const m = String(model || "").toLowerCase();
      if (p === "gemini-web") return "🌐 Gemini 网页";
      if (p === "chatgpt-web") return "💬 ChatGPT 网页";
      if (p === "openai-compat") return `🔌 ${model || "OpenAI 兼容"}`;
      if (p === "localai") {
        if (m === "noctq" || m === "noctq-edit") return "🖥️ 本地 NoctQ V4";
        return "🖥️ 本地 Qwen2.1";
      }
      if (p === "gflow") {
        const spec = DEFAULT_MODELS.find((item) => item.id === m);
        return spec ? `${spec.shortLabel} · GFlow` : "Banana 3 · GFlow";
      }
      return "";
    }

    function formatCircled(index) {
      if (index >= 1 && index <= CIRCLED_NUMS.length) return CIRCLED_NUMS[index - 1];
      return `(${index})`;
    }

    function safeDecode(segment) {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    }

    function normalizePath(rawPath) {
      if (typeof rawPath !== "string") return "";
      let s = rawPath.trim();
      if (!s) return "";
      if (/^file:\/\//i.test(s)) {
        s = s.replace(/^file:\/\//i, "");
        if (/^\/[A-Za-z]:/.test(s)) s = s.slice(1);
        s = safeDecode(s);
      }
      s = s.replace(/\\/g, "/").replace(/\/+/g, "/");
      if (s.length > 1 && s.endsWith("/")) s = s.slice(0, -1);
      return s;
    }

    function getApiOrigin() {
      try {
        const boot = window.__DSH_BOOT__;
        if (boot && typeof boot.apiOrigin === "string" && boot.apiOrigin) return boot.apiOrigin.replace(/\/$/, "");
        if (boot && typeof boot.origin === "string" && boot.origin) return boot.origin.replace(/\/$/, "");
      } catch {}
      return typeof window !== "undefined" && window.location ? window.location.origin : "http://127.0.0.1";
    }

    function apiUrl(path) {
      return `${getApiOrigin()}${path}`;
    }

    function buildFileUrl(filePath) {
      if (!filePath) return "";
      if (/^(?:https?:|data:|blob:)/i.test(filePath)) return filePath;
      if (filePath.startsWith("/plugins/banana-canvas/file")) return apiUrl(filePath);
      return apiUrl(`/plugins/banana-canvas/file?path=${encodeURIComponent(filePath)}`);
    }

    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const isTextNode = (n) => n?.kind === "note" || n?.kind === "text";
    const isImageNode = (n) => Boolean(n && !isTextNode(n) && n.kind !== "video" && (n.imagePath || n.url));
    const cardWidthOf = (n) => Number(n.cardWidth) || (n.kind === "video" ? 340 : 280);
    const layerOf = (n) => Number(n.zIndex) || 0;
    const byLayer = (a, b) => layerOf(a) - layerOf(b);

    function getCardHeight(node) {
      if (isTextNode(node) || node.kind === "video") return Number(node.cardHeight) || (node.kind === "video" ? 230 : 160);
      const height = node.width > 0 && node.height > 0
        ? cardWidthOf(node) * (node.height / node.width)
        : Number(node.cardHeight) || 280;
      return clamp(Math.round(height), 48, 3200);
    }

    function computeInitialCardWidth(naturalWidth, naturalHeight) {
      return naturalWidth >= 1400 ? 560 : naturalWidth >= 900 ? 440 : 340;
    }

    // 保留旧调用的 dpr 参数，原图倍率始终按 CSS 像素计算。
    function computeOneToOneZoom(node, dpr = 1) {
      if (!(node?.width > 0)) return 1;
      return clamp(node.width / cardWidthOf(node), 0.25, 10);
    }

    function zoomAt(view, x, y, zoom, min = 0.1, max = 10) {
      zoom = clamp(zoom, min, max);
      const k = zoom / view.zoom;
      return { x: x - (x - view.x) * k, y: y - (y - view.y) * k, zoom };
    }

    function screenRect(view, x, y, w, h) {
      return {
        left: Math.round(view.x + x * view.zoom),
        top: Math.round(view.y + y * view.zoom),
        width: Math.max(24, Math.round(w * view.zoom)),
        height: Math.max(24, Math.round(h * view.zoom)),
      };
    }

    function nodeRect(view, n) {
      return screenRect(view, n.x || 0, n.y || 0, cardWidthOf(n), getCardHeight(n));
    }

    function edgeGeometry(view, n) {
      const { left, top, width, height } = nodeRect(view, n);
      return { x: left, y: top, cardWidth: width, cardHeight: height };
    }

    // contain 留白不参与点位计算，极宽/极高的图片也按实际内容区域落钉。
    function imageContentRect(node, width, height) {
      const ratio = node.width > 0 && node.height > 0 ? node.width / node.height : width / height;
      const w = Math.min(width, height * ratio);
      const h = Math.min(height, width / ratio);
      return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h };
    }

    function marqueeIds(nodes, view, rect, previous = []) {
      const ids = new Set(previous);
      for (const node of nodes) {
        const r = nodeRect(view, node);
        if (!node.locked && r.left < rect.left + rect.width && r.left + r.width > rect.left &&
            r.top < rect.top + rect.height && r.top + r.height > rect.top) ids.add(node.id);
      }
      return [...ids];
    }

    function translateNodes(nodes, origins, dx, dy) {
      return nodes.map((node) => {
        const origin = origins.get(node.id);
        return origin && !node.locked ? { ...node, x: Math.round(origin.x + dx), y: Math.round(origin.y + dy) } : node;
      });
    }

    function canvasSnapshot({ nodes, edges, frames }) {
      return { nodes, edges, frames };
    }

    // 编辑始终创建新对象，快照共享未变的节点和笔迹。连续输入只产生一次撤销。
    function recordHistory(history, snapshot, group = "", limit = 40) {
      if (group && group === history.group) return;
      history.past.push(snapshot);
      if (history.past.length > limit) history.past.shift();
      history.future.length = 0;
      history.group = group;
    }

    function stepHistory(history, current, redo = false) {
      const source = redo ? history.future : history.past;
      if (!source.length) return null;
      history.group = "";
      (redo ? history.past : history.future).push(current);
      return source.pop();
    }

    const REVIEW_TOOLS = {
      pin: "图钉", ellipse: "椭圆", rect: "矩形", arrow: "箭头", brush: "画笔", highlighter: "荧光笔", text: "文字",
    };
    const NOTE_COLORS = ["#fef3bc", "#ffdbd9", "#dcfce7", "#dbeafe", "#ede2ff"];
    const unit = (n) => clamp(Number.isFinite(+n) ? +n : 0, 0, 1);
    const cleanText = (s, max) => typeof s === "string" ? s.slice(0, max).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "") : "";
    const objectPoint = (p) => p && typeof p === "object" && !Array.isArray(p);

    function normalizeAnnotationsForStorage(raw, width, height) {
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw.filter(objectPoint).slice(0, 100).map((a, i) => {
        const points = Array.isArray(a.points) ? a.points.filter(objectPoint) : [];
        // 按整条笔迹识别旧像素坐标，靠近原点的小坐标也用同一单位。
        const pixels = [a.point, a.start, a.end, a.box, ...points].some((p) =>
          p && [p.x, p.y, p.w, p.h].some((v) => Number.isFinite(+v) && +v > 1));
        const sx = pixels && width > 0 ? width : 1;
        const sy = pixels && height > 0 ? height : 1;
        const point = (p) => ({ x: unit(p.x / sx), y: unit(p.y / sy) });
        let id = cleanText(a.id, 64).trim() || `ann-${i + 1}`;
        const baseId = id;
        let suffix = 0;
        while (seen.has(id)) id = `${baseId.slice(0, 58)}-${++suffix}`;
        seen.add(id);
        const item = {
          id, index: seen.size, tool: Object.hasOwn(REVIEW_TOOLS, a.tool) ? a.tool : "pin",
          color: /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(a.color) ? a.color : "#ef4444",
          strokeWidth: clamp(Number(a.strokeWidth) || 4, 1, 48),
          instruction: cleanText(a.instruction, 1000), label: cleanText(a.label, 200),
          text: cleanText(a.text, 500), resolved: a.resolved === true, createdAt: Number(a.createdAt) || 0,
        };
        for (const key of ["point", "start", "end"]) if (objectPoint(a[key])) item[key] = point(a[key]);
        if (objectPoint(a.box)) {
          const { x, y } = point(a.box);
          item.box = { x, y, w: Math.min(unit(a.box.w / sx), 1 - x), h: Math.min(unit(a.box.h / sy), 1 - y) };
        }
        if (points.length) {
          const size = Math.min(600, points.length);
          item.points = Array.from({ length: size }, (_, j) => point(points[Math.round(j * (points.length - 1) / Math.max(1, size - 1))]));
        }
        return item;
      });
    }

    function annotationAnchor(a) {
      if (a.box) return { x: a.box.x + a.box.w / 2, y: a.box.y + a.box.h / 2 };
      return a.end || a.point || a.points?.[0] || a.start || { x: 0.5, y: 0.5 };
    }

    function buildReviewChatMessage(node, annotations = node.annotations || [], preview = node.annotatedPreviewPath) {
      const lines = normalizeAnnotationsForStorage(annotations, node.width, node.height).filter((a) => !a.resolved).map((a) => {
        const { x, y } = annotationAnchor(a);
        const place = ["左", "中", "右"][Math.min(2, Math.floor(x * 3))] + ["上", "中", "下"][Math.min(2, Math.floor(y * 3))];
        return `- ${formatCircled(a.index)} 【${place === "中中" ? "中央" : place} · ${REVIEW_TOOLS[a.tool]}】${a.instruction.trim() || a.text || a.label || "请检查标记处"}`;
      });
      return [
        "请对照原图和带批注审稿图，按原编号逐项核对待改问题，给出修改建议。已解决项和未标注区域保持不变。",
        `原图：\`${node.imagePath || node.url}\``,
        `带批注审稿图：\`${preview || node.imagePath || node.url}\``,
        "", "### 待改清单", ...(lines.length ? lines : ["暂无待改项，请复核整体效果。"]),
      ].join("\n");
    }

    function buildBezierPath(fromNode, toNode) {
      const fx = (Number(fromNode.x) || 0) + (Number(fromNode.cardWidth) || 280);
      const fy = (Number(fromNode.y) || 0) + (Number(fromNode.cardHeight) || 320) * 0.5;
      const tx = Number(toNode.x) || 0;
      const ty = (Number(toNode.y) || 0) + (Number(toNode.cardHeight) || 320) * 0.5;
      const dx = Math.max(64, Math.abs(tx - fx) * 0.45);
      return `M ${fx} ${fy} C ${fx + dx} ${fy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
    }

    function resolveReact() {
      try {
        const r = require("react");
        if (r && typeof r.createElement === "function") return r;
      } catch {}
      if (typeof window !== "undefined" && window.React && typeof window.React.createElement === "function") {
        return window.React;
      }
      return null;
    }

    let runtimeCtx = null;
    let runtimeBetterSidebar = null;
    let latestHeaderSessionId = "";
    let openOverlayHandler = null;

    function safeGetService(ctx, key) {
      try {
        const fromGet = ctx?.get?.(key);
        if (fromGet !== undefined && fromGet !== null) return fromGet;
      } catch {}
      try {
        const direct = ctx?.[key];
        return direct !== undefined && direct !== null ? direct : null;
      } catch {
        return null;
      }
    }

    function getSessionCwd(ctx, sessionId) {
      if (!sessionId) return "";
      try {
        const sessions = safeGetService(ctx, "sessions");
        const cwd = sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd;
        return typeof cwd === "string" ? cwd.replace(/\\/g, "/").replace(/\/+$/, "") : "";
      } catch {
        return "";
      }
    }

    function detectCurrentSessionId() {
      try {
        const bsSid = runtimeBetterSidebar?.getSnapshot?.()?.sessionId;
        if (typeof bsSid === "string" && bsSid.trim()) return bsSid.trim();
      } catch {}
      try {
        const sr = safeGetService(runtimeCtx, "sidebarRight");
        const mounted = sr?.mounted;
        if (typeof mounted === "string" && mounted.trim()) return mounted.trim();
        if (typeof mounted?.getSnapshot === "function") {
          const snap = mounted.getSnapshot();
          if (typeof snap === "string" && snap.trim()) return snap.trim();
          if (typeof snap?.sessionId === "string" && snap.sessionId.trim()) return snap.sessionId.trim();
          if (typeof snap?.id === "string" && snap.id.trim()) return snap.id.trim();
        }
      } catch {}
      if (latestHeaderSessionId) return latestHeaderSessionId;
      if (typeof window !== "undefined") {
        try {
          const href = `${window.location.pathname || ""} ${window.location.search || ""} ${window.location.hash || ""}`;
          const m = href.match(/session-[0-9a-f]{8}-[0-9a-f-]{12,}/i) || href.match(/session-[a-z0-9_-]{8,}/i);
          if (m && m[0]) return m[0];
          const params = new URLSearchParams(window.location.search || "");
          const q = params.get("sessionId") || params.get("session");
          if (q && q.trim()) return q.trim();
        } catch {}
        try {
          if (typeof document !== "undefined") {
            const el = document.querySelector("[data-session-id]");
            const attr = el?.getAttribute?.("data-session-id");
            if (attr && attr.trim()) return attr.trim();
          }
        } catch {}
      }
      return "default";
    }

    function extractSessionIdFromResource(resourceAddress) {
      const m = /^dsh-resource:\/\/file\/session\/([^/]+)\//i.exec(String(resourceAddress || "").trim());
      return m ? safeDecode(m[1] || "") : "";
    }

    function resolveDocumentImagePath(ctx, props) {
      const directAbs = props?.absolutePath || props?.content?.absolutePath || "";
      if (typeof directAbs === "string" && directAbs.trim()) {
        return normalizePath(directAbs);
      }
      const addr = String(props?.resourceAddress || "").trim();
      if (!addr) return "";

      const resMatch = /^dsh-resource:\/\/file\/session\/([^/]+)\/(.*)$/i.exec(addr);
      if (resMatch) {
        const sid = safeDecode(resMatch[1] || "");
        const decodedRel = (resMatch[2] || "")
          .split("/")
          .map(safeDecode)
          .join("/")
          .replace(/\\/g, "/");
        if (/^[A-Za-z]:\//.test(decodedRel) || decodedRel.startsWith("/") || decodedRel.startsWith("//")) {
          return normalizePath(decodedRel);
        }
        const cwd = getSessionCwd(ctx, sid);
        if (cwd) return normalizePath(`${cwd}/${decodedRel.replace(/^\/+/, "")}`);
        return normalizePath(decodedRel);
      }

      if (/^file:\/\//i.test(addr)) {
        return normalizePath(addr);
      }

      const decoded = safeDecode(addr).replace(/\\/g, "/");
      if (/^[A-Za-z]:\//.test(decoded) || decoded.startsWith("/")) {
        return normalizePath(decoded);
      }

      const sid = props?.sessionId || props?.scope?.sessionId || detectCurrentSessionId();
      const cwd = getSessionCwd(ctx, sid);
      if (cwd) return normalizePath(`${cwd}/${decoded.replace(/^\/+/, "")}`);
      return normalizePath(decoded);
    }

    const OPEN_IMAGE_EVENT = "dsh-banana-canvas:open-image";
    const CTX_MENU_ID = "dsh-banana-canvas-ctxmenu";
    const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|bmp|avif|svg)(?:$|[?#])/i;

    function isImageFilePath(raw) {
      const s = String(raw || "").trim();
      if (!s) return false;
      if (s.startsWith("data:image/")) return true;
      return IMAGE_EXT_RE.test(s);
    }

    function extractLocalPathFromUrlOrRaw(raw) {
      const s = String(raw || "").trim();
      if (!s) return "";
      if (s.startsWith("data:image/")) return s;
      // 优先解析本地插件代理 URL 中的 ?path=... 参数（兼容 finder-reveal / agy-link / banana-canvas）
      if (/[?&]path=/.test(s)) {
        try {
          const u = new URL(s, typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1");
          const qp = u.searchParams.get("path") || u.searchParams.get("file") || u.searchParams.get("src");
          if (qp) return normalizePath(qp);
        } catch {}
      }
      if (/^file:\/\//i.test(s)) return normalizePath(s);
      if (/^dsh-resource:\/\/file\//i.test(s)) {
        return resolveDocumentImagePath(runtimeCtx, { resourceAddress: s });
      }
      if (/^(?:\/|[A-Za-z]:[\\/])/.test(s)) return normalizePath(s);
      return "";
    }

    function extractImageSourceFromTarget(target) {
      if (!target || typeof Element === "undefined") return "";
      const el = target instanceof Element ? target : target.parentElement;
      if (!el || el.closest(".dbc-root, #" + CTX_MENU_ID)) return "";

      // 1. 直接点中 <img> 或图片容器内的 <img>
      const img = el.tagName === "IMG" ? el : el.closest("img") || (el.matches?.("picture, figure, .agy-lightbox, [data-agy-link-enhanced]") ? el.querySelector("img") : null);
      if (img) {
        const candidates = [
          img.getAttribute("data-path"),
          img.getAttribute("data-file-path"),
          img.getAttribute("data-filepath"),
          img.getAttribute("data-local-path"),
          img.closest("[data-path]")?.getAttribute("data-path"),
          img.closest("[data-file-path]")?.getAttribute("data-file-path"),
          img.closest("a[href]")?.getAttribute("href"),
          img.getAttribute("src"),
          img.currentSrc,
        ];
        for (const c of candidates) {
          const extracted = extractLocalPathFromUrlOrRaw(c);
          if (extracted && isImageFilePath(extracted)) return extracted;
        }
      }

      // 2. 点中指向图片的链接或文件行
      const anchor = el.closest("a[href], [data-path], [data-file-path], [data-filepath]");
      if (anchor) {
        const candidates = [
          anchor.getAttribute("data-path"),
          anchor.getAttribute("data-file-path"),
          anchor.getAttribute("data-filepath"),
          anchor.getAttribute("href"),
          anchor.getAttribute("title"),
        ];
        for (const c of candidates) {
          const extracted = extractLocalPathFromUrlOrRaw(c);
          if (extracted && isImageFilePath(extracted)) return extracted;
        }
      }
      return "";
    }

    function hasVisibleBananaCanvas() {
      if (typeof document === "undefined") return false;
      const roots = Array.from(document.querySelectorAll(".dbc-root"));
      return roots.some((node) => {
        try {
          const r = node.getBoundingClientRect();
          return r.width > 120 && r.height > 120;
        } catch {
          return false;
        }
      });
    }

    function dispatchOpenImageEvent(sessionId, imagePath) {
      if (!imagePath || typeof window === "undefined") return;
      try {
        window.dispatchEvent(
          new CustomEvent(OPEN_IMAGE_EVENT, {
            detail: { sessionId: sessionId || detectCurrentSessionId(), imagePath },
          }),
        );
      } catch {}
    }

    function openBananaCanvasEntry(preferredSessionId, opts = {}) {
      const sid = preferredSessionId || detectCurrentSessionId();
      const imagePath = String(opts?.imagePath || "").trim();
      const forceOverlay = Boolean(opts?.forceOverlay);

      // 若画布当前已经在页面上可见且只是要打开一张图，直接热载入，无需重新切 tab
      if (imagePath && !forceOverlay && hasVisibleBananaCanvas()) {
        dispatchOpenImageEvent(sid, imagePath);
        return true;
      }

      let attemptedHostOpen = false;
      if (!forceOverlay) {
        try {
          if (runtimeBetterSidebar && typeof runtimeBetterSidebar.openTab === "function") {
            runtimeBetterSidebar.openTab(
              {
                type: BETTER_SIDEBAR_TAB_ID,
                title: "Banana 画布",
                ...(imagePath ? { path: imagePath } : {}),
              },
              sid ? { sessionId: sid } : undefined,
            );
            attemptedHostOpen = true;
          } else if (runtimeBetterSidebar && typeof runtimeBetterSidebar.selectTab === "function") {
            runtimeBetterSidebar.selectTab(BETTER_SIDEBAR_TAB_ID);
            attemptedHostOpen = true;
          }
        } catch {}

        if (!attemptedHostOpen) {
          try {
            const sr = safeGetService(runtimeCtx, "sidebarRight");
            if (sr && sid && typeof sr.openTabIn === "function") {
              sr.openTabIn(sid, NATIVE_TAB_KIND);
              attemptedHostOpen = true;
            } else if (sr && typeof sr.openTab === "function") {
              sr.openTab(NATIVE_TAB_KIND);
              attemptedHostOpen = true;
            }
          } catch {}
        }
      }

      if (attemptedHostOpen) {
        if (imagePath) {
          setTimeout(() => dispatchOpenImageEvent(sid, imagePath), 120);
        }
        // 双保险：若 220ms 后宿主侧边栏仍未展开出可见画布，自动拉起全屏画布浮层，彻底告别按钮点不动
        if (typeof openOverlayHandler === "function" && typeof setTimeout === "function") {
          setTimeout(() => {
            if (!hasVisibleBananaCanvas()) {
              openOverlayHandler(sid, imagePath);
            }
          }, 220);
        }
        return true;
      }

      if (typeof openOverlayHandler === "function") {
        openOverlayHandler(sid, imagePath);
        return true;
      }
      return false;
    }

    const COMPOSER_SCOPE = '[data-composer-card], [data-composer-dock], [data-composer], [class*="composer" i]';
    function findDshComposer(sessionId) {
      if (typeof document === "undefined") return null;
      const editors = document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable="plaintext-only"], [contenteditable=""]');
      return [...editors].filter((el) => {
        if (el.disabled || el.readOnly || el.closest(".dbc-root, [aria-hidden=true]")) return false;
        if (!el.closest(COMPOSER_SCOPE) && !el.matches('[data-composer-input], [data-testid*="composer" i]')) return false;
        const sid = el.closest("[data-session-id]")?.getAttribute("data-session-id");
        const rect = el.getBoundingClientRect();
        return (!sid || !sessionId || sid === sessionId) && rect.width > 0 && rect.height > 0 &&
          window.getComputedStyle(el).visibility !== "hidden";
      }).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0] || null;
    }

    function insertTextIntoDshComposer(text, target = findDshComposer()) {
      if (!target || target.closest(".dbc-root") || !target.isConnected) return false;
      target.focus({ preventScroll: true });
      if (target.tagName === "TEXTAREA") {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        const next = target.value ? `${target.value}\n${text}` : text;
        if (setter) setter.call(target, next);
        else target.value = next;
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
      // 追加到末尾，保留宿主富文本中的引用、附件与撤销记录。
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      return Boolean(document.execCommand?.("insertText", false, (target.innerText.trim() ? "\n" : "") + text));
    }

    function reviewFile(dataUrl) {
      const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
      const buffer = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) buffer[i] = binary.charCodeAt(i);
      return new File([buffer], `review-${Date.now()}.png`, { type: "image/png" });
    }

    async function attachReviewToComposer(target, file) {
      if (!target?.isConnected || target.closest(".dbc-root") || typeof DataTransfer === "undefined") return false;
      const scope = target.closest("[data-composer-card], [data-composer], [data-composer-dock], form") ||
        target.parentElement?.closest(COMPOSER_SCOPE);
      if (!scope || scope.closest(".dbc-root")) return false;
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const input = [...scope.querySelectorAll('input[type="file"]')].find((el) =>
        !el.closest(".dbc-root") && !el.disabled && (!el.accept || /image\/(?:png|\*)|\.png|\*\/\*/i.test(el.accept)));
      if (input) {
        try { input.files = transfer.files; } catch {}
        if (input.files?.[0] === file) {
          input.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        }
      }
      const thumbs = () => [...scope.querySelectorAll('img, [data-attachment]')].filter((el) => !el.closest(".dbc-root")).length;
      const count = thumbs();
      const opts = { bubbles: true, cancelable: true };
      if (typeof ClipboardEvent === "function") {
        target.focus({ preventScroll: true });
        const paste = new ClipboardEvent("paste", { ...opts, clipboardData: transfer });
        if (!target.dispatchEvent(paste) || paste.defaultPrevented) return true;
        // 给异步预览一次提交机会，已接收的附件不能再投递第二遍。
        await new Promise((resolve) => setTimeout(resolve, 180));
        if (thumbs() > count) return true;
      }
      if (!target.isConnected || !scope.contains(target) || typeof DragEvent === "undefined") return false;
      const drop = new DragEvent("drop", { ...opts, dataTransfer: transfer });
      return !scope.dispatchEvent(drop) || drop.defaultPrevented || thumbs() > count;
    }

    async function sendReviewToChat(sessionId, text, dataUrl, isCurrent) {
      const target = findDshComposer(sessionId);
      let attached = false;
      if (target && dataUrl) {
        try { attached = await attachReviewToComposer(target, reviewFile(dataUrl)); } catch {}
      }
      if (!isCurrent()) return;
      try {
        if (target && findDshComposer(sessionId) === target && insertTextIntoDshComposer(text, target)) {
          return attached ? "审稿图和清单已放入对话框，请核对附件" :
            dataUrl ? "已填入清单与路径，未确认图片附件" : "已填入对话框";
        }
      } catch {}
      try {
        await navigator.clipboard.writeText(text);
        return "未能填入对话框，已复制文字和路径";
      } catch {
        throw new Error("无法填入对话框或写入剪贴板，请检查剪贴板权限");
      }
    }

    function isEditableElement(el) {
      if (!el || typeof el !== "object") return false;
      const tag = String(el.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (el.isContentEditable === true) return true;
      if (typeof el.getAttribute === "function") {
        const ce = el.getAttribute("contenteditable");
        if (ce !== null && ce !== undefined) {
          const ceVal = String(ce).toLowerCase();
          if (ceVal === "" || ceVal === "true" || ceVal === "plaintext-only") return true;
        }
        const role = el.getAttribute("role");
        if (role && String(role).toLowerCase() === "textbox") return true;
      }
      if (
        typeof el.closest === "function" &&
        el.closest('[contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"], [role="textbox"]')
      ) {
        return true;
      }
      return false;
    }

    function isEditableEventTarget(target, activeEl) {
      return isEditableElement(target) || isEditableElement(activeEl);
    }

    function isNeutralFocusTarget(el, doc) {
      if (!el) return true;
      if (doc && (el === doc || el === doc.body || el === doc.documentElement)) return true;
      if (typeof window !== "undefined" && el === window) return true;
      const tag = String(el.tagName || "").toUpperCase();
      return tag === "BODY" || tag === "HTML";
    }

    function shouldCanvasHandleGlobalEvent({ target = null, activeEl = null, canvasRoot = null, doc = null } = {}) {
      if (isEditableEventTarget(target, activeEl)) return false;
      for (const el of [activeEl, target]) {
        if (!el || isNeutralFocusTarget(el, doc)) continue;
        if (canvasRoot && typeof canvasRoot.contains === "function" && canvasRoot.contains(el)) {
          continue;
        }
        return false;
      }
      return true;
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolvePromise, rejectPromise) => {
        const reader = new FileReader();
        reader.onload = () => resolvePromise(String(reader.result || ""));
        reader.onerror = () => rejectPromise(new Error("读取图片文件失败"));
        reader.readAsDataURL(file);
      });
    }

    const CSS = `
.dbc-root {
  --dbc-bg: var(--dsw-alias-bg-base, #0e0f13);
  --dbc-dot: rgba(255, 255, 255, 0.11);
  --dbc-glass-bg: rgba(24, 24, 28, 0.84);
  --dbc-glass-bg-strong: rgba(20, 20, 25, 0.92);
  --dbc-glass-hover: rgba(255, 255, 255, 0.11);
  --dbc-glass-border: rgba(255, 255, 255, 0.14);
  --dbc-text: #f4f4f5;
  --dbc-text-muted: #a1a1aa;
  --dbc-select-bg: rgba(36, 36, 42, 0.92);
  --dbc-accent: #facc15;
  --dbc-accent-fg: #18181b;
  --dbc-danger: #f87171;
  --dbc-shadow: 0 12px 36px rgba(0, 0, 0, 0.42);
  --dbc-card-shadow: 0 14px 40px rgba(0, 0, 0, 0.46);

  position: relative;
  width: 100%;
  height: 100%;
  min-height: 400px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--dbc-bg);
  color: var(--dbc-text);
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
  font-size: 12.5px;
  user-select: none;
}
@media (prefers-color-scheme: light) {
  .dbc-root {
    --dbc-bg: var(--dsw-alias-bg-base, #f5f5f7);
    --dbc-dot: rgba(24, 24, 27, 0.12);
    --dbc-glass-bg: rgba(255, 255, 255, 0.92);
    --dbc-glass-bg-strong: rgba(255, 255, 255, 0.96);
    --dbc-glass-hover: rgba(24, 24, 27, 0.07);
    --dbc-glass-border: rgba(0, 0, 0, 0.12);
    --dbc-text: #18181b;
    --dbc-text-muted: #52525b;
    --dbc-select-bg: rgba(244, 244, 245, 0.96);
    --dbc-accent: #eab308;
    --dbc-accent-fg: #18181b;
    --dbc-danger: #dc2626;
    --dbc-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
    --dbc-card-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
  }
}
[data-theme="dark"] .dbc-root,
.dark .dbc-root,
.theme-dark .dbc-root {
  --dbc-bg: var(--dsw-alias-bg-base, #0e0f13);
  --dbc-dot: rgba(255, 255, 255, 0.11);
  --dbc-glass-bg: rgba(24, 24, 28, 0.84);
  --dbc-glass-bg-strong: rgba(20, 20, 25, 0.92);
  --dbc-glass-hover: rgba(255, 255, 255, 0.11);
  --dbc-glass-border: rgba(255, 255, 255, 0.14);
  --dbc-text: #f4f4f5;
  --dbc-text-muted: #a1a1aa;
  --dbc-select-bg: rgba(36, 36, 42, 0.92);
  --dbc-accent: #facc15;
  --dbc-accent-fg: #18181b;
  --dbc-danger: #f87171;
  --dbc-shadow: 0 12px 36px rgba(0, 0, 0, 0.42);
  --dbc-card-shadow: 0 14px 40px rgba(0, 0, 0, 0.46);
}
[data-theme="light"] .dbc-root,
.light .dbc-root,
.theme-light .dbc-root {
  --dbc-bg: var(--dsw-alias-bg-base, #f5f5f7);
  --dbc-dot: rgba(24, 24, 27, 0.12);
  --dbc-glass-bg: rgba(255, 255, 255, 0.92);
  --dbc-glass-bg-strong: rgba(255, 255, 255, 0.96);
  --dbc-glass-hover: rgba(24, 24, 27, 0.07);
  --dbc-glass-border: rgba(0, 0, 0, 0.12);
  --dbc-text: #18181b;
  --dbc-text-muted: #52525b;
  --dbc-select-bg: rgba(244, 244, 245, 0.96);
  --dbc-accent: #eab308;
  --dbc-accent-fg: #18181b;
  --dbc-danger: #dc2626;
  --dbc-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  --dbc-card-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
}
.dbc-root--fullscreen {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483640 !important;
  width: 100vw !important;
  height: 100vh !important;
}

/* 顶部极简浮动角落胶囊 */
.dbc-corner {
  position: absolute;
  top: 14px;
  z-index: 26;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: var(--dbc-glass-bg);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.dbc-corner--left {
  left: 14px;
}
.dbc-corner--right {
  right: 14px;
}
.dbc-pill-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dbc-text);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;
}
.dbc-pill-btn:hover {
  background: var(--dbc-glass-hover);
}
.dbc-pill-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.dbc-pill-btn--active {
  background: var(--dbc-accent);
  color: var(--dbc-accent-fg);
  font-weight: 600;
}
.dbc-pill-btn--active:hover {
  background: var(--dbc-accent);
  filter: brightness(1.06);
}
.dbc-pill-divider {
  width: 1px;
  height: 14px;
  background: var(--dbc-glass-border);
  margin: 0 2px;
}

.dbc-header-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.26));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.1)) 90%, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  border-radius: 8px;
  padding: 3px 9px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.dbc-header-trigger:hover {
  background: rgba(250, 204, 21, 0.16);
  border-color: rgba(250, 204, 21, 0.5);
}

/* 无限画布舞台 */
.dbc-stage {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  touch-action: none;
  cursor: default;
  background-image: radial-gradient(circle, var(--dbc-dot) 1.15px, transparent 1.15px);
}
.dbc-stage--panning {
  cursor: grabbing;
}
.dbc-stage--dragover {
  outline: 2px dashed var(--dbc-accent);
  outline-offset: -10px;
}
.dbc-world {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
}
.dbc-edges-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.dbc-edge-path {
  fill: none;
  stroke-width: 2;
  pointer-events: stroke;
  cursor: pointer;
  transition: stroke-width 0.15s ease, opacity 0.15s ease;
}
.dbc-edge-path:hover {
  stroke-width: 3.5;
  opacity: 1 !important;
}
.dbc-edge-tooltip {
  position: fixed;
  z-index: 45;
  max-width: 260px;
  padding: 8px 11px;
  border-radius: 10px;
  background: var(--dbc-glass-bg-strong);
  color: var(--dbc-text);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  font-size: 11.5px;
  line-height: 1.45;
  pointer-events: none;
}

/* 极简高清图像节点 */
.dbc-node {
  position: absolute;
  pointer-events: auto;
  isolation: isolate;
  border-radius: 14px;
  background: transparent;
  box-shadow: var(--dbc-card-shadow);
  overflow: visible;
  transition: box-shadow 0.16s ease;
}
.dbc-node-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  overflow: hidden;
  outline: 1px solid var(--dbc-glass-border);
  border: 0;
  background: rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.dbc-node--selected .dbc-node-frame {
  outline-color: var(--dbc-accent);
  box-shadow: 0 0 0 2.5px rgba(250, 204, 21, 0.28);
}
.dbc-node-img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  object-fit: contain;
  pointer-events: none;
}
.dbc-node-corner-tag {
  position: absolute;
  z-index: 3;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  pointer-events: none;
  white-space: nowrap;
}
.dbc-node-corner-tag--ref {
  top: 8px;
  left: 8px;
  background: var(--dbc-accent);
  color: var(--dbc-accent-fg);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
}
.dbc-node-corner-tag--fallback {
  left: 8px;
  bottom: 8px;
  background: rgba(24, 24, 28, 0.82);
  color: #facc15;
  border: 1px solid rgba(250, 204, 21, 0.36);
}
.dbc-node-corner-tag--scale {
  right: 8px;
  top: 8px;
  background: rgba(16, 185, 129, 0.88);
  color: #ffffff;
}

/* 选中节点正上方悬浮极简工具胶囊 */
.dbc-node-toolbar {
  position: absolute;
  flex-wrap: wrap;
  justify-content: center;
  box-sizing: border-box;
  max-width: calc(100% - 12px);
  z-index: 32;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px 5px;
  border-radius: 999px;
  background: var(--dbc-glass-bg-strong);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  white-space: nowrap;
}
.dbc-node-toolbar button {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 27px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dbc-text);
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.dbc-node-toolbar button:hover {
  background: var(--dbc-glass-hover);
}
.dbc-node-toolbar button:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}
.dbc-node-toolbar button.dbc-tb-danger:hover {
  background: rgba(239, 68, 68, 0.18);
  color: var(--dbc-danger);
}

/* 生成中占位卡 & 失败诊断卡 */
.dbc-placeholder {
  pointer-events: auto;
  overflow: auto;
  position: absolute;
  border-radius: 14px;
  border: 1.5px dashed rgba(250, 204, 21, 0.58);
  background: var(--dbc-glass-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  box-sizing: border-box;
  text-align: center;
  animation: dbcBreath 1.8s ease-in-out infinite;
}
.dbc-placeholder--failed {
  border: 1.5px solid rgba(239, 68, 68, 0.58);
  animation: none;
  box-shadow: 0 8px 24px rgba(239, 68, 68, 0.12);
}
.dbc-placeholder-progress {
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dbc-text);
  opacity: 0.9;
  max-width: 100%;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.dbc-placeholder-prompt {
  font-size: 11px;
  line-height: 1.4;
  color: var(--dbc-text-muted);
  max-width: 100%;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.dbc-placeholder-error {
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dbc-danger);
  max-width: 100%;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.dbc-neo-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 12px;
  border: 1px solid rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.12);
  color: var(--dbc-text);
  font-size: 12px;
  line-height: 1.45;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
.dbc-neo-banner-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
@keyframes dbcBreath {
  0%, 100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.18); }
  50% { box-shadow: 0 0 0 10px rgba(250, 204, 21, 0.04); }
}
.dbc-spinner {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2.5px solid rgba(250, 204, 21, 0.24);
  border-top-color: var(--dbc-accent);
  animation: dbcSpin 0.8s linear infinite;
}
.dbc-spinner--sm {
  width: 14px;
  height: 14px;
  border-width: 2px;
  border-color: rgba(24, 24, 27, 0.24);
  border-top-color: #18181b;
}
@keyframes dbcSpin {
  to { transform: rotate(360deg); }
}

/* 空画布极简引导 */
.dbc-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
  text-align: center;
  padding: 24px;
  padding-bottom: 120px;
}
.dbc-empty-icon {
  font-size: 30px;
  opacity: 0.85;
}
.dbc-empty-text {
  font-size: 13px;
  color: var(--dbc-text-muted);
}

/* 底部悬浮 Gemini 风格创作胶囊 */
.dbc-composer-wrap {
  box-sizing: border-box;
  position: absolute;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  z-index: 28;
  width: min(680px, calc(100% - 28px));
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 10px;
  border-radius: 20px;
  background: var(--dbc-glass-bg);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
}
.dbc-ref-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.dbc-ref-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px 3px 4px;
  border-radius: 999px;
  background: var(--dbc-select-bg);
  border: 1px solid var(--dbc-glass-border);
  color: var(--dbc-text);
  font-size: 11.5px;
  font-weight: 500;
}
.dbc-ref-thumbs {
  display: inline-flex;
  align-items: center;
}
.dbc-ref-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.5px solid var(--dbc-glass-bg-strong);
  margin-left: -5px;
}
.dbc-ref-thumb:first-child {
  margin-left: 0;
}
.dbc-ref-clear {
  border: 0;
  background: transparent;
  color: var(--dbc-text-muted);
  cursor: pointer;
  padding: 0 2px;
  font-size: 13px;
  line-height: 1;
}
.dbc-ref-clear:hover {
  color: var(--dbc-text);
}
.dbc-composer-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}
.dbc-textarea {
  min-width: 0;
  flex: 1 1 auto;
  min-height: 36px;
  max-height: 108px;
  resize: none;
  border: 0;
  background: transparent;
  color: var(--dbc-text);
  padding: 6px 2px;
  font: inherit;
  font-size: 13.5px;
  line-height: 1.5;
  outline: none;
}
.dbc-textarea::placeholder {
  color: var(--dbc-text-muted);
}
.dbc-send-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: var(--dbc-accent);
  color: var(--dbc-accent-fg);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.12s ease, filter 0.14s ease, opacity 0.14s ease;
}
.dbc-send-btn:hover {
  filter: brightness(1.06);
}
.dbc-send-btn:active {
  transform: scale(0.97);
}
.dbc-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.dbc-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--dbc-glass-border);
}
.dbc-select {
  height: 27px;
  border: 1px solid var(--dbc-glass-border);
  border-radius: 999px;
  background: var(--dbc-select-bg);
  color: var(--dbc-text);
  padding: 0 10px;
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  transition: border-color 0.14s ease;
}
.dbc-select:hover,
.dbc-select:focus {
  border-color: var(--dbc-accent);
}

/* 屏幕坐标界面，工具与文字控件保持可读尺寸 */
.dbc-stage:focus { outline: none; }
.dbc-marquee { position: absolute; pointer-events: none; border: 1px solid #60a5fa; background: #3b82f626; }
.dbc-left-rail, .dbc-inspector, .dbc-node-menu, .dbc-minimap {
  position: absolute;
  z-index: 29;
  padding: 5px;
  display: flex;
  box-sizing: border-box;
  background: var(--dbc-glass-bg-strong);
  border: 1px solid var(--dbc-glass-border);
  border-radius: 15px;
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(18px);
}
.dbc-left-rail {
  left: 12px;
  top: 66px;
  flex-direction: column;
  gap: 3px;
  max-height: calc(100% - 210px);
  overflow: auto;
  scrollbar-width: thin;
}
.dbc-left-rail .dbc-pill-btn { width: 30px; height: 30px; flex: none; padding: 0; font-weight: 600; font-size: 15px; border-radius: 9px; }
.dbc-left-rail hr { width: 24px; border: 0; border-top: 1px solid var(--dbc-glass-border); }
.dbc-minimap {
  bottom: 16px;
  right: 14px;
  width: 164px;
  height: 110px;
  padding: 0;
  cursor: crosshair;
  touch-action: none;
}
.dbc-badge, .dbc-pin {
  position: absolute;
  z-index: 4;
  border-radius: 99px;
  border: 1px solid #ffffffb3;
  background: #dc2626;
  color: white;
  font: 600 11px/1.2 sans-serif;
  box-shadow: 0 1px 4px #0004;
  cursor: pointer;
  white-space: nowrap;
}
.dbc-badge { right: 5px; top: 5px; padding: 3px 6px; }
.dbc-unlock { left: 5px; top: -12px; right: auto; background: #374151; }
.dbc-pin {
  margin: -10px;
  width: 21px;
  height: 21px;
  padding: 0;
  font-size: 15px;
  z-index: 3;
}
.dbc-badge.is-done, .dbc-pin.is-done { background: #15803d; }
.dbc-pin.is-done { opacity: .75; }
.dbc-pin:hover { outline: 2px solid white; z-index: 5; opacity: 1; }
.dbc-paper, .dbc-paper textarea {
  line-height: 1.38;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.dbc-paper textarea {
  width: 100%;
  height: 100%;
  display: block;
  user-select: text;
  font: inherit;
  color: inherit;
  background: transparent;
  resize: none;
  padding: 0;
  border: 0;
  outline: none;
}
.dbc-node--title { box-shadow: none; }
.dbc-node--title:not(.dbc-node--selected) .dbc-paper { outline: none; }
.dbc-node-toolbar { border-radius: 15px; }
.dbc-node-toolbar button { padding: 0 7px; }
.dbc-node-menu {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 6px;
  gap: 3px;
  overflow: auto;
  z-index: 43;
}
.dbc-node-menu button, .dbc-issue {
  border: none;
  padding: 8px;
  text-align: left;
  color: inherit;
  font: inherit;
  background: transparent;
  cursor: pointer;
  border-radius: 8px;
  overflow-wrap: anywhere;
}
.dbc-node-menu button:hover, .dbc-issue:hover { background: var(--dbc-glass-hover); }
.dbc-node-menu button:disabled { opacity: .45; cursor: not-allowed; }
.dbc-inspector {
  top: 62px;
  right: 12px;
  max-height: calc(100% - 82px);
  width: min(300px, calc(100% - 24px));
  flex-direction: column;
  padding: 14px;
  gap: 12px;
  overflow: auto;
  overflow-wrap: anywhere;
  z-index: 39;
}
.dbc-inspector h3, .dbc-inspector p { user-select: text; white-space: pre-wrap; margin: 0 0 8px; }
.dbc-inspector p { font-size: 12px; line-height: 1.55; }
.dbc-field { display: flex; justify-content: space-between; gap: 14px; }
.dbc-field span { flex: none; color: var(--dbc-text-muted); }
.dbc-inspector .dbc-review-line strong { max-width: none; }
.dbc-corner { overflow-x: auto; box-sizing: border-box; max-width: calc(100% - 28px); scrollbar-width: none; }
.dbc-corner--left { max-width: calc(100% - 515px); }
.dbc-root--narrow .dbc-corner--left { max-width: calc(100% - 28px); }
.dbc-root--narrow .dbc-corner--right { top: 58px; }
.dbc-root--narrow .dbc-corner--right .dbc-pill-btn { padding: 0 7px; }
.dbc-root--narrow .dbc-left-rail { top: 106px; max-height: calc(100% - 260px); left: 6px; }
.dbc-root--narrow .dbc-inspector { top: 104px; max-height: calc(100% - 120px); }
.dbc-root--narrow .dbc-video-bar, .dbc-root--narrow .dbc-blend-bar { top: 102px; flex-wrap: wrap; border-radius: 12px; }
.dbc-root--narrow .dbc-blend-input { min-width: 110px; }
.dbc-root--narrow .dbc-controls { flex-wrap: nowrap; overflow-x: auto; }
.dbc-root--narrow .dbc-select { flex-shrink: 0; }
.dbc-root--narrow .dbc-node-toolbar button { padding: 0 5px; }
.dbc-root--narrow .dbc-composer-wrap { max-height: 35%; overflow: auto; }
.dbc-root--map .dbc-minimap { bottom: 164px; }
.dbc-stage .dbc-inline { z-index: 44; }
.dbc-node-frame:has(.dbc-node-img) { overflow: visible; border-radius: 2px; }
.dbc-frame-header { overflow: hidden; }
/* 高清审图工作台 */
.dbc-review {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  display: flex;
  flex-direction: column;
  background: #121318;
  color: #eceef4;
  --dbc-text: #eceef4;
  --dbc-glass-hover: #ffffff1a;
  --dbc-glass-border: #ffffff24;
  --dbc-accent: #facc15;
  outline: none;
}
.dbc-review-header, .dbc-review-tools, .dbc-review-line {
  display: flex;
  align-items: center;
  gap: 5px;
}
.dbc-review-header, .dbc-review-tools {
  padding: 7px 14px;
  background: #202128;
  border-bottom: 1px solid #ffffff12;
  flex-wrap: wrap;
}
.dbc-review-header strong, .dbc-review-line strong {
  margin-right: auto;
  white-space: nowrap;
  max-width: 28vw;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dbc-review-header span { color: #bdc1ce; font-variant-numeric: tabular-nums; }
.dbc-review-tools { background: #191a21; justify-content: center; }
.dbc-review-tools .dbc-pill-btn { padding: 0 8px; }
.dbc-swatch, .dbc-node-toolbar button.dbc-swatch {
  border: 1px solid #0002;
  border-radius: 50%;
  flex: none;
  cursor: pointer;
  height: 18px;
  width: 18px;
  padding: 0;
  margin: 0 3px;
}
.dbc-swatch[aria-pressed=true] { outline: 2px solid currentColor; outline-offset: 2px; color: inherit; }
.dbc-review-body { flex: 1; display: flex; min-height: 0; }
.dbc-review-stage {
  flex: 1;
  position: relative;
  min-width: 0;
  min-height: 0;
  touch-action: none;
  overflow: hidden;
  background: radial-gradient(#ffffff1a 1px, transparent 1px) 0 0 / 20px 20px;
}
.dbc-review-image, .dbc-review-image canvas, .dbc-flash { position: absolute; pointer-events: none; }
.dbc-review-image img { display: block; width: 100%; height: 100%; max-width: none; max-height: none; }
.dbc-flash {
  width: 40px;
  height: 40px;
  margin: -23px;
  border: 3px solid #38bdf8;
  border-radius: 50%;
  animation: dbcFlash .4s ease-out 2;
}
@keyframes dbcFlash { to { box-shadow: 0 0 0 24px #38bdf844; opacity: .2; } }
.dbc-review-panel {
  display: flex;
  flex-direction: column;
  width: clamp(260px, 24vw, 368px);
  background: #1b1c23;
  padding: 14px;
  gap: 10px;
  border-left: 1px solid #ffffff14;
  overflow: auto;
}
.dbc-review-list { flex: 1 0 110px; overflow: auto; }
.dbc-review-list p { color: #abaeba; line-height: 1.8; }
.dbc-review-row {
  padding: 6px 9px 8px;
  border: 1px solid #ffffff12;
  background: #ffffff06;
  border-radius: 10px;
  margin-bottom: 7px;
  cursor: pointer;
}
.dbc-review-row.is-active { background: #ffffff09; border-color: #eab308; }
.dbc-review-panel textarea, .dbc-review-row input, .dbc-inline {
  background: #101116;
  color: #f4f4f5;
  border: 1px solid #ffffff25;
  border-radius: 8px;
  padding: 8px;
  width: 100%;
  font: inherit;
  line-height: 1.45;
  box-sizing: border-box;
  resize: vertical;
  user-select: text;
  outline-color: #eab308;
}
.dbc-inline { position: absolute; width: min(210px, 100%); z-index: 48; box-shadow: var(--dbc-shadow); }
.dbc-review-actions { display: grid; gap: 8px; }
.dbc-review-actions [role=alert] { color: #fca5a5; overflow-wrap: anywhere; }
.dbc-review-actions .dbc-pill-btn { border: 1px solid #ffffff24; border-radius: 9px; height: 33px; flex: 1; }
.dbc-review-actions label { display: flex; align-items: center; gap: 5px; }
.dbc-review-actions input { accent-color: #facc15; }
@media (max-width: 690px) {
  .dbc-review-body { flex-direction: column; }
  .dbc-review-panel { width: auto; height: 36%; padding: 8px; }
  .dbc-review-tools, .dbc-review-header { flex-wrap: nowrap; overflow-x: auto; justify-content: flex-start; }
  .dbc-review-header strong { display: none; }
  .dbc-review-header span { white-space: nowrap; }
}

.dbc-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  background: rgba(9, 10, 14, 0.84);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.dbc-compare-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 92vw;
  max-height: 90vh;
}
.dbc-compare-frame {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  user-select: none;
  cursor: ew-resize;
  box-shadow: 0 24px 68px rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.dbc-compare-frame img {
  display: block;
  max-width: min(960px, 88vw);
  max-height: 78vh;
  object-fit: contain;
  pointer-events: none;
}
.dbc-compare-after {
  position: absolute;
  inset: 0;
}
.dbc-compare-after img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.dbc-compare-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #facc15;
  box-shadow: 0 0 12px rgba(250, 204, 21, 0.8);
  pointer-events: none;
}
.dbc-compare-knob {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #facc15;
  color: #18181b;
  font-weight: 800;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}
.dbc-compare-tag {
  position: absolute;
  top: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(24, 24, 28, 0.82);
  color: #f4f4f5;
  font-size: 11px;
  font-weight: 600;
  pointer-events: none;
}
.dbc-toast {
  position: fixed;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483647;
  padding: 7px 14px;
  border-radius: 999px;
  background: var(--dbc-glass-bg-strong);
  color: var(--dbc-text);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  font-size: 12px;
  font-weight: 500;
  pointer-events: none;
  white-space: nowrap;
}
.dbc-root:has(.dbc-review) .dbc-toast {
  top: 102px;
}

/* v2.0 透明底棋盘格、缩放手柄、像素保护角标与光影融合浮条 */
.dbc-node-frame--alpha {
  background-color: rgba(24, 24, 28, 0.42);
  background-image:
    linear-gradient(45deg, rgba(255, 255, 255, 0.08) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255, 255, 255, 0.08) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.08) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.08) 75%);
  background-size: 14px 14px;
  background-position: 0 0, 0 7px, 7px -7px, -7px 0;
}
.dbc-node-frame--alpha .dbc-node-img {
  object-fit: contain;
}
.dbc-resize-handle {
  pointer-events: auto;
  position: absolute;
  right: -6px;
  bottom: -6px;
  z-index: 6;
  width: 18px;
  height: 18px;
  border-radius: 6px;
  background: var(--dbc-glass-bg-strong);
  border: 1.5px solid var(--dbc-accent);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.36);
  cursor: nwse-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s ease, background 0.12s ease;
}
.dbc-resize-handle::after {
  content: "";
  width: 7px;
  height: 7px;
  border-right: 2px solid var(--dbc-accent);
  border-bottom: 2px solid var(--dbc-accent);
  border-radius: 1px;
  transform: translate(-1px, -1px);
}
.dbc-resize-handle:hover {
  transform: scale(1.12);
  background: var(--dbc-accent);
}
.dbc-resize-handle:hover::after {
  border-color: var(--dbc-accent-fg);
}
.dbc-node-corner-tag--lock {
  left: 8px;
  bottom: 8px;
  background: rgba(16, 24, 32, 0.86);
  color: #34d399;
  border: 1px solid rgba(52, 211, 153, 0.45);
  pointer-events: auto;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.dbc-node-corner-tag--lock:hover {
  background: rgba(16, 185, 129, 0.24);
  border-color: #34d399;
}
.dbc-node-corner-tag--lock-raw {
  color: #facc15;
  border-color: rgba(250, 204, 21, 0.48);
}
.dbc-node-corner-tag--fallback-right {
  left: auto;
  right: 8px;
}
.dbc-pill-btn--blend {
  background: rgba(250, 204, 21, 0.16);
  border-color: rgba(250, 204, 21, 0.55);
  color: var(--dbc-text);
  font-weight: 600;
}
.dbc-pill-btn--blend:hover {
  background: var(--dbc-accent);
  color: var(--dbc-accent-fg);
  border-color: var(--dbc-accent);
}
.dbc-blend-bar {
  position: absolute;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 36;
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(520px, calc(100% - 32px));
  padding: 6px 8px 6px 14px;
  border-radius: 999px;
  background: var(--dbc-glass-bg-strong);
  border: 1px solid rgba(250, 204, 21, 0.42);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.dbc-blend-input {
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--dbc-text);
  font: inherit;
  font-size: 12.5px;
  outline: none;
}
.dbc-blend-input::placeholder {
  color: var(--dbc-text-muted);
}
/* v2.0 图生视频极简 1 行浮条 */
.dbc-video-bar {
  position: absolute;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 37;
  display: flex;
  align-items: center;
  gap: 6px;
  width: min(720px, calc(100% - 28px));
  padding: 6px 8px 6px 12px;
  border-radius: 999px;
  background: var(--dbc-glass-bg-strong);
  border: 1px solid rgba(236, 72, 153, 0.45);
  box-shadow: var(--dbc-shadow);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.dbc-video-badge {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(236, 72, 153, 0.18);
  color: #f472b6;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.dbc-video-select {
  height: 26px;
  padding: 0 6px;
  border-radius: 999px;
  border: 1px solid var(--dbc-glass-border);
  background: var(--dbc-select-bg);
  color: var(--dbc-text);
  font: inherit;
  font-size: 11.5px;
  outline: none;
  cursor: pointer;
}

/* v2.0 视频节点卡片 */
.dbc-node-frame--video {
  display: flex;
  flex-direction: column;
  background: #09090b;
}
.dbc-video-dragbar {
  flex: 0 0 28px;
  height: 28px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(24, 24, 28, 0.92);
  border-bottom: 1px solid var(--dbc-glass-border);
  color: var(--dbc-text-muted);
  font-size: 11px;
  font-weight: 600;
  cursor: grab;
  user-select: none;
}
.dbc-video-dragbar:active {
  cursor: grabbing;
}
.dbc-node-video {
  display: block;
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  background: #000000;
  object-fit: contain;
}

/* v2.0 画板分组框（Frame） */
.dbc-frame {
  position: absolute;
  border-radius: 18px;
  border: 1.5px dashed rgba(250, 204, 21, 0.42);
  background: rgba(250, 204, 21, 0.045);
  box-sizing: border-box;
  pointer-events: none;
}
.dbc-frame-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 36px;
  padding: 0 10px 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-radius: 16px 16px 0 0;
  background: rgba(24, 24, 28, 0.56);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  cursor: grab;
  pointer-events: auto;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.dbc-frame-header:active {
  cursor: grabbing;
}
.dbc-frame-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--dbc-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dbc-frame-title-input {
  width: 180px;
  height: 24px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--dbc-accent);
  background: var(--dbc-glass-bg-strong);
  color: var(--dbc-text);
  font: inherit;
  font-size: 12px;
  outline: none;
}
.dbc-frame-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.dbc-frame-actions button {
  height: 24px;
  padding: 0 7px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dbc-text);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}
.dbc-frame-actions button:hover {
  background: var(--dbc-glass-hover);
}

/* v2.0 自由裁剪浮层 */
.dbc-crop-modal {
  width: min(880px, 92vw);
  height: min(680px, 88vh);
  display: flex;
  flex-direction: column;
  border-radius: 18px;
  background: var(--dbc-glass-bg-strong);
  border: 1px solid var(--dbc-glass-border);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.6);
  overflow: hidden;
}
.dbc-crop-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--dbc-glass-border);
}
.dbc-crop-ratios {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.dbc-crop-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.36);
  overflow: hidden;
}
.dbc-crop-wrap {
  position: relative;
  display: inline-block;
  line-height: 0;
  user-select: none;
}
.dbc-crop-wrap img {
  display: block;
  max-width: 100%;
  max-height: calc(88vh - 110px);
  pointer-events: none;
  border-radius: 6px;
}
.dbc-crop-box {
  position: absolute;
  border: 2px solid var(--dbc-accent);
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.56);
  box-sizing: border-box;
  cursor: move;
}
.dbc-crop-handle {
  position: absolute;
  right: -7px;
  bottom: -7px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--dbc-accent);
  border: 2px solid #18181b;
  cursor: nwse-resize;
}
`;

    function ensureStyles() {
      if (typeof document === "undefined") return;
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    function drawArrow(ctx2d, x1, y1, x2, y2, width) {
      const headLen = Math.max(14, width * 3.5);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx2d.beginPath();
      ctx2d.moveTo(x1, y1);
      ctx2d.lineTo(x2, y2);
      ctx2d.stroke();
      ctx2d.beginPath();
      ctx2d.moveTo(x2, y2);
      ctx2d.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx2d.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx2d.closePath();
      ctx2d.fill();
    }

    function moveAnnotation(item, dx, dy) {
      const b = item.box;
      const points = [item.point, item.start, item.end, ...(item.points || [])].filter(Boolean);
      if (b) points.push(b, { x: b.x + b.w, y: b.y + b.h });
      for (const p of points) {
        dx = clamp(dx, -p.x, 1 - p.x);
        dy = clamp(dy, -p.y, 1 - p.y);
      }
      const move = (p) => ({ ...p, x: unit(p.x + dx), y: unit(p.y + dy) });
      const next = { ...item };
      for (const key of ["point", "start", "end", "box"]) if (item[key]) next[key] = move(item[key]);
      if (item.points) next.points = item.points.map(move);
      return next;
    }

    const inkScale = (w, h) => clamp(Math.min(w, h) / 720, 0.45, 6);
    const badgePoint = (a) => a.start || a.box || annotationAnchor(a);
    const strokeSize = (a, scale) => (a.strokeWidth || 4) * scale * (a.tool === "highlighter" ? 6 : 1);

    function textPlate(ctx, a, w, h, scale) {
      const p = annotationAnchor(a);
      const size = (18 + a.strokeWidth) * scale;
      ctx.font = `600 ${size}px sans-serif`;
      const text = a.text || a.label || a.instruction;
      const width = Math.min(w, ctx.measureText(text).width + 16 * scale);
      const height = Math.min(h, size + 14 * scale);
      const x = clamp(p.x * w + 18 * scale, 0, w - width);
      const y = clamp(p.y * h - height / 2, 0, h - height);
      return { x, y, width, height, text };
    }

    function hitAnnotation(items, p, w, h, tolerance, ctx) {
      const s = inkScale(w, h);
      const x = p.x * w, y = p.y * h;
      function segmentDistance(a, b) {
        const dx = (b.x - a.x) * w, dy = (b.y - a.y) * h;
        const ax = x - a.x * w, ay = y - a.y * h;
        const t = unit((ax * dx + ay * dy) / (dx * dx + dy * dy || 1));
        return Math.hypot(ax - t * dx, ay - t * dy);
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const a = items[i], b = a.box, badge = badgePoint(a);
        const pad = tolerance + strokeSize(a, s) / 2;
        if (Math.hypot(badge.x * w - x, badge.y * h - y) <= tolerance + 16 * s) return a;
        if (b) {
          const rx = b.w * w / 2, ry = b.h * h / 2;
          const dx = Math.abs(x - b.x * w - rx), dy = Math.abs(y - b.y * h - ry);
          if (a.tool === "ellipse" ? Math.hypot(dx / (rx + pad), dy / (ry + pad)) <= 1
            : dx <= rx + pad && dy <= ry + pad) return a;
        }
        if (a.tool === "text" && ctx) {
          const r = textPlate(ctx, a, w, h, s);
          if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) return a;
        }
        if (a.start && a.end && segmentDistance(a.start, a.end) <= pad) return a;
        if (a.points?.some((v, j, list) => j > 0 && segmentDistance(list[j - 1], v) <= pad)) return a;
      }
      return null;
    }

    // 统一在原图像素空间描画。显示端只改变画笔矩阵，导出和蒙版直接用单位矩阵。
    function renderAnnotationsOnCanvas(ctx, items, w, h, { mask = false, selected = "" } = {}) {
      const s = inkScale(w, h);
      for (const a of items) {
        if (mask && a.resolved) continue;
        const ink = mask ? "#ffffff" : a.color;
        const anchor = annotationAnchor(a);
        const pad = mask ? 14 * s : 0;
        ctx.save();
        ctx.globalAlpha = a.resolved ? 0.4 : 1;
        ctx.lineWidth = strokeSize(a, s) + pad * 2;
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.strokeStyle = ctx.fillStyle = ink;
        ctx.beginPath();
        if (a.box) {
          const { x, y, w: bw, h: bh } = a.box;
          if (a.tool === "ellipse") ctx.ellipse(anchor.x * w, anchor.y * h, bw * w / 2, bh * h / 2, 0, 0, Math.PI * 2);
          else ctx.rect(x * w, y * h, bw * w, bh * h);
          ctx.stroke();
          if (!mask) ctx.globalAlpha *= 0.09;
          ctx.fill();
        } else if (a.points?.length) {
          if (!mask && a.tool === "highlighter") ctx.globalAlpha *= 0.34;
          ctx.moveTo(a.points[0].x * w, a.points[0].y * h);
          for (const p of a.points) ctx.lineTo(p.x * w, p.y * h);
          ctx.stroke();
        } else if (a.tool === "text") {
          const r = textPlate(ctx, a, w, h, s);
          if (!mask) ctx.fillStyle = "rgba(7,10,18,0.88)";
          ctx.fillRect(r.x - pad, r.y - pad, r.width + pad * 2, r.height + pad * 2);
          if (!mask) {
            ctx.fillStyle = ink;
            ctx.fillRect(r.x, r.y, 4 * s, r.height);
            ctx.fillStyle = "#fff";
            ctx.textBaseline = "middle";
            ctx.fillText(r.text, r.x + 9 * s, r.y + r.height / 2, Math.max(1, r.width - 16 * s));
          }
        } else if (mask) {
          // 图钉只放开局部，箭头只放开所指区域，避免整条箭杆进入蒙版。
          ctx.arc(anchor.x * w, anchor.y * h, 48 * s, 0, Math.PI * 2);
          ctx.fill();
        } else if (a.start && a.end) {
          drawArrow(ctx, a.start.x * w, a.start.y * h, a.end.x * w, a.end.y * h, ctx.lineWidth);
        }
        ctx.restore();
        if (mask) continue;
        const badge = badgePoint(a), bx = badge.x * w, by = badge.y * h;
        ctx.save();
        if (selected === a.id) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 3 * s;
          ctx.beginPath();
          ctx.arc(bx, by, 22 * s, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = a.resolved ? 0.8 : 1;
        ctx.beginPath();
        ctx.arc(bx, by, 15 * s, 0, Math.PI * 2);
        ctx.fillStyle = a.resolved ? "#15803d" : ink;
        ctx.fill();
        ctx.lineWidth = 2 * s;
        ctx.strokeStyle = "#fff";
        ctx.stroke();
        ctx.fillStyle = !a.resolved && ink === "#facc15" ? "#111827" : "#fff";
        ctx.font = `700 ${16 * s}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(a.resolved ? "✓" : String(a.index), bx, by, 25 * s);
        ctx.restore();
      }
    }

    function reviewCanvas(img, items, mask = false) {
      const canvas = document.createElement("canvas");
      const w = canvas.width = img.naturalWidth;
      const h = canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx || !w || !h) throw new Error("高清图尚未就绪");
      if (!mask) ctx.drawImage(img, 0, 0, w, h);
      renderAnnotationsOnCanvas(ctx, items, w, h, { mask });
      return canvas;
    }

    function reviewPng(img, items, mask = false) {
      const canvas = reviewCanvas(img, items, mask);
      const data = canvas.toDataURL("image/png");
      canvas.width = canvas.height = 0;
      if (!data.startsWith("data:image/png")) throw new Error("图像超出浏览器合成尺寸");
      return data;
    }

    function loadHtmlImage(src) {
      return new Promise((resolvePromise, rejectPromise) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolvePromise(img);
        img.onerror = () => rejectPromise(new Error("加载画布图片失败"));
        img.src = src;
      });
    }

    async function composeFeatherLockedImage(sourceImageUrl, generatedImageUrl, maskDataUrl, featherPx = 14) {
      const [origImg, genImg, maskImg] = await Promise.all([
        loadHtmlImage(sourceImageUrl),
        loadHtmlImage(generatedImageUrl),
        loadHtmlImage(maskDataUrl),
      ]);
      const w = origImg.naturalWidth || genImg.naturalWidth || 1024;
      const h = origImg.naturalHeight || genImg.naturalHeight || 1024;

      const outCanvas = document.createElement("canvas");
      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext("2d");
      outCtx.drawImage(origImg, 0, 0, w, h);

      const blurMaskCanvas = document.createElement("canvas");
      blurMaskCanvas.width = w;
      blurMaskCanvas.height = h;
      const mCtx = blurMaskCanvas.getContext("2d");
      const blurRadius = Math.max(0, Number(featherPx) || 0);
      if (blurRadius > 0) {
        mCtx.filter = `blur(${blurRadius}px)`;
      }
      mCtx.drawImage(maskImg, 0, 0, w, h);
      mCtx.filter = "none";

      const fgCanvas = document.createElement("canvas");
      fgCanvas.width = w;
      fgCanvas.height = h;
      const fgCtx = fgCanvas.getContext("2d");
      fgCtx.drawImage(genImg, 0, 0, w, h);
      fgCtx.globalCompositeOperation = "destination-in";
      fgCtx.drawImage(blurMaskCanvas, 0, 0, w, h);

      outCtx.drawImage(fgCanvas, 0, 0, w, h);
      return outCanvas.toDataURL("image/png");
    }

    async function composeFreeformBlendLayout(bgNode, fgNodes) {
      const bgImg = await loadHtmlImage(buildFileUrl(bgNode.imagePath || bgNode.url));
      const fgImgs = await Promise.all(
        fgNodes.map((n) => loadHtmlImage(buildFileUrl(n.imagePath || n.url))),
      );
      const rawW = bgImg.naturalWidth || bgNode.width || 1024;
      const rawH = bgImg.naturalHeight || bgNode.height || 1024;
      const maxEdge = 2048;
      const downscale = Math.max(rawW, rawH) > maxEdge ? maxEdge / Math.max(rawW, rawH) : 1;
      const canvasW = Math.max(64, Math.round(rawW * downscale));
      const canvasH = Math.max(64, Math.round(rawH * downscale));

      const off = document.createElement("canvas");
      off.width = canvasW;
      off.height = canvasH;
      const ctx2d = off.getContext("2d");
      ctx2d.drawImage(bgImg, 0, 0, canvasW, canvasH);

      const bgCardW = Number(bgNode.cardWidth) || 280;
      const bgCardH = getCardHeight(bgNode);
      const scaleX = canvasW / bgCardW;
      const scaleY = canvasH / bgCardH;

      for (let i = 0; i < fgNodes.length; i++) {
        const fg = fgNodes[i];
        const img = fgImgs[i];
        const fgCardW = Number(fg.cardWidth) || 280;
        const fgCardH = getCardHeight(fg);

        let dx = ((Number(fg.x) || 0) - (Number(bgNode.x) || 0)) * scaleX;
        let dy = ((Number(fg.y) || 0) - (Number(bgNode.y) || 0)) * scaleY;
        let dw = fgCardW * scaleX;
        let dh = fgCardH * scaleY;

        // 若用户未拖叠而是平铺选中两张图，智能将前景居中偏下放置
        const hasOverlap = dx + dw > 0 && dx < canvasW && dy + dh > 0 && dy < canvasH;
        if (!hasOverlap) {
          const imgRatio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
          dh = Math.round(canvasH * 0.56);
          dw = Math.round(dh * imgRatio);
          if (dw > canvasW * 0.72) {
            dw = Math.round(canvasW * 0.72);
            dh = Math.round(dw / imgRatio);
          }
          const offsetStep = fgNodes.length > 1 ? (i - (fgNodes.length - 1) / 2) * (dw * 0.45) : 0;
          dx = Math.round((canvasW - dw) / 2 + offsetStep);
          dy = Math.round(canvasH - dh - canvasH * 0.08);
        }

        ctx2d.drawImage(img, dx, dy, dw, dh);
      }

      return off.toDataURL("image/png");
    }

    async function composeContactSheetDataUrl(imageNodes) {
      const list = (Array.isArray(imageNodes) ? imageNodes : [])
        .filter((n) => isImageNode(n))
        .slice(0, 9);
      if (list.length < 2) throw new Error("生成接触表至少需要 2 张图片");

      const imgs = await Promise.all(list.map((n) => loadHtmlImage(buildFileUrl(n.imagePath || n.url))));
      const cols = list.length <= 2 ? 2 : list.length <= 4 ? 2 : 3;
      const rows = Math.ceil(list.length / cols);
      const cellW = 540;
      const cellH = 540;
      const pad = 28;
      const gap = 18;
      const canvasW = pad * 2 + cols * cellW + (cols - 1) * gap;
      const canvasH = pad * 2 + rows * cellH + (rows - 1) * gap;

      const off = document.createElement("canvas");
      off.width = canvasW;
      off.height = canvasH;
      const ctx2d = off.getContext("2d");
      ctx2d.fillStyle = "#111216";
      ctx2d.fillRect(0, 0, canvasW, canvasH);

      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (cellW + gap);
        const y = pad + row * (cellH + gap);

        ctx2d.fillStyle = "#1c1d24";
        ctx2d.fillRect(x, y, cellW, cellH);

        const iw = img.naturalWidth || 1;
        const ih = img.naturalHeight || 1;
        const scale = Math.min(cellW / iw, cellH / ih);
        const dw = Math.round(iw * scale);
        const dh = Math.round(ih * scale);
        const dx = x + Math.round((cellW - dw) / 2);
        const dy = y + Math.round((cellH - dh) / 2);
        ctx2d.drawImage(img, dx, dy, dw, dh);

        // 左上角高对比 01 / 02 编号角标
        const label = String(i + 1).padStart(2, "0");
        ctx2d.fillStyle = "rgba(18, 18, 22, 0.84)";
        ctx2d.fillRect(x + 12, y + 12, 46, 30);
        ctx2d.strokeStyle = "rgba(250, 204, 21, 0.75)";
        ctx2d.lineWidth = 1.5;
        ctx2d.strokeRect(x + 12, y + 12, 46, 30);
        ctx2d.fillStyle = "#facc15";
        ctx2d.font = "700 16px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx2d.textAlign = "center";
        ctx2d.textBaseline = "middle";
        ctx2d.fillText(label, x + 35, y + 27);
      }

      return off.toDataURL("image/png");
    }

    function createBananaCanvasComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const { useState, useEffect, useRef, useMemo, useCallback } = React;
      const h = React.createElement;

      function useBox(ref) {
        const [box, setBox] = useState({ width: 0, height: 0 });
        React.useLayoutEffect(() => {
          const el = ref.current;
          if (!el) return;
          const update = () => setBox({ width: el.clientWidth, height: el.clientHeight });
          update();
          const observer = new ResizeObserver(update);
          observer.observe(el);
          return () => observer.disconnect();
        }, [ref]);
        return box;
      }

      // React 的 wheel 委托可能是 passive，直接在舞台拦截避免同时滚动宿主页面。
      function useStageWheel(ref, fn) {
        const handler = useRef(fn);
        handler.current = fn;
        useEffect(() => {
          const el = ref.current;
          const wheel = (e) => handler.current(e);
          el.addEventListener("wheel", wheel, { passive: false });
          return () => el.removeEventListener("wheel", wheel);
        }, [ref]);
      }

      function AnnotationReviewStudio({ node, initialFocus, extraRefNodes, onClose, onSubmit, onSave, onStore, onChat, showToast }) {
        const root = useRef(null);
        const stage = useRef(null);
        const image = useRef(null);
        const overlay = useRef(null);
        const gesture = useRef(null);
        const history = useRef({ past: [], future: [] });
        const space = useRef(false);
        const pendingFocus = useRef(initialFocus);
        const inputs = useRef(new Map());
        const [size, setSize] = useState(null);
        const [camera, setCamera] = useState(null);
        const [tool, setTool] = useState("pin");
        const [color, setColor] = useState("#ef4444");
        const [strokeWidth, setStrokeWidth] = useState(4);
        const [items, setItems] = useState([]);
        const saved = useRef(items);
        const [selected, setSelected] = useState("");
        const [flash, setFlash] = useState(null);
        const [draft, setDraft] = useState(null);
        const [inline, setInline] = useState(null);
        const [visible, setVisible] = useState(true);
        const [onlyPending, setOnlyPending] = useState(false);
        const [prompt, setPrompt] = useState("");
        const [lock, setLock] = useState(true);
        const [busy, setBusy] = useState("");
        const [error, setError] = useState("");
        const [closing, setClosing] = useState(false);
        const bounds = useBox(stage);
        const w = size?.w || 1, ht = size?.h || 1;
        const dpr = window.devicePixelRatio || 1;
        const fitZoom = clamp(Math.min((bounds.width - 36) / w, (bounds.height - 36) / ht), 0.1, 2);
        const centered = (zoom, p = { x: 0.5, y: 0.5 }) => ({
          zoom, x: bounds.width / 2 - p.x * Math.max(1, Math.round(w * zoom)),
          y: bounds.height / 2 - p.y * Math.max(1, Math.round(ht * zoom)),
        });
        const view = camera || centered(fitZoom);
        const width = Math.max(1, Math.round(w * view.zoom));
        const height = Math.max(1, Math.round(ht * view.zoom));
        const left = Math.round(view.x), top = Math.round(view.y);
        const unresolved = items.filter((a) => !a.resolved);
        const chosen = items.find((a) => a.id === selected);
        const loaded = Boolean(size && bounds.width && bounds.height);
        const dirty = saved.current !== items;
        const zoomBy = (factor, x = bounds.width / 2, y = bounds.height / 2) => {
          setFlash(null);
          setCamera((prev) => {
            const v = prev || view;
            return zoomAt(v, x, y, v.zoom * factor, 0.1, 8);
          });
        };

        useStageWheel(stage, (e) => {
          e.preventDefault();
          if (!loaded || inline || gesture.current) return;
          const r = stage.current.getBoundingClientRect();
          zoomBy(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.002)), e.clientX - r.left, e.clientY - r.top);
        });

        function focusItem(a) {
          setSelected(a.id);
          setVisible(true);
          setFlash({ id: a.id, time: Date.now() });
          setCamera(centered(view.zoom, annotationAnchor(a)));
        }

        useEffect(() => {
          if (!flash) return;
          const timer = setTimeout(() => setFlash(null), 850);
          return () => clearTimeout(timer);
        }, [flash]);

        React.useLayoutEffect(() => {
          if (!loaded || !pendingFocus.current) return;
          const a = items.find((item) => item.id === pendingFocus.current);
          pendingFocus.current = "";
          if (a) {
            focusItem(a);
            inputs.current.get(a.id)?.scrollIntoView({ block: "nearest" });
          }
        }, [loaded, items]);

        // 放大至 8 倍时，4K 全幅缓冲区可能超过 2 GB。大幅图只分配视口内的 Retina 像素。
        React.useLayoutEffect(() => {
          const canvas = overlay.current;
          if (!canvas || !loaded) return;
          const clipped = width * height * dpr * dpr > 16e6 || Math.max(width, height) * dpr > 8192;
          const ox = clipped ? clamp(-left, 0, width) : 0;
          const oy = clipped ? clamp(-top, 0, height) : 0;
          const cw = clipped ? Math.max(1, Math.min(width, bounds.width - left) - ox) : width;
          const ch = clipped ? Math.max(1, Math.min(height, bounds.height - top) - oy) : height;
          Object.assign(canvas.style, { left: ox + "px", top: oy + "px", width: cw + "px", height: ch + "px" });
          const bw = Math.max(1, Math.round(cw * dpr)), bh = Math.max(1, Math.round(ch * dpr));
          if (canvas.width !== bw) canvas.width = bw;
          if (canvas.height !== bh) canvas.height = bh;
          const ctx = canvas.getContext("2d");
          ctx.resetTransform();
          ctx.clearRect(0, 0, bw, bh);
          if (!visible) return;
          ctx.setTransform(width / w * bw / cw, 0, 0, height / ht * bh / ch, -ox * bw / cw, -oy * bh / ch);
          const list = draft ? [...items.filter((a) => a.id !== draft.id), draft] : items;
          renderAnnotationsOnCanvas(ctx, list, w, ht, { selected });
        }, [loaded, w, ht, width, height, left, top, dpr, bounds, visible, items, draft, selected]);

        function commit(next, group = "") {
          recordHistory(history.current, items, group, 150);
          setItems(next.map((item, i) => item.index === i + 1 ? item : { ...item, index: i + 1 }));
          setClosing(false);
        }
        function patch(a, changes, group) {
          commit(items.map((item) => item === a ? { ...item, ...changes } : item), group);
        }
        function remove(a) {
          commit(items.filter((item) => item !== a));
          if (a.id === selected) setSelected("");
        }
        function step(redo) {
          const next = stepHistory(history.current, items, redo);
          if (next) {
            setItems(next);
            setSelected("");
            setClosing(false);
          }
        }
        function add(a) {
          commit([...items, a]);
          setSelected(a.id);
          setOnlyPending(false);
          if (a.tool === "pin") requestAnimationFrame(() => inputs.current.get(a.id)?.focus());
        }
        function close() {
          if (busy) return;
          if (dirty) setClosing(true);
          else onClose();
        }
        const modes = { v: "select", h: "hand", ...Object.fromEntries(Object.keys(REVIEW_TOOLS).map((t, i) => [i + 1, t])) };
        function choose(mode) {
          setTool(mode);
          setSelected("");
          if (mode !== "hand") setVisible(true);
        }

        useEffect(() => {
          const down = (e) => {
            if (busy || e.isComposing || e.defaultPrevented || !shouldCanvasHandleGlobalEvent({
              target: e.target, activeEl: document.activeElement, canvasRoot: root.current, doc: document,
            })) return;
            const key = e.key.toLowerCase();
            if (e.code === "Space") space.current = true;
            else if (gesture.current) return;
            else if (e.metaKey || e.ctrlKey) {
              if (!["z", "y"].includes(key)) return;
              step(key === "y" || e.shiftKey);
            } else if (e.altKey) return;
            else if (key === "escape") close();
            else if (modes[key]) choose(modes[key]);
            else if (chosen && (key === "delete" || key === "backspace")) remove(chosen);
            else return;
            e.preventDefault();
            e.stopPropagation();
          };
          const up = (e) => { if (e.code === "Space" || e.type === "blur") space.current = false; };
          window.addEventListener("keydown", down);
          window.addEventListener("keyup", up);
          window.addEventListener("blur", up);
          return () => {
            window.removeEventListener("keydown", down);
            window.removeEventListener("keyup", up);
            window.removeEventListener("blur", up);
          };
        });

        function pointOf(e, allowOutside = true) {
          const r = image.current.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          return !allowOutside && (x < 0 || x > 1 || y < 0 || y > 1) ? null : { x: unit(x), y: unit(y) };
        }
        function startGesture(e) {
          if (!loaded || busy || inline || e.button > 1 || gesture.current) return;
          const p = pointOf(e, false);
          const pan = e.button === 1 || space.current || tool === "hand";
          if (!pan && (!p || !visible)) return;
          e.preventDefault();
          root.current.focus({ preventScroll: true });
          setFlash(null);
          const g = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, view, p };
          if (pan) g.mode = "pan";
          else if (tool === "select") {
            const a = hitAnnotation(items, p, w, ht, 6 * w / width, overlay.current.getContext("2d"));
            setSelected(a?.id || "");
            if (!a) return;
            g.mode = "move";
            g.item = a;
          } else {
            if (items.length >= 100) return showToast("每张图最多保存 100 条批注");
            const a = { id: uid("ann"), index: items.length + 1, tool, color, strokeWidth, resolved: false,
              instruction: "", text: "", createdAt: Date.now() };
            if (tool === "pin") return add({ ...a, point: p });
            if (tool === "text") return setInline({ ...a, point: p });
            if (tool === "rect" || tool === "ellipse") a.box = { ...p, w: 0, h: 0 };
            else if (tool === "arrow") { a.start = p; a.end = p; }
            else a.points = [p];
            g.mode = "draw";
            g.item = a;
            setDraft(a);
          }
          stage.current.setPointerCapture(e.pointerId);
          gesture.current = g;
        }
        function updateGesture(e) {
          const g = gesture.current;
          if (!g || g.pointerId !== e.pointerId) return;
          if (g.mode === "pan") {
            setCamera({ ...g.view, x: g.view.x + e.clientX - g.x, y: g.view.y + e.clientY - g.y });
            return;
          }
          const p = pointOf(e);
          const dx = p.x - g.p.x, dy = p.y - g.p.y;
          const a = g.item;
          if (g.mode === "move") g.next = moveAnnotation(a, dx, dy);
          else if (a.box) g.next = { ...a, box: {
            x: Math.min(g.p.x, p.x), y: Math.min(g.p.y, p.y), w: Math.abs(dx), h: Math.abs(dy),
          } };
          else if (a.start) g.next = { ...a, end: p };
          else g.next = { ...a, points: [...(g.next || a).points, p] };
          setDraft(g.next);
        }
        function finishGesture(e) {
          const g = gesture.current;
          if (!g || g.pointerId !== e.pointerId) return;
          if (e.type === "pointerup") updateGesture(e);
          gesture.current = null;
          setDraft(null);
          if (e.type !== "pointerup" || !g.next) return;
          if (g.mode === "move") {
            if (e.clientX !== g.x || e.clientY !== g.y) patch(g.item, g.next);
          } else if (g.next.points || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 2) {
            add(normalizeAnnotationsForStorage([g.next], w, ht)[0]);
          }
        }
        function confirmText(e) {
          const text = e.currentTarget.value.trim();
          if (text && !e.currentTarget.dataset.cancel) add({ ...inline, text });
          setInline(null);
        }

        async function run(action) {
          if (!loaded || busy || gesture.current) return;
          setBusy(action);
          setError("");
          try {
            const list = normalizeAnnotationsForStorage(items, w, ht);
            const png = reviewPng(image.current, list);
            if (action === "copy") {
              try {
                await navigator.clipboard.write([new ClipboardItem({ "image/png": reviewFile(png) })]);
                showToast("已复制高清审稿图");
              } catch { setError("未能复制图片，请检查剪贴板权限或使用「存审稿图」"); }
              return;
            }
            if (action === "store") {
              await onStore(png);
              return;
            }
            const result = await onSave(node, list, png);
            saved.current = items;
            setClosing(false);
            if (action === "chat") {
              await onChat(result, png);
              onClose();
            } else if (action === "edit") {
              const pending = list.filter((a) => !a.resolved);
              if (!pending.length) return;
              const ok = await onSubmit({
                annotatedImageDataUrl: pending.length === list.length ? png : reviewPng(image.current, pending),
                maskDataUrl: lock ? reviewPng(image.current, pending, true) : "",
                featherPx: 14, lockUnannotated: lock,
                annotations: pending.map(({ id, index, tool, instruction, label, text, resolved }) =>
                  ({ id, index, tool, instruction: instruction.trim() || text || label, label, text, resolved })),
                prompt: prompt.trim(), includeExtraRefs: extraRefNodes.length > 0,
              });
              if (ok) onClose();
            } else showToast("批注已保存");
          } catch (err) {
            setError(err.message || "操作失败，请重试");
          } finally { setBusy(""); }
        }

        const button = (label, onClick, active = false, disabled = false, title = label) => h("button", {
          type: "button", key: label, title, onClick, disabled: disabled || Boolean(busy),
          className: `dbc-pill-btn ${active ? "dbc-pill-btn--active" : ""}`,
        }, label);
        const undo = history.current;
        const drawStyle = (change) => {
          if (chosen && tool === "select") patch(chosen, change);
        };
        const styleItem = tool === "select" ? chosen : null;
        const mark = flash && chosen && visible ? annotationAnchor(chosen) : null;
        return h("div", {
          ref: root, className: "dbc-review", role: "dialog", "aria-label": "批注审图", tabIndex: -1,
        },
          h("header", { className: "dbc-review-header" },
            h("strong", { title: node.title }, node.title || "批注审图"),
            size && h("span", null, `${w} × ${ht}`),
            button("−", () => zoomBy(1 / 1.2)),
            h("span", null, `${Math.round(view.zoom * 100)}%`),
            button("+", () => zoomBy(1.2)),
            button("适应", () => { setCamera(null); setFlash(null); }),
            button("1:1", () => { setCamera(centered(1)); setFlash(null); }, false, !loaded, "1:1 原图"),
            button(visible ? "👁️ 隐藏批注" : "👁️ 显示批注", () => setVisible(!visible)),
            button("↶", () => step(false), false, !undo.past.length, "撤销 ⌘Z"),
            button("↷", () => step(true), false, !undo.future.length, "重做 ⌘⇧Z"),
            button("清空", () => { commit([]); setSelected(""); }, false, !items.length),
            button("✕ 关闭", close),
          ),
          h("div", { className: "dbc-review-tools" },
            Object.entries({ select: "选择", hand: "抓手", ...REVIEW_TOOLS }).map(([mode, label], i) =>
              button(`${["V", "H"][i] || i - 1} ${label}`, () => choose(mode), tool === mode)),
            h("span", { className: "dbc-pill-divider" }),
            ANNOT_COLORS.map((c) => h("button", {
              key: c.id, className: "dbc-swatch", style: { background: c.id }, title: c.label,
              "aria-pressed": (styleItem?.color || color) === c.id, disabled: Boolean(busy),
              onClick: () => { setColor(c.id); drawStyle({ color: c.id }); },
            })),
            [2, 4, 8].map((v, i) => button(["细", "中", "粗"][i], () => {
              setStrokeWidth(v); drawStyle({ strokeWidth: v });
            }, (styleItem?.strokeWidth || strokeWidth) === v)),
          ),
          h("div", { className: "dbc-review-body" },
            h("div", {
              ref: stage, className: "dbc-review-stage",
              style: { cursor: tool === "select" ? "default" : tool === "hand" ? "grab" : "crosshair" },
              onPointerDown: startGesture, onPointerMove: updateGesture, onPointerUp: finishGesture,
              onPointerCancel: finishGesture, onLostPointerCapture: finishGesture,
            },
              h("div", { className: "dbc-review-image", style: {
                left, top, width, height, visibility: loaded ? "visible" : "hidden",
                transition: flash ? "left .24s ease, top .24s ease" : "none",
              } },
                h("img", {
                  ref: image, src: buildFileUrl(node.imagePath || node.url), alt: node.title, crossOrigin: "anonymous", draggable: false,
                  onError: () => setError("无法加载原图，请检查文件路径与读取权限"),
                  onLoad: (e) => {
                    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                    const list = normalizeAnnotationsForStorage(node.annotations, w, h);
                    saved.current = list;
                    setItems(list);
                    setSize({ w, h });
                    root.current?.focus({ preventScroll: true });
                  },
                }),
                h("canvas", { ref: overlay }),
                mark && h("span", { key: flash.time, className: "dbc-flash", style: { left: mark.x * width, top: mark.y * height } }),
              ),
              inline && h("input", {
                autoFocus: true, className: "dbc-inline", placeholder: "输入画面文字", maxLength: 500,
                style: { left: clamp(left + inline.point.x * width, 0, Math.max(0, bounds.width - 210)),
                  top: clamp(top + inline.point.y * height, 0, Math.max(0, bounds.height - 40)) },
                onKeyDown: (e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") e.currentTarget.dataset.cancel = "1";
                  if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.currentTarget.blur(); }
                },
                onBlur: confirmText,
              }),
            ),
            h("aside", { className: "dbc-review-panel" },
              h("div", { className: "dbc-review-line" },
                h("strong", null, `待改 ${unresolved.length} / 共 ${items.length}`),
                button("全部", () => setOnlyPending(false), !onlyPending),
                button("仅待改", () => setOnlyPending(true), onlyPending),
              ),
              h("div", { className: "dbc-review-list" },
                !items.length && h("p", null, "点击图面落钉并填写问题。按住空格或鼠标中键拖动画面。"),
                onlyPending && !unresolved.length && items.length > 0 && h("p", null, "所有问题已解决"),
                (onlyPending ? unresolved : items).map((a) => h("div", {
                  key: a.id, className: `dbc-review-row ${selected === a.id ? "is-active" : ""}`,
                  onClick: () => focusItem(a),
                },
                  h("div", { className: "dbc-review-line" },
                    h("strong", { style: { color: a.resolved ? "#4ade80" : a.color } }, `${formatCircled(a.index)} ${REVIEW_TOOLS[a.tool]}`),
                    button(a.resolved ? "✓ 已解决" : "✓", (e) => {
                      e.stopPropagation(); patch(a, { resolved: !a.resolved });
                    }, a.resolved, false, a.resolved ? "重新打开" : "标为已解决"),
                    button("×", (e) => { e.stopPropagation(); remove(a); }, false, false, "删除批注"),
                  ),
                  a.tool === "text" && h("input", {
                    value: a.text, disabled: Boolean(busy), maxLength: 500, placeholder: "画面文字",
                    onChange: (e) => patch(a, { text: e.target.value }, "text-" + a.id),
                    onBlur: () => { history.current.group = ""; },
                  }),
                  h("textarea", {
                    ref: (el) => { if (el) inputs.current.set(a.id, el); else inputs.current.delete(a.id); },
                    rows: 2, value: a.instruction, placeholder: "描述问题或修改要求…", maxLength: 1000, disabled: Boolean(busy),
                    onChange: (e) => patch(a, { instruction: e.target.value }, "description-" + a.id),
                    onBlur: () => { history.current.group = ""; },
                  }),
                )),
              ),
              h("div", { className: "dbc-review-actions" },
                error && h("div", { role: "alert" }, error),
                closing && h("div", { className: "dbc-review-line" }, "批注尚未保存", button("放弃更改", onClose), button("继续编辑", () => setClosing(false))),
                h("textarea", { rows: 2, placeholder: "局部改图补充要求（可选）", value: prompt, onChange: (e) => setPrompt(e.target.value) }),
                extraRefNodes.length > 0 && h("small", null, `另有 ${extraRefNodes.length} 张参考图`),
                h("label", null, h("input", { type: "checkbox", checked: lock, onChange: () => setLock(!lock) }), " 🔒 锁死未标注区域"),
                button(busy ? "处理中…" : "💾 保存批注", () => run("save"), false, !loaded),
                button("💬 发回对话让 AI 看", () => run("chat"), false, !loaded),
                button("🍌 按批注局部改图", () => run("edit"), true, !loaded || !unresolved.length),
                h("div", { className: "dbc-review-line" },
                  button("📋 复制图", () => run("copy"), false, !loaded),
                  button("🖼️ 存审稿图", () => run("store"), false, !loaded),
                ),
              ),
            ),
          ),
        );
      }

      function CompareModal({ beforeNode, afterNode, onClose }) {
        const [split, setSplit] = useState(50);
        const frameRef = useRef(null);
        const draggingRef = useRef(false);

        const updateFromEvent = (clientX) => {
          const rect = frameRef.current?.getBoundingClientRect();
          if (!rect || rect.width <= 0) return;
          const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
          setSplit(pct);
        };

        useEffect(() => {
          const onMove = (e) => {
            if (draggingRef.current) updateFromEvent(e.clientX);
          };
          const onUp = () => {
            draggingRef.current = false;
          };
          const onKey = (e) => {
            if (e.key === "Escape") onClose();
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("keydown", onKey);
          return () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("keydown", onKey);
          };
        }, [onClose]);

        return h(
          "div",
          { className: "dbc-modal-backdrop", onClick: (e) => e.target === e.currentTarget && onClose() },
          h(
            "div",
            { className: "dbc-compare-wrap" },
            h(
              "div",
              {
                ref: frameRef,
                className: "dbc-compare-frame",
                onPointerDown: (e) => {
                  draggingRef.current = true;
                  updateFromEvent(e.clientX);
                },
              },
              h("img", { src: buildFileUrl(beforeNode.imagePath || beforeNode.url), alt: "原图" }),
              h(
                "div",
                { className: "dbc-compare-after", style: { clipPath: `inset(0 0 0 ${split}%)` } },
                h("img", { src: buildFileUrl(afterNode.imagePath || afterNode.url), alt: "成品" }),
              ),
              h("div", { className: "dbc-compare-tag", style: { left: "12px" } }, "原图"),
              h("div", { className: "dbc-compare-tag", style: { right: "12px" } }, "成品"),
              h(
                "div",
                { className: "dbc-compare-divider", style: { left: `${split}%` } },
                h("div", { className: "dbc-compare-knob" }, "⇄"),
              ),
            ),
            h(
              "button",
              {
                className: "dbc-pill-btn",
                style: {
                  background: "rgba(24,24,28,0.88)",
                  color: "#f4f4f5",
                  border: "1px solid rgba(255,255,255,0.16)",
                },
                onClick: onClose,
              },
              "✕ 关闭对比",
            ),
          ),
        );
      }

      function ProviderConfigModal({ initialConfig, onClose, onSaved }) {
        const [profiles, setProfiles] = useState(() =>
          (initialConfig?.openaiProfiles || []).map((p) => ({
            ...p,
            apiKeyInput: "",
            clearApiKey: false,
          })),
        );
        const [activeId, setActiveId] = useState(
          initialConfig?.activeOpenAiProfileId || initialConfig?.openaiProfiles?.[0]?.id || "",
        );
        const [mcpUrl, setMcpUrl] = useState(initialConfig?.browserOsMcpUrl || "http://127.0.0.1:9010/mcp");
        const [saving, setSaving] = useState(false);

        const updateProfile = (idx, patch) => {
          setProfiles((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
        };

        const addCustomProfile = () => {
          const newId = `custom-${Date.now().toString(36).slice(-5)}`;
          const next = {
            id: newId,
            name: "自定义接口",
            baseUrl: "https://api.openai.com/v1",
            model: "gpt-image-1",
            supportsEdit: true,
            hasApiKey: false,
            apiKeyMasked: "",
            apiKeyInput: "",
            clearApiKey: false,
          };
          setProfiles((prev) => [...prev, next]);
          setActiveId(newId);
        };

        const removeProfile = (idx) => {
          setProfiles((prev) => {
            if (prev.length <= 1) return prev;
            const target = prev[idx];
            const rest = prev.filter((_, i) => i !== idx);
            if (target && target.id === activeId && rest[0]) {
              setActiveId(rest[0].id);
            }
            return rest;
          });
        };

        const handleSave = async () => {
          setSaving(true);
          try {
            const payload = {
              activeOpenAiProfileId: activeId,
              browserOsMcpUrl: mcpUrl.trim(),
              openaiProfiles: profiles.map((p) => ({
                id: p.id,
                name: p.name,
                baseUrl: p.baseUrl,
                model: p.model,
                supportsEdit: Boolean(p.supportsEdit),
                apiKey: p.apiKeyInput ? p.apiKeyInput.trim() : undefined,
                clearApiKey: Boolean(p.clearApiKey),
              })),
            };
            const resp = await fetch(apiUrl("/plugins/banana-canvas/providers-config"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            const data = await resp.json();
            if (!data?.ok) {
              alert(data?.error || "保存通道配置失败");
              return;
            }
            onSaved(data.config);
            onClose();
          } finally {
            setSaving(false);
          }
        };

        const cardStyle = {
          width: "min(680px, 92vw)",
          maxHeight: "84vh",
          overflowY: "auto",
          background: "rgba(22, 23, 28, 0.96)",
          color: "#f4f4f5",
          border: "1px solid rgba(255,255,255,0.14)",
          borderRadius: "16px",
          padding: "20px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        };
        const inputStyle = {
          width: "100%",
          boxSizing: "border-box",
          padding: "7px 10px",
          borderRadius: "8px",
          border: "1px solid rgba(255,255,255,0.16)",
          background: "rgba(255,255,255,0.06)",
          color: "#f4f4f5",
          fontSize: "12px",
          outline: "none",
        };

        return h(
          "div",
          {
            className: "dbc-modal-backdrop",
            onClick: (e) => {
              if (e.target === e.currentTarget) onClose();
            },
          },
          h(
            "div",
            { style: cardStyle, onClick: (e) => e.stopPropagation() },
            h(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              h("div", { style: { fontSize: "15px", fontWeight: 600 } }, "⚙ 多引擎生图通道配置"),
              h("button", { className: "dbc-pill-btn", onClick: onClose }, "✕"),
            ),
            h(
              "div",
              { style: { fontSize: "12px", color: "#a1a1aa", lineHeight: 1.5 } },
              "支持 OpenAI 官方 GPT Image、火山豆包 Seedream、硅基流动 FLUX 及任意 OpenAI 兼容中转站。密钥仅存于本机（0600 权限），页面不回显明文。",
            ),
            profiles.map((p, idx) =>
              h(
                "div",
                {
                  key: p.id,
                  style: {
                    padding: "12px",
                    borderRadius: "12px",
                    border:
                      p.id === activeId
                        ? "1px solid rgba(99,102,241,0.75)"
                        : "1px solid rgba(255,255,255,0.10)",
                    background: "rgba(255,255,255,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "8px" } },
                  h("input", {
                    type: "radio",
                    name: "dbc-active-profile",
                    checked: p.id === activeId,
                    onChange: () => setActiveId(p.id),
                    title: "设为默认预设",
                  }),
                  h("input", {
                    style: { ...inputStyle, flex: 1, fontWeight: 600 },
                    value: p.name,
                    placeholder: "预设名称",
                    onChange: (e) => updateProfile(idx, { name: e.target.value }),
                  }),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: "11px",
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: p.hasApiKey ? "rgba(34,197,94,0.18)" : "rgba(245,158,11,0.16)",
                        color: p.hasApiKey ? "#86efac" : "#fcd34d",
                      },
                    },
                    p.hasApiKey ? `已配 (${p.apiKeyMasked})` : "未配密钥",
                  ),
                  profiles.length > 1
                    ? h(
                        "button",
                        {
                          className: "dbc-pill-btn",
                          onClick: () => removeProfile(idx),
                          title: "删除预设",
                        },
                        "删",
                      )
                    : null,
                ),
                h(
                  "div",
                  { style: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "8px" } },
                  h("input", {
                    style: inputStyle,
                    value: p.baseUrl,
                    placeholder: "接口地址，如 https://api.openai.com/v1",
                    onChange: (e) => updateProfile(idx, { baseUrl: e.target.value }),
                  }),
                  h("input", {
                    style: inputStyle,
                    value: p.model,
                    placeholder: "模型名，如 gpt-image-1",
                    onChange: (e) => updateProfile(idx, { model: e.target.value }),
                  }),
                ),
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", gap: "8px" } },
                  h("input", {
                    type: "password",
                    style: { ...inputStyle, flex: 1 },
                    value: p.apiKeyInput,
                    placeholder: p.hasApiKey ? `留空保持现有密钥（${p.apiKeyMasked}）` : "输入 API Key（sk-...）",
                    onChange: (e) => updateProfile(idx, { apiKeyInput: e.target.value, clearApiKey: false }),
                  }),
                  h(
                    "label",
                    { style: { fontSize: "11px", display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" } },
                    h("input", {
                      type: "checkbox",
                      checked: Boolean(p.supportsEdit),
                      onChange: (e) => updateProfile(idx, { supportsEdit: e.target.checked }),
                    }),
                    "支持改图",
                  ),
                ),
              ),
            ),
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px" } },
              h("span", { style: { fontSize: "12px", color: "#a1a1aa", whiteSpace: "nowrap" } }, "BrowserOS MCP："),
              h("input", {
                style: { ...inputStyle, flex: 1 },
                value: mcpUrl,
                placeholder: "http://127.0.0.1:9200/mcp",
                onChange: (e) => setMcpUrl(e.target.value),
              }),
            ),
            h(
              "div",
              { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" } },
              h("button", { className: "dbc-pill-btn", onClick: addCustomProfile }, "+ 新增接口预设"),
              h(
                "div",
                { style: { display: "flex", gap: "8px" } },
                h("button", { className: "dbc-pill-btn", onClick: onClose }, "取消"),
                h(
                  "button",
                  {
                    className: "dbc-send-btn",
                    disabled: saving,
                    onClick: () => void handleSave(),
                  },
                  saving ? "保存中…" : "保存配置",
                ),
              ),
            ),
          ),
        );
      }

      function CropModal({ node, onClose, onConfirm }) {
        const imgRef = useRef(null);
        const dragRef = useRef(null);
        const [ratioId, setRatioId] = useState("free");
        const [imgBox, setImgBox] = useState({ w: 0, h: 0, natW: 0, natH: 0 });
        const [crop, setCrop] = useState({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }); // 归一化 0~1
        const [busy, setBusy] = useState(false);

        const activeRatioObj = CROP_RATIO_OPTIONS.find((r) => r.id === ratioId) || CROP_RATIO_OPTIONS[0];

        const applyRatio = (nextRatioId) => {
          setRatioId(nextRatioId);
          const spec = CROP_RATIO_OPTIONS.find((r) => r.id === nextRatioId);
          if (!spec || !spec.ratio || !imgBox.w || !imgBox.h) return;
          const imgAspect = imgBox.w / imgBox.h;
          const targetNormRatio = spec.ratio / imgAspect;
          let nw = 0.8;
          let nh = nw / targetNormRatio;
          if (nh > 0.85) {
            nh = 0.85;
            nw = nh * targetNormRatio;
          }
          if (nw > 0.9) {
            nw = 0.9;
            nh = nw / targetNormRatio;
          }
          setCrop({
            x: Math.max(0, (1 - nw) / 2),
            y: Math.max(0, (1 - nh) / 2),
            w: Math.min(1, nw),
            h: Math.min(1, nh),
          });
        };

        const handlePointerMove = (e) => {
          const d = dragRef.current;
          if (!d || !imgBox.w || !imgBox.h) return;
          const dx = (e.clientX - d.startX) / imgBox.w;
          const dy = (e.clientY - d.startY) / imgBox.h;
          if (d.mode === "move") {
            const nx = Math.max(0, Math.min(1 - d.orig.w, d.orig.x + dx));
            const ny = Math.max(0, Math.min(1 - d.orig.h, d.orig.y + dy));
            setCrop({ ...d.orig, x: nx, y: ny });
          } else if (d.mode === "resize") {
            let nw = Math.max(0.08, Math.min(1 - d.orig.x, d.orig.w + dx));
            let nh = Math.max(0.08, Math.min(1 - d.orig.y, d.orig.h + dy));
            if (activeRatioObj.ratio > 0) {
              const targetNormRatio = activeRatioObj.ratio / (imgBox.w / imgBox.h);
              nh = nw / targetNormRatio;
              if (d.orig.y + nh > 1) {
                nh = 1 - d.orig.y;
                nw = nh * targetNormRatio;
              }
            }
            setCrop({ x: d.orig.x, y: d.orig.y, w: nw, h: nh });
          }
        };

        const handlePointerUp = () => {
          dragRef.current = null;
        };

        const outW = imgBox.natW ? Math.max(1, Math.round(crop.w * imgBox.natW)) : 0;
        const outH = imgBox.natH ? Math.max(1, Math.round(crop.h * imgBox.natH)) : 0;

        const handleConfirmCrop = async () => {
          const imgEl = imgRef.current;
          if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight || busy) return;
          setBusy(true);
          try {
            const sx = Math.round(crop.x * imgEl.naturalWidth);
            const sy = Math.round(crop.y * imgEl.naturalHeight);
            const sw = Math.max(16, Math.round(crop.w * imgEl.naturalWidth));
            const sh = Math.max(16, Math.round(crop.h * imgEl.naturalHeight));
            const off = document.createElement("canvas");
            off.width = sw;
            off.height = sh;
            const ctx2d = off.getContext("2d");
            ctx2d.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sw, sh);
            const dataUrl = off.toDataURL("image/png");
            await onConfirm(dataUrl, { width: sw, height: sh });
          } finally {
            setBusy(false);
          }
        };

        return h(
          "div",
          {
            className: "dbc-modal-backdrop",
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerUp,
            onClick: (e) => {
              if (e.target === e.currentTarget) onClose();
            },
          },
          h(
            "div",
            { className: "dbc-crop-modal", onClick: (e) => e.stopPropagation() },
            h(
              "div",
              { className: "dbc-crop-bar" },
              h(
                "div",
                { className: "dbc-crop-ratios" },
                CROP_RATIO_OPTIONS.map((opt) =>
                  h(
                    "button",
                    {
                      key: opt.id,
                      className: `dbc-pill-btn ${ratioId === opt.id ? "dbc-pill-btn--active" : ""}`,
                      onClick: () => applyRatio(opt.id),
                    },
                    opt.label,
                  ),
                ),
                outW && outH
                  ? h(
                      "span",
                      { style: { marginLeft: "8px", fontSize: "11.5px", color: "var(--dbc-text-muted)" } },
                      `${outW} × ${outH} px`,
                    )
                  : null,
              ),
              h(
                "div",
                { style: { display: "inline-flex", gap: "6px" } },
                h("button", { className: "dbc-pill-btn", onClick: onClose }, "取消"),
                h(
                  "button",
                  {
                    className: "dbc-pill-btn dbc-pill-btn--active",
                    disabled: busy || !outW,
                    onClick: () => void handleConfirmCrop(),
                  },
                  busy ? "裁剪中…" : "确认裁剪",
                ),
              ),
            ),
            h(
              "div",
              { className: "dbc-crop-stage" },
              h(
                "div",
                { className: "dbc-crop-wrap" },
                h("img", {
                  ref: imgRef,
                  src: buildFileUrl(node.imagePath || node.url),
                  crossOrigin: "anonymous",
                  alt: node.title || "待裁剪图片",
                  onLoad: (e) => {
                    const el = e.currentTarget;
                    const rect = el.getBoundingClientRect();
                    setImgBox({
                      w: rect.width,
                      h: rect.height,
                      natW: el.naturalWidth || node.width || 0,
                      natH: el.naturalHeight || node.height || 0,
                    });
                  },
                }),
                imgBox.w > 0
                  ? h(
                      "div",
                      {
                        className: "dbc-crop-box",
                        style: {
                          left: `${crop.x * 100}%`,
                          top: `${crop.y * 100}%`,
                          width: `${crop.w * 100}%`,
                          height: `${crop.h * 100}%`,
                        },
                        onPointerDown: (e) => {
                          e.stopPropagation();
                          dragRef.current = { mode: "move", startX: e.clientX, startY: e.clientY, orig: crop };
                        },
                      },
                      h("div", {
                        className: "dbc-crop-handle",
                        onPointerDown: (e) => {
                          e.stopPropagation();
                          dragRef.current = { mode: "resize", startX: e.clientX, startY: e.clientY, orig: crop };
                        },
                      }),
                    )
                  : null,
              ),
            ),
          ),
        );
      }

      return function BananaCanvasPanel(props) {
        const propSessionId = props?.scope?.sessionId || props?.sessionId || "";
        const propImagePath = props?.initialImagePath || props?.tab?.path || props?.path || "";
        const [sessionId, setSessionId] = useState(() => propSessionId || detectCurrentSessionId());
        const [pendingImagePath, setPendingImagePath] = useState(() => propImagePath);
        const [pendingNonce, setPendingNonce] = useState(0);
        useEffect(() => {
          if (propImagePath) {
            setPendingImagePath(propImagePath);
            setPendingNonce((n) => n + 1);
          }
        }, [propImagePath]);
        useEffect(() => {
          if (typeof window === "undefined") return undefined;
          const onOpenImg = (ev) => {
            const detail = ev?.detail || {};
            if (!detail.imagePath) return;
            if (detail.sessionId && detail.sessionId !== sessionId) return;
            handledInitialKeyRef.current = "";
            setPendingImagePath(detail.imagePath);
            setPendingNonce((n) => n + 1);
          };
          window.addEventListener(OPEN_IMAGE_EVENT, onOpenImg);
          return () => window.removeEventListener(OPEN_IMAGE_EVENT, onOpenImg);
        }, [sessionId]);
        const [stateLoaded, setStateLoaded] = useState(false);
        const [viewport, setViewport] = useState({ x: 48, y: 48, zoom: 1 });
        const [nodes, setNodes] = useState([]);
        const [edges, setEdges] = useState([]);
        const [frames, setFrames] = useState([]);
        const [settings, setSettings] = useState({
          provider: "auto",
          localaiPreset: "qwen21",
          openaiProfileId: "",
          model: "nano3",
          aspect: "1:1",
          count: 1,
          thinkingLevel: "",
          projectId: "",
          workspaceDir: "",
        });
        const [health, setHealth] = useState(null);
        const [showConfigModal, setShowConfigModal] = useState(false);
        const [selectedIds, setSelectedIds] = useState([]);
        const [promptText, setPromptText] = useState("");
        const [activeJobs, setActiveJobs] = useState([]);
        const [failedJobs, setFailedJobs] = useState([]);
        const [nowTick, setNowTick] = useState(() => Date.now());
        const [fullscreen, setFullscreen] = useState(Boolean(props?.initialFullscreen));
        const [dragOver, setDragOver] = useState(false);
        const [panning, setPanning] = useState(false);
        const [annotatingNodeId, setAnnotatingNodeId] = useState("");
        const [comparePair, setComparePair] = useState(null);
        const [tool, setTool] = useState("v");
        const [showPins, setShowPins] = useState(true);
        const [showMap, setShowMap] = useState(false);
        const [marquee, setMarquee] = useState(null);
        const [focusAnnotation, setFocusAnnotation] = useState("");
        const [pinDraft, setPinDraft] = useState(null);
        const [editingNode, setEditingNode] = useState("");
        const [inspector, setInspector] = useState(false);
        const [menu, setMenu] = useState(null);
        const [reviewSaving, setReviewSaving] = useState(false);
        const history = useRef({ past: [], future: [] });
        const gesture = useRef(null);
        const reviewBusy = useRef(false);
        const queuedStates = useRef(new Set());
        const [upscaleMenuNodeId, setUpscaleMenuNodeId] = useState("");
        const [hoveredEdge, setHoveredEdge] = useState(null);
        const [toast, setToast] = useState("");
        const [cutoutBusyId, setCutoutBusyId] = useState("");
        const [svgBusyId, setSvgBusyId] = useState("");
        const [blendBarOpen, setBlendBarOpen] = useState(false);
        const [blendPrompt, setBlendPrompt] = useState("");
        const [blendBusy, setBlendBusy] = useState(false);
        const [showRawNodeIds, setShowRawNodeIds] = useState({});
        const [videoBarOpen, setVideoBarOpen] = useState(false);
        const [videoPrompt, setVideoPrompt] = useState("");
        const [videoModel, setVideoModel] = useState("omni-1.2-flash");
        const [videoAspect, setVideoAspect] = useState("16:9");
        const [videoDuration, setVideoDuration] = useState(5);
        const [videoBusy, setVideoBusy] = useState(false);
        const [croppingNodeId, setCroppingNodeId] = useState("");
        const [editingFrameId, setEditingFrameId] = useState("");
        const [editingFrameTitle, setEditingFrameTitle] = useState("");
        const [exportZipBusy, setExportZipBusy] = useState(false);
        const [contactSheetBusy, setContactSheetBusy] = useState(false);
        const [arrangeBusy, setArrangeBusy] = useState(false);
        const [generateBusy, setGenerateBusy] = useState(false);

        const stageRef = useRef(null);
        const fileInputRef = useRef(null);
        const bounds = useBox(stageRef);
        const mapDragRef = useRef(null);
        const promptRef = useRef(null);
        const videoElsRef = useRef(new Map());
        const pendingStitchMapRef = useRef(new Map());
        const saveTimerRef = useRef(null);
        const pendingSaveRef = useRef(null);
        const toastTimerRef = useRef(null);
        const spacePressedRef = useRef(false);
        const handledInitialKeyRef = useRef("");
        const activeSessionRef = useRef(sessionId);
        activeSessionRef.current = sessionId;
        const mountedRef = useRef(true);
        const generateBusyRef = useRef(false);
        const upscaleBusyRef = useRef(false);
        const latestStateRef = useRef({ viewport, nodes, edges, frames, settings });
        const revisionRef = useRef(0);
        const revisionsBySessionRef = useRef(new Map());
        const loadedSessionRef = useRef("");
        const sessionEpochRef = useRef(0);
        const saveQueueRef = useRef(Promise.resolve());
        latestStateRef.current = { viewport, nodes, edges, frames, settings };

        useEffect(() => {
          mountedRef.current = true;
          return () => {
            mountedRef.current = false;
            if (saveTimerRef.current) {
              clearTimeout(saveTimerRef.current);
              saveTimerRef.current = null;
            }
            if (toastTimerRef.current) {
              clearTimeout(toastTimerRef.current);
              toastTimerRef.current = null;
            }
          };
        }, []);

        const models = health?.models?.length ? health.models : DEFAULT_MODELS;
        const currentModelSpec = useMemo(
          () => models.find((m) => m.id === settings.model) || models[0],
          [models, settings.model],
        );

        const showToast = useCallback((msg) => {
          if (!mountedRef.current) return;
          setToast(msg);
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => {
            toastTimerRef.current = null;
            if (mountedRef.current) setToast("");
          }, 2600);
        }, []);

        useEffect(() => {
          ensureStyles();
        }, []);

        useEffect(() => {
          if (propSessionId && propSessionId !== sessionId) {
            setSessionId(propSessionId);
          }
        }, [propSessionId, sessionId]);

        const enqueueWrite = useCallback((write) => {
          const next = saveQueueRef.current.catch(() => {}).then(write);
          saveQueueRef.current = next;
          return next;
        }, []);

        const flushSaveState = useCallback((keepalive = false) => {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
          const payload = pendingSaveRef.current;
          if (!payload) return saveQueueRef.current;
          pendingSaveRef.current = null;
          queuedStates.current.add(payload);
          return enqueueWrite(async () => {
            try {
              const sid = payload.sessionId;
              payload.expectedRevision = revisionsBySessionRef.current.get(sid) ?? revisionRef.current;
              const body = JSON.stringify(payload);
              const resp = await fetch(apiUrl("/plugins/banana-canvas/state"), {
                method: "POST", keepalive: keepalive && body.length < 32000,
                headers: { "Content-Type": "application/json" }, body,
              });
              const result = await resp.json();
              if (resp.status === 409) throw new Error("画布已在其他窗口更新，请重新加载后再保存。");
              if (!resp.ok || !result.state) throw new Error(result.error || "画布保存失败");
              const revision = Number(result.state.stateRevision || 0);
              revisionsBySessionRef.current.set(sid, revision);
              if (activeSessionRef.current === sid) revisionRef.current = revision;
            } finally {
              queuedStates.current.delete(payload);
            }
          });
        }, [enqueueWrite]);

        const scheduleSaveState = useCallback(
          (nextViewport, nextNodes, nextEdges, nextSettings, nextFrames) => {
            if (!stateLoaded || loadedSessionRef.current !== sessionId || activeSessionRef.current !== sessionId) return;
            const snap = latestStateRef.current;
            const next = {
              viewport: nextViewport ?? snap.viewport,
              nodes: nextNodes ?? snap.nodes,
              edges: nextEdges ?? snap.edges,
              frames: nextFrames ?? snap.frames,
              settings: nextSettings ?? snap.settings,
            };
            pendingSaveRef.current = { ...next, sessionId };
            latestStateRef.current = next;
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = setTimeout(() => {
              flushSaveState().catch((err) => showToast(err.message || "画布保存失败"));
            }, 320);
          }, [sessionId, showToast, stateLoaded, flushSaveState],
        );

        const updateScene = useCallback((changes, previous = latestStateRef.current, remember = true) => {
          if (activeSessionRef.current !== sessionId || loadedSessionRef.current !== sessionId) return;
          const next = { ...latestStateRef.current, ...changes };
          if (remember) recordHistory(history.current, canvasSnapshot(previous));
          setNodes(next.nodes);
          setEdges(next.edges);
          setFrames(next.frames);
          scheduleSaveState(next.viewport, next.nodes, next.edges, next.settings, next.frames);
        }, [sessionId, scheduleSaveState]);

        function undoScene(redo) {
          const snap = latestStateRef.current;
          const next = stepHistory(history.current, canvasSnapshot(snap), redo);
          if (!next) return;
          updateScene(next, snap, false);
          setSelectedIds((ids) => ids.filter((id) => next.nodes.some((n) => n.id === id)));
          setMenu(null);
          setPinDraft(null);
        }

        function changeNode(id, patch) {
          const list = latestStateRef.current.nodes;
          updateScene({ nodes: list.map((n) => n.id === id ? { ...n, ...patch } : n) });
        }

        function openReview(node, focus = "") {
          setMenu(null);
          setPinDraft(null);
          setFocusAnnotation(focus);
          setAnnotatingNodeId(node.id);
        }

        function isCurrent(epoch) {
          return mountedRef.current && epoch === sessionEpochRef.current && sessionId === activeSessionRef.current;
        }

        async function saveReview(node, list, png) {
          if (reviewBusy.current) throw new Error("正在保存批注");
          const epoch = sessionEpochRef.current;
          const initial = latestStateRef.current.nodes.find((n) => n.id === node.id);
          if (!initial || !isCurrent(epoch)) throw new Error("当前图像已切换");
          reviewBusy.current = true;
          setReviewSaving(true);
          try {
            if (list.length && !png) {
              const img = await loadHtmlImage(buildFileUrl(node.imagePath || node.url));
              list = normalizeAnnotationsForStorage(list, img.naturalWidth, img.naturalHeight);
              png = reviewPng(img, list);
            }
            if (!isCurrent(epoch)) throw new Error("当前会话已切换");
            // 先让刚导入、克隆的节点落盘。批注与整图写入共享队列，在执行时读取版本号。
            const prior = flushSaveState();
            return await enqueueWrite(async () => {
              await prior;
              if (!isCurrent(epoch)) throw new Error("当前会话已切换");
              const resp = await fetch(apiUrl("/plugins/banana-canvas/annotations-save"), {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  sessionId, nodeId: node.id, expectedRevision: revisionsBySessionRef.current.get(sessionId) ?? revisionRef.current,
                  annotations: list, annotatedPreviewDataUrl: list.length ? png : undefined, clearPreview: !list.length,
                }),
              });
              const data = await resp.json();
              if (resp.status === 409) throw new Error("画布已在其他窗口更新，批注未覆盖，请重新加载。");
              if (!resp.ok || !data.ok || !data.node) throw new Error(data.error || "保存批注失败");
              const revision = Number(data.stateRevision);
              revisionsBySessionRef.current.set(sessionId, revision);
              const { annotations, annotatedPreviewPath, annotatedPreviewUrl, annotationsUpdatedAt } = data.node;
              const merge = (nodes) => nodes.map((n) => n.id === node.id
                ? { ...n, annotations, annotatedPreviewPath, annotatedPreviewUrl, annotationsUpdatedAt } : n);
              // 等待请求期间新产生的布局保存也必须带上刚落盘的批注。
              for (const queued of [...queuedStates.current, pendingSaveRef.current]) {
                if (queued?.sessionId === sessionId) queued.nodes = merge(queued.nodes);
              }
              if (!isCurrent(epoch)) throw new Error("当前会话已切换");
              revisionRef.current = revision;
              const snap = latestStateRef.current;
              const next = merge(snap.nodes);
              // 布局历史独立于审稿台历史，撤销移动时不回滚已保存的审稿意见。
              for (const entry of [...history.current.past, ...history.current.future]) entry.nodes = merge(entry.nodes);
              latestStateRef.current = { ...snap, nodes: next };
              setNodes(next);
              return data.node;
            });
          } finally {
            if (isCurrent(epoch)) {
              reviewBusy.current = false;
              setReviewSaving(false);
            }
          }
        }

        async function saveQuickPin(instruction) {
          if (!pinDraft || reviewBusy.current) return;
          const node = latestStateRef.current.nodes.find((n) => n.id === pinDraft.id);
          if (!node) return;
          try {
            await saveReview(node, [...(node.annotations || []), {
              id: uid("ann"), tool: "pin", point: pinDraft.point, color: "#ef4444", strokeWidth: 4,
              instruction, createdAt: Date.now(),
            }]);
            setPinDraft(null);
            showToast("图钉已保存");
          } catch (err) { showToast(err.message); }
        }

        async function storeReview(node, dataUrl) {
          const epoch = sessionEpochRef.current;
          const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId, dataUrl, fileName: "review.png" }),
          });
          const data = await resp.json();
          if (!isCurrent(epoch)) throw new Error("当前会话已切换");
          if (!data?.ok) throw new Error(data?.error || "保存审稿图失败");
          const snap = latestStateRef.current;
          const parent = snap.nodes.find((n) => n.id === node.id);
          if (!parent) throw new Error("原图已移除");
          const child = {
            id: uid("node"), kind: "image", title: `${parent.title || "图片"} · 审稿图`,
            imagePath: data.path, url: data.url, width: data.width, height: data.height,
            x: parent.x + cardWidthOf(parent) + 80, y: parent.y,
            cardWidth: cardWidthOf(parent), parentNodeId: parent.id, parentId: parent.id,
            zIndex: Math.max(0, ...snap.nodes.map(layerOf)) + 1, createdAt: Date.now(),
          };
          child.cardHeight = getCardHeight(child);
          const edge = { id: uid("edge"), from: parent.id, to: child.id, kind: "review", prompt: "审稿图", createdAt: Date.now() };
          updateScene({ nodes: [...snap.nodes, child], edges: [...snap.edges, edge] });
          await flushSaveState();
          if (isCurrent(epoch)) showToast("审稿图已贴在原图右侧");
        }

        const focusNodeInViewport = useCallback(
          (node, nextNodesOverride, nextEdgesOverride, nextSettingsOverride, original = false) => {
            if (!node) return;
            const rect = stageRef.current?.getBoundingClientRect();
            const stageW = rect && rect.width > 120 ? rect.width : 840;
            const stageH = rect && rect.height > 120 ? rect.height : 640;
            const cardW = Number(node.cardWidth) || 280;
            const cardH = getCardHeight(node);
            const availW = Math.max(96, stageW - 60);
            const availH = Math.max(96, stageH - 200);
            const zoom = original ? computeOneToOneZoom(node)
              : clamp(0.84 * Math.min(availW / cardW, availH / cardH), 0.2, 3);
            const nextVp = {
              x: Math.round(30 + (stageW - cardW * zoom) / 2 - (Number(node.x) || 0) * zoom),
              y: Math.round((stageH - 70 - cardH * zoom) / 2 - (Number(node.y) || 0) * zoom),
              zoom,
            };
            setViewport(nextVp);
            const st = latestStateRef.current;
            scheduleSaveState(
              nextVp,
              nextNodesOverride || st.nodes,
              nextEdgesOverride || st.edges,
              nextSettingsOverride || st.settings,
            );
          },
          [scheduleSaveState],
        );

        const loadState = useCallback(async (sid, signal) => {
          let loaded = false;
          try {
            const resp = await fetch(
              apiUrl(`/plugins/banana-canvas/state?sessionId=${encodeURIComponent(sid)}`),
              signal ? { signal } : undefined,
            );
            const data = await resp.json();
            if (signal?.aborted || !mountedRef.current || activeSessionRef.current !== sid) return;
            if (!resp.ok || !data?.ok || !data.state || data.state.sessionId !== sid) return;
            if (data?.ok && data.state) {
              revisionRef.current = Number(data.state.stateRevision || 0);
              revisionsBySessionRef.current.set(sid, revisionRef.current);
              loadedSessionRef.current = sid;
              loaded = true;
              setViewport(data.state.viewport || { x: 48, y: 48, zoom: 1 });
              setNodes(Array.isArray(data.state.nodes) ? data.state.nodes : []);
              setEdges(Array.isArray(data.state.edges) ? data.state.edges : []);
              setFrames(Array.isArray(data.state.frames) ? data.state.frames : []);
              if (data.state.settings) {
                setSettings((prev) => ({ ...prev, ...data.state.settings }));
              }
            }
          } catch {} finally {
            if (loaded && !signal?.aborted && mountedRef.current && activeSessionRef.current === sid) {
              setStateLoaded(true);
            }
          }
        }, []);

        const refreshHealth = useCallback(async (signal) => {
          try {
            const resp = await fetch(apiUrl("/plugins/banana-canvas/health"), signal ? { signal } : undefined);
            const data = await resp.json();
            if (!signal?.aborted && mountedRef.current) {
              setHealth(data);
            }
          } catch {}
        }, []);

        useEffect(() => {
          setFailedJobs([]);
        }, [sessionId]);

        useEffect(() => {
          sessionEpochRef.current += 1;
          gesture.current = null;
          history.current = { past: [], future: [] };
          reviewBusy.current = false;
          pendingStitchMapRef.current.clear();
          setActiveJobs([]); setSelectedIds([]); setMenu(null); setMarquee(null);
          setReviewSaving(false); setPinDraft(null); setEditingNode("");
          setAnnotatingNodeId(""); setCroppingNodeId(""); setComparePair(null);
          const controller = new AbortController();
          if (saveTimerRef.current) {
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
          }
          setStateLoaded(false);
          loadedSessionRef.current = "";
          revisionRef.current = 0;
          latestStateRef.current = { viewport: { x: 48, y: 48, zoom: 1 }, nodes: [], edges: [], frames: [], settings: latestStateRef.current.settings };
          setNodes([]); setEdges([]); setFrames([]);
          void loadState(sessionId, controller.signal);
          void refreshHealth(controller.signal);
          fetch(apiUrl(`/plugins/banana-canvas/jobs?sessionId=${encodeURIComponent(sessionId)}`), {
            signal: controller.signal,
          })
            .then((r) => r.json())
            .then((d) => {
              if (controller.signal.aborted || !mountedRef.current || activeSessionRef.current !== sessionId) return;
              if (d?.ok && Array.isArray(d.jobs)) {
                setActiveJobs(d.jobs.filter((j) => j.status === "queued" || j.status === "running"));
              }
            })
            .catch(() => {});
          return () => {
            controller.abort();
            if (saveTimerRef.current) {
              clearTimeout(saveTimerRef.current);
              saveTimerRef.current = null;
            }
            if (pendingSaveRef.current?.sessionId === sessionId) void flushSaveState(true).catch(() => {});
          };
        }, [sessionId, loadState, refreshHealth, flushSaveState]);

        // 右侧栏点开图片 / 右键在画布中打开：即刻定位或直登并居中聚焦
        useEffect(() => {
          if (!stateLoaded || !pendingImagePath) return;
          const targetRaw = String(pendingImagePath || "").trim();
          if (!targetRaw) return;
          const isDataUrl = targetRaw.startsWith("data:image/");
          const targetNorm = isDataUrl ? targetRaw : normalizePath(targetRaw);
          if (!targetNorm) return;
          const key = `${sessionId}::${targetNorm}::${pendingNonce}`;
          if (handledInitialKeyRef.current === key) return;
          handledInitialKeyRef.current = key;

          const currentNodes = latestStateRef.current.nodes || [];
          const existing = isDataUrl
            ? null
            : currentNodes.find((n) => normalizePath(n.imagePath) === targetNorm);
          if (existing) {
            setSelectedIds([existing.id]);
            requestAnimationFrame(() => focusNodeInViewport(existing));
            return;
          }

          let cancelled = false;
          (async () => {
            try {
              const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  isDataUrl
                    ? { sessionId, dataUrl: targetNorm, fileName: `image-${Date.now()}.png` }
                    : { sessionId, localPath: targetNorm },
                ),
              });
              const data = await resp.json();
              if (cancelled || !data?.ok) {
                if (!cancelled && data?.error) showToast(data.error);
                return;
              }
              const prev = latestStateRef.current.nodes || [];
              const existingAgain = prev.find(
                (n) => normalizePath(n.imagePath) === normalizePath(data.path),
              );
              if (existingAgain) {
                setSelectedIds([existingAgain.id]);
                requestAnimationFrame(() => focusNodeInViewport(existingAgain));
                return;
              }

              const cardWidth = computeInitialCardWidth(data.width, data.height);
              const cardHeight = getCardHeight({ ...data, cardWidth });
              let x = 120;
              let y = 100;
              if (prev.length > 0) {
                const maxRight = Math.max(...prev.map((n) => (Number(n.x) || 0) + (Number(n.cardWidth) || 280)));
                x = Math.round(maxRight + 96);
                y = Number(prev[prev.length - 1]?.y) || 100;
              }
              const fileName = data.fileName || targetNorm.split("/").pop() || "图片";
              const newNode = {
                id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                kind: "image",
                title: fileName,
                imagePath: data.path,
                url: data.url,
                width: data.width || 0,
                height: data.height || 0,
                x,
                y,
                cardWidth,
                cardHeight,
                createdAt: Date.now(),
              };
              const nextNodes = [...prev, newNode];
              updateScene({ nodes: nextNodes });
              setSelectedIds([newNode.id]);
              focusNodeInViewport(newNode, nextNodes);
            } catch {
              if (!cancelled) showToast("加载图片失败");
            }
          })();

          return () => {
            cancelled = true;
          };
        }, [stateLoaded, pendingImagePath, pendingNonce, sessionId, focusNodeInViewport, showToast, updateScene]);

        // 轮询运行中任务（带防重入锁、AbortController 取消与会话隔离）
        useEffect(() => {
          if (activeJobs.length === 0) return undefined;
          const controller = new AbortController();
          let inFlight = false;
          const pollOnce = async () => {
            if (inFlight || controller.signal.aborted) return;
            inFlight = true;
            try {
              if (mountedRef.current) setNowTick(Date.now());
              let anyFinished = false;
              let anyUpdated = false;
              const newlyFailed = [];
              const remaining = [];
              for (const job of activeJobs) {
                if (controller.signal.aborted) return;
                try {
                  const resp = await fetch(apiUrl(`/plugins/banana-canvas/job?id=${encodeURIComponent(job.id)}`), {
                    signal: controller.signal,
                  });
                  const data = await resp.json();
                  const latest = data?.job;
                  if (!latest) continue;
                  if (latest.status === "completed") {
                    anyFinished = true;
                    const stitchMeta = pendingStitchMapRef.current.get(latest.id);
                    if (stitchMeta && Array.isArray(latest.createdNodeIds) && latest.createdNodeIds.length > 0) {
                      pendingStitchMapRef.current.delete(latest.id);
                      const outputs = Array.isArray(latest.outputs) ? latest.outputs : [];
                      {
                        let stitchedOk = 0;
                        for (let idx = 0; idx < latest.createdNodeIds.length; idx++) {
                          if (controller.signal.aborted) return;
                          const nid = latest.createdNodeIds[idx];
                          const outPath = outputs[idx]?.path || outputs[idx]?.url || "";
                          if (!nid || !outPath) continue;
                          try {
                            const stitchedDataUrl = await composeFeatherLockedImage(
                              buildFileUrl(stitchMeta.sourceImagePath),
                              buildFileUrl(outPath),
                              stitchMeta.maskDataUrl,
                              stitchMeta.featherPx,
                            );
                            if (controller.signal.aborted) return;
                            const sResp = await fetch(apiUrl("/plugins/banana-canvas/stitch-save"), {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                sessionId,
                                nodeId: nid,
                                stitchedDataUrl,
                                featherPx: stitchMeta.featherPx,
                              }),
                              signal: controller.signal,
                            });
                            const sData = await sResp.json();
                            if (sData?.ok) stitchedOk += 1;
                          } catch {}
                        }
                        if (stitchedOk > 0 && !controller.signal.aborted && activeSessionRef.current === sessionId) {
                          showToast("已完成改图 · 🔒 未标注像素已锁死");
                        }
                        if (stitchedOk < latest.createdNodeIds.length) showToast("部分生成图未完成像素回贴，请检查原图和结果");
                      }
                    } else {
                      const fallbackTag = latest.fallbackFrom ? " · ⚡ 网页接力" : "";
                      showToast(latest.mode === "blend" ? `已完成光影融合${fallbackTag}` : `已完成生成${fallbackTag}`);
                    }
                  } else if (latest.status === "failed") {
                    anyFinished = true;
                    pendingStitchMapRef.current.delete(latest.id);
                    newlyFailed.push(latest);
                    showToast(latest.error || "生图失败");
                  } else if (latest.status === "cancelled") {
                    anyFinished = true;
                    pendingStitchMapRef.current.delete(latest.id);
                    showToast("已取消任务");
                  } else {
                    if (
                      latest.status !== job.status ||
                      latest.provider !== job.provider ||
                      (latest.progressText || "") !== (job.progressText || "") ||
                      (Array.isArray(latest.logs) ? latest.logs.length : 0) !== (Array.isArray(job.logs) ? job.logs.length : 0)
                    ) {
                      anyUpdated = true;
                    }
                    remaining.push(latest);
                  }
                } catch {
                  if (controller.signal.aborted) return;
                  remaining.push(job);
                }
              }
              if (controller.signal.aborted || !mountedRef.current || activeSessionRef.current !== sessionId) return;
              if (newlyFailed.length > 0) {
                setFailedJobs((prev) => {
                  const seen = new Set(prev.map((j) => j.id));
                  const merged = [...newlyFailed.filter((j) => !seen.has(j.id)), ...prev];
                  return merged.slice(0, 5);
                });
              }
              if (anyFinished) {
                await loadState(sessionId, controller.signal);
                if (controller.signal.aborted) return;
                setActiveJobs(remaining);
                void refreshHealth();
              } else if (anyUpdated) {
                setActiveJobs(remaining);
              }
            } finally {
              inFlight = false;
            }
          };
          const timer = setInterval(() => {
            void pollOnce();
          }, 1200);
          return () => {
            controller.abort();
            clearInterval(timer);
          };
        }, [activeJobs, loadState, refreshHealth, sessionId, showToast]);

        const uploadAndAddImage = useCallback(
          async (dataUrl, title = "导入图片") => {
            const requestEpoch = sessionEpochRef.current;
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, dataUrl }),
            });
            const data = await resp.json();
            if (requestEpoch !== sessionEpochRef.current || activeSessionRef.current !== sessionId) return;
            if (!data?.ok) {
              showToast(data?.error || "导入图片失败");
              return;
            }
            const prev = latestStateRef.current.nodes;
            const last = prev[prev.length - 1];
            const cardWidth = computeInitialCardWidth(data.width, data.height);
            const newNode = {
              id: uid("node"), kind: "image", title, imagePath: data.path, url: data.url,
              width: data.width || 0, height: data.height || 0,
              x: last ? last.x + cardWidthOf(last) + 90 : 120, y: last?.y ?? 110,
              cardWidth, cardHeight: getCardHeight({ ...data, cardWidth }), createdAt: Date.now(),
            };
            const next = [...prev, newNode];
            updateScene({ nodes: next });
            setSelectedIds([newNode.id]);
            focusNodeInViewport(newNode, next);
          },
          [updateScene, focusNodeInViewport, sessionId, showToast],
        );

        function oneToOne(node) {
          const target = node || selectedImageNodes[0] || nodes.find(isImageNode);
          if (!target) return;
          setSelectedIds([target.id]);
          focusNodeInViewport(target, undefined, undefined, undefined, true);
        }

        function deleteSelection(ids) {
          const snap = latestStateRef.current;
          const remove = new Set(snap.nodes.filter((n) => !n.locked && ids.includes(n.id)).map((n) => n.id));
          if (!remove.size) return;
          updateScene({
            nodes: snap.nodes.filter((n) => !remove.has(n.id)),
            edges: snap.edges.filter((edge) => !remove.has(edge.from) && !remove.has(edge.to)),
          });
          setSelectedIds((prev) => prev.filter((id) => !remove.has(id)));
          setMenu(null);
        }

        function duplicateSelection() {
          const snap = latestStateRef.current;
          const ids = new Map(selectedIds.map((id) => [id, uid("node")]));
          const copies = snap.nodes.filter((n) => ids.has(n.id)).map((n) => ({
            ...n, id: ids.get(n.id), locked: false, createdAt: Date.now(), x: n.x + 32, y: n.y + 32,
            parentNodeId: ids.get(n.parentNodeId) || n.parentNodeId,
            parentId: ids.get(n.parentId) || n.parentId,
          }));
          if (!copies.length) return;
          const links = snap.edges.filter((e) => ids.has(e.to)).map((e) => ({
            ...e, id: uid("edge"), from: ids.get(e.from) || e.from, to: ids.get(e.to),
          }));
          updateScene({ nodes: [...snap.nodes, ...copies], edges: [...snap.edges, ...links] });
          setSelectedIds(copies.map((n) => n.id));
        }

        function addTextNode(kind, x = bounds.width / 2, y = bounds.height / 2 - 36) {
          const note = kind === "note";
          const cardWidth = note ? 230 : 320, cardHeight = note ? 170 : 88;
          const node = {
            id: uid(kind), kind, title: note ? "审稿便签" : "文字标题", text: "", cardWidth, cardHeight,
            x: Math.round((x - viewport.x) / viewport.zoom - cardWidth / 2),
            y: Math.round((y - viewport.y) / viewport.zoom - cardHeight / 2),
            bgColor: note ? NOTE_COLORS[0] : "transparent", textColor: note ? "#27272a" : "",
            fontSize: note ? 16 : 36, zIndex: Math.max(0, ...nodes.map(layerOf)) + 1, createdAt: Date.now(),
          };
          updateScene({ nodes: [...nodes, node] });
          setSelectedIds([node.id]);
          setEditingNode(node.id);
          setTool("v");
          setInspector(false);
          setMenu(null);
        }

        function commitText(node, e) {
          const el = e.currentTarget;
          setEditingNode("");
          if (el.dataset.cancel || el.value === node.text) return;
          changeNode(node.id, { text: el.value, title: el.value.trim().split("\n")[0].slice(0, 40) || (node.kind === "note" ? "审稿便签" : "文字标题") });
        }

        function changeLayer(node, top) {
          const levels = latestStateRef.current.nodes.map(layerOf);
          changeNode(node.id, { zIndex: top ? Math.max(...levels) + 1 : Math.min(...levels) - 1 });
        }

        // 只有当前画布且焦点不在编辑器内时才处理全局按键与粘贴。
        useEffect(() => {
          const isCanvasEvent = (e) => {
            const canvasRoot = stageRef.current?.closest(".dbc-root");
            if (!stateLoaded || !canvasRoot?.getClientRects().length || annotatingNodeId || comparePair ||
                croppingNodeId || showConfigModal || e.isComposing || e.defaultPrevented) return false;
            const overlay = document.querySelector(".dbc-review, .dbc-modal-backdrop, .dbc-root--fullscreen");
            if (overlay && !canvasRoot.contains(overlay)) return false;
            return shouldCanvasHandleGlobalEvent({ target: e.target, activeEl: document.activeElement, canvasRoot, doc: document });
          };
          const onPaste = async (e) => {
            if (!isCanvasEvent(e)) return;
            for (const item of Array.from(e.clipboardData?.items || [])) {
              if (!item.type?.startsWith("image/")) continue;
              const file = item.getAsFile();
              if (!file) continue;
              e.preventDefault();
              await uploadAndAddImage(await readFileAsDataUrl(file), "剪贴板图片");
              break;
            }
          };
          const onKeyDown = (e) => {
            if (!isCanvasEvent(e)) return;
            const key = e.key.toLowerCase();
            if (e.code === "Space" && !e.metaKey && !e.ctrlKey && !e.altKey) spacePressedRef.current = true;
            else if (gesture.current || e.altKey) return;
            else if (e.metaKey || e.ctrlKey) {
              if (key === "z" || key === "y") undoScene(key === "y" || e.shiftKey);
              else if (key === "a") setSelectedIds(nodes.filter((n) => !n.locked).map((n) => n.id));
              else if (key === "d" && selectedIds.length) { if (!e.repeat) duplicateSelection(); }
              else return;
            } else if (key === "escape") {
              setMenu(null); setPinDraft(null); setInspector(false); setTool("v");
            } else if (key === "delete" || key === "backspace") deleteSelection(selectedIds);
            else if (key === "1") oneToOne();
            else if (key === "0") handleFitView();
            else if (["v", "h", "c"].includes(key)) setTool(key);
            else if (key === "n" || key === "t") { if (!e.repeat) addTextNode(key === "n" ? "note" : "text"); }
            else if (key === "f" && selectedIds.length >= 2) { if (!e.repeat) handleCreateFrameFromSelected(); }
            else return;
            e.preventDefault();
            e.stopPropagation();
          };
          const release = (e) => { if (e.code === "Space" || e.type === "blur") spacePressedRef.current = false; };
          window.addEventListener("paste", onPaste);
          window.addEventListener("keydown", onKeyDown);
          window.addEventListener("keyup", release);
          window.addEventListener("blur", release);
          return () => {
            window.removeEventListener("paste", onPaste);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", release);
            window.removeEventListener("blur", release);
          };
        });

        useStageWheel(stageRef, (e) => {
          if (e.target.closest("textarea, input, .dbc-placeholder, .dbc-node-menu")) return;
          e.preventDefault();
          if (!stateLoaded || gesture.current || annotatingNodeId) return;
          const rect = stageRef.current.getBoundingClientRect();
          const v = latestStateRef.current.viewport;
          const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.002));
          const next = zoomAt(v, e.clientX - rect.left, e.clientY - rect.top, v.zoom * factor);
          setViewport(next);
          scheduleSaveState(next);
          setMenu(null);
        });

        const wantsPan = (e) => e.button === 1 || spacePressedRef.current || tool === "h";
        function begin(e, mode, extra = {}) {
          if (gesture.current || !stateLoaded || e.button > 1) return;
          e.stopPropagation();
          e.preventDefault();
          stageRef.current.focus({ preventScroll: true });
          setMenu(null);
          if (!reviewBusy.current) setPinDraft(null);
          const target = e.currentTarget;
          const rect = stageRef.current.getBoundingClientRect();
          const initial = latestStateRef.current;
          gesture.current = {
            mode, pointerId: e.pointerId, x: e.clientX, y: e.clientY,
            sx: e.clientX - rect.left, sy: e.clientY - rect.top, initial, ...extra,
          };
          // 在原节点捕获，避免按下和抬起目标不同导致双击丢失。
          target.setPointerCapture?.(e.pointerId);
          if (mode === "pan") setPanning(true);
        }

        function handleStagePointerDown(e) {
          if (e.button > 1 || e.target.closest("button, input, textarea, .dbc-placeholder, .dbc-frame-actions")) return;
          if (wantsPan(e)) return begin(e, "pan");
          if (e.target.closest(".dbc-node, .dbc-frame-header, .dbc-resize-handle")) return;
          if (!e.shiftKey) setSelectedIds([]);
          setBlendBarOpen(false);
          setVideoBarOpen(false);
          begin(e, "marquee", { previous: e.shiftKey ? selectedIds : [] });
        }

        function startNode(e, node, box) {
          if (e.button > 1 || e.target.closest("button, input, textarea, video, .dbc-resize-handle")) return;
          if (wantsPan(e)) return begin(e, "pan");
          e.stopPropagation();
          if (tool === "c" && isImageNode(node)) {
            if (reviewSaving) return;
            if (node.annotations?.length >= 100) return showToast("每张图最多保存 100 条批注");
            const r = stageRef.current.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            const img = imageContentRect(node, box.width, box.height);
            const point = { x: (x - box.left - img.left) / img.width, y: (y - box.top - img.top) / img.height };
            if (point.x < 0 || point.y < 0 || point.x > 1 || point.y > 1) return;
            setMenu(null);
            setPinDraft({ id: node.id, point, x, y });
            return;
          }
          const selected = selectedIds.includes(node.id);
          const ids = e.shiftKey ? selected ? selectedIds.filter((id) => id !== node.id) : [...selectedIds, node.id]
            : selected ? selectedIds : [node.id];
          setSelectedIds(ids);
          setMenu(null);
          if (node.locked || !ids.includes(node.id)) return;
          const origins = new Map(nodes.filter((n) => !n.locked && ids.includes(n.id)).map((n) => [n.id, n]));
          begin(e, "nodes", { origins, collapse: !e.shiftKey && ids.length > 1 ? node.id : "" });
        }

        function handleStagePointerMove(e) {
          const g = gesture.current;
          if (!g || e.pointerId !== g.pointerId) return;
          const dx = e.clientX - g.x, dy = e.clientY - g.y;
          if (!g.moved && Math.hypot(dx, dy) < 2) return;
          g.moved = true;
          const snap = latestStateRef.current;
          const view = g.initial.viewport;
          const wx = dx / view.zoom, wy = dy / view.zoom;
          if (g.mode === "pan") {
            g.viewport = { ...view, x: view.x + dx, y: view.y + dy };
            setViewport(g.viewport);
          } else if (g.mode === "marquee") {
            g.rect = { left: g.sx + Math.min(dx, 0), top: g.sy + Math.min(dy, 0), width: Math.abs(dx), height: Math.abs(dy) };
            setMarquee(g.rect);
          } else if (g.mode === "resize") {
            const n = g.node;
            const ratio = getCardHeight(n) / cardWidthOf(n);
            const delta = isTextNode(n) || Math.abs(wx) >= Math.abs(wy) ? wx : wy / ratio;
            const cardWidth = clamp(Math.round(cardWidthOf(n) + delta), 72, 3200);
            const cardHeight = clamp(Math.round(isTextNode(n) ? getCardHeight(n) + wy : cardWidth * ratio), 48, 3200);
            g.nodes = snap.nodes.map((v) => v.id === n.id && !v.locked ? { ...v, cardWidth, cardHeight } : v);
            setNodes(g.nodes);
          } else {
            if (g.frame) {
              const f = g.frame;
              const patch = g.mode === "frameSize"
                ? { width: Math.max(120, Math.round(f.width + wx)), height: Math.max(72, Math.round(f.height + wy)) }
                : { x: Math.round(f.x + wx), y: Math.round(f.y + wy) };
              g.frames = snap.frames.map((v) => v.id === f.id ? { ...v, ...patch } : v);
              setFrames(g.frames);
            }
            if (g.origins?.size) {
              g.nodes = translateNodes(snap.nodes, g.origins, wx, wy);
              setNodes(g.nodes);
            }
          }
        }

        function handleStagePointerUp(e) {
          const g = gesture.current;
          if (!g || e.pointerId !== g.pointerId) return;
          if (e.type === "pointerup") handleStagePointerMove(e);
          gesture.current = null;
          setPanning(false);
          setMarquee(null);
          if (!g.moved) {
            if (g.collapse) setSelectedIds([g.collapse]);
            return;
          }
          if (g.viewport) scheduleSaveState(g.viewport);
          else if (g.rect) setSelectedIds(marqueeIds(nodes, g.initial.viewport, g.rect, g.previous));
          else if (g.nodes || g.frames) updateScene({
            nodes: g.nodes || latestStateRef.current.nodes, frames: g.frames || latestStateRef.current.frames,
          }, g.initial);
        }

        const handleFitView = () => {
          const rect = stageRef.current?.getBoundingClientRect();
          const snap = latestStateRef.current;
          if (!rect || nodes.length === 0) {
            const reset = { x: 48, y: 48, zoom: 1 };
            setViewport(reset);
            scheduleSaveState(reset, snap.nodes, snap.edges, snap.settings, snap.frames);
            return;
          }
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const n of nodes) {
            minX = Math.min(minX, n.x);
            minY = Math.min(minY, n.y);
            maxX = Math.max(maxX, n.x + (n.cardWidth || 280));
            maxY = Math.max(maxY, n.y + getCardHeight(n));
          }
          const pad = 80;
          const bw = Math.max(200, maxX - minX + pad * 2);
          const bh = Math.max(200, maxY - minY + pad * 2);
          const zoom = clamp(Math.min((rect.width - 52) / bw, (rect.height - 190) / bh), 0.1, 3);
          const next = {
            x: Math.round(26 + (rect.width - (maxX - minX) * zoom) / 2 - minX * zoom),
            y: Math.round((rect.height - 60 - (maxY - minY) * zoom) / 2 - minY * zoom),
            zoom: Number(zoom.toFixed(3)),
          };
          setViewport(next);
          scheduleSaveState(next, snap.nodes, snap.edges, snap.settings, snap.frames);
        };

        const handleResetZoom = () => {
          const rect = stageRef.current?.getBoundingClientRect();
          const snap = latestStateRef.current;
          if (!rect) {
            const next = { x: 48, y: 48, zoom: 1 };
            setViewport(next);
            scheduleSaveState(next, snap.nodes, snap.edges, snap.settings, snap.frames);
            return;
          }
          const cx = rect.width / 2;
          const cy = rect.height / 2;
          const ratio = 1 / (viewport.zoom || 1);
          const next = {
            x: Math.round(cx - (cx - viewport.x) * ratio),
            y: Math.round(cy - (cy - viewport.y) * ratio),
            zoom: 1,
          };
          setViewport(next);
          scheduleSaveState(next, snap.nodes, snap.edges, snap.settings, snap.frames);
        };

        const handleGenerate = async () => {
          if (generateBusyRef.current) return;
          const clean = promptText.trim();
          if (!clean) {
            showToast("请先输入画面描述");
            return;
          }
          generateBusyRef.current = true;
          setGenerateBusy(true);
          try {
            const refNodes = selectedIds
              .map((id) => nodes.find((n) => n.id === id))
              .filter((n) => isImageNode(n) && n.imagePath);
            if (refNodes.length > currentModelSpec.maxRefs) {
              showToast(`当前模型最多支持 ${currentModelSpec.maxRefs} 张参考图`);
              return;
            }
            const primaryNode = refNodes[0] || null;
            const extraRefNodes = refNodes.slice(1);
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/generate"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                mode: refNodes.length > 0 ? "i2i" : "t2i",
                provider: settings.provider || "auto",
                localaiPreset: settings.localaiPreset || "qwen21",
                openaiProfileId: settings.openaiProfileId || health?.providerConfig?.activeOpenAiProfileId || "",
                prompt: clean,
                model: settings.model,
                aspect: settings.aspect,
                count: settings.count,
                thinkingLevel: settings.thinkingLevel,
                projectId: settings.projectId,
                sourceNodeId: primaryNode?.id || "",
                sourceImagePath: primaryNode?.imagePath || "",
                extraRefPaths: extraRefNodes.map((n) => n.imagePath),
                extraRefNodeIds: extraRefNodes.map((n) => n.id),
              }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "生图失败");
              return;
            }
            if (activeSessionRef.current === sessionId && data.job) {
              setActiveJobs((prev) => (prev.some((j) => j.id === data.job.id) ? prev : [data.job, ...prev]));
              setPromptText("");
            }
          } catch {
            showToast("提交生图请求失败，请检查网络连接");
          } finally {
            generateBusyRef.current = false;
            if (mountedRef.current) setGenerateBusy(false);
          }
        };

        const handleAnnotatedSubmit = async ({
          annotatedImageDataUrl,
          maskDataUrl,
          lockUnannotated,
          featherPx,
          annotations,
          prompt,
          includeExtraRefs,
        }) => {
          if (generateBusyRef.current) return;
          const sourceNode = latestStateRef.current.nodes.find((n) => n.id === annotatingNodeId);
          if (!sourceNode) return;
          generateBusyRef.current = true;
          setGenerateBusy(true);
          try {
            const extraNodes = includeExtraRefs
              ? selectedIds
                  .filter((id) => id !== sourceNode.id)
                  .map((id) => nodes.find((n) => n.id === id))
                  .filter((n) => isImageNode(n) && n.imagePath)
              : [];
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/generate"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                mode: "i2i",
                provider: settings.provider || "auto",
                localaiPreset: settings.localaiPreset || "qwen21",
                openaiProfileId: settings.openaiProfileId || health?.providerConfig?.activeOpenAiProfileId || "",
                prompt,
                model: settings.model,
                aspect: settings.aspect,
                count: settings.count,
                thinkingLevel: settings.thinkingLevel,
                projectId: settings.projectId,
                sourceNodeId: sourceNode.id,
                sourceImagePath: sourceNode.imagePath,
                annotatedImageDataUrl,
                annotations,
                extraRefPaths: extraNodes.map((n) => n.imagePath),
                extraRefNodeIds: extraNodes.map((n) => n.id),
              }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "改图失败");
              return;
            }
            if (lockUnannotated && maskDataUrl && data.job?.id) {
              pendingStitchMapRef.current.set(data.job.id, {
                sourceImagePath: sourceNode.imagePath,
                maskDataUrl,
                featherPx: Number(featherPx) || 14,
              });
            }
            if (activeSessionRef.current === sessionId && data.job) {
              setActiveJobs((prev) => (prev.some((j) => j.id === data.job.id) ? prev : [data.job, ...prev]));
            }
            return Boolean(data.job);
          } catch {
            showToast("提交局部改图请求失败");
          } finally {
            generateBusyRef.current = false;
            if (mountedRef.current) setGenerateBusy(false);
          }
        };

        const handleCutoutNode = async (node) => {
          const requestEpoch = sessionEpochRef.current;
          if (!node?.imagePath || cutoutBusyId) return;
          setCutoutBusyId(node.id);
          try {
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/cutout"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                sourceNodeId: node.id,
                sourceImagePath: node.imagePath,
                despill: true,
              }),
            });
            const data = await resp.json();
            if (requestEpoch !== sessionEpochRef.current || activeSessionRef.current !== sessionId) {
              if (activeSessionRef.current === sessionId && data?.state?.sessionId === sessionId) {
                revisionRef.current = Number(data.state.stateRevision || data.stateRevision || 0);
                revisionsBySessionRef.current.set(sessionId, revisionRef.current);
                setNodes(data.state.nodes || []); setEdges(data.state.edges || []); setFrames(data.state.frames || []);
              }
              return;
            }
            if (!data?.ok) {
              showToast(data?.error || "离线抠图不可用");
              return;
            }
            if (data.state?.sessionId === sessionId) {
              if (pendingSaveRef.current?.sessionId === sessionId) { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); saveTimerRef.current = null; pendingSaveRef.current = null; }
              revisionRef.current = Number(data.state.stateRevision || data.stateRevision || revisionRef.current);
              revisionsBySessionRef.current.set(sessionId, revisionRef.current);
              latestStateRef.current = { ...latestStateRef.current, viewport: data.state.viewport || latestStateRef.current.viewport, nodes: data.state.nodes || [], edges: data.state.edges || [], frames: data.state.frames || [], settings: data.state.settings || latestStateRef.current.settings };
              setNodes(latestStateRef.current.nodes); setEdges(latestStateRef.current.edges); setFrames(latestStateRef.current.frames);
            }
            let nextNodesSnapshot = latestStateRef.current.nodes;
            let nextEdgesSnapshot = latestStateRef.current.edges;
            if (data.node) {
              if (Number.isFinite(Number(data.stateRevision))) { revisionRef.current = Number(data.stateRevision); revisionsBySessionRef.current.set(sessionId, revisionRef.current); }
              nextNodesSnapshot = nextNodesSnapshot.some((n) => n.id === data.node.id)
                ? nextNodesSnapshot
                : [...nextNodesSnapshot, data.node];
              setNodes(nextNodesSnapshot);
              setSelectedIds([data.node.id]);
            }
            if (data.edge) {
              nextEdgesSnapshot = nextEdgesSnapshot.some((e) => e.id === data.edge.id)
                ? nextEdgesSnapshot
                : [...nextEdgesSnapshot, data.edge];
              setEdges(nextEdgesSnapshot);
            }
            if (data.node) {
              latestStateRef.current = {
                ...latestStateRef.current,
                nodes: nextNodesSnapshot,
                edges: nextEdgesSnapshot,
              };
              focusNodeInViewport(data.node, nextNodesSnapshot, nextEdgesSnapshot);
            }
            showToast("✂️ 已生成透明底 PNG");
          } catch {
            showToast("离线抠图请求失败");
          } finally {
            setCutoutBusyId("");
          }
        };

        const handleToSvgNode = async (node) => {
          const requestEpoch = sessionEpochRef.current;
          if (!node?.imagePath || svgBusyId) return;
          setSvgBusyId(node.id);
          try {
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/to-svg"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                sourceNodeId: node.id,
                sourceImagePath: node.imagePath,
                autoCutout: true,
                despill: true,
              }),
            });
            const data = await resp.json();
            if (requestEpoch !== sessionEpochRef.current || activeSessionRef.current !== sessionId) {
              if (activeSessionRef.current === sessionId && data?.state?.sessionId === sessionId) {
                revisionRef.current = Number(data.state.stateRevision || data.stateRevision || 0);
                revisionsBySessionRef.current.set(sessionId, revisionRef.current);
                setNodes(data.state.nodes || []); setEdges(data.state.edges || []); setFrames(data.state.frames || []);
              }
              return;
            }
            if (!data?.ok) {
              showToast(data?.error || "转透明分层 SVG 失败");
              return;
            }
            if (data.state?.sessionId === sessionId) {
              if (pendingSaveRef.current?.sessionId === sessionId) { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); saveTimerRef.current = null; pendingSaveRef.current = null; }
              revisionRef.current = Number(data.state.stateRevision || data.stateRevision || revisionRef.current);
              revisionsBySessionRef.current.set(sessionId, revisionRef.current);
              latestStateRef.current = { ...latestStateRef.current, viewport: data.state.viewport || latestStateRef.current.viewport, nodes: data.state.nodes || [], edges: data.state.edges || [], frames: data.state.frames || [], settings: data.state.settings || latestStateRef.current.settings };
              setNodes(latestStateRef.current.nodes); setEdges(latestStateRef.current.edges); setFrames(latestStateRef.current.frames);
            }
            let nextNodesSnapshot = latestStateRef.current.nodes;
            let nextEdgesSnapshot = latestStateRef.current.edges;
            if (data.node) {
              if (Number.isFinite(Number(data.stateRevision))) { revisionRef.current = Number(data.stateRevision); revisionsBySessionRef.current.set(sessionId, revisionRef.current); }
              nextNodesSnapshot = nextNodesSnapshot.some((n) => n.id === data.node.id)
                ? nextNodesSnapshot
                : [...nextNodesSnapshot, data.node];
              setNodes(nextNodesSnapshot);
              setSelectedIds([data.node.id]);
            }
            if (data.edge) {
              nextEdgesSnapshot = nextEdgesSnapshot.some((e) => e.id === data.edge.id)
                ? nextEdgesSnapshot
                : [...nextEdgesSnapshot, data.edge];
              setEdges(nextEdgesSnapshot);
            }
            if (data.node) {
              latestStateRef.current = {
                ...latestStateRef.current,
                nodes: nextNodesSnapshot,
                edges: nextEdgesSnapshot,
              };
              focusNodeInViewport(data.node, nextNodesSnapshot, nextEdgesSnapshot);
            }
            showToast(data.usedCutout ? "🧩 已自动抠底并转透明分层 SVG" : "🧩 已封装为分层 SVG，原图未抠透明底");
          } catch {
            showToast("转分层 SVG 请求失败");
          } finally {
            setSvgBusyId("");
          }
        };

        const handleConfirmBlend = async () => {
          const picked = selectedIds
            .map((id) => nodes.find((n) => n.id === id))
            .filter((n) => isImageNode(n) && n.imagePath);
          if (picked.length < 2) {
            showToast("请至少选中 2 张图片（背景 + 前景）");
            return;
          }
          setBlendBusy(true);
          try {
            // 优先从非透明节点中选面积最大的作为背景，否则从全部选中节点中选面积最大者
            const nonAlpha = picked.filter((n) => !n.isCutout && !n.hasAlpha);
            const candidates = nonAlpha.length > 0 ? nonAlpha : picked;
            const bgNode = candidates.reduce((best, cur) => {
              const bestArea = (Number(best.cardWidth) || 280) * getCardHeight(best);
              const curArea = (Number(cur.cardWidth) || 280) * getCardHeight(cur);
              return curArea > bestArea ? cur : best;
            }, candidates[0]);
            const fgNodes = picked.filter((n) => n.id !== bgNode.id).sort(byLayer);

            const compositeLayoutDataUrl = await composeFreeformBlendLayout(bgNode, fgNodes);
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/generate"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                mode: "blend",
                provider: settings.provider || "auto",
                localaiPreset: settings.localaiPreset || "qwen21",
                openaiProfileId: settings.openaiProfileId || health?.providerConfig?.activeOpenAiProfileId || "",
                prompt: blendPrompt.trim(),
                model: settings.model,
                aspect: settings.aspect,
                count: settings.count,
                thinkingLevel: settings.thinkingLevel,
                projectId: settings.projectId,
                sourceNodeId: bgNode.id,
                sourceImagePath: bgNode.imagePath,
                backgroundImagePath: bgNode.imagePath,
                foregroundPaths: fgNodes.map((n) => n.imagePath),
                extraRefNodeIds: fgNodes.map((n) => n.id),
                compositeLayoutDataUrl,
              }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "光影融合启动失败");
              return;
            }
            setActiveJobs((prev) => [data.job, ...prev]);
            setBlendBarOpen(false);
            setBlendPrompt("");
            showToast("✨ 已提交光影融合…");
          } catch (err) {
            showToast(`光影融合准备失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            setBlendBusy(false);
          }
        };

        const handleUpscale = async (node, scale) => {
          setUpscaleMenuNodeId("");
          if (upscaleBusyRef.current) return;
          if (!node.mediaName) {
            showToast("仅 Flow 生成图片支持超清放大");
            return;
          }
          upscaleBusyRef.current = true;
          try {
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upscale"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                sourceNodeId: node.id,
                mediaName: node.mediaName,
                projectId: node.projectId || settings.projectId,
                scale,
              }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "超分失败");
              return;
            }
            if (activeSessionRef.current === sessionId && data.job) {
              setActiveJobs((prev) => (prev.some((j) => j.id === data.job.id) ? prev : [data.job, ...prev]));
            }
            showToast(`正在 ${scale.toUpperCase()} 超分…`);
          } catch {
            showToast("发起超清放大失败");
          } finally {
            upscaleBusyRef.current = false;
          }
        };

        const handleCancelJob = async (jobId) => {
          try {
            await fetch(apiUrl("/plugins/banana-canvas/job/cancel"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: jobId }),
            });
            setActiveJobs((prev) => prev.filter((j) => j.id !== jobId));
            showToast("已取消任务");
          } catch {
            showToast("取消任务请求失败");
          }
        };

        const handleOpenCompare = (node) => {
          if (selectedImageNodes.length === 2) {
            const [a, b] = selectedImageNodes;
            if (a && b) {
              setComparePair({ before: a, after: b });
              return;
            }
          }
          if (node?.parentNodeId) {
            const parent = nodes.find((n) => n.id === node.parentNodeId);
            if (isImageNode(parent)) {
              setComparePair({ before: parent, after: node });
              return;
            }
          }
          showToast("按住 Shift 选 2 张图，或选中子图即可对比");
        };

        async function handleSendToChat(node, png) {
          const epoch = sessionEpochRef.current;
          const text = png ? buildReviewChatMessage(node)
            : `参考画布图片：\`${node.imagePath}\`${node.prompt ? `\n提示词：${node.prompt}` : ""}`;
          const message = await sendReviewToChat(sessionId, text, png, () => isCurrent(epoch));
          if (message && isCurrent(epoch)) showToast(message);
        }

        const isShowingRaw = (node) => Boolean(node.pixelLocked && node.rawGeneratedPath && showRawNodeIds[node.id]);

        async function nodePngBlob(node) {
          const raw = isShowingRaw(node);
          const preview = !raw && (node.annotatedPreviewPath || node.annotatedPreviewUrl);
          const marked = preview && await loadHtmlImage(buildFileUrl(preview)).catch(() => null);
          const img = marked || await loadHtmlImage(buildFileUrl(raw ? node.rawGeneratedPath : node.imagePath || node.url));
          const items = marked ? [] : normalizeAnnotationsForStorage(node.annotations, img.naturalWidth, img.naturalHeight);
          const canvas = reviewCanvas(img, items);
          try {
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
            if (!blob) throw new Error("无法生成 PNG 图片");
            return blob;
          } finally {
            canvas.width = canvas.height = 0;
          }
        }

        async function copyNodeImage(node) {
          if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
            showToast("当前环境不支持复制图片，可在批注审图中选择「存审稿图」");
            return;
          }
          const png = nodePngBlob(node);
          try {
            // 点击时立即申请写入，图片加载和合成由 ClipboardItem 异步等待。
            await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
            showToast("图片已复制");
          } catch {
            png.catch(() => {}); // 权限被提前拒绝时，剪贴板可能尚未读取图片。
            showToast("未能复制图片，请检查图片是否可读及剪贴板权限");
          }
        }

        const handleRevealNode = async (node) => {
          const targetPath = node.kind === "video" ? node.videoPath : node.imagePath;
          const resp = await fetch(apiUrl("/plugins/banana-canvas/reveal"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: targetPath }),
          });
          const data = await resp.json();
          if (!data?.ok) showToast(data?.error || "无法在访达中打开");
        };

        const getNodesInsideFrame = (frame) => {
          if (!frame) return [];
          const fx1 = Number(frame.x) || 0;
          const fy1 = Number(frame.y) || 0;
          const fx2 = fx1 + (Number(frame.width) || 400);
          const fy2 = fy1 + (Number(frame.height) || 320);
          return (latestStateRef.current.nodes || []).filter((n) => {
            const cx = (Number(n.x) || 0) + (Number(n.cardWidth) || 280) / 2;
            const cy = (Number(n.y) || 0) + getCardHeight(n) / 2;
            return cx >= fx1 && cx <= fx2 && cy >= fy1 && cy <= fy2;
          });
        };

        const handleSubmitVideo = async () => {
          const imgSelected = selectedIds
            .map((id) => nodeById.get(id))
            .filter((n) => isImageNode(n) && n.imagePath);
          if (imgSelected.length < 1 || imgSelected.length > 2) {
            showToast("请选中 1 张图片（首帧）或 2 张图片（首帧 + 尾帧）");
            return;
          }
          const prompt = videoPrompt.trim();
          if (!prompt) {
            showToast("请输入视频动作描述");
            return;
          }
          setVideoBusy(true);
          try {
            const startNode = imgSelected[0];
            const endNode = imgSelected[1] || null;
            const resp = await fetch(apiUrl("/plugins/banana-canvas/video"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sessionId,
                prompt,
                startNodeId: startNode.id,
                startImagePath: startNode.imagePath,
                endNodeId: endNode ? endNode.id : "",
                endImagePath: endNode ? endNode.imagePath : "",
                model: videoModel,
                aspect: videoAspect,
                duration: videoDuration,
                projectId: settings.projectId,
              }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "视频生成启动失败");
              return;
            }
            setActiveJobs((prev) => [data.job, ...prev]);
            setVideoBarOpen(false);
            setVideoPrompt("");
            showToast("🎬 已提交图生视频任务…");
          } catch {
            showToast("图生视频请求失败");
          } finally {
            setVideoBusy(false);
          }
        };

        const handleCaptureVideoFrame = async (videoNode) => {
          const videoEl = videoElsRef.current.get(videoNode.id);
          if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
            showToast("视频画面尚未就绪，请先点击播放或拖动进度条");
            return;
          }
          try {
            const off = document.createElement("canvas");
            off.width = videoEl.videoWidth;
            off.height = videoEl.videoHeight;
            const ctx2d = off.getContext("2d");
            ctx2d.drawImage(videoEl, 0, 0, off.width, off.height);
            const dataUrl = off.toDataURL("image/png");
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, dataUrl, fileName: `frame-${Date.now()}.png` }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "定格抽帧保存失败");
              return;
            }
            const cardWidth = computeInitialCardWidth(data.width || off.width, data.height || off.height);
            const cardHeight = getCardHeight({ width: data.width || off.width, height: data.height || off.height, cardWidth });
            const sec = Number.isFinite(videoEl.currentTime) ? `${videoEl.currentTime.toFixed(1)}s` : "";
            const newNodeId = `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const newNode = {
              id: newNodeId,
              kind: "image",
              title: `定格帧 ${sec}`.trim(),
              imagePath: data.path,
              url: data.url,
              width: data.width || off.width,
              height: data.height || off.height,
              x: Math.round((Number(videoNode.x) || 0) + (Number(videoNode.cardWidth) || 340) + 88),
              y: Math.round(Number(videoNode.y) || 0),
              cardWidth,
              cardHeight,
              parentId: videoNode.id,
              parentNodeId: videoNode.id,
              createdAt: Date.now(),
            };
            const newEdge = {
              id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              from: videoNode.id,
              to: newNodeId,
              kind: "frame",
              prompt: `视频定格抽帧 ${sec}`.trim(),
              createdAt: Date.now(),
            };
            const nextNodes = [...latestStateRef.current.nodes, newNode];
            const nextEdges = [...latestStateRef.current.edges, newEdge];
            updateScene({ nodes: nextNodes, edges: nextEdges });
            setSelectedIds([newNodeId]);
            showToast("📸 已截取当前视频帧回画布");
          } catch {
            showToast("定格抽帧失败");
          }
        };

        const handleConfirmCrop = async (dataUrl, dims) => {
          const sourceNode = croppingNodeId ? nodeById.get(croppingNodeId) : null;
          if (!sourceNode) return;
          try {
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, dataUrl, fileName: `crop-${Date.now()}.png` }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "裁剪保存失败");
              return;
            }
            const w = data.width || dims?.width || 512;
            const hPx = data.height || dims?.height || 512;
            const cardWidth = computeInitialCardWidth(w, hPx);
            const cardHeight = getCardHeight({ width: w, height: hPx, cardWidth });
            const newNodeId = `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const newNode = {
              id: newNodeId,
              kind: "image",
              title: `${(sourceNode.title || "图像").slice(0, 18)} · 裁剪`,
              imagePath: data.path,
              url: data.url,
              width: w,
              height: hPx,
              x: Math.round((Number(sourceNode.x) || 0) + (Number(sourceNode.cardWidth) || 280) + 88),
              y: Math.round(Number(sourceNode.y) || 0),
              cardWidth,
              cardHeight,
              parentId: sourceNode.id,
              parentNodeId: sourceNode.id,
              createdAt: Date.now(),
            };
            const newEdge = {
              id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              from: sourceNode.id,
              to: newNodeId,
              kind: "crop",
              prompt: `自由裁剪 (${w}×${hPx})`,
              createdAt: Date.now(),
            };
            const nextNodes = [...latestStateRef.current.nodes, newNode];
            const nextEdges = [...latestStateRef.current.edges, newEdge];
            updateScene({ nodes: nextNodes, edges: nextEdges });
            setSelectedIds([newNodeId]);
            setCroppingNodeId("");
            showToast(`📐 已裁剪 ${w}×${hPx} 新子节点`);
          } catch {
            showToast("裁剪请求失败");
          }
        };

        const handleCreateFrameFromSelected = () => {
          const picked = selectedIds.map((id) => nodeById.get(id)).filter(Boolean);
          if (picked.length < 2) {
            showToast("请至少选中 2 个节点再建画板");
            return;
          }
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const n of picked) {
            minX = Math.min(minX, Number(n.x) || 0);
            minY = Math.min(minY, Number(n.y) || 0);
            maxX = Math.max(maxX, (Number(n.x) || 0) + (Number(n.cardWidth) || 280));
            maxY = Math.max(maxY, (Number(n.y) || 0) + getCardHeight(n));
          }
          const pad = 32;
          const headerH = 44;
          const newFrame = {
            id: `frame-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `画板 ${frames.length + 1}`,
            x: Math.round(minX - pad),
            y: Math.round(minY - pad - headerH),
            width: Math.round(maxX - minX + pad * 2),
            height: Math.round(maxY - minY + pad * 2 + headerH),
            color: "#facc15",
          };
          const nextFrames = [...frames, newFrame];
          updateScene({ frames: nextFrames });
          showToast(`🗂️ 已创建 ${newFrame.title}`);
        };

        const handleCommitRenameFrame = (frameId) => {
          const clean = editingFrameTitle.trim();
          if (clean) {
            const nextFrames = frames.map((f) => (f.id === frameId ? { ...f, title: clean } : f));
            updateScene({ frames: nextFrames });
          }
          setEditingFrameId("");
          setEditingFrameTitle("");
        };

        const handleDeleteFrame = (frameId) => {
          const nextFrames = frames.filter((f) => f.id !== frameId);
          updateScene({ frames: nextFrames });
          showToast("已移除画板框（保留内部素材）");
        };

        const handleCreateContactSheet = async (targetNodes, titlePrefix = "审稿接触表") => {
          const imgNodes = (Array.isArray(targetNodes) ? targetNodes : []).filter(
            (n) => isImageNode(n),
          );
          if (imgNodes.length < 2) {
            showToast("请至少选中 2 张图片再生成接触表");
            return;
          }
          if (contactSheetBusy) return;
          setContactSheetBusy(true);
          try {
            const dataUrl = await composeContactSheetDataUrl(imgNodes.slice(0, 9));
            const resp = await fetch(apiUrl("/plugins/banana-canvas/upload"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, dataUrl, fileName: `contact-sheet-${Date.now()}.png` }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "接触表保存失败");
              return;
            }
            const maxRight = Math.max(
              ...imgNodes.map((n) => (Number(n.x) || 0) + (Number(n.cardWidth) || 280)),
            );
            const minTop = Math.min(...imgNodes.map((n) => Number(n.y) || 0));
            const cardWidth = computeInitialCardWidth(data.width, data.height);
            const cardHeight = getCardHeight({ ...data, cardWidth });
            const newNode = {
              id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: "image",
              title: `${titlePrefix} (${Math.min(9, imgNodes.length)}图)`,
              imagePath: data.path,
              url: data.url,
              width: data.width || 1160,
              height: data.height || 1160,
              x: Math.round(maxRight + 88),
              y: Math.round(minTop),
              cardWidth,
              cardHeight,
              createdAt: Date.now(),
            };
            const nextNodes = [...latestStateRef.current.nodes, newNode];
            updateScene({ nodes: nextNodes });
            setSelectedIds([newNode.id]);
            showToast(`🖼️ 已生成 ${Math.min(9, imgNodes.length)} 格审稿接触表`);
          } catch (err) {
            showToast(`生成接触表失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            setContactSheetBusy(false);
          }
        };

        const handleExportZip = async (targetNodes, title = "banana-canvas-set") => {
          const validIds = (Array.isArray(targetNodes) ? targetNodes : []).filter((n) => !isTextNode(n)).map((n) => n.id).filter(Boolean);
          if (validIds.length === 0 || exportZipBusy) {
            if (validIds.length === 0) showToast("没有可导出的素材");
            return;
          }
          setExportZipBusy(true);
          try {
            await flushSaveState();
            const resp = await fetch(apiUrl("/plugins/banana-canvas/export-zip"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, nodeIds: validIds, title, reveal: true }),
            });
            const data = await resp.json();
            if (!data?.ok) {
              showToast(data?.error || "导出 ZIP 失败");
              return;
            }
            showToast(`📦 已打包 ${data.fileCount} 个素材至下载目录`);
          } catch {
            showToast("导出 ZIP 请求失败");
          } finally {
            setExportZipBusy(false);
          }
        };

        const handleArrangeCanvas = async () => {
          if (arrangeBusy || nodes.length === 0) return;
          const requestEpoch = sessionEpochRef.current;
          const requestSessionId = sessionId;
          setArrangeBusy(true);
          try {
            await flushSaveState();
            const before = canvasSnapshot(latestStateRef.current);
            const resp = await fetch(apiUrl("/plugins/banana-canvas/arrange"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId }),
            });
            const data = await resp.json();
            if (requestEpoch !== sessionEpochRef.current || activeSessionRef.current !== requestSessionId) return;
            if (!data?.ok) {
              showToast(data?.error || "自动整理失败");
              return;
            }
            if (data.arrangedCount) recordHistory(history.current, before);
            if (data.state?.sessionId === requestSessionId) {
              if (pendingSaveRef.current?.sessionId === requestSessionId) { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); saveTimerRef.current = null; pendingSaveRef.current = null; }
              revisionRef.current = Number(data.state.stateRevision || data.stateRevision || revisionRef.current);
              revisionsBySessionRef.current.set(requestSessionId, revisionRef.current);
              latestStateRef.current = { ...latestStateRef.current, nodes: data.state.nodes || [], edges: data.state.edges || [], frames: data.state.frames || [], viewport: data.state.viewport || latestStateRef.current.viewport, settings: data.state.settings || latestStateRef.current.settings };
              setNodes(latestStateRef.current.nodes); setEdges(latestStateRef.current.edges); setFrames(latestStateRef.current.frames);
            } else if (Array.isArray(data.nodes)) {
              setNodes(data.nodes);
            }
            showToast(`⊞ 已整齐排布 ${data.arrangedCount ?? nodes.length} 个节点`);
          } catch {
            showToast("自动整理请求失败");
          } finally {
            setArrangeBusy(false);
          }
        };

        const nodeById = useMemo(() => {
          const map = new Map();
          for (const n of nodes) map.set(n.id, n);
          return map;
        }, [nodes]);

        const selectedNodes = useMemo(
          () => selectedIds.map((id) => nodeById.get(id)).filter(Boolean),
          [nodeById, selectedIds],
        );

        const annotatingNode = annotatingNodeId ? nodeById.get(annotatingNodeId) : null;
        const croppingNode = croppingNodeId ? nodeById.get(croppingNodeId) : null;
        const selectedImageNodes = useMemo(
          () => selectedNodes.filter((n) => isImageNode(n) && n.imagePath),
          [selectedNodes],
        );
        const extraRefNodesForAnnot = useMemo(
          () => selectedNodes.filter((n) => isImageNode(n) && n.id !== annotatingNodeId),
          [annotatingNodeId, selectedNodes],
        );

        const single = selectedNodes.length === 1 ? selectedNodes[0] : null;
        const orderedNodes = useMemo(() => [...nodes].sort(byLayer), [nodes]);
        const normalized = useMemo(() => new Map(nodes.filter((n) => n.annotations?.length).map((n) =>
          [n.id, normalizeAnnotationsForStorage(n.annotations, n.width, n.height)])), [nodes]);
        const narrow = bounds.width < 860;
        const topInset = narrow ? 100 : 60;
        const toolButton = (label, title, action, active, disabled = false) => h("button", {
          key: title, type: "button", className: `dbc-pill-btn ${active ? "dbc-pill-btn--active" : ""}`,
          "aria-pressed": !!active, title, "aria-label": title, disabled: disabled || !stateLoaded, onClick: action,
        }, label);

        function renderToolbar(node) {
          const box = nodeRect(viewport, node);
          const image = isImageNode(node);
          const text = isTextNode(node);
          const expanded = menu?.id === node.id;
          const width = Math.min(bounds.width - 12, text ? 410 : 328);
          const left = clamp(box.left + (box.width - width) / 2, 6, bounds.width - width - 6);
          const top = clamp(box.top - 47, topInset, Math.max(topInset, bounds.height - 195));
          const disabled = Boolean(node.locked);
          const action = (label, onClick, blocked = false, title = label) => h("button", {
            key: label, title, disabled: blocked,
            onClick: () => { setMenu(null); onClick(); },
          }, label);
          const chat = () => handleSendToChat(node).catch((e) => showToast(e.message));
          const details = () => setInspector(!inspector);
          const imageActions = image && [
            action("📌 批注", () => openReview(node)),
            action("1:1", () => oneToOne(node), false, "1:1 原图"),
            action("💬 对话", chat),
          ];
          const palette = node.kind === "note" ? NOTE_COLORS : ANNOT_COLORS.map((c) => c.id);
          const colorKey = node.kind === "note" ? "bgColor" : "textColor";
          const menuWidth = Math.min(248, bounds.width - 12);
          const context = expanded && menu.x != null;
          const menuHeight = Math.min(302, bounds.height - 16);
          const menuTop = clamp(context ? menu.y : top + (width < 314 ? 70 : 44), 6, bounds.height - menuHeight - 8);
          return h(React.Fragment, null,
            !context && h("div", { className: "dbc-node-toolbar", style: { left, top, width } },
              imageActions,
              node.kind === "video" && action("📸 定格抽帧", () => handleCaptureVideoFrame(node)),
              node.kind === "video" && typeof window !== "undefined" && typeof window.__dshVideoReviewOpen === "function" &&
                action("🎬 审片", () => window.__dshVideoReviewOpen(node.videoPath)),
              text && palette.map((color, i) => h("button", {
                key: color, className: "dbc-swatch", title: (node.kind === "note" ? "便签配色 " : "文字颜色 ") + (i + 1),
                disabled, style: { background: color }, "aria-pressed": node[colorKey] === color,
                onClick: () => changeNode(node.id, { [colorKey]: color }),
              })),
              node.kind === "text" && h("select", { className: "dbc-select", title: "字号", value: node.fontSize || 36,
                disabled, onChange: (e) => changeNode(node.id, { fontSize: Number(e.target.value) }),
              }, [16, 24, 36, 48].map((v) => h("option", { key: v, value: v }, v))),
              action("ℹ️ 详情", details),
              h("button", {
                "aria-expanded": expanded, onClick: () => { setUpscaleMenuNodeId(""); setMenu(expanded ? null : { id: node.id }); },
              }, "⋯ 更多"),
            ),
            expanded && h("div", { className: "dbc-node-menu", style: {
              left: clamp(context ? menu.x : left + width - menuWidth, 6, bounds.width - menuWidth - 6),
              top: menuTop, width: menuWidth, maxHeight: menuHeight,
            } },
              context && image && action("📌 批注审图", () => openReview(node)),
              context && image && action("1:1 原图", () => oneToOne(node)),
              context && image && action("💬 对话", chat),
              context && action("ℹ️ 详情", details),
              context && node.kind === "video" && action("📸 定格抽帧", () => handleCaptureVideoFrame(node)),
              text && action("✎ 编辑", () => setEditingNode(node.id), disabled),
              image && action("📋 复制图", () => copyNodeImage(node)),
              image && node.prompt && action("✨ 复用提示词", () => remix(node)),
              image && action("📐 裁剪", () => setCroppingNodeId(node.id)),
              image && action(cutoutBusyId === node.id ? "⏳ 抠图中…" : "✂️ 抠图", () => handleCutoutNode(node), Boolean(cutoutBusyId)),
              image && !node.isSvg && !/\.svg(?:$|[?#])/i.test(node.imagePath || "") &&
                action(svgBusyId === node.id ? "⏳ 转SVG…" : "🧩 转SVG", () => handleToSvgNode(node), Boolean(svgBusyId)),
              image && action("🎬 转视频", () => { setBlendBarOpen(false); setVideoBarOpen(!videoBarOpen); }),
              image && action("⇄ 对比", () => handleOpenCompare(node)),
              image && (upscaleMenuNodeId === node.id
                ? ["2k", "4k"].map((s) => action(s.toUpperCase(), () => handleUpscale(node, s)))
                : h("button", { onClick: () => node.mediaName ? setUpscaleMenuNodeId(node.id) : showToast("仅 Flow 生成图片支持超清放大") }, "✨ 超分")),
              action("⬆️ 置顶", () => changeLayer(node, true), disabled),
              action("⬇️ 置底", () => changeLayer(node, false), disabled),
              action(disabled ? "🔓 解锁" : "🔒 锁定", () => changeNode(node.id, { locked: !node.locked })),
              !text && action("📂 访达", () => handleRevealNode(node)),
              action("⧉ 克隆", duplicateSelection),
              action("🗑️ 删除", () => deleteSelection([node.id]), disabled),
            ),
          );
        }

        function remix(node) {
          const next = { ...settings };
          if (ASPECT_OPTIONS.includes(node.aspect)) next.aspect = node.aspect;
          if (PROVIDER_OPTIONS.some((p) => p.id === node.provider)) next.provider = node.provider;
          if (models.some((m) => m.id === node.model)) next.model = node.model;
          if (node.provider === "localai") next.localaiPreset = node.localaiPreset || (node.model?.includes("noctq") ? "noctq" : "qwen21");
          if (node.provider === "openai-compat") {
            const profile = openaiProfiles.find((p) => p.id === node.openaiProfileId || p.model === node.model);
            if (profile) next.openaiProfileId = profile.id;
          }
          if (THINKING_OPTIONS.some((t) => t.id === node.thinkingLevel)) next.thinkingLevel = node.thinkingLevel;
          setSettings(next);
          scheduleSaveState(undefined, undefined, undefined, next);
          setPromptText(node.prompt || "");
          setSelectedIds([]);
          setInspector(false);
          promptRef.current?.focus();
        }

        function renderInspector(node) {
          const path = node.videoPath || node.imagePath || node.url;
          const annotations = normalized.get(node.id) || [];
          const fields = [
            ["类型", ({ text: "文字", note: "审稿便签", video: "视频" })[node.kind] || "图片"],
            ["真实像素", node.width && node.height ? `${node.width} × ${node.height}` : ""],
            ["模型", node.model], ["通道", PROVIDER_OPTIONS.find((p) => p.id === node.provider)?.shortLabel || node.provider],
            ["画幅", node.aspect], ["思考", THINKING_OPTIONS.find((t) => t.id === node.thinkingLevel)?.label || node.thinkingLevel],
            ["图层", String(layerOf(node))],
          ];
          return h("aside", { className: "dbc-inspector" },
            h("div", { className: "dbc-review-line" },
              h("strong", null, "节点详情"), toolButton("✕", "收起详情", () => setInspector(false))),
            h("h3", null, node.title || "未命名"),
            fields.map(([key, value]) => value && h("div", { key, className: "dbc-field" }, h("span", null, key), h("b", null, value))),
            path && h("div", null, h("p", null, path), toolButton("复制路径", "复制文件路径", async () => {
              try { await navigator.clipboard.writeText(path); showToast("路径已复制"); }
              catch { showToast("无法写入剪贴板，可选中路径手动复制"); }
            })),
            node.text && h("p", null, node.text),
            node.prompt && h("div", null, h("b", null, "提示词"), h("p", null, node.prompt),
              isImageNode(node) && toolButton("✨ 复用提示词重抽（Remix）", "复用提示词重抽", () => remix(node), true)),
            isImageNode(node) && h("div", null,
              toolButton(`📌 批注审图 · ${annotations.length}`, "批注审图", () => openReview(node)),
              annotations.map((a) => h("div", { key: a.id, className: "dbc-review-line" },
                h("input", { type: "checkbox", checked: a.resolved, disabled: reviewSaving, title: "已解决",
                  onChange: () => saveReview(node, annotations.map((item) => item === a ? { ...item, resolved: !item.resolved } : item))
                    .catch((err) => showToast(err.message)) }),
                h("button", { className: "dbc-issue", onClick: () => openReview(node, a.id) },
                  `${formatCircled(a.index)} ${a.instruction || a.text || a.label || REVIEW_TOOLS[a.tool]}`),
              ))),
            h("div", { className: "dbc-review-line" },
              toolButton("置顶", "置顶", () => changeLayer(node, true), false, node.locked),
              toolButton("置底", "置底", () => changeLayer(node, false), false, node.locked),
              toolButton(node.locked ? "🔓 解锁" : "🔒 锁定", "切换节点锁定", () => changeNode(node.id, { locked: !node.locked }), node.locked)),
          );
        }

        function renderMinimap() {
          const { x, y, zoom } = viewport;
          const visible = { x: -x / zoom, y: -y / zoom, w: bounds.width / zoom, h: bounds.height / zoom };
          const blocks = orderedNodes.map((n) => ({ x: n.x, y: n.y, w: cardWidthOf(n), h: getCardHeight(n), n }));
          const all = [...blocks, visible];
          const x0 = Math.min(...all.map((b) => b.x)), x1 = Math.max(...all.map((b) => b.x + b.w));
          const y0 = Math.min(...all.map((b) => b.y)), y1 = Math.max(...all.map((b) => b.y + b.h));
          const scale = Math.min(152 / Math.max(1, x1 - x0), 98 / Math.max(1, y1 - y0));
          const projection = mapDragRef.current || { scale, dx: 82 - (x0 + x1) * scale / 2, dy: 55 - (y0 + y1) * scale / 2 };
          const rect = (b) => ({
            x: projection.dx + b.x * projection.scale, y: projection.dy + b.y * projection.scale,
            width: Math.max(1, b.w * projection.scale), height: Math.max(1, b.h * projection.scale),
          });
          const pan = (e) => {
            const t = mapDragRef.current;
            if (!t) return;
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) * 164 / r.width - t.dx) / t.scale;
            const py = ((e.clientY - r.top) * 110 / r.height - t.dy) / t.scale;
            const next = { x: bounds.width / 2 - px * zoom, y: bounds.height / 2 - py * zoom, zoom };
            setViewport(next);
            scheduleSaveState(next);
          };
          return h("svg", {
            className: "dbc-minimap", viewBox: "0 0 164 110",
            onPointerDown: (e) => {
              if (e.button !== 0) return;
              mapDragRef.current = projection;
              e.currentTarget.setPointerCapture(e.pointerId);
              pan(e);
            },
            onPointerMove: pan,
            onLostPointerCapture: () => { mapDragRef.current = null; setViewport((v) => ({ ...v })); },
          },
            blocks.map((b) => h("rect", { ...rect(b), key: b.n.id, rx: 1,
              fill: isTextNode(b.n) ? b.n.bgColor === "transparent" ? "#fbbf24" : b.n.bgColor || "#fef3bc" : b.n.kind === "video" ? "#db6eb3" : "#60a5fa",
              opacity: b.n.locked ? 0.42 : 0.85 })),
            h("rect", { ...rect(visible), stroke: "var(--dbc-accent)", strokeWidth: 1.5, fill: "#eab30816" }),
          );
        }

        const gflowCount = health?.providers?.gflow?.dailyCount ?? health?.usage?.gflow ?? 0;
        const gflowLimit = health?.providers?.gflow?.dailyLimit ?? health?.usage?.gflowLimit ?? 60;
        const webOnline = Boolean(health?.providers?.geminiWeb?.ok);
        const chatgptWebOnline = Boolean(health?.providers?.chatgptWeb?.ok);
        const openaiReady = Boolean(health?.providers?.openaiCompat?.ok);
        const openaiProfiles = health?.providerConfig?.openaiProfiles || [];
        const activeOpenAiProfileId =
          settings.openaiProfileId || health?.providerConfig?.activeOpenAiProfileId || openaiProfiles[0]?.id || "";
        const currentProvider = settings.provider || "auto";
        const gridStep = Math.max(12, Math.round(24 * viewport.zoom));

        return h(
          "div",
          {
            className: `dbc-root ${fullscreen ? "dbc-root--fullscreen" : ""} ${narrow ? "dbc-root--narrow" : ""} ${bounds.width < 1060 ? "dbc-root--map" : ""}`,
            onPointerDownCapture: (e) => {
              if (menu && !e.target.closest(".dbc-node-menu, .dbc-node-toolbar")) setMenu(null);
            },
          },

          // 隐藏文件选择器
          h("input", {
            ref: fileInputRef,
            type: "file",
            accept: "image/*",
            multiple: true,
            style: { display: "none" },
            onChange: async (e) => {
              const files = Array.from(e.target.files || []);
              for (const file of files) {
                const dataUrl = await readFileAsDataUrl(file);
                await uploadAndAddImage(dataUrl, file.name);
              }
              e.target.value = "";
            },
          }),

          // 左上角极简毛玻璃胶囊
          h(
            "div",
            { className: "dbc-corner dbc-corner--left" },
            h("button", { className: "dbc-pill-btn", onClick: () => fileInputRef.current?.click() }, "+ 导入图片"),
            selectedImageNodes.length >= 2
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn dbc-pill-btn--blend",
                    disabled: blendBusy,
                    onClick: () => setBlendBarOpen((v) => !v),
                    title: "按当前画布摆位与缩放比例，为前景补齐接触阴影与真实环境光影",
                  },
                  blendBusy ? "✨ 准备中…" : "✨ 光影融合",
                )
              : null,
            selectedImageNodes.length === 2
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn",
                    disabled: videoBusy,
                    onClick: () => {
                      setBlendBarOpen(false);
                      setVideoBarOpen((v) => !v);
                    },
                    title: "以选中的两张图片作为首帧与尾帧一键生成视频",
                  },
                  "🎬 首尾帧视频",
                )
              : null,
            selectedIds.length >= 2
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn",
                    onClick: handleCreateFrameFromSelected,
                    title: "将选中的节点打组为可拖动、可命名的画板分组框",
                  },
                  "🗂️ 建画板",
                )
              : null,
            selectedImageNodes.length >= 2
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn",
                    disabled: contactSheetBusy,
                    onClick: () => void handleCreateContactSheet(selectedImageNodes),
                    title: "将选中的 2~9 张图拼成带 01/02 编号的高清审稿接触表",
                  },
                  contactSheetBusy ? "拼图中…" : "🖼️ 接触表",
                )
              : null,
            selectedIds.length >= 2 && selectedNodes.some((n) => !isTextNode(n))
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn",
                    disabled: exportZipBusy,
                    onClick: () => void handleExportZip(selectedNodes, "banana-canvas-selected"),
                    title: "一键将选中素材打包为 ZIP 并于访达中显示",
                  },
                  exportZipBusy ? "打包中…" : "📦 导出 ZIP",
                )
              : null,
            selectedImageNodes.length === 2
              ? h(
                  "button",
                  { className: "dbc-pill-btn", onClick: () => handleOpenCompare(null) },
                  "⇄ 对比",
                )
              : null,
            selectedIds.length > 1
              ? h(
                  "button",
                  {
                    className: "dbc-pill-btn",
                    onClick: () => {
                      setSelectedIds([]);
                      setBlendBarOpen(false);
                      setVideoBarOpen(false);
                    },
                  },
                  "清空选中",
                )
              : null,
          ),

          videoBarOpen && (selectedImageNodes.length === 1 || selectedImageNodes.length === 2)
            ? h(
                "div",
                { className: "dbc-video-bar", onPointerDown: (e) => e.stopPropagation() },
                h(
                  "span",
                  { className: "dbc-video-badge" },
                  selectedImageNodes.length === 2 ? "🎬 首帧 → 尾帧" : "🎬 首帧转视频",
                ),
                h("input", {
                  className: "dbc-blend-input",
                  autoFocus: true,
                  placeholder: "输入镜头运动与动作描述（如：镜头缓慢推进，微风轻拂发丝）…",
                  value: videoPrompt,
                  onChange: (e) => setVideoPrompt(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSubmitVideo();
                    } else if (e.key === "Escape") {
                      setVideoBarOpen(false);
                    }
                  },
                }),
                h(
                  "select",
                  {
                    className: "dbc-video-select",
                    value: videoModel,
                    onChange: (e) => setVideoModel(e.target.value),
                    title: "视频生成模型",
                  },
                  VIDEO_MODEL_OPTIONS.map((m) => h("option", { key: m.id, value: m.id }, m.label)),
                ),
                h(
                  "select",
                  {
                    className: "dbc-video-select",
                    value: videoAspect,
                    onChange: (e) => setVideoAspect(e.target.value),
                    title: "视频画幅",
                  },
                  VIDEO_ASPECT_OPTIONS.map((a) => h("option", { key: a, value: a }, a)),
                ),
                h(
                  "select",
                  {
                    className: "dbc-video-select",
                    value: String(videoDuration),
                    onChange: (e) => setVideoDuration(Number(e.target.value) || 5),
                    title: "视频时长",
                  },
                  VIDEO_DURATION_OPTIONS.map((sec) => h("option", { key: sec, value: String(sec) }, `${sec}s`)),
                ),
                h(
                  "button",
                  {
                    className: "dbc-pill-btn dbc-pill-btn--active",
                    disabled: videoBusy,
                    onClick: () => void handleSubmitVideo(),
                  },
                  videoBusy ? "提交中…" : "生成",
                ),
                h(
                  "button",
                  { className: "dbc-pill-btn", onClick: () => setVideoBarOpen(false) },
                  "✕",
                ),
              )
            : null,

          blendBarOpen && selectedImageNodes.length >= 2
            ? h(
                "div",
                { className: "dbc-blend-bar", onPointerDown: (e) => e.stopPropagation() },
                h("input", {
                  className: "dbc-blend-input",
                  autoFocus: true,
                  placeholder: "光影 / 氛围补充（可留空直接融合）…",
                  value: blendPrompt,
                  onChange: (e) => setBlendPrompt(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleConfirmBlend();
                    } else if (e.key === "Escape") {
                      setBlendBarOpen(false);
                    }
                  },
                }),
                h(
                  "button",
                  {
                    className: "dbc-pill-btn dbc-pill-btn--active",
                    disabled: blendBusy,
                    onClick: () => void handleConfirmBlend(),
                  },
                  blendBusy ? "融合中…" : "✨ 立即融合",
                ),
                h(
                  "button",
                  { className: "dbc-pill-btn", onClick: () => setBlendBarOpen(false) },
                  "✕",
                ),
              )
            : null,

          // 右上角极简毛玻璃胶囊
          h(
            "div",
            { className: "dbc-corner dbc-corner--right" },
            h(
              "button",
              {
                className: "dbc-pill-btn",
                onClick: () => setShowConfigModal(true),
                title: "配置 OpenAI 兼容接口（GPT Image / 豆包 / FLUX 等）与 BrowserOS 地址",
              },
              openaiReady ? "⚙ 通道" : "⚙ 配接口",
            ),
            h(
              "button",
              {
                className: "dbc-pill-btn",
                disabled: arrangeBusy || nodes.length === 0,
                onClick: () => void handleArrangeCanvas(),
                title: "一键将画布所有散落节点按整洁网格自动对齐",
              },
              arrangeBusy ? "整理中…" : "⊞ 整理",
            ),
            h("button", { className: "dbc-pill-btn", onClick: handleFitView, title: "适应画面 (0)" }, "适应画面"),
            h("button", { className: "dbc-pill-btn", disabled: !nodes.some(isImageNode), onClick: () => oneToOne(), title: "原图真实像素 (1)" }, "1:1 原图"),
            h("button", { className: "dbc-pill-btn", onClick: () => setShowPins(!showPins), "aria-pressed": showPins, title: "显隐批注钉" }, showPins ? "📌" : "隐藏钉"),
            h("button", { className: "dbc-pill-btn", disabled: !single, onClick: () => setInspector(!inspector), title: "节点详情" }, "ℹ️"),
            h(
              "button",
              { className: "dbc-pill-btn", onClick: handleResetZoom, title: "点击重置为 100%" },
              `${Math.round(viewport.zoom * 100)}%`,
            ),
            h(
              "button",
              {
                className: `dbc-pill-btn ${fullscreen ? "dbc-pill-btn--active" : ""}`,
                onClick: () => {
                  if (props?.onCloseOverlay && fullscreen) props.onCloseOverlay();
                  else setFullscreen((v) => !v);
                },
              },
              fullscreen ? "✕ 退出" : "⛶ 全屏",
            ),
          ),

          // 无限画布舞台（100% 铺满）
          h(
            "div",
            {
              ref: stageRef,
              className: `dbc-stage ${panning ? "dbc-stage--panning" : ""} ${dragOver ? "dbc-stage--dragover" : ""}`,
              style: {
                cursor: panning ? "grabbing" : tool === "h" ? "grab" : tool === "c" ? "crosshair" : "default",
                backgroundSize: `${gridStep}px ${gridStep}px`,
                backgroundPosition: `${viewport.x % gridStep}px ${viewport.y % gridStep}px`,
              },
              tabIndex: -1,
              onPointerDown: handleStagePointerDown,
              onPointerMove: handleStagePointerMove,
              onPointerUp: handleStagePointerUp,
              onPointerCancel: handleStagePointerUp,
              onLostPointerCapture: handleStagePointerUp,
              onDragOver: (e) => {
                e.preventDefault();
                setDragOver(true);
              },
              onDragLeave: () => setDragOver(false),
              onDrop: async (e) => {
                e.preventDefault();
                setDragOver(false);
                const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/"));
                for (const file of files) {
                  const dataUrl = await readFileAsDataUrl(file);
                  await uploadAndAddImage(dataUrl, file.name);
                }
              },
            },

            nodes.length === 0 && activeJobs.length === 0 && failedJobs.length === 0
              ? h(
                  "div",
                  { className: "dbc-empty" },
                  h("div", { className: "dbc-empty-icon" }, "🍌"),
                  h("div", { className: "dbc-empty-text" }, "输入描述开始创作，或拖入 / 粘贴图片"),
                )
              : null,

            h(
              "div",
              {
                className: "dbc-world",
              },
              // 画板分组框层（Frame，位于节点下方）
              frames.map((frame) =>
                h(
                  "div",
                  {
                    key: frame.id,
                    className: "dbc-frame",
                    style: screenRect(viewport, frame.x, frame.y, frame.width, frame.height),
                  },
                  h(
                    "div",
                    {
                      className: "dbc-frame-header",
                      onPointerDown: (e) => {
                        if (e.target.closest("button, input")) return;
                        if (wantsPan(e)) return begin(e, "pan");
                        const origins = new Map(getNodesInsideFrame(frame).filter((n) => !n.locked).map((n) => [n.id, n]));
                        begin(e, "frame", { frame, origins });
                      },
                    },
                    editingFrameId === frame.id
                      ? h("input", {
                          className: "dbc-frame-title-input",
                          autoFocus: true,
                          value: editingFrameTitle,
                          onChange: (e) => setEditingFrameTitle(e.target.value),
                          onBlur: () => handleCommitRenameFrame(frame.id),
                          onKeyDown: (e) => {
                            if (e.key === "Enter") handleCommitRenameFrame(frame.id);
                            else if (e.key === "Escape") {
                              setEditingFrameId("");
                              setEditingFrameTitle("");
                            }
                          },
                        })
                      : h(
                          "span",
                          {
                            className: "dbc-frame-title",
                            title: "双击重命名画板，拖动标题栏可带动框内所有素材一起移动",
                            onDoubleClick: (e) => {
                              e.stopPropagation();
                              setEditingFrameId(frame.id);
                              setEditingFrameTitle(frame.title || "画板");
                            },
                          },
                          `🗂️ ${frame.title || "画板"}`,
                        ),
                    h(
                      "div",
                      { className: "dbc-frame-actions", onPointerDown: (e) => e.stopPropagation() },
                      h(
                        "button",
                        {
                          title: "将本画板内图片拼成高清审稿接触表",
                          onClick: () => void handleCreateContactSheet(getNodesInsideFrame(frame), frame.title || "画板接触表"),
                        },
                        "🖼️",
                      ),
                      h(
                        "button",
                        {
                          title: "打包导出本画板内全部素材 ZIP",
                          onClick: () => void handleExportZip(getNodesInsideFrame(frame), frame.title || "banana-frame"),
                        },
                        "📦",
                      ),
                      h(
                        "button",
                        {
                          title: "删除画板框（保留内部素材）",
                          onClick: () => handleDeleteFrame(frame.id),
                        },
                        "✕",
                      ),
                    ),
                  ),
                  h("div", {
                    className: "dbc-resize-handle", title: "缩放画板",
                    onPointerDown: (e) => begin(e, wantsPan(e) ? "pan" : "frameSize", { frame }),
                  }),
                ),
              ),

              // SVG 血缘连线层
              h(
                "svg",
                { className: "dbc-edges-svg" },
                h(
                  "g",
                  null,
                  edges.map((ed) => {
                    const fromNode = nodeById.get(ed.from);
                    const toNode = nodeById.get(ed.to);
                    if (!fromNode || !toNode) return null;
                    const fromGeo = edgeGeometry(viewport, fromNode);
                    const toGeo = edgeGeometry(viewport, toNode);
                    const d = buildBezierPath(fromGeo, toGeo);
                    const isRef = ed.kind === "ref";
                    const isUpscale = ed.kind === "upscale";
                    const isCutout = ed.kind === "cutout";
                    const isSvg = ed.kind === "svg";
                    const isBlend = ed.kind === "blend";
                    const isVideo = ed.kind === "video";
                    const isVideoEnd = isVideo && ed.role === "end";
                    const isFrame = ed.kind === "frame";
                    const isCrop = ed.kind === "crop";
                    const strokeColor = isVideo
                      ? "#ec4899"
                      : isFrame
                        ? "#38bdf8"
                        : isCrop
                          ? "#fb923c"
                          : isSvg
                            ? "#14b8a6"
                            : isCutout
                              ? "#06b6d4"
                              : isBlend
                                ? "#a855f7"
                                : isUpscale
                                  ? "#10b981"
                                  : isRef
                                    ? "#60a5fa"
                                    : "#facc15";
                    return h("path", {
                      key: ed.id,
                      d,
                      className: "dbc-edge-path",
                      stroke: ed.kind === "review" ? "#fb7185" : strokeColor,
                      strokeDasharray: isRef || isVideoEnd ? "6 5" : undefined,
                      opacity: 0.72,
                      onMouseEnter: (e) => setHoveredEdge({ edge: ed, x: e.clientX, y: e.clientY }),
                      onMouseLeave: () => setHoveredEdge(null),
                    });
                  }),
                ),
              ),

              // 同一层级保持原始顺序，选中状态不改变实际遮挡关系。
              orderedNodes.map((node) => {
                const selIdx = selectedImageNodes.indexOf(node);
                const isSelected = selectedIds.includes(node.id);
                const isVideoNode = node.kind === "video";
                const box = nodeRect(viewport, node);
                const annotations = normalized.get(node.id) || [];
                const pending = annotations.filter((a) => !a.resolved).length;
                const img = imageContentRect(node, box.width, box.height);
                const isAlpha = Boolean(node.isCutout || node.hasAlpha);
                const showingRaw = isShowingRaw(node);
                const displayImgPath = showingRaw ? node.rawGeneratedPath : node.imagePath || node.url;
                const isText = isTextNode(node);
                const editing = editingNode === node.id;
                return h(
                  "div",
                  {
                    key: node.id,
                    className: `dbc-node ${isSelected ? "dbc-node--selected" : ""} ${node.kind === "text" ? "dbc-node--title" : ""}`,
                    style: box,
                    onPointerDown: (e) => startNode(e, node, box),
                    onContextMenu: (e) => {
                      if (isEditableElement(e.target)) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const r = stageRef.current.getBoundingClientRect();
                      setSelectedIds([node.id]);
                      setUpscaleMenuNodeId("");
                      setMenu({ id: node.id, x: e.clientX - r.left, y: e.clientY - r.top });
                    },
                    onDoubleClick: (e) => {
                      if (e.target.closest("button, textarea, .dbc-resize-handle") || tool !== "v") return;
                      e.stopPropagation();
                      if (isImageNode(node)) openReview(node);
                      else if (isText && !node.locked) setEditingNode(node.id);
                    },
                  },
                  node.locked && h("button", {
                    className: "dbc-badge dbc-unlock", title: "解锁节点", onClick: () => changeNode(node.id, { locked: false }),
                  }, "🔒"),
                  isText ? h("div", {
                    className: "dbc-node-frame dbc-paper",
                    style: {
                      background: node.kind === "note" ? node.bgColor || NOTE_COLORS[0] : "transparent",
                      color: node.textColor || (node.kind === "note" ? "#27272a" : "var(--dbc-text)"),
                      fontSize: (node.fontSize || 16) * viewport.zoom,
                      padding: (node.kind === "note" ? 14 : 4) * viewport.zoom,
                    },
                  }, editing ? h("textarea", {
                    autoFocus: true, defaultValue: node.text, placeholder: node.title, onBlur: (e) => commitText(node, e),
                    onKeyDown: (e) => {
                      if (e.nativeEvent.isComposing) return;
                      if (e.key === "Escape") e.currentTarget.dataset.cancel = "1";
                      if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
                        e.preventDefault(); e.currentTarget.blur();
                      }
                    },
                  }) : node.text || node.title) :
                  isVideoNode
                    ? h(
                        "div",
                        { className: "dbc-node-frame dbc-node-frame--video" },
                        h(
                          "div",
                          { className: "dbc-video-dragbar", title: "按住顶条拖拽视频卡片" },
                          h("span", null, `🎬 ${node.title || "AI 视频"}`),
                          h("span", null, node.duration ? `${node.duration}s` : "VIDEO"),
                        ),
                        h("video", {
                          ref: (el) => {
                            if (el) videoElsRef.current.set(node.id, el);
                            else videoElsRef.current.delete(node.id);
                          },
                          className: "dbc-node-video",
                          src: (typeof window !== "undefined" && typeof window.__dshVideoReviewStreamUrl === "function" && window.__dshVideoReviewStreamUrl(node.videoPath || node.url)) || buildFileUrl(node.videoPath || node.url),
                          controls: true,
                          playsInline: true,
                          preload: "metadata",
                          crossOrigin: "anonymous",
                          onPointerDown: (e) => {
                            if (wantsPan(e)) return;
                            e.stopPropagation();
                            setSelectedIds(e.shiftKey ? (isSelected ? selectedIds.filter((id) => id !== node.id) : [...selectedIds, node.id]) : [node.id]);
                          },
                        }),
                      )
                    : h(
                        "div",
                        { className: `dbc-node-frame ${isAlpha ? "dbc-node-frame--alpha" : ""}` },
                        selectedImageNodes.length > 1 && selIdx >= 0
                          ? h("span", { className: "dbc-node-corner-tag dbc-node-corner-tag--ref" }, `参考 ${selIdx + 1}`)
                          : null,
                        node.scale && !annotations.length
                          ? h(
                              "span",
                              { className: "dbc-node-corner-tag dbc-node-corner-tag--scale" },
                              String(node.scale).toUpperCase(),
                            )
                          : null,
                        node.pixelLocked
                          ? h(
                              "button",
                              {
                                type: "button",
                                className: `dbc-node-corner-tag dbc-node-corner-tag--lock ${showingRaw ? "dbc-node-corner-tag--lock-raw" : ""}`,
                                title: node.rawGeneratedPath
                                  ? "点击在「🔒 像素保护版」与「原始生成版」间一键切换对比"
                                  : "未标注区域已柔边锁死原图像素",
                                onPointerDown: (e) => e.stopPropagation(),
                                onClick: (e) => {
                                  e.stopPropagation();
                                  if (!node.rawGeneratedPath) return;
                                  setShowRawNodeIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                                },
                              },
                              showingRaw ? "👁️ 原始生成" : "🔒 像素保护",
                            )
                          : null,
                        node.fallbackFrom
                          ? h(
                              "span",
                              {
                                className: `dbc-node-corner-tag dbc-node-corner-tag--fallback ${node.pixelLocked ? "dbc-node-corner-tag--fallback-right" : ""}`,
                                title: node.fallbackReason || "已自动接力至 Gemini 网页端",
                              },
                              "⚡ 网页接力",
                            )
                          : null,
                        annotations.length > 0 && h("button", {
                          className: `dbc-badge ${pending ? "" : "is-done"}`,
                          title: "打开批注审图", onClick: () => openReview(node),
                        }, pending ? `📌 ${pending}` : `✓ ${annotations.length}`),
                        showPins && box.width >= 160 && annotations.map((a) => {
                          const p = annotationAnchor(a);
                          return h("button", {
                            key: a.id, className: `dbc-pin ${a.resolved ? "is-done" : ""}`,
                            style: { left: img.left + p.x * img.width, top: img.top + p.y * img.height },
                            title: a.instruction || a.text || a.label || REVIEW_TOOLS[a.tool],
                            onClick: () => openReview(node, a.id),
                          }, formatCircled(a.index));
                        }),
                        h("img", {
                          className: "dbc-node-img",
                          src: buildFileUrl(displayImgPath),
                          alt: node.title || "画布图像",
                          draggable: false,
                        }),
                      ),
                  single === node && !node.locked && !editing && h("div", {
                    className: "dbc-resize-handle", title: isText ? "调整大小" : "拖拽等比缩放大小",
                    onPointerDown: (e) => begin(e, wantsPan(e) ? "pan" : "resize", { node }),
                  }),
                );
              }),

              // 生成中占位卡
              activeJobs.map((job, idx) => {
                const parent = job.sourceNodeId ? nodeById.get(job.sourceNodeId) : null;
                const px = parent
                  ? (Number(parent.x) || 120) + (Number(parent.cardWidth) || 280) + 100
                  : 120 + nodes.length * 340;
                const py = parent ? (Number(parent.y) || 110) + idx * 320 : 110 + idx * 320;
                const sec = job.startedAt ? ((nowTick - job.startedAt) / 1000).toFixed(1) : "0.0";
                const providerLabelMap = {
                  gflow: "GFlow",
                  "gemini-web": "Gemini 网页端",
                  "chatgpt-web": "ChatGPT 网页端",
                  "openai-compat": "OpenAI 兼容",
                  localai: "LocalAI",
                };
                const providerBadge = providerLabelMap[job.provider] || job.provider || "";
                const progressMsg =
                  job.progressText ||
                  (Array.isArray(job.logs) && job.logs.length > 0 ? job.logs[job.logs.length - 1] : "") ||
                  "已提交任务，正在启动通道…";
                return h(
                  "div",
                  {
                    key: job.id,
                    className: "dbc-placeholder",
                    style: screenRect(viewport, px, py, 280, 280),
                  },
                  h("div", { className: "dbc-spinner" }),
                  h(
                    "div",
                    { style: { fontWeight: 600, fontSize: "13px" } },
                    `${job.type === "video" ? "生成视频中…" : job.type === "upscale" ? "超分中…" : "生成中…"}${providerBadge ? ` · ${providerBadge}` : ""}`,
                  ),
                  h("div", { className: "dbc-placeholder-progress", title: progressMsg }, progressMsg),
                  job.prompt
                    ? h("div", { className: "dbc-placeholder-prompt", title: job.prompt }, `“${job.prompt}”`)
                    : null,
                  h(
                    "div",
                    { style: { fontSize: "11.5px", color: "var(--dbc-text-muted)", fontFamily: "ui-monospace, monospace" } },
                    `${sec}s`,
                  ),
                  h("button", { className: "dbc-pill-btn", onClick: () => void handleCancelJob(job.id) }, "取消"),
                );
              }),

              // 失败诊断卡（保留错误信息与提示词，避免静默消失）
              failedJobs.map((job, idx) => {
                const parent = job.sourceNodeId ? nodeById.get(job.sourceNodeId) : null;
                const offsetIdx = activeJobs.length + idx;
                const px = parent
                  ? (Number(parent.x) || 120) + (Number(parent.cardWidth) || 280) + 100
                  : 120 + nodes.length * 340;
                const py = parent ? (Number(parent.y) || 110) + offsetIdx * 320 : 110 + offsetIdx * 320;
                const errText = job.error || "生图失败，请检查通道配置与登录状态";
                return h(
                  "div",
                  {
                    key: `fail-${job.id}`,
                    className: "dbc-placeholder dbc-placeholder--failed",
                    style: screenRect(viewport, px, py, 300, 240),
                  },
                  h("div", { style: { fontWeight: 600, fontSize: "13px", color: "var(--dbc-danger)" } }, "⚠️ 生成失败"),
                  h("div", { className: "dbc-placeholder-error", title: errText }, errText),
                  job.prompt
                    ? h("div", { className: "dbc-placeholder-prompt", title: job.prompt }, `提示词：${job.prompt}`)
                    : null,
                  h(
                    "div",
                    { style: { display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center", marginTop: "4px" } },
                    job.prompt
                      ? h(
                          "button",
                          {
                            className: "dbc-pill-btn",
                            onClick: () => {
                              setPromptText(job.prompt);
                              setFailedJobs((prev) => prev.filter((j) => j.id !== job.id));
                            },
                          },
                          "填回提示词",
                        )
                      : null,
                    h(
                      "button",
                      {
                        className: "dbc-pill-btn",
                        onClick: () => setShowConfigModal(true),
                      },
                      "⚙ 检查通道",
                    ),
                    h(
                      "button",
                      {
                        className: "dbc-pill-btn",
                        onClick: () => setFailedJobs((prev) => prev.filter((j) => j.id !== job.id)),
                      },
                      "关闭",
                    ),
                  ),
                );
              }),
            ),

            marquee && h("div", { className: "dbc-marquee", style: marquee }),
            pinDraft && h("input", {
              key: pinDraft.id + "-" + pinDraft.x + "-" + pinDraft.y,
              autoFocus: true, maxLength: 1000, className: "dbc-inline", readOnly: reviewSaving,
              placeholder: "描述问题，回车保存图钉",
              style: { left: clamp(pinDraft.x, 6, Math.max(6, bounds.width - 218)),
                top: clamp(pinDraft.y, 6, Math.max(6, bounds.height - 42)) },
              onKeyDown: (e) => {
                if (e.nativeEvent.isComposing || reviewSaving) return;
                if (e.key === "Enter") { e.preventDefault(); void saveQuickPin(e.currentTarget.value); }
                if (e.key === "Escape") setPinDraft(null);
              },
            }),
            hoveredEdge
              ? h(
                  "div",
                  {
                    className: "dbc-edge-tooltip",
                    style: { left: `${hoveredEdge.x + 14}px`, top: `${hoveredEdge.y + 14}px` },
                  },
                  hoveredEdge.edge.prompt || "血缘关联",
                )
              : null,
          ),

          h("nav", { className: "dbc-left-rail", "aria-label": "画布工具" },
            toolButton("↖", "选择与框选 (V)", () => setTool("v"), tool === "v"),
            toolButton("✋", "抓手平移 (H)", () => setTool("h"), tool === "h"),
            toolButton("📍", "原地批注图钉 (C)", () => setTool("c"), tool === "c"),
            toolButton("📝", "审稿便签 (N)", () => addTextNode("note")),
            toolButton("T", "自由文字 (T)", () => addTextNode("text")),
            toolButton("▣", "选中建画板 (F)", handleCreateFrameFromSelected, false, selectedIds.length < 2),
            h("hr"),
            toolButton("↶", "撤销 ⌘Z", () => undoScene(false), false, !history.current.past.length),
            toolButton("↷", "重做 ⌘⇧Z", () => undoScene(true), false, !history.current.future.length),
            toolButton("📌", "显隐卡片批注钉", () => setShowPins(!showPins), showPins),
            toolButton("🗺️", "小地图", () => setShowMap(!showMap), showMap, !nodes.length),
          ),
          showMap && nodes.length > 0 && renderMinimap(),
          single && !editingNode && !pinDraft && !videoBarOpen && !blendBarOpen && (tool === "v" || menu) && renderToolbar(single),
          single && inspector && renderInspector(single),

          // 底部悬浮 Gemini 风格创作胶囊
          h(
            "div",
            { className: "dbc-composer-wrap" },
            (() => {
              const curProvider = settings.provider || "auto";
              const webSelected = curProvider === "gemini-web" || curProvider === "chatgpt-web";
              const autoNeedsWeb =
                curProvider === "auto" &&
                health &&
                !health?.providers?.gflow?.ok &&
                !health?.providers?.openaiCompat?.ok &&
                !health?.providers?.localai?.ok;
              const neoOffline = health && !health?.providers?.geminiWeb?.ok;
              if (!((webSelected || autoNeedsWeb) && neoOffline)) return null;
              return h(
                "div",
                { className: "dbc-neo-banner" },
                h(
                  "span",
                  null,
                  "🌐 网页端生图需配套安装并启动 BrowserOS neo（默认 9200 / 9010 端口），并在其中登录 Gemini / ChatGPT 网页。",
                ),
                h(
                  "div",
                  { className: "dbc-neo-banner-actions" },
                  h(
                    "button",
                    {
                      className: "dbc-pill-btn",
                      onClick: () => {
                        void refreshHealth();
                        showToast("正在重新检测 BrowserOS neo 连接…");
                      },
                    },
                    "重新检测",
                  ),
                  h(
                    "button",
                    {
                      className: "dbc-pill-btn",
                      onClick: () => setShowConfigModal(true),
                    },
                    "⚙ 配置端口",
                  ),
                ),
              );
            })(),
            selectedImageNodes.length > 0
              ? h(
                  "div",
                  { className: "dbc-ref-strip" },
                  h(
                    "span",
                    { className: "dbc-ref-chip" },
                    h(
                      "span",
                      { className: "dbc-ref-thumbs" },
                      selectedImageNodes.slice(0, 4).map((n) =>
                        h("img", {
                          key: n.id,
                          className: "dbc-ref-thumb",
                          src: buildFileUrl(n.imagePath || n.url),
                          alt: "",
                        }),
                      ),
                    ),
                    `已选 ${selectedImageNodes.length} 张参考图`,
                    h(
                      "button",
                      {
                        className: "dbc-ref-clear",
                        title: "清空参考图",
                        onClick: () => setSelectedIds([]),
                      },
                      "×",
                    ),
                  ),
                )
              : null,

            h(
              "div",
              { className: "dbc-composer-row" },
              h("textarea", {
                className: "dbc-textarea", ref: promptRef,
                rows: 1,
                placeholder: "描述你想生成的画面，或选中图片直接修改…",
                value: promptText,
                onChange: (e) => setPromptText(e.target.value),
                onKeyDown: (e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleGenerate();
                  }
                },
              }),
              h(
                "button",
                {
                  className: "dbc-send-btn",
                  disabled: generateBusy,
                  onClick: () => void handleGenerate(),
                },
                activeJobs.length > 0 || generateBusy ? h("span", { className: "dbc-spinner dbc-spinner--sm" }) : null,
                selectedImageNodes.length > 0 ? "改图" : "生成",
              ),
            ),

            h(
              "div",
              { className: "dbc-controls" },
              // 1. 通道
              h(
                "select",
                {
                  className: "dbc-select",
                  title: "生图通道",
                  value: currentProvider,
                  onChange: (e) => {
                    const next = { ...settings, provider: e.target.value };
                    setSettings(next);
                    scheduleSaveState(viewport, nodes, edges, next);
                  },
                },
                h("option", { value: "auto" }, "⚡ 智能接力"),
                h("option", { value: "gflow" }, `GFlow (已用 ${gflowCount}/${gflowLimit})`),
                h("option", { value: "gemini-web" }, `Gemini 网页 (${webOnline ? "在线" : "离线"})`),
                h("option", { value: "chatgpt-web" }, `ChatGPT 网页 (${chatgptWebOnline ? "在线" : "离线"})`),
                h("option", { value: "openai-compat" }, `OpenAI 兼容 (${openaiReady ? "已配" : "未配密钥"})`),
                h("option", { value: "localai" }, "本地 LocalAI"),
              ),

              // 2. 模型
              currentProvider === "localai"
                ? h(
                    "select",
                    {
                      className: "dbc-select",
                      title: "本地模型",
                      value: settings.localaiPreset || "qwen21",
                      onChange: (e) => {
                        const next = { ...settings, localaiPreset: e.target.value };
                        setSettings(next);
                        scheduleSaveState(viewport, nodes, edges, next);
                      },
                    },
                    LOCALAI_PRESET_OPTIONS.map((p) => h("option", { key: p.id, value: p.id }, p.label)),
                  )
                : currentProvider === "openai-compat"
                  ? h(
                      "select",
                      {
                        className: "dbc-select",
                        title: "OpenAI 兼容预设（可在右上角「⚙ 通道」编辑或新增）",
                        value: activeOpenAiProfileId,
                        onChange: (e) => {
                          if (e.target.value === "__open_cfg__") {
                            setShowConfigModal(true);
                            return;
                          }
                          const next = { ...settings, openaiProfileId: e.target.value };
                          setSettings(next);
                          scheduleSaveState(viewport, nodes, edges, next);
                        },
                      },
                      openaiProfiles.map((p) =>
                        h(
                          "option",
                          { key: p.id, value: p.id },
                          `${p.name}${p.hasApiKey ? "" : " (未配密钥)"}`,
                        ),
                      ),
                      h("option", { value: "__open_cfg__" }, "⚙ 配置 / 新增接口…"),
                    )
                  : h(
                      "select",
                      {
                        className: "dbc-select",
                        title: "模型",
                        value: settings.model,
                        disabled: currentProvider === "gemini-web" || currentProvider === "chatgpt-web",
                        onChange: (e) => {
                          const next = { ...settings, model: e.target.value };
                          setSettings(next);
                          scheduleSaveState(viewport, nodes, edges, next);
                        },
                      },
                      models.map((m) => h("option", { key: m.id, value: m.id }, m.shortLabel || m.label)),
                    ),

              // 3. 画幅
              h(
                "select",
                {
                  className: "dbc-select",
                  title: "画幅比例",
                  value: settings.aspect,
                  onChange: (e) => {
                    const next = { ...settings, aspect: e.target.value };
                    setSettings(next);
                    scheduleSaveState(viewport, nodes, edges, next);
                  },
                },
                ASPECT_OPTIONS.map((a) => h("option", { key: a, value: a }, a)),
              ),

              // 4. 张数
              h(
                "select",
                {
                  className: "dbc-select",
                  title: "生成张数",
                  value: String(settings.count),
                  disabled:
                    currentProvider === "localai" ||
                    currentProvider === "gemini-web" ||
                    currentProvider === "chatgpt-web",
                  onChange: (e) => {
                    const next = { ...settings, count: Number(e.target.value) };
                    setSettings(next);
                    scheduleSaveState(viewport, nodes, edges, next);
                  },
                },
                [1, 2, 3, 4].map((n) => h("option", { key: n, value: String(n) }, `${n}张`)),
              ),

              // 5. 思考强度
              h(
                "select",
                {
                  className: "dbc-select",
                  title: "思考强度",
                  value: settings.thinkingLevel || "",
                  disabled:
                    currentProvider === "localai" ||
                    currentProvider === "gemini-web" ||
                    currentProvider === "chatgpt-web" ||
                    currentProvider === "openai-compat",
                  onChange: (e) => {
                    const next = { ...settings, thinkingLevel: e.target.value };
                    setSettings(next);
                    scheduleSaveState(viewport, nodes, edges, next);
                  },
                },
                THINKING_OPTIONS.map((t) => h("option", { key: t.id || "default", value: t.id }, t.label)),
              ),
            ),
          ),

          toast ? h("div", { className: "dbc-toast" }, toast) : null,

          annotatingNode
            ? h(AnnotationReviewStudio, {
                key: annotatingNode.id,
                initialFocus: focusAnnotation,
                onSave: saveReview, onStore: (png) => storeReview(annotatingNode, png), onChat: handleSendToChat, showToast,
                node: annotatingNode,
                extraRefNodes: extraRefNodesForAnnot,
                onClose: () => setAnnotatingNodeId(""),
                onSubmit: handleAnnotatedSubmit,
              })
            : null,

          croppingNode
            ? h(CropModal, {
                node: croppingNode,
                onClose: () => setCroppingNodeId(""),
                onConfirm: handleConfirmCrop,
              })
            : null,

          comparePair
            ? h(CompareModal, {
                beforeNode: comparePair.before,
                afterNode: comparePair.after,
                onClose: () => setComparePair(null),
              })
            : null,

          showConfigModal
            ? h(ProviderConfigModal, {
                initialConfig: health?.providerConfig,
                onClose: () => setShowConfigModal(false),
                onSaved: () => {
                  showToast("通道配置已保存");
                  void refreshHealth();
                },
              })
            : null,

        );
      };
    }

    function createSidebarImageDocumentRenderer(ctx, BananaCanvasPanel) {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function" || !BananaCanvasPanel) return null;
      const { useEffect } = React;
      const h = React.createElement;

      return function BananaCanvasImageDocumentRenderer(rawProps) {
        const props = rawProps || {};
        const resolvedPath = resolveDocumentImagePath(ctx, props);
        const revision = props?.content?.revision ?? 0;
        const docSessionId =
          props?.sessionId ||
          props?.scope?.sessionId ||
          extractSessionIdFromResource(props?.resourceAddress) ||
          detectCurrentSessionId();

        useEffect(() => {
          props?.content?.loaded?.(String(revision));
        }, [resolvedPath, revision]);

        return h(BananaCanvasPanel, {
          sessionId: docSessionId,
          initialImagePath: resolvedPath,
        });
      };
    }

    function createHeaderButtonComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const h = React.createElement;
      return function BananaHeaderButton(props) {
        const sid = props?.sessionId || props?.scope?.sessionId || "";
        if (sid) latestHeaderSessionId = sid;
        return h(
          "button",
          {
            type: "button",
            className: "dbc-header-trigger",
            title: "打开 Banana 画布",
            onClick: () => openBananaCanvasEntry(sid),
          },
          "🍌 画布",
        );
      };
    }

    function mountFullscreenOverlay(BananaCanvasPanel, sessionId, initialImagePath = "") {
      if (typeof document === "undefined") return;
      const React = resolveReact();
      let ReactDOMClient = null;
      try {
        ReactDOMClient = require("react-dom/client");
      } catch {}
      if (!React || !ReactDOMClient || typeof ReactDOMClient.createRoot !== "function") return;

      let container = document.getElementById(OVERLAY_ROOT_ID);
      if (container) {
        if (initialImagePath) dispatchOpenImageEvent(sessionId, initialImagePath);
        return;
      }
      container = document.createElement("div");
      container.id = OVERLAY_ROOT_ID;
      document.body.appendChild(container);
      const root = ReactDOMClient.createRoot(container);
      const closeOverlay = () => {
        try {
          root.unmount();
        } catch {}
        container.remove();
      };
      root.render(
        React.createElement(BananaCanvasPanel, {
          sessionId,
          initialImagePath,
          initialFullscreen: true,
          onCloseOverlay: closeOverlay,
        }),
      );
    }

    function registerDocumentPreview(ctx, cleanups) {
      const def = {
        id: DOC_PREVIEW_ID,
        extensions: [...DOC_PREVIEW_EXTENSIONS],
        binaryExtensions: [...DOC_PREVIEW_EXTENSIONS],
        priority: "extension",
        title: () => "Banana 画布",
        loading: "renderer",
        wrap: false,
      };

      const registerOnScope = (scope) => {
        const previews = safeGetService(scope, "documentPreviews");
        if (!previews || typeof previews.register !== "function") return () => {};
        try {
          const d = previews.register(def);
          return typeof d === "function" ? d : () => {};
        } catch (err) {
          console.warn("[dsh-banana-canvas] 注册 documentPreviews 图片接管失败:", err);
          return () => {};
        }
      };

      const directPreviews = safeGetService(ctx, "documentPreviews");
      if (directPreviews && typeof directPreviews.register === "function") {
        cleanups.push(registerOnScope(ctx));
        return;
      }

      if (typeof ctx?.inject === "function") {
        const fiber = ctx.inject(["documentPreviews"], (scope) => {
          if (typeof scope?.effect === "function") {
            scope.effect(() => registerOnScope(scope), "dsh-banana-canvas: documentPreviews");
            return undefined;
          }
          const d = registerOnScope(scope);
          cleanups.push(d);
          return d;
        });
        if (fiber && typeof fiber.dispose === "function") {
          cleanups.push(() => {
            try {
              fiber.dispose();
            } catch {}
          });
        }
      }
    }

    function apply(ctx) {
      runtimeCtx = ctx;

      const install = () => {
        ensureStyles();
        const React = resolveReact();
        const BananaCanvasPanel = createBananaCanvasComponent();
        const SidebarImageDocRenderer = createSidebarImageDocumentRenderer(ctx, BananaCanvasPanel);
        const HeaderBtn = createHeaderButtonComponent();
        const h = React?.createElement;
        const cleanups = [];

        if (BananaCanvasPanel) {
          openOverlayHandler = (sid, imagePath = "") => mountFullscreenOverlay(BananaCanvasPanel, sid, imagePath);
        }

        // 路线 0：接管右侧栏图片文档预览（点开图片即刻启动画布）
        registerDocumentPreview(ctx, cleanups);
        try {
          if (ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
            const docRenderer =
              SidebarImageDocRenderer ||
              ((rawProps) => {
                rawProps?.content?.loaded?.(String(rawProps?.content?.revision ?? 0));
                return null;
              });
            const dDoc = ctx.slots.inject("sidebar.right.tab.document", () =>
              ctx.slots.register(
                { name: "sidebar.right.tab.document", key: DOC_PREVIEW_ID },
                docRenderer,
              ),
            );
            if (typeof dDoc === "function") cleanups.push(dDoc);
          }
        } catch (err) {
          console.warn("[dsh-banana-canvas] 注册 sidebar.right.tab.document 渲染器失败:", err);
        }

        // 路线 1：注册 dsh-better-sidebar 页签 + 文件树右键动作 + 图片页签顶部动作
        let betterSidebarDisposer = null;
        const mountBetterSidebarTab = (bs) => {
          if (!bs || typeof bs.registerTab !== "function" || betterSidebarDisposer || !BananaCanvasPanel || !h) return;
          runtimeBetterSidebar = bs;
          const bsCleanups = [];
          try {
            const dTab = bs.registerTab({
              id: BETTER_SIDEBAR_TAB_ID,
              title: "Banana 画布",
              description: "无限画布 · 生图、圈选改图与对比",
              icon: () => h("span", { style: { fontSize: "14px", lineHeight: 1 } }, "🍌"),
              order: 36,
              single: true,
              component: BananaCanvasPanel,
            });
            if (typeof dTab === "function") bsCleanups.push(dTab);
          } catch (err) {
            console.warn("[dsh-banana-canvas] registerTab 失败:", err);
          }
          // 文件树图片右键菜单 + 悬停快捷图标
          if (typeof bs.registerFileAction === "function") {
            try {
              const dFileAction = bs.registerFileAction({
                id: "banana-canvas-open-image",
                label: "在 Banana 画布中打开",
                title: "在 Banana 画布中打开",
                icon: () => h("span", { style: { fontSize: "13px", lineHeight: 1 } }, "🍌"),
                row: true,
                order: 12,
                when: ({ path, isDir }) => !isDir && isImageFilePath(path),
                run: ({ path, root, sessionId: sid }) => {
                  const raw = String(path || "").trim();
                  const full =
                    raw.startsWith("/") || /^[A-Za-z]:[\\/]/.test(raw)
                      ? normalizePath(raw)
                      : root
                        ? normalizePath(`${String(root).replace(/\/+$/, "")}/${raw.replace(/^\/+/, "")}`)
                        : normalizePath(raw);
                  if (full) openBananaCanvasEntry(sid, { imagePath: full });
                },
              });
              if (typeof dFileAction === "function") bsCleanups.push(dFileAction);
            } catch (err) {
              console.warn("[dsh-banana-canvas] registerFileAction 失败:", err);
            }
          }
          // 图片预览页签右上角快捷按钮
          if (typeof bs.registerTabAction === "function") {
            try {
              const dTabAction = bs.registerTabAction({
                id: "banana-canvas-edit-tab",
                label: "画布改图",
                title: "在 Banana 画布中打开并改图",
                icon: () => h("span", { style: { fontSize: "13px", lineHeight: 1 } }, "🍌"),
                order: 12,
                when: ({ path, isDir, tabType }) => !isDir && tabType !== BETTER_SIDEBAR_TAB_ID && isImageFilePath(path),
                run: ({ path, sessionId: sid }) => {
                  const full = resolveDocumentImagePath(ctx, { resourceAddress: path, sessionId: sid });
                  if (full) openBananaCanvasEntry(sid, { imagePath: full });
                },
              });
              if (typeof dTabAction === "function") bsCleanups.push(dTabAction);
            } catch (err) {
              console.warn("[dsh-banana-canvas] registerTabAction 失败:", err);
            }
          }
          betterSidebarDisposer = () => {
            for (const fn of bsCleanups) {
              try { fn(); } catch {}
            }
          };
        };
        try {
          const directBs = safeGetService(ctx, "betterSidebar");
          if (directBs) {
            mountBetterSidebarTab(directBs);
          } else if (typeof ctx?.inject === "function") {
            ctx.inject(["betterSidebar"], (sub) => {
              mountBetterSidebarTab(safeGetService(sub, "betterSidebar"));
            });
          }
        } catch (err) {
          console.warn("[dsh-banana-canvas] 注册 betterSidebar 页签失败:", err);
        }

        // 路线 2：注册原生 sidebarRightTabs + sidebar.right.pane.tab
        let nativeDisposers = [];
        let nativeRetryTimer = null;
        let nativeRetries = 0;
        const tryMountNativeTab = () => {
          if (nativeDisposers.length > 0 || !BananaCanvasPanel || !h) return true;
          const tabs = safeGetService(ctx, "sidebarRightTabs");
          if (!tabs || typeof tabs.register !== "function") {
            if (typeof document !== "undefined" && nativeRetries < 60) {
              nativeRetries += 1;
              nativeRetryTimer = setTimeout(tryMountNativeTab, 250);
            }
            return false;
          }
          try {
            const dTab = tabs.register({
              id: NATIVE_TAB_ID,
              kind: NATIVE_TAB_KIND,
              title: () => "Banana 画布",
            });
            if (typeof dTab === "function") nativeDisposers.push(dTab);

            if (ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
              const dPane = ctx.slots.inject("sidebar.right.pane.tab", () =>
                ctx.slots.register(
                  {
                    name: "sidebar.right.pane.tab",
                    key: NATIVE_TAB_ID,
                    inject: (sessionId) => ({ sessionId }),
                  },
                  BananaCanvasPanel,
                ),
              );
              if (typeof dPane === "function") nativeDisposers.push(dPane);

              const dTitle = ctx.slots.inject("sidebar.right.pane.tab.title", () =>
                ctx.slots.register(
                  { name: "sidebar.right.pane.tab.title", key: NATIVE_TAB_ID },
                  () => h("span", null, "🍌 Banana 画布"),
                ),
              );
              if (typeof dTitle === "function") nativeDisposers.push(dTitle);
            }
            return true;
          } catch (err) {
            console.warn("[dsh-banana-canvas] 注册原生右侧栏页签失败:", err);
            return false;
          }
        };
        tryMountNativeTab();

        // 路线 3：在会话顶栏注入「🍌 画布」按钮
        try {
          if (HeaderBtn && ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
            const dHeader = ctx.slots.inject("conversation.session.header.actions", () =>
              ctx.slots.register(
                {
                  name: "conversation.session.header.actions",
                  id: "dsh-banana-canvas-header-btn",
                  order: 18,
                  inject: (sessionId) => ({ sessionId }),
                },
                HeaderBtn,
              ),
            );
            if (typeof dHeader === "function") cleanups.push(dHeader);
          }
        } catch (err) {
          console.warn("[dsh-banana-canvas] 挂载顶栏画布按钮失败:", err);
        }

        // 路线 4：向统一右键菜单（dsh-finder-reveal）暴露「在 Banana 画布中打开」能力；
        // 仅在未安装 dsh-finder-reveal 时才启用独立图片右键菜单兜底，避免双菜单覆盖冲突。
        if (typeof window !== "undefined") {
          const openImageForMenu = (imagePath, sessionId) => {
            if (!imagePath) return;
            openBananaCanvasEntry(sessionId || detectCurrentSessionId(), { imagePath });
          };
          window.__dshBananaCanvasOpenImage = openImageForMenu;
          cleanups.push(() => {
            if (window.__dshBananaCanvasOpenImage === openImageForMenu) {
              delete window.__dshBananaCanvasOpenImage;
            }
          });
        }
        if (typeof document !== "undefined") {
          const dismissCtxMenu = () => {
            document.getElementById(CTX_MENU_ID)?.remove();
          };
          const showImageContextMenu = (x, y, imagePath) => {
            dismissCtxMenu();
            const menu = document.createElement("div");
            menu.id = CTX_MENU_ID;
            menu.style.cssText = [
              "position:fixed",
              "z-index:2147483647",
              `left:${Math.max(8, Math.min(window.innerWidth - 224, x))}px`,
              `top:${Math.max(8, Math.min(window.innerHeight - 96, y))}px`,
              "min-width:208px",
              "padding:5px",
              "border-radius:12px",
              "background:rgba(24,24,28,0.94)",
              "color:#f4f4f5",
              "border:1px solid rgba(255,255,255,0.16)",
              "box-shadow:0 12px 32px rgba(0,0,0,0.36)",
              "backdrop-filter:blur(16px)",
              "-webkit-backdrop-filter:blur(16px)",
              "font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif",
              "font-size:13px",
              "user-select:none",
            ].join(";");

            const makeItem = (icon, label, onClick) => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.style.cssText = [
                "display:flex",
                "align-items:center",
                "gap:8px",
                "width:100%",
                "padding:8px 10px",
                "border:none",
                "border-radius:8px",
                "background:transparent",
                "color:#f4f4f5",
                "font-size:13px",
                "font-weight:500",
                "text-align:left",
                "cursor:pointer",
              ].join(";");
              btn.textContent = `${icon} ${label}`;
              btn.addEventListener("mouseenter", () => {
                btn.style.background = "rgba(255,255,255,0.12)";
              });
              btn.addEventListener("mouseleave", () => {
                btn.style.background = "transparent";
              });
              btn.addEventListener("click", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                dismissCtxMenu();
                onClick();
              });
              return btn;
            };

            menu.appendChild(
              makeItem("🍌", "在 Banana 画布中打开", () => {
                openBananaCanvasEntry(detectCurrentSessionId(), { imagePath });
              }),
            );

            if (!imagePath.startsWith("data:image/")) {
              menu.appendChild(
                makeItem("📂", "在访达中显示", () => {
                  fetch(apiUrl("/plugins/banana-canvas/reveal"), {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ path: imagePath }),
                  }).catch(() => {});
                }),
              );
            }

            document.body.appendChild(menu);
          };

          const onGlobalContextMenu = (e) => {
            // 统一右键菜单已由 dsh-finder-reveal 接管并融合 Banana 入口时，直接让位不重复弹窗
            if (typeof window !== "undefined" && window.__dshWorkspaceFileHandlerOwner === "dsh-finder-reveal") {
              dismissCtxMenu();
              return;
            }
            const imagePath = extractImageSourceFromTarget(e.target);
            if (!imagePath) return;
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
            showImageContextMenu(e.clientX, e.clientY, imagePath);
          };
          const onGlobalPointerDown = (e) => {
            const menu = document.getElementById(CTX_MENU_ID);
            if (menu && !menu.contains(e.target)) dismissCtxMenu();
          };
          const onGlobalKeyDown = (e) => {
            if (e.key === "Escape") dismissCtxMenu();
          };

          document.addEventListener("contextmenu", onGlobalContextMenu, true);
          document.addEventListener("pointerdown", onGlobalPointerDown, true);
          document.addEventListener("keydown", onGlobalKeyDown, true);
          cleanups.push(() => {
            dismissCtxMenu();
            document.removeEventListener("contextmenu", onGlobalContextMenu, true);
            document.removeEventListener("pointerdown", onGlobalPointerDown, true);
            document.removeEventListener("keydown", onGlobalKeyDown, true);
          });
        }

        return () => {
          openOverlayHandler = null;
          if (nativeRetryTimer) clearTimeout(nativeRetryTimer);
          try {
            if (typeof betterSidebarDisposer === "function") betterSidebarDisposer();
          } catch {}
          for (const d of [...nativeDisposers, ...cleanups]) {
            try {
              if (typeof d === "function") d();
            } catch {}
          }
          if (typeof document !== "undefined") {
            document.getElementById(OVERLAY_ROOT_ID)?.remove();
            document.getElementById(STYLE_ID)?.remove();
          }
        };
      };

      const host = typeof window !== "undefined" ? window : globalThis;
      const ownerKey = Symbol.for("bslab.canvas.client");
      const registry = host[ownerKey] || (host[ownerKey] = { active: null, candidates: [] });
      if (registry.active?.build === name) {
        if (ctx && typeof ctx.effect === "function") ctx.effect(install); else install();
        return;
      }
      const lease = { install, cleanup: null, build: name };
      const activate = (candidate) => { registry.active = candidate; try { candidate.cleanup = candidate.install() || null; } catch { candidate.cleanup = null; } };
      const register = () => {
        registry.candidates.push(lease);
        if (!registry.active) activate(lease);
        return () => {
          const index = registry.candidates.indexOf(lease);
          if (index >= 0) registry.candidates.splice(index, 1);
          if (registry.active !== lease) return;
          try { lease.cleanup?.(); } catch {}
          registry.active = null;
          const next = registry.candidates[0];
          if (next) activate(next);
          else { try { delete host[ownerKey]; } catch {} }
        };
      };
      if (ctx && typeof ctx.effect === "function") ctx.effect(register);
      else register();
    }

    exports.createBananaCanvasComponent = createBananaCanvasComponent;
    exports.name = name;
    exports.inject = inject;
    exports.apply = apply;
    exports.buildBezierPath = buildBezierPath;
    Object.assign(exports, {
      computeInitialCardWidth, computeOneToOneZoom, getCardHeight, zoomAt, nodeRect, edgeGeometry,
      imageContentRect, marqueeIds, translateNodes, recordHistory, stepHistory, normalizeAnnotationsForStorage,
      annotationAnchor, buildReviewChatMessage, attachReviewToComposer, insertTextIntoDshComposer, moveAnnotation, hitAnnotation, renderAnnotationsOnCanvas,
    });
    exports.getApiOrigin = getApiOrigin;
    exports.formatCircled = formatCircled;
    exports.PROVIDER_OPTIONS = PROVIDER_OPTIONS;
    exports.LOCALAI_PRESET_OPTIONS = LOCALAI_PRESET_OPTIONS;
    exports.formatProviderBadge = formatProviderBadge;
    exports.DOC_PREVIEW_ID = DOC_PREVIEW_ID;
    exports.DOC_PREVIEW_EXTENSIONS = DOC_PREVIEW_EXTENSIONS;
    exports.normalizePath = normalizePath;
    exports.resolveDocumentImagePath = resolveDocumentImagePath;
    exports.openBananaCanvasEntry = openBananaCanvasEntry;
    exports.extractLocalPathFromUrlOrRaw = extractLocalPathFromUrlOrRaw;
    exports.isEditableEventTarget = isEditableEventTarget;
    exports.shouldCanvasHandleGlobalEvent = shouldCanvasHandleGlobalEvent;
    return module.exports;
  },
});
