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

    function getCardHeight(node) {
      const cardW = Number(node?.cardWidth) || 280;
      const w = Number(node?.width) || 0;
      const h = Number(node?.height) || 0;
      if (w > 0 && h > 0) {
        return Math.max(48, Math.min(2000, Math.round(cardW * (h / w))));
      }
      const fallback = Number(node?.cardHeight) || 280;
      return Math.max(48, Math.min(2000, fallback));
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

    function insertTextIntoDshComposer(text) {
      if (typeof document === "undefined") return false;
      const candidates = [
        ...Array.from(document.querySelectorAll("textarea")),
        ...Array.from(document.querySelectorAll('[contenteditable="true"]')),
      ].filter((el) => {
        if (!el || el.closest(".dbc-root")) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 80 && rect.height > 20;
      });
      candidates.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
      const target = candidates[0];
      if (!target) return false;

      if (target.tagName === "TEXTAREA") {
        const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
        const prev = target.value || "";
        const next = prev ? `${prev}\n${text}` : text;
        if (proto && typeof proto.set === "function") {
          proto.set.call(target, next);
        } else {
          target.value = next;
        }
        target.focus();
        target.dispatchEvent(new Event("input", { bubbles: true }));
        target.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }

      target.focus();
      const prevText = target.innerText || "";
      const nextText = prevText ? `${prevText}\n${text}` : text;
      target.innerText = nextText;
      target.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
      return true;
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
  cursor: grab;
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
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.dbc-edges-svg {
  position: absolute;
  left: -4000px;
  top: -4000px;
  width: 12000px;
  height: 12000px;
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
  border-radius: 14px;
  background: transparent;
  box-shadow: var(--dbc-card-shadow);
  overflow: visible;
  transition: box-shadow 0.16s ease, transform 0.16s ease;
}
.dbc-node-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  overflow: hidden;
  border: 1.5px solid var(--dbc-glass-border);
  background: rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.dbc-node--selected .dbc-node-frame {
  border-color: var(--dbc-accent);
  box-shadow: 0 0 0 2.5px rgba(250, 204, 21, 0.28);
}
.dbc-node-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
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
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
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

/* 聚焦圈选改图模式（极简悬浮式） */
.dbc-annot-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483645;
  background: rgba(9, 10, 14, 0.88);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 72px 24px 28px;
  box-sizing: border-box;
}
.dbc-annot-topbar {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483646;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 7px;
  border-radius: 999px;
  background: rgba(24, 24, 28, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.5);
  color: #f4f4f5;
  white-space: nowrap;
}
.dbc-annot-topbar .dbc-pill-btn {
  color: #f4f4f5;
}
.dbc-annot-topbar .dbc-pill-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}
.dbc-annot-topbar .dbc-pill-btn--active {
  background: #facc15;
  color: #18181b;
}
.dbc-annot-colors {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 6px;
}
.dbc-annot-stage {
  position: relative;
  display: inline-block;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.dbc-annot-float-panel {
  position: fixed;
  right: 20px;
  top: 76px;
  bottom: 24px;
  width: 288px;
  z-index: 2147483646;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 18px;
  background: rgba(24, 24, 28, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  color: #f4f4f5;
  overflow-y: auto;
  box-sizing: border-box;
}
.dbc-annot-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.dbc-annot-badge {
  flex: none;
  font-size: 14px;
  font-weight: 700;
  color: #facc15;
}
.dbc-annot-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: #f4f4f5;
  font: inherit;
  font-size: 12px;
  outline: none;
}
.dbc-annot-input::placeholder {
  color: #a1a1aa;
}
.dbc-annot-del {
  flex: none;
  border: 0;
  background: transparent;
  color: #a1a1aa;
  cursor: pointer;
  padding: 2px 4px;
  font-size: 12px;
}
.dbc-annot-del:hover {
  color: #f87171;
}
.dbc-annot-global {
  width: 100%;
  box-sizing: border-box;
  resize: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  color: #f4f4f5;
  padding: 8px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 1.45;
  outline: none;
}
.dbc-annot-global:focus {
  border-color: #facc15;
}

/* 卷帘对比弹窗 & 灯箱 */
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
  position: absolute;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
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
.dbc-annot-lock-on {
  background: rgba(16, 185, 129, 0.22) !important;
  border-color: rgba(52, 211, 153, 0.72) !important;
  color: #6ee7b7 !important;
  font-weight: 600;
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

    function drawCircledBadge(ctx2d, x, y, index, radius = 15) {
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.arc(x, y, radius, 0, Math.PI * 2);
      ctx2d.fillStyle = "#ef4444";
      ctx2d.fill();
      ctx2d.lineWidth = Math.max(2, radius * 0.16);
      ctx2d.strokeStyle = "#ffffff";
      ctx2d.stroke();
      ctx2d.fillStyle = "#ffffff";
      ctx2d.font = `700 ${Math.round(radius * 1.1)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx2d.textAlign = "center";
      ctx2d.textBaseline = "middle";
      ctx2d.fillText(String(index), x, y + 1);
      ctx2d.restore();
    }

    function renderAnnotationsOnCanvas(ctx2d, annotations, scaleFactor = 1) {
      for (const item of annotations) {
        ctx2d.save();
        ctx2d.strokeStyle = item.color || "#ef4444";
        ctx2d.fillStyle = item.color || "#ef4444";
        ctx2d.lineWidth = (item.strokeWidth || 6) * scaleFactor;
        ctx2d.lineCap = "round";
        ctx2d.lineJoin = "round";

        if (item.tool === "brush" && Array.isArray(item.points) && item.points.length > 0) {
          ctx2d.globalAlpha = 0.56;
          ctx2d.beginPath();
          ctx2d.moveTo(item.points[0].x * scaleFactor, item.points[0].y * scaleFactor);
          for (let i = 1; i < item.points.length; i++) {
            ctx2d.lineTo(item.points[i].x * scaleFactor, item.points[i].y * scaleFactor);
          }
          ctx2d.stroke();
          ctx2d.globalAlpha = 1;
          drawCircledBadge(
            ctx2d,
            item.points[0].x * scaleFactor,
            item.points[0].y * scaleFactor,
            item.index,
            15 * scaleFactor,
          );
        } else if (item.tool === "rect" && item.box) {
          const rx = item.box.x * scaleFactor;
          const ry = item.box.y * scaleFactor;
          const rw = item.box.w * scaleFactor;
          const rh = item.box.h * scaleFactor;
          ctx2d.fillStyle = `${item.color || "#ef4444"}26`;
          ctx2d.fillRect(rx, ry, rw, rh);
          ctx2d.strokeRect(rx, ry, rw, rh);
          drawCircledBadge(ctx2d, rx, ry, item.index, 15 * scaleFactor);
        } else if (item.tool === "arrow" && item.start && item.end) {
          drawArrow(
            ctx2d,
            item.start.x * scaleFactor,
            item.start.y * scaleFactor,
            item.end.x * scaleFactor,
            item.end.y * scaleFactor,
            (item.strokeWidth || 6) * scaleFactor,
          );
          drawCircledBadge(
            ctx2d,
            item.start.x * scaleFactor,
            item.start.y * scaleFactor,
            item.index,
            15 * scaleFactor,
          );
        }
        ctx2d.restore();
      }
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

    function renderMaskOnCanvas(ctx2d, annotations, scaleFactor = 1, outW = 1024, outH = 1024) {
      ctx2d.save();
      ctx2d.fillStyle = "#ffffff";
      ctx2d.strokeStyle = "#ffffff";
      ctx2d.lineCap = "round";
      ctx2d.lineJoin = "round";
      const expandPad = Math.max(10, Math.round(14 * scaleFactor));

      for (const item of annotations) {
        if (item.tool === "brush" && Array.isArray(item.points) && item.points.length > 0) {
          ctx2d.lineWidth = (item.strokeWidth || 14) * scaleFactor + expandPad * 1.4;
          ctx2d.beginPath();
          ctx2d.moveTo(item.points[0].x * scaleFactor, item.points[0].y * scaleFactor);
          for (let i = 1; i < item.points.length; i++) {
            ctx2d.lineTo(item.points[i].x * scaleFactor, item.points[i].y * scaleFactor);
          }
          ctx2d.stroke();
        } else if (item.tool === "rect" && item.box) {
          const rx = item.box.x * scaleFactor - expandPad;
          const ry = item.box.y * scaleFactor - expandPad;
          const rw = item.box.w * scaleFactor + expandPad * 2;
          const rh = item.box.h * scaleFactor + expandPad * 2;
          ctx2d.fillRect(rx, ry, rw, rh);
        } else if (item.tool === "arrow" && item.start && item.end) {
          const ex = item.end.x * scaleFactor;
          const ey = item.end.y * scaleFactor;
          const radius = Math.max(48, Math.round(Math.min(outW, outH) * 0.08));
          ctx2d.beginPath();
          ctx2d.arc(ex, ey, radius, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }
      ctx2d.restore();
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
        .filter((n) => n && n.kind !== "video" && (n.imagePath || n.url))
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

      function AnnotationStudioModal({ node, extraRefNodes, onClose, onSubmit }) {
        const [tool, setTool] = useState("brush");
        const [color, setColor] = useState("#ef4444");
        const [annotations, setAnnotations] = useState([]);
        const [globalPrompt, setGlobalPrompt] = useState("");
        const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
        const [displaySize, setDisplaySize] = useState({ w: 600, h: 600 });
        const [lockUnannotated, setLockUnannotated] = useState(true);
        const [submitting, setSubmitting] = useState(false);

        const imgRef = useRef(null);
        const canvasRef = useRef(null);
        const draftRef = useRef(null);
        const strokeWidth = 14;

        const imageSrc = buildFileUrl(node.imagePath || node.url);

        const redraw = useCallback((list, draft) => {
          const cvs = canvasRef.current;
          if (!cvs) return;
          const ctx2d = cvs.getContext("2d");
          ctx2d.clearRect(0, 0, cvs.width, cvs.height);
          renderAnnotationsOnCanvas(ctx2d, draft ? [...list, draft] : list, 1);
        }, []);

        useEffect(() => {
          redraw(annotations, draftRef.current);
        }, [annotations, displaySize, redraw]);

        useEffect(() => {
          const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
              e.preventDefault();
              setAnnotations((prev) => prev.slice(0, -1).map((a, idx) => ({ ...a, index: idx + 1 })));
            } else if (e.key === "Escape") {
              onClose();
            }
          };
          window.addEventListener("keydown", onKey);
          return () => window.removeEventListener("keydown", onKey);
        }, [onClose]);

        const handleImageLoad = (e) => {
          const el = e.currentTarget;
          const nw = el.naturalWidth || 1024;
          const nh = el.naturalHeight || 1024;
          setImgSize({ w: nw, h: nh });
          const maxW = Math.min(760, window.innerWidth - 360);
          const maxH = Math.min(680, window.innerHeight - 120);
          const scale = Math.min(Math.max(260, maxW) / nw, Math.max(260, maxH) / nh, 1);
          setDisplaySize({
            w: Math.max(220, Math.round(nw * scale)),
            h: Math.max(220, Math.round(nh * scale)),
          });
        };

        const getPoint = (e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          return {
            x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
            y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
          };
        };

        const onPointerDown = (e) => {
          if (e.button !== 0) return;
          const pt = getPoint(e);
          const nextIndex = annotations.length + 1;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          if (tool === "brush") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "brush",
              color,
              strokeWidth,
              points: [pt],
              instruction: "",
            };
          } else if (tool === "rect") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "rect",
              color,
              strokeWidth: 4,
              start: pt,
              box: { x: pt.x, y: pt.y, w: 0, h: 0 },
              instruction: "",
            };
          } else if (tool === "arrow") {
            draftRef.current = {
              id: `ann-${Date.now()}`,
              index: nextIndex,
              tool: "arrow",
              color,
              strokeWidth: 5,
              start: pt,
              end: pt,
              instruction: "",
            };
          }
          redraw(annotations, draftRef.current);
        };

        const onPointerMove = (e) => {
          if (!draftRef.current) return;
          const pt = getPoint(e);
          const d = draftRef.current;
          if (d.tool === "brush") {
            d.points.push(pt);
          } else if (d.tool === "rect") {
            d.box = {
              x: Math.min(d.start.x, pt.x),
              y: Math.min(d.start.y, pt.y),
              w: Math.abs(pt.x - d.start.x),
              h: Math.abs(pt.y - d.start.y),
            };
          } else if (d.tool === "arrow") {
            d.end = pt;
          }
          redraw(annotations, d);
        };

        const onPointerUp = () => {
          if (!draftRef.current) return;
          const finished = draftRef.current;
          draftRef.current = null;
          const valid =
            (finished.tool === "brush" && finished.points.length >= 2) ||
            (finished.tool === "rect" && finished.box.w >= 6 && finished.box.h >= 6) ||
            (finished.tool === "arrow" &&
              Math.hypot(finished.end.x - finished.start.x, finished.end.y - finished.start.y) >= 8);
          if (valid) {
            setAnnotations((prev) => [...prev, { ...finished, index: prev.length + 1 }]);
          } else {
            redraw(annotations, null);
          }
        };

        const handleConfirm = async () => {
          if (annotations.length === 0 && !globalPrompt.trim()) return;
          setSubmitting(true);
          try {
            const imgEl = imgRef.current;
            const outW = imgSize.w || displaySize.w;
            const outH = imgSize.h || displaySize.h;
            const off = document.createElement("canvas");
            off.width = outW;
            off.height = outH;
            const octx = off.getContext("2d");
            octx.drawImage(imgEl, 0, 0, outW, outH);
            const scaleFactor = outW / displaySize.w;
            renderAnnotationsOnCanvas(octx, annotations, scaleFactor);
            const annotatedImageDataUrl = off.toDataURL("image/png");

            let maskDataUrl = "";
            const featherPx = 14;
            if (lockUnannotated && annotations.length > 0) {
              const maskOff = document.createElement("canvas");
              maskOff.width = outW;
              maskOff.height = outH;
              const mctx = maskOff.getContext("2d");
              renderMaskOnCanvas(mctx, annotations, scaleFactor, outW, outH);
              maskDataUrl = maskOff.toDataURL("image/png");
            }

            await onSubmit({
              annotatedImageDataUrl,
              maskDataUrl,
              lockUnannotated: Boolean(lockUnannotated && annotations.length > 0),
              featherPx,
              annotations: annotations.map((a) => ({
                index: a.index,
                tool: a.tool,
                label: a.label || "",
                instruction: a.instruction || a.label || "",
              })),
              prompt: globalPrompt.trim(),
              includeExtraRefs: extraRefNodes.length > 0,
            });
            onClose();
          } finally {
            setSubmitting(false);
          }
        };

        return h(
          "div",
          { className: "dbc-annot-overlay", onClick: (e) => e.target === e.currentTarget && onClose() },
          h(
            "div",
            { className: "dbc-annot-topbar" },
            h(
              "button",
              { className: `dbc-pill-btn ${tool === "brush" ? "dbc-pill-btn--active" : ""}`, onClick: () => setTool("brush") },
              "画笔",
            ),
            h(
              "button",
              { className: `dbc-pill-btn ${tool === "rect" ? "dbc-pill-btn--active" : ""}`, onClick: () => setTool("rect") },
              "框选",
            ),
            h(
              "button",
              { className: `dbc-pill-btn ${tool === "arrow" ? "dbc-pill-btn--active" : ""}`, onClick: () => setTool("arrow") },
              "箭头",
            ),
            h("span", { className: "dbc-pill-divider" }),
            h(
              "div",
              { className: "dbc-annot-colors" },
              ANNOT_COLORS.map((c) =>
                h("button", {
                  key: c.id,
                  title: c.label,
                  onClick: () => setColor(c.id),
                  style: {
                    width: "16px",
                    height: "16px",
                    borderRadius: "50%",
                    background: c.id,
                    border: color === c.id ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.3)",
                    cursor: "pointer",
                    padding: 0,
                  },
                }),
              ),
            ),
            h("span", { className: "dbc-pill-divider" }),
            h(
              "button",
              {
                className: `dbc-pill-btn ${lockUnannotated ? "dbc-annot-lock-on" : ""}`,
                title: "开启后，改图完成会自动按柔边羽化蒙版回贴，100% 锁死未标注区域原图像素",
                onClick: () => setLockUnannotated((v) => !v),
              },
              lockUnannotated ? "🔒 锁死未标注区域" : "🔓 全图自由重绘",
            ),
            h("span", { className: "dbc-pill-divider" }),
            h(
              "button",
              {
                className: "dbc-pill-btn",
                disabled: annotations.length === 0,
                onClick: () =>
                  setAnnotations((prev) => prev.slice(0, -1).map((a, idx) => ({ ...a, index: idx + 1 }))),
              },
              "撤销",
            ),
            h(
              "button",
              { className: "dbc-pill-btn", disabled: annotations.length === 0, onClick: () => setAnnotations([]) },
              "清空",
            ),
            h("button", { className: "dbc-pill-btn", onClick: onClose }, "退出"),
          ),

          h(
            "div",
            {
              className: "dbc-annot-stage",
              style: { width: `${displaySize.w}px`, height: `${displaySize.h}px` },
            },
            h("img", {
              ref: imgRef,
              src: imageSrc,
              crossOrigin: "anonymous",
              onLoad: handleImageLoad,
              style: {
                width: `${displaySize.w}px`,
                height: `${displaySize.h}px`,
                display: "block",
                pointerEvents: "none",
              },
            }),
            h("canvas", {
              ref: canvasRef,
              width: displaySize.w,
              height: displaySize.h,
              onPointerDown,
              onPointerMove,
              onPointerUp,
              style: {
                position: "absolute",
                inset: 0,
                width: `${displaySize.w}px`,
                height: `${displaySize.h}px`,
                cursor: "crosshair",
              },
            }),
          ),

          h(
            "div",
            { className: "dbc-annot-float-panel", onClick: (e) => e.stopPropagation() },
            annotations.map((ann) =>
              h(
                "div",
                { key: ann.id, className: "dbc-annot-item" },
                h("span", { className: "dbc-annot-badge" }, formatCircled(ann.index)),
                h("input", {
                  className: "dbc-annot-input",
                  placeholder: "输入此处修改要求…",
                  value: ann.instruction,
                  onChange: (e) => {
                    const val = e.target.value;
                    setAnnotations((prev) =>
                      prev.map((x) => (x.id === ann.id ? { ...x, instruction: val } : x)),
                    );
                  },
                }),
                h(
                  "button",
                  {
                    className: "dbc-annot-del",
                    onClick: () =>
                      setAnnotations((prev) =>
                        prev.filter((x) => x.id !== ann.id).map((x, idx) => ({ ...x, index: idx + 1 })),
                      ),
                  },
                  "✕",
                ),
              ),
            ),
            h("textarea", {
              className: "dbc-annot-global",
              rows: 3,
              placeholder: annotations.length > 0 ? "整体补充说明（可选）…" : "在图上圈出部位，或直接输入修改说明…",
              value: globalPrompt,
              onChange: (e) => setGlobalPrompt(e.target.value),
              onKeyDown: (e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleConfirm();
                }
              },
            }),
            h(
              "button",
              {
                className: "dbc-send-btn",
                style: { width: "100%", marginTop: "auto" },
                disabled: submitting || (annotations.length === 0 && !globalPrompt.trim()),
                onClick: handleConfirm,
              },
              submitting ? "生成中…" : "🍌 立即改图",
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
        const [lightboxNode, setLightboxNode] = useState(null);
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
        const panStateRef = useRef(null);
        const dragNodeRef = useRef(null);
        const dragFrameRef = useRef(null);
        const resizeNodeRef = useRef(null);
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

        const scheduleSaveState = useCallback(
          (nextViewport, nextNodes, nextEdges, nextSettings, nextFrames) => {
            if (!stateLoaded || loadedSessionRef.current !== sessionId) return;
            const snap = latestStateRef.current;
            const payload = {
              sessionId,
              expectedRevision: 0,
              viewport: nextViewport ?? snap.viewport,
              nodes: Array.isArray(nextNodes) ? nextNodes : snap.nodes,
              edges: Array.isArray(nextEdges) ? nextEdges : snap.edges,
              frames: Array.isArray(nextFrames) ? nextFrames : snap.frames,
              settings: nextSettings ?? snap.settings,
            };
            pendingSaveRef.current = payload;
            latestStateRef.current = {
              viewport: payload.viewport,
              nodes: payload.nodes,
              edges: payload.edges,
              frames: payload.frames,
              settings: payload.settings,
            };
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
            saveTimerRef.current = setTimeout(() => {
              saveTimerRef.current = null;
              if (activeSessionRef.current !== payload.sessionId) return;
              const write = async () => {
                payload.expectedRevision = revisionsBySessionRef.current.get(payload.sessionId) ?? revisionRef.current;
                const resp = await fetch(apiUrl("/plugins/banana-canvas/state"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                });
                const result = await resp.json().catch(() => ({}));
                if (resp.status === 409 || result?.code === "CANVAS_REVISION_CONFLICT") {
                  showToast("画布已在其他窗口更新，请重新加载后再保存。");
                }
                if (resp.ok && result?.state) {
                  const nextRevision = Number(result.state.stateRevision || 0);
                  revisionsBySessionRef.current.set(payload.sessionId, nextRevision);
                  if (activeSessionRef.current === payload.sessionId) revisionRef.current = nextRevision;
                }
              };
              saveQueueRef.current = saveQueueRef.current.catch(() => {}).then(write).catch(() => {});
              if (pendingSaveRef.current === payload) pendingSaveRef.current = null;
              void saveQueueRef.current;
            }, 320);
          },
          [sessionId, showToast, stateLoaded],
        );

        const focusNodeInViewport = useCallback(
          (node, nextNodesOverride, nextEdgesOverride, nextSettingsOverride) => {
            if (!node) return;
            const rect = stageRef.current?.getBoundingClientRect();
            const stageW = rect && rect.width > 120 ? rect.width : 840;
            const stageH = rect && rect.height > 120 ? rect.height : 640;
            const cardW = Number(node.cardWidth) || 280;
            const cardH = getCardHeight(node);
            const availW = Math.max(240, stageW - 96);
            const availH = Math.max(220, stageH - 210);
            const zoom = Number(Math.max(0.45, Math.min(1.15, Math.min(availW / cardW, availH / cardH, 1))).toFixed(3));
            const nextVp = {
              x: Math.round((stageW - cardW * zoom) / 2 - (Number(node.x) || 0) * zoom),
              y: Math.round((stageH - 120 - cardH * zoom) / 2 - (Number(node.y) || 0) * zoom),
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
            const pending = pendingSaveRef.current;
            if (pending?.sessionId === sessionId) {
              const flush = () => {
                pending.expectedRevision = revisionsBySessionRef.current.get(sessionId) ?? revisionRef.current;
                return fetch(apiUrl("/plugins/banana-canvas/state"), { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(pending) }).then(async (resp) => {
                const data = await resp.json().catch(() => ({}));
                if (resp.ok && data.state) revisionsBySessionRef.current.set(sessionId, Number(data.state.stateRevision || 0));
                });
              };
              saveQueueRef.current = saveQueueRef.current.catch(() => {}).then(flush).catch(() => {});
              pendingSaveRef.current = null;
            }
          };
        }, [sessionId, loadState, refreshHealth]);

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

              const ratio = data.width && data.height ? data.height / data.width : 1;
              const cardWidth = 320;
              const cardHeight = Math.max(160, Math.min(440, Math.round(cardWidth * ratio)));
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
              setNodes(nextNodes);
              setSelectedIds([newNode.id]);
              requestAnimationFrame(() =>
                focusNodeInViewport(
                  newNode,
                  nextNodes,
                  latestStateRef.current.edges,
                  latestStateRef.current.settings,
                ),
              );
            } catch {
              if (!cancelled) showToast("加载图片失败");
            }
          })();

          return () => {
            cancelled = true;
          };
        }, [stateLoaded, pendingImagePath, pendingNonce, sessionId, focusNodeInViewport, showToast]);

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
                      (async () => {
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
                          void loadState(sessionId, controller.signal);
                          showToast("已完成改图 · 🔒 未标注像素已锁死");
                        }
                      })();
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
                setActiveJobs(remaining);
                void loadState(sessionId, controller.signal);
                void refreshHealth(controller.signal);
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
            setNodes((prev) => {
              const ratio = data.width && data.height ? data.height / data.width : 1;
              const cardWidth = 280;
              const cardHeight = Math.max(140, Math.min(440, Math.round(cardWidth * ratio)));
              let x = 120;
              let y = 110;
              if (prev.length > 0) {
                const last = prev[prev.length - 1];
                x = (Number(last.x) || 120) + (Number(last.cardWidth) || 280) + 90;
                y = Number(last.y) || 110;
              }
              const newNode = {
                id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                kind: "image",
                title,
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
              const next = [...prev, newNode];
              setSelectedIds([newNode.id]);
              const snap = latestStateRef.current;
              scheduleSaveState(snap.viewport, next, snap.edges, snap.settings, snap.frames);
              return next;
            });
          },
          [scheduleSaveState, sessionId, showToast],
        );

        // Cmd+V 粘贴剪贴板图片 & Space 平移快捷键
        useEffect(() => {
          const isCanvasEvent = (e) => {
            const canvasRoot = stageRef.current?.closest?.(".dbc-root") || stageRef.current || null;
            return shouldCanvasHandleGlobalEvent({
              target: e?.target || null,
              activeEl: document.activeElement || null,
              canvasRoot,
              doc: document,
            });
          };
          const onPaste = async (e) => {
            if (!isCanvasEvent(e)) return;
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
              if (item.type && item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (!file) continue;
                e.preventDefault();
                const dataUrl = await readFileAsDataUrl(file);
                await uploadAndAddImage(dataUrl, "剪贴板图片");
                break;
              }
            }
          };
          const onKeyDown = (e) => {
            if (e.code !== "Space") return;
            if (!isCanvasEvent(e)) return;
            spacePressedRef.current = true;
          };
          const onKeyUp = (e) => {
            if (e.code === "Space") spacePressedRef.current = false;
          };
          window.addEventListener("paste", onPaste);
          window.addEventListener("keydown", onKeyDown);
          window.addEventListener("keyup", onKeyUp);
          return () => {
            window.removeEventListener("paste", onPaste);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
          };
        }, [uploadAndAddImage]);

        const handleWheel = (e) => {
          e.preventDefault();
          const rect = stageRef.current?.getBoundingClientRect();
          if (!rect) return;
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          const factor = e.deltaY < 0 ? 1.1 : 0.9;
          setViewport((prev) => {
            const nextZoom = Math.max(0.2, Math.min(3, Number((prev.zoom * factor).toFixed(3))));
            const ratio = nextZoom / prev.zoom;
            const next = {
              x: mx - (mx - prev.x) * ratio,
              y: my - (my - prev.y) * ratio,
              zoom: nextZoom,
            };
            const snap = latestStateRef.current;
            scheduleSaveState(next, snap.nodes, snap.edges, snap.settings, snap.frames);
            return next;
          });
        };

        const handleStagePointerDown = (e) => {
          if (e.button !== 0 && e.button !== 1) return;
          if (
            !spacePressedRef.current &&
            e.target.closest(".dbc-node, .dbc-node-toolbar, .dbc-resize-handle, .dbc-composer-wrap, .dbc-corner, .dbc-blend-bar, .dbc-video-bar, .dbc-frame-header")
          ) {
            return;
          }
          if (!e.shiftKey) {
            setSelectedIds([]);
            setUpscaleMenuNodeId("");
            setBlendBarOpen(false);
            setVideoBarOpen(false);
          }
          setPanning(true);
          panStateRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: viewport.x,
            origY: viewport.y,
          };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        };

        const handleStagePointerMove = (e) => {
          if (panStateRef.current) {
            const dx = e.clientX - panStateRef.current.startX;
            const dy = e.clientY - panStateRef.current.startY;
            setViewport((prev) => ({
              ...prev,
              x: panStateRef.current.origX + dx,
              y: panStateRef.current.origY + dy,
            }));
            return;
          }
          if (resizeNodeRef.current) {
            const r = resizeNodeRef.current;
            const dx = (e.clientX - r.startX) / viewport.zoom;
            const dy = (e.clientY - r.startY) / viewport.zoom;
            const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy / (r.aspectRatio || 1);
            const nextW = Math.max(72, Math.min(1200, Math.round(r.origW + delta)));
            const nextH = Math.max(48, Math.round(nextW * (r.aspectRatio || 1)));
            setNodes((prev) =>
              prev.map((n) => (n.id === r.nodeId ? { ...n, cardWidth: nextW, cardHeight: nextH } : n)),
            );
            return;
          }
          if (dragFrameRef.current) {
            const df = dragFrameRef.current;
            const dx = Math.round((e.clientX - df.startX) / viewport.zoom);
            const dy = Math.round((e.clientY - df.startY) / viewport.zoom);
            setFrames((prev) =>
              prev.map((f) => (f.id === df.frameId ? { ...f, x: df.origX + dx, y: df.origY + dy } : f)),
            );
            if (df.childOrigins.size > 0) {
              setNodes((prev) =>
                prev.map((n) => {
                  const orig = df.childOrigins.get(n.id);
                  return orig ? { ...n, x: orig.x + dx, y: orig.y + dy } : n;
                }),
              );
            }
            return;
          }
          if (dragNodeRef.current) {
            const d = dragNodeRef.current;
            const dx = (e.clientX - d.startX) / viewport.zoom;
            const dy = (e.clientY - d.startY) / viewport.zoom;
            setNodes((prev) =>
              prev.map((n) =>
                n.id === d.nodeId ? { ...n, x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) } : n,
              ),
            );
          }
        };

        const handleStagePointerUp = () => {
          if (panStateRef.current) {
            panStateRef.current = null;
            setPanning(false);
            const snap = latestStateRef.current;
            scheduleSaveState(snap.viewport, snap.nodes, snap.edges, snap.settings, snap.frames);
          }
          if (resizeNodeRef.current) {
            resizeNodeRef.current = null;
            const snap = latestStateRef.current;
            scheduleSaveState(snap.viewport, snap.nodes, snap.edges, snap.settings, snap.frames);
          }
          if (dragFrameRef.current) {
            dragFrameRef.current = null;
            const snap = latestStateRef.current;
            scheduleSaveState(snap.viewport, snap.nodes, snap.edges, snap.settings, snap.frames);
          }
          if (dragNodeRef.current) {
            dragNodeRef.current = null;
            const snap = latestStateRef.current;
            scheduleSaveState(snap.viewport, snap.nodes, snap.edges, snap.settings, snap.frames);
          }
        };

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
          const zoom = Math.max(0.25, Math.min(1.2, Math.min(rect.width / bw, (rect.height - 150) / bh)));
          const next = {
            x: Math.round((rect.width - (maxX - minX) * zoom) / 2 - minX * zoom),
            y: Math.round((rect.height - 120 - (maxY - minY) * zoom) / 2 - minY * zoom),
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

        const handleSelectNode = (nodeId, e) => {
          e.stopPropagation();
          setUpscaleMenuNodeId("");
          if (e.shiftKey) {
            setSelectedIds((prev) => {
              if (prev.includes(nodeId)) return prev.filter((id) => id !== nodeId);
              if (prev.length >= currentModelSpec.maxRefs) {
                showToast(`当前模型最多支持 ${currentModelSpec.maxRefs} 张参考图`);
                return prev;
              }
              return [...prev, nodeId];
            });
          } else {
            setSelectedIds([nodeId]);
          }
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
              .filter((n) => n && n.imagePath);
            const primaryNode = refNodes[0] || null;
            const extraRefNodes = refNodes.slice(1);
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
          const sourceNode = nodes.find((n) => n.id === annotatingNodeId);
          if (!sourceNode) return;
          generateBusyRef.current = true;
          setGenerateBusy(true);
          try {
            const extraNodes = includeExtraRefs
              ? selectedIds
                  .filter((id) => id !== sourceNode.id)
                  .map((id) => nodes.find((n) => n.id === id))
                  .filter((n) => n && n.imagePath)
              : [];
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
            .filter((n) => n && n.imagePath);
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
            const fgNodes = nodes.filter((n) => selectedIds.includes(n.id) && n.id !== bgNode.id && n.imagePath);

            const compositeLayoutDataUrl = await composeFreeformBlendLayout(bgNode, fgNodes);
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

        const handleDeleteNode = (nodeId) => {
          const snap = latestStateRef.current;
          const nextNodes = snap.nodes.filter((n) => n.id !== nodeId);
          const nextEdges = snap.edges.filter((ed) => ed.from !== nodeId && ed.to !== nodeId);
          setNodes(nextNodes);
          setEdges(nextEdges);
          setSelectedIds((prev) => prev.filter((id) => id !== nodeId));
          scheduleSaveState(snap.viewport, nextNodes, nextEdges, snap.settings, snap.frames);
        };

        const handleOpenCompare = (node) => {
          if (selectedIds.length === 2) {
            const a = nodes.find((n) => n.id === selectedIds[0]);
            const b = nodes.find((n) => n.id === selectedIds[1]);
            if (a && b) {
              setComparePair({ before: a, after: b });
              return;
            }
          }
          if (node?.parentNodeId) {
            const parent = nodes.find((n) => n.id === node.parentNodeId);
            if (parent) {
              setComparePair({ before: parent, after: node });
              return;
            }
          }
          showToast("按住 Shift 选 2 张图，或选中子图即可对比");
        };

        const handleSendToChat = (node) => {
          const snippet = `参考画布图片：\`${node.imagePath}\`${node.prompt ? `\n提示词：${node.prompt}` : ""}`;
          const ok = insertTextIntoDshComposer(snippet);
          if (ok) {
            showToast("已发送到对话输入框");
          } else {
            navigator.clipboard?.writeText?.(node.imagePath).catch(() => {});
            showToast("已复制图片路径到剪贴板");
          }
        };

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
            .filter((n) => n && n.kind !== "video" && n.imagePath);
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
            const ratio = data.width && data.height ? data.height / data.width : 9 / 16;
            const cardWidth = 280;
            const cardHeight = Math.max(140, Math.min(440, Math.round(cardWidth * ratio)));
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
            setNodes(nextNodes);
            setEdges(nextEdges);
            setSelectedIds([newNodeId]);
            scheduleSaveState(viewport, nextNodes, nextEdges, settings, frames);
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
            const cardWidth = 280;
            const cardHeight = Math.max(120, Math.min(440, Math.round(cardWidth * (hPx / w))));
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
            setNodes(nextNodes);
            setEdges(nextEdges);
            setSelectedIds([newNodeId]);
            setCroppingNodeId("");
            scheduleSaveState(viewport, nextNodes, nextEdges, settings, frames);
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
          setFrames(nextFrames);
          scheduleSaveState(viewport, nodes, edges, settings, nextFrames);
          showToast(`🗂️ 已创建 ${newFrame.title}`);
        };

        const handleCommitRenameFrame = (frameId) => {
          const clean = editingFrameTitle.trim();
          if (clean) {
            const nextFrames = frames.map((f) => (f.id === frameId ? { ...f, title: clean } : f));
            setFrames(nextFrames);
            scheduleSaveState(viewport, nodes, edges, settings, nextFrames);
          }
          setEditingFrameId("");
          setEditingFrameTitle("");
        };

        const handleDeleteFrame = (frameId) => {
          const nextFrames = frames.filter((f) => f.id !== frameId);
          setFrames(nextFrames);
          scheduleSaveState(viewport, nodes, edges, settings, nextFrames);
          showToast("已移除画板框（保留内部素材）");
        };

        const handleCreateContactSheet = async (targetNodes, titlePrefix = "审稿接触表") => {
          const imgNodes = (Array.isArray(targetNodes) ? targetNodes : []).filter(
            (n) => n && n.kind !== "video" && (n.imagePath || n.url),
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
            const cardWidth = 340;
            const ratio = data.width && data.height ? data.height / data.width : 1;
            const cardHeight = Math.max(180, Math.min(460, Math.round(cardWidth * ratio)));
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
            setNodes(nextNodes);
            setSelectedIds([newNode.id]);
            scheduleSaveState(viewport, nextNodes, edges, settings, frames);
            showToast(`🖼️ 已生成 ${Math.min(9, imgNodes.length)} 格审稿接触表`);
          } catch (err) {
            showToast(`生成接触表失败：${err instanceof Error ? err.message : String(err)}`);
          } finally {
            setContactSheetBusy(false);
          }
        };

        const handleExportZip = async (targetNodes, title = "banana-canvas-set") => {
          const validIds = (Array.isArray(targetNodes) ? targetNodes : []).map((n) => n.id).filter(Boolean);
          if (validIds.length === 0 || exportZipBusy) {
            if (validIds.length === 0) showToast("没有可导出的素材");
            return;
          }
          setExportZipBusy(true);
          try {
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
            if (data.state?.sessionId === requestSessionId) {
              if (pendingSaveRef.current?.sessionId === requestSessionId) { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); saveTimerRef.current = null; pendingSaveRef.current = null; }
              revisionRef.current = Number(data.state.stateRevision || data.stateRevision || revisionRef.current);
              revisionsBySessionRef.current.set(requestSessionId, revisionRef.current);
              latestStateRef.current = { ...latestStateRef.current, nodes: data.state.nodes || [], edges: data.state.edges || [], frames: data.state.frames || [], viewport: data.state.viewport || latestStateRef.current.viewport, settings: data.state.settings || latestStateRef.current.settings };
              setNodes(latestStateRef.current.nodes); setEdges(latestStateRef.current.edges); setFrames(latestStateRef.current.frames);
            } else if (Array.isArray(data.nodes)) {
              setNodes(data.nodes);
            }
            showToast(`⊞ 已整齐排布 ${data.arrangedCount || nodes.length} 个节点`);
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
          () => selectedNodes.filter((n) => n && n.kind !== "video" && n.imagePath),
          [selectedNodes],
        );
        const extraRefNodesForAnnot = useMemo(
          () => selectedNodes.filter((n) => n.id !== annotatingNodeId),
          [annotatingNodeId, selectedNodes],
        );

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
          { className: `dbc-root ${fullscreen ? "dbc-root--fullscreen" : ""}` },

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
            selectedIds.length >= 2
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
            selectedIds.length >= 2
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
            selectedIds.length === 2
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

          blendBarOpen && selectedIds.length >= 2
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
            h("button", { className: "dbc-pill-btn", onClick: handleFitView }, "适应画面"),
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
                backgroundSize: `${gridStep}px ${gridStep}px`,
                backgroundPosition: `${viewport.x % gridStep}px ${viewport.y % gridStep}px`,
              },
              onWheel: handleWheel,
              onPointerDown: handleStagePointerDown,
              onPointerMove: handleStagePointerMove,
              onPointerUp: handleStagePointerUp,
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
                style: { transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` },
              },
              // 画板分组框层（Frame，位于节点下方）
              frames.map((frame) =>
                h(
                  "div",
                  {
                    key: frame.id,
                    className: "dbc-frame",
                    style: {
                      left: `${frame.x}px`,
                      top: `${frame.y}px`,
                      width: `${frame.width}px`,
                      height: `${frame.height}px`,
                    },
                  },
                  h(
                    "div",
                    {
                      className: "dbc-frame-header",
                      onPointerDown: (e) => {
                        if (e.button !== 0 || e.target.closest("button, input")) return;
                        e.stopPropagation();
                        const inside = getNodesInsideFrame(frame);
                        const childOrigins = new Map();
                        for (const n of inside) {
                          childOrigins.set(n.id, { x: Number(n.x) || 0, y: Number(n.y) || 0 });
                        }
                        dragFrameRef.current = {
                          frameId: frame.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: Number(frame.x) || 0,
                          origY: Number(frame.y) || 0,
                          childOrigins,
                        };
                        stageRef.current?.setPointerCapture?.(e.pointerId);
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
                ),
              ),

              // SVG 血缘连线层
              h(
                "svg",
                { className: "dbc-edges-svg" },
                h(
                  "g",
                  { transform: "translate(4000, 4000)" },
                  edges.map((ed) => {
                    const fromNode = nodeById.get(ed.from);
                    const toNode = nodeById.get(ed.to);
                    if (!fromNode || !toNode) return null;
                    const fromGeo = { ...fromNode, cardHeight: getCardHeight(fromNode) };
                    const toGeo = { ...toNode, cardHeight: getCardHeight(toNode) };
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
                      stroke: strokeColor,
                      strokeDasharray: isRef || isVideoEnd ? "6 5" : undefined,
                      opacity: 0.72,
                      onMouseEnter: (e) => setHoveredEdge({ edge: ed, x: e.clientX, y: e.clientY }),
                      onMouseLeave: () => setHoveredEdge(null),
                    });
                  }),
                ),
              ),

              // 极简高清图像节点层
              nodes.map((node) => {
                const selIdx = selectedIds.indexOf(node.id);
                const isSelected = selIdx >= 0;
                const showSingleToolbar = isSelected && selectedIds.length === 1;
                const isVideoNode = node.kind === "video";
                const cardW = Number(node.cardWidth) || (isVideoNode ? 340 : 280);
                const cardH = isVideoNode ? Number(node.cardHeight) || 230 : getCardHeight(node);
                const showUpscaleMenu = upscaleMenuNodeId === node.id;
                const isAlpha = Boolean(node.isCutout || node.hasAlpha);
                const isCutoutBusy = cutoutBusyId === node.id;
                const isSvgBusy = svgBusyId === node.id;
                const isAlreadySvg = Boolean(node.isSvg || /\.svg(?:$|[?#])/i.test(node.imagePath || ""));
                const showingRaw = Boolean(node.pixelLocked && node.rawGeneratedPath && showRawNodeIds[node.id]);
                const displayImgPath = showingRaw ? node.rawGeneratedPath : node.imagePath || node.url;

                return h(
                  "div",
                  {
                    key: node.id,
                    className: `dbc-node ${isSelected ? "dbc-node--selected" : ""}`,
                    style: {
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      width: `${cardW}px`,
                      height: `${cardH}px`,
                    },
                    onPointerDown: (e) => {
                      if (e.button !== 0 || spacePressedRef.current) return;
                      if (e.target.closest(".dbc-node-toolbar, .dbc-resize-handle, .dbc-node-corner-tag--lock, video")) return;
                      handleSelectNode(node.id, e);
                      dragNodeRef.current = {
                        nodeId: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
                      stageRef.current?.setPointerCapture?.(e.pointerId);
                    },
                    onDoubleClick: (e) => {
                      e.stopPropagation();
                      if (!isVideoNode) setLightboxNode(node);
                    },
                  },
                  showSingleToolbar
                    ? isVideoNode
                      ? h(
                          "div",
                          { className: "dbc-node-toolbar", onPointerDown: (e) => e.stopPropagation() },
                          h(
                            "button",
                            {
                              onClick: () => void handleCaptureVideoFrame(node),
                              title: "将当前视频暂停/播放画面实时截取为高清 PNG 贴回画布",
                            },
                            "📸 定格抽帧",
                          ),
                          h("button", { onClick: () => void handleRevealNode(node) }, "📂 访达"),
                          h(
                            "button",
                            { className: "dbc-tb-danger", onClick: () => handleDeleteNode(node.id), title: "删除" },
                            "🗑️",
                          ),
                        )
                      : h(
                          "div",
                          { className: "dbc-node-toolbar", onPointerDown: (e) => e.stopPropagation() },
                          h("button", { onClick: () => setAnnotatingNodeId(node.id) }, "✏️ 改图"),
                          h("button", { onClick: () => setCroppingNodeId(node.id), title: "画布内自由比例无损裁剪" }, "📐 裁剪"),
                          h(
                            "button",
                            {
                              disabled: Boolean(cutoutBusyId),
                              onClick: () => void handleCutoutNode(node),
                              title: "离线 BiRefNet 秒抠透明底 PNG（前景文字与像素零重绘）",
                            },
                            isCutoutBusy ? "⏳ 抠图中…" : "✂️ 抠图",
                          ),
                          !isAlreadySvg
                            ? h(
                                "button",
                                {
                                  disabled: Boolean(svgBusyId),
                                  onClick: () => void handleToSvgNode(node),
                                  title: "自由积木：自动抠透明底并封装为可编辑分层透明 SVG（支持任意模型生图）",
                                },
                                isSvgBusy ? "⏳ 转SVG…" : "🧩 转SVG",
                              )
                            : null,
                          h(
                            "button",
                            {
                              onClick: () => {
                                setBlendBarOpen(false);
                                setVideoBarOpen((v) => !v);
                              },
                              title: "以当前图片为首帧一键生成 AI 视频",
                            },
                            "🎬 转视频",
                          ),
                          h("button", { onClick: () => handleOpenCompare(node) }, "⇄ 对比"),
                          showUpscaleMenu
                            ? [
                                h("button", { key: "2k", onClick: () => void handleUpscale(node, "2k") }, "2K"),
                                h("button", { key: "4k", onClick: () => void handleUpscale(node, "4k") }, "4K"),
                              ]
                            : h(
                                "button",
                                {
                                  onClick: () => {
                                    if (!node.mediaName) {
                                      showToast("仅 Flow 生成图片支持超清放大");
                                      return;
                                    }
                                    setUpscaleMenuNodeId(node.id);
                                  },
                                },
                                "✨ 超分",
                              ),
                          h("button", { onClick: () => handleSendToChat(node) }, "💬 对话"),
                          h("button", { onClick: () => void handleRevealNode(node) }, "📂 访达"),
                          h(
                            "button",
                            { className: "dbc-tb-danger", onClick: () => handleDeleteNode(node.id), title: "删除" },
                            "🗑️",
                          ),
                        )
                    : null,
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
                          src: buildFileUrl(node.videoPath || node.url),
                          controls: true,
                          playsInline: true,
                          preload: "metadata",
                          crossOrigin: "anonymous",
                          onPointerDown: (e) => {
                            e.stopPropagation();
                            handleSelectNode(node.id, e);
                          },
                        }),
                      )
                    : h(
                        "div",
                        { className: `dbc-node-frame ${isAlpha ? "dbc-node-frame--alpha" : ""}` },
                        selectedIds.length > 1 && isSelected
                          ? h("span", { className: "dbc-node-corner-tag dbc-node-corner-tag--ref" }, `参考 ${selIdx + 1}`)
                          : null,
                        node.scale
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
                        h("img", {
                          className: "dbc-node-img",
                          src: buildFileUrl(displayImgPath),
                          alt: node.title || "画布图像",
                          draggable: false,
                        }),
                      ),
                  showSingleToolbar
                    ? h("div", {
                        className: "dbc-resize-handle",
                        title: "拖拽等比缩放大小",
                        onPointerDown: (e) => {
                          e.stopPropagation();
                          if (e.button !== 0) return;
                          resizeNodeRef.current = {
                            nodeId: node.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origW: cardW,
                            origH: cardH,
                            aspectRatio: cardW > 0 ? cardH / cardW : 1,
                          };
                          stageRef.current?.setPointerCapture?.(e.pointerId);
                        },
                      })
                    : null,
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
                    style: { left: `${px}px`, top: `${py}px`, width: "280px", minHeight: "280px" },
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
                    style: { left: `${px}px`, top: `${py}px`, width: "300px", minHeight: "240px" },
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
            selectedNodes.length > 0
              ? h(
                  "div",
                  { className: "dbc-ref-strip" },
                  h(
                    "span",
                    { className: "dbc-ref-chip" },
                    h(
                      "span",
                      { className: "dbc-ref-thumbs" },
                      selectedNodes.slice(0, 4).map((n) =>
                        h("img", {
                          key: n.id,
                          className: "dbc-ref-thumb",
                          src: buildFileUrl(n.imagePath || n.url),
                          alt: "",
                        }),
                      ),
                    ),
                    `已选 ${selectedNodes.length} 张参考图`,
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
                className: "dbc-textarea",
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
                selectedNodes.length > 0 ? "改图" : "生成",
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
            ? h(AnnotationStudioModal, {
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

          lightboxNode
            ? h(
                "div",
                { className: "dbc-modal-backdrop", onClick: () => setLightboxNode(null) },
                h("img", {
                  src: buildFileUrl(lightboxNode.imagePath || lightboxNode.url),
                  alt: lightboxNode.title || "预览",
                  style: {
                    maxWidth: "92vw",
                    maxHeight: "90vh",
                    borderRadius: "14px",
                    boxShadow: "0 24px 68px rgba(0,0,0,0.65)",
                  },
                }),
              )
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

    exports.name = name;
    exports.inject = inject;
    exports.apply = apply;
    exports.buildBezierPath = buildBezierPath;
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
