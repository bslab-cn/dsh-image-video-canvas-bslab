import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import net from "node:net";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";

export const DEFAULT_BROWSEROS_MCP_URL =
  process.env.DSH_BANANA_BROWSEROS_MCP_URL || "http://127.0.0.1:9200/mcp";
export const BROWSEROS_COMMON_MCP_URLS = [
  "http://127.0.0.1:9200/mcp",
  "http://127.0.0.1:9210/mcp",
  "http://127.0.0.1:9010/mcp",
];
export const DEFAULT_LOCALAI_BROKER_PATH =
  process.env.DSH_BANANA_LOCALAI_BROKER || join(homedir(), "LocalAI", "tools", "media", "media_broker.py");
export const DEFAULT_LOCALAI_INBOX_DIR =
  process.env.DSH_BANANA_LOCALAI_INBOX || join(homedir(), "LocalAI", "assets", "image-lab", "inbox");
export const DEFAULT_LOCALAI_OUTPUTS_DIR =
  process.env.DSH_BANANA_LOCALAI_OUTPUTS || join(homedir(), "LocalAI", "assets", "image-lab", "outputs");
export const DEFAULT_GFLOW_DAILY_LIMIT = 60;

export const SUPPORTED_PROVIDERS = ["auto", "gflow", "gemini-web", "chatgpt-web", "openai-compat", "localai"];
export const LOCALAI_PRESETS = ["qwen21", "noctq", "edit21", "noctq-edit"];

export const DEFAULT_OPENAI_PROFILES = [
  {
    id: "openai-gpt-image",
    name: "OpenAI GPT Image",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-image-1",
    apiKey: "",
    supportsEdit: true,
  },
  {
    id: "doubao-seedream",
    name: "火山豆包 Seedream",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    model: "doubao-seedream-3-0-t2i-250415",
    apiKey: "",
    supportsEdit: false,
  },
  {
    id: "siliconflow-flux",
    name: "硅基流动 FLUX",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "black-forest-labs/FLUX.1-schnell",
    apiKey: "",
    supportsEdit: false,
  },
];

export const OPENAI_ASPECT_SIZES = {
  "1:1": "1024x1024",
  "16:9": "1536x1024",
  "9:16": "1024x1536",
  "4:3": "1536x1024",
  "3:4": "1024x1536",
};

export const LOCALAI_ASPECT_DIMENSIONS = {
  "1:1": { width: 1024, height: 1024 },
  "16:9": { width: 1344, height: 768 },
  "9:16": { width: 768, height: 1344 },
  "4:3": { width: 1152, height: 896 },
  "3:4": { width: 896, height: 1152 },
};

const RESULT_BEGIN = "<<<DBC_GEMINI_RESULT_BEGIN>>>";
const RESULT_END = "<<<DBC_GEMINI_RESULT_END>>>";

const MIME_TO_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const EXT_TO_MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const MAX_NEO_REF_FILE_BYTES = 16 * 1024 * 1024;
const NEO_INLINE_RETURN_SAFE_CHARS = 200_000;
const NEO_READ_OUTPUT_CHUNK_BYTES = 65_536;
const NEO_READ_OUTPUT_MAX_CHUNKS = 800;

function buildBrowserOsRefPayloads(refPaths = [], limit = 4) {
  const out = [];
  for (const rawPath of Array.isArray(refPaths) ? refPaths : []) {
    if (out.length >= limit) break;
    const p = String(rawPath || "").trim();
    if (!p || !existsSync(p)) continue;
    try {
      const st = statSync(p);
      if (!st.isFile() || st.size <= 0 || st.size > MAX_NEO_REF_FILE_BYTES) continue;
      const ext = extname(p).toLowerCase();
      out.push({
        name: basename(p),
        mimeType: EXT_TO_MIME[ext] || "image/png",
        b64: readFileSync(p).toString("base64"),
      });
    } catch {
      // 跳过无法读取的参考图文件
    }
  }
  return out;
}

function parseNeoOffloadMeta(toolResult, rawText = "") {
  const firstText = Array.isArray(toolResult?.content)
    ? String(toolResult.content[0]?.text || "").trim()
    : "";
  if (firstText.startsWith("{")) {
    try {
      const parsed = JSON.parse(firstText);
      if (parsed && typeof parsed.outputId === "string" && parsed.outputId.length >= 8) {
        return {
          outputId: parsed.outputId,
          part: typeof parsed.part === "string" && parsed.part ? parsed.part : "",
        };
      }
    } catch {}
  }
  const idMatch =
    rawText.match(/"outputId"\s*:\s*"([a-zA-Z0-9_-]{8,})"/) ||
    rawText.match(/"id"\s*:\s*"([a-zA-Z0-9_-]{8,})"/) ||
    rawText.match(/outputId[=:\s"]+([a-zA-Z0-9_-]{8,})/);
  if (!idMatch) return null;
  const partMatch = rawText.match(/"part"\s*:\s*"([^"]+)"/);
  return {
    outputId: idMatch[1],
    part: partMatch ? partMatch[1] : "",
  };
}

function buildNeoRuntimeHelpersSnippet() {
  return `
      const isNeoPlaywright =
        typeof browser?.open !== "function" &&
        typeof browser?.pages?.newPage !== "function" &&
        typeof context?.newPage === "function";
      const packLarge = (obj) => {
        const text = pack(obj);
        if (isNeoPlaywright && typeof Buffer === "function" && text.length > ${NEO_INLINE_RETURN_SAFE_CHARS}) {
          return Buffer.from(text);
        }
        return text;
      };
      const openManagedPage = async (url, label) => {
        if (!isNeoPlaywright) {
          const legacyPage = typeof browser?.open === "function"
            ? await browser.open(url)
            : await browser.pages.newPage(url);
          return { page: legacyPage, pageId: String(legacyPage.id), taskId: "", task: null };
        }
        let task = null;
        let neoPage = null;
        if (typeof neo?.createTask === "function") {
          task = await neo.createTask(label || "banana-canvas");
          neoPage = await task.newPage();
        } else {
          neoPage = await context.newPage();
        }
        await neoPage.goto(url, { waitUntil: "domcontentloaded" });
        return {
          page: neoPage,
          pageId: String(neoPage.tabId ?? neoPage.id ?? ""),
          taskId: task ? String(task.id || "") : "",
          task,
        };
      };
      const resolveManagedPage = async (pageId, taskId) => {
        const wantId = String(pageId || "");
        if (!isNeoPlaywright) {
          if (typeof browser?.page === "function") {
            const p = await browser.page(pageId);
            return { page: p || null, task: null };
          }
          const list = typeof browser?.pages?.list === "function" ? await browser.pages.list() : [];
          const hit = (Array.isArray(list) ? list : []).find((x) => String(x?.id) === wantId);
          return { page: hit || null, task: null };
        }
        if (taskId && typeof neo?.task === "function") {
          const task = await neo.task(taskId);
          if (task && typeof task.page === "function") {
            try {
              const targetKey = /^\\d+$/.test(wantId) ? Number(wantId) : wantId;
              const direct = await task.page(targetKey);
              if (direct) return { page: direct, task };
            } catch {}
          }
          if (task && typeof task.pages === "function") {
            const list = await task.pages();
            const hit = (Array.isArray(list) ? list : []).find((x) => String(x?.tabId ?? x?.id) === wantId);
            if (hit) return { page: hit, task };
          }
          return { page: null, task };
        }
        const list = typeof context?.pages === "function" ? context.pages() : [];
        const hit = (Array.isArray(list) ? list : []).find((x) => String(x?.tabId ?? x?.id) === wantId);
        return { page: hit || null, task: null };
      };
      const closeManaged = async (page, task) => {
        try {
          if (task && typeof task.close === "function") {
            await task.close();
          } else if (page && typeof page.close === "function") {
            await page.close();
          }
        } catch {}
      };
      const waitMs = async (p, ms) => {
        if (typeof p?.waitForTimeout === "function") return await p.waitForTimeout(ms);
        if (typeof p?.waitForTime === "function") return await p.waitForTime(ms);
        if (typeof sleep === "function") return await sleep(ms);
        return await new Promise((r) => setTimeout(r, ms));
      };
      const getPageUrl = async (p) => {
        if (typeof p?.info === "function") {
          const info = await p.info();
          return String(info?.url || "");
        }
        return String((typeof p?.url === "function" ? p.url() : p?.url) || "");
      };
      const evalPage = async (p, evalFn, arg) => {
        if (typeof p?.evaluateInPage === "function") {
          const res = await p.evaluateInPage(evalFn, arg);
          return res && typeof res === "object" && "value" in res ? res.value : res;
        }
        return await p.evaluate(evalFn, arg);
      };
      const waitForSel = async (p, selector, timeoutMs) => {
        if (!isNeoPlaywright && typeof p?.waitForSelector === "function") {
          const r = await p.waitForSelector(selector, { timeout: timeoutMs });
          return Boolean(r?.matched ?? r);
        }
        if (!isNeoPlaywright && typeof p?.wait === "function") {
          return await p.wait({ selector, timeout: timeoutMs }).then(() => true).catch(() => false);
        }
        return await p.locator(selector).first().waitFor({ state: "attached", timeout: timeoutMs }).then(() => true).catch(() => false);
      };
      const readSnapText = async (p) => {
        if (typeof p?.ariaSnapshot === "function") {
          return String((await p.ariaSnapshot()) || "");
        }
        const s = await p.snapshot({ mode: "interactive" });
        return typeof s === "string" ? s : String(s?.text || "");
      };
      const clickRef = async (p, ref) => {
        if (typeof p?.getByRef === "function") {
          await p.getByRef(ref).click();
        } else if (typeof p?.click === "function") {
          await p.click(ref);
        } else {
          await p.act({ kind: "click", ref });
        }
      };
      const pressKey = async (p, key) => {
        if (p?.keyboard && typeof p.keyboard.press === "function") {
          await p.keyboard.press(key);
        } else if (typeof p?.press === "function") {
          await p.press(key);
        } else {
          await p.act({ kind: "press", key });
        }
      };
      const insertText = async (p, text) => {
        if (p?.keyboard && typeof p.keyboard.insertText === "function") {
          await p.keyboard.insertText(text);
        } else if (p?.keyboard && typeof p.keyboard.type === "function") {
          await p.keyboard.type(text);
        } else if (typeof p?.insertText === "function") {
          await p.insertText(text);
        } else {
          await p.act({ kind: "type", text });
        }
      };
  `;
}

export function formatLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function normalizeProvider(raw) {
  const s = String(raw || "auto").trim().toLowerCase();
  if (s === "gemini" || s === "web" || s === "gemini_web") return "gemini-web";
  if (s === "chatgpt" || s === "chatgpt_web" || s === "gpt-web" || s === "gpt_web") return "chatgpt-web";
  if (s === "openai" || s === "openai_compat" || s === "gpt-image" || s === "api" || s === "custom-api") {
    return "openai-compat";
  }
  if (s === "local" || s === "local-ai") return "localai";
  return SUPPORTED_PROVIDERS.includes(s) ? s : "auto";
}

export function normalizeLocalAiPreset(raw, hasInput = false) {
  const s = String(raw || "qwen21").trim().toLowerCase();
  if (hasInput) {
    if (s === "noctq" || s === "noctq-edit") return "noctq-edit";
    return "edit21";
  }
  if (s === "noctq" || s === "noctq-edit") return "noctq";
  return "qwen21";
}

export function getLocalAiDimensions(aspect = "1:1") {
  const key = String(aspect || "1:1").trim();
  return LOCALAI_ASPECT_DIMENSIONS[key] || LOCALAI_ASPECT_DIMENSIONS["1:1"];
}

function createAbortError(message = "任务已取消") {
  const err = new Error(message);
  err.name = "AbortError";
  return err;
}

export function isAbortError(err) {
  if (!err) return false;
  if (err.name === "AbortError" || err.code === "ABORT_ERR") return true;
  const msg = String(err instanceof Error ? err.message : err);
  return /任务已取消|用户已取消任务|插件卸载，中止任务/.test(msg);
}

function linkAbortSignal(outerSignal, timeoutMs = 0, timeoutMessage = "请求超时") {
  const controller = new AbortController();
  let timer = null;
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      controller.abort(new Error(timeoutMessage));
    }, timeoutMs);
    timer.unref?.();
  }
  const onOuterAbort = () => {
    controller.abort(outerSignal?.reason ?? createAbortError());
  };
  if (outerSignal) {
    if (outerSignal.aborted) {
      if (timer) clearTimeout(timer);
      controller.abort(outerSignal.reason ?? createAbortError());
    } else {
      outerSignal.addEventListener("abort", onOuterAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup() {
      if (timer) clearTimeout(timer);
      if (outerSignal) outerSignal.removeEventListener("abort", onOuterAbort);
    },
  };
}

export function writeJsonWithBackup(filePath, data, { mode } = {}) {
  mkdirSync(dirname(filePath), { recursive: true });
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${randomUUID().slice(0, 6)}`;
  const bakPath = `${filePath}.bak`;
  const writeOpts = mode ? { encoding: "utf8", mode } : "utf8";
  try {
    writeFileSync(tmpPath, payload, writeOpts);
    if (existsSync(filePath)) {
      try {
        const prevRaw = readFileSync(filePath, "utf8");
        JSON.parse(prevRaw);
        const bakTmpPath = `${bakPath}.tmp.${process.pid}.${randomUUID().slice(0, 6)}`;
        writeFileSync(bakTmpPath, prevRaw, writeOpts);
        renameSync(bakTmpPath, bakPath);
      } catch {
        // 旧文件已损坏时不覆盖有效备份
      }
    }
    renameSync(tmpPath, filePath);
  } finally {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    } catch {}
  }
}

export function readJsonWithBackup(filePath, { validate = (v) => v && typeof v === "object" && !Array.isArray(v), healPrimary = true, mode } = {}) {
  const bakPath = `${filePath}.bak`;
  const tryParse = (target) => {
    if (!existsSync(target)) return { ok: false, missing: true };
    try {
      const raw = readFileSync(target, "utf8");
      const parsed = JSON.parse(raw);
      if (!validate(parsed)) return { ok: false, corrupt: true };
      return { ok: true, data: parsed, raw };
    } catch {
      return { ok: false, corrupt: true };
    }
  };

  const primary = tryParse(filePath);
  if (primary.ok) {
    return { ok: true, data: primary.data, recoveredFromBackup: false };
  }

  if (primary.corrupt) {
    // 抢救损坏现场，防止后续写入直接覆盖用户最后线索
    try {
      const corruptPath = `${filePath}.corrupt.${Date.now()}`;
      if (!existsSync(corruptPath)) {
        renameSync(filePath, corruptPath);
      }
    } catch {}
  }

  const backup = tryParse(bakPath);
  if (backup.ok) {
    if (healPrimary) {
      try {
        const tmpHeal = `${filePath}.heal.${process.pid}.${randomUUID().slice(0, 6)}`;
        writeFileSync(tmpHeal, backup.raw, mode ? { encoding: "utf8", mode } : "utf8");
        renameSync(tmpHeal, filePath);
      } catch {}
    }
    return { ok: true, data: backup.data, recoveredFromBackup: true };
  }

  return { ok: false, data: null, recoveredFromBackup: false, hadCorruptPrimary: Boolean(primary.corrupt) };
}

export function cleanupStaleFiles(dirPath, { matchFn, maxAgeMs = 24 * 60 * 60 * 1000, nowMs = Date.now() } = {}) {
  if (!dirPath || !existsSync(dirPath) || typeof matchFn !== "function") return 0;
  let removed = 0;
  try {
    for (const entry of readdirSync(dirPath)) {
      if (!matchFn(entry)) continue;
      const fullPath = join(dirPath, entry);
      try {
        const st = statSync(fullPath);
        if (!st.isFile()) continue;
        if (maxAgeMs <= 0 || nowMs - st.mtimeMs >= maxAgeMs) {
          unlinkSync(fullPath);
          removed += 1;
        }
      } catch {}
    }
  } catch {}
  return removed;
}

function sleepWithAbort(ms, signal) {
  return new Promise((resolvePromise, rejectPromise) => {
    if (signal?.aborted) {
      rejectPromise(signal.reason instanceof Error ? signal.reason : createAbortError());
      return;
    }
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener("abort", onAbort);
      resolvePromise();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      rejectPromise(signal.reason instanceof Error ? signal.reason : createAbortError());
    };
    if (signal) signal.addEventListener("abort", onAbort, { once: true });
  });
}

// ============================================================================
// 1. 每日用量统计与限额管理（UsageTracker）
// ============================================================================

export class UsageTracker {
  constructor({ baseDir, gflowDailyLimit = DEFAULT_GFLOW_DAILY_LIMIT, nowFn = () => new Date() } = {}) {
    if (!baseDir) throw new Error("UsageTracker 缺少 baseDir 参数");
    this.baseDir = baseDir;
    this.filePath = join(baseDir, "usage.json");
    this.gflowDailyLimit =
      Number.isFinite(Number(gflowDailyLimit)) && Number(gflowDailyLimit) > 0
        ? Math.floor(Number(gflowDailyLimit))
        : DEFAULT_GFLOW_DAILY_LIMIT;
    this.nowFn = nowFn;
  }

  _createEmpty(dateKey) {
    return {
      date: dateKey,
      counts: {
        gflow: 0,
        "gemini-web": 0,
        "chatgpt-web": 0,
        "openai-compat": 0,
        localai: 0,
      },
      updatedAt: Date.now(),
    };
  }

  _loadRaw() {
    const today = formatLocalDateKey(this.nowFn());
    const res = readJsonWithBackup(this.filePath, {
      validate: (p) => p && typeof p === "object" && !Array.isArray(p) && typeof p.counts === "object",
      healPrimary: true,
    });
    if (!res.ok || !res.data || res.data.date !== today) {
      return this._createEmpty(today);
    }
    const counts = res.data.counts || {};
    return {
      date: today,
      counts: {
        gflow: Math.max(0, Number(counts.gflow) || 0),
        "gemini-web": Math.max(0, Number(counts["gemini-web"]) || 0),
        "chatgpt-web": Math.max(0, Number(counts["chatgpt-web"]) || 0),
        "openai-compat": Math.max(0, Number(counts["openai-compat"]) || 0),
        localai: Math.max(0, Number(counts.localai) || 0),
      },
      updatedAt: Number(res.data.updatedAt) || Date.now(),
    };
  }

  _saveRaw(record) {
    writeJsonWithBackup(this.filePath, record);
  }

  getTodayUsage() {
    const rec = this._loadRaw();
    const gflowCount = rec.counts.gflow;
    const geminiWebCount = rec.counts["gemini-web"];
    const chatgptWebCount = rec.counts["chatgpt-web"] || 0;
    const openaiCompatCount = rec.counts["openai-compat"] || 0;
    const localaiCount = rec.counts.localai;
    return {
      date: rec.date,
      gflow: gflowCount,
      "gemini-web": geminiWebCount,
      geminiWeb: geminiWebCount,
      "chatgpt-web": chatgptWebCount,
      chatgptWeb: chatgptWebCount,
      "openai-compat": openaiCompatCount,
      openaiCompat: openaiCompatCount,
      localai: localaiCount,
      gflowLimit: this.gflowDailyLimit,
      gflowRemaining: Math.max(0, this.gflowDailyLimit - gflowCount),
      gflowLimitReached: gflowCount >= this.gflowDailyLimit,
      total: gflowCount + geminiWebCount + chatgptWebCount + openaiCompatCount + localaiCount,
      updatedAt: rec.updatedAt,
    };
  }

  recordUsage(provider, imageCount = 1) {
    const key = normalizeProvider(provider);
    const inc = Math.max(0, Number.parseInt(String(imageCount ?? 1), 10) || 0);
    const rec = this._loadRaw();
    if (
      key === "gflow" ||
      key === "gemini-web" ||
      key === "chatgpt-web" ||
      key === "openai-compat" ||
      key === "localai"
    ) {
      rec.counts[key] = (rec.counts[key] || 0) + inc;
    }
    rec.updatedAt = Date.now();
    this._saveRaw(rec);
    return this.getTodayUsage();
  }

  isGflowDailyLimitReached() {
    return this.getTodayUsage().gflow >= this.gflowDailyLimit;
  }
}

// ============================================================================
// 2. GFlow 限流/配额耗尽精准检测
// ============================================================================

const QUOTA_ERROR_PATTERNS = [
  /\b429\b/i,
  /too\s+many\s+requests/i,
  /rate[\s_-]*limit/i,
  /daily[\s_-]*(?:limit|quota|cap)/i,
  /quota[\s_-]*exceeded/i,
  /exceeded\s+(?:your\s+)?(?:current\s+)?quota/i,
  /insufficient[\s_-]*credits?/i,
  /out\s+of\s+credits?/i,
  /no\s+credits?\s+(?:left|remaining)/i,
  /limit[\s_-]*reached/i,
  /usage[\s_-]*limit/i,
  /resource[\s_-]*exhausted/i,
  /reached\s+(?:your|the)\s+(?:daily\s+)?limit/i,
  /配额(?:耗尽|已满|不足|超限|用完)/,
  /日配额|每日限额|今日额度|日上限/,
  /额度(?:不足|耗尽|已满|已用完|超限)/,
  /积分不足|余额不足/,
  /限流|频率限制|请求过于频繁/,
  /达到(?:每日|今日)?上限|超出(?:每日)?限额/,
];

export function isQuotaExhaustedError(errorText) {
  const text = String(errorText || "").trim();
  if (!text) return false;
  return QUOTA_ERROR_PATTERNS.some((re) => re.test(text));
}

const ANTI_BOT_ERROR_PATTERNS = [
  /recaptcha|hcaptcha|turnstile|captcha/i,
  /anti[-_\s]?bot|bot\s*(?:check|detection|challenge|blocked)/i,
  /unusual\s+traffic|suspicious\s+activity/i,
  /verify\s+(?:you\s+are|that\s+you(?:'re|\s+are))\s+(?:a\s+)?human/i,
  /i(?:'m|\s+am)\s+not\s+a\s+robot/i,
  /security\s+challenge|human\s+verification/i,
  /人机(?:身份)?验证|反人机|反爬虫|验证您是真人|行为验证|安全验证|异常流量|触发风控|风控拦截/,
];

export function isAntiBotOrRiskError(errorText) {
  const text = String(errorText || "").trim();
  if (!text) return false;
  return ANTI_BOT_ERROR_PATTERNS.some((re) => re.test(text));
}

// ============================================================================
// 3. BrowserOS neo MCP 客户端 & Gemini 网页端生图通道
// ============================================================================

export function parseMcpResponseBody(rawText, contentType = "") {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return null;
  if (!String(contentType).includes("text/event-stream") && (trimmed.startsWith("{") || trimmed.startsWith("["))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // 回退到 SSE 解析
    }
  }
  const lines = trimmed.split(/\r?\n/);
  const payloads = [];
  let dataBuf = [];
  const flush = () => {
    if (dataBuf.length === 0) return;
    const joined = dataBuf.join("\n").trim();
    dataBuf = [];
    if (!joined) return;
    try {
      payloads.push(JSON.parse(joined));
    } catch {
      // 忽略非 JSON 心跳数据
    }
  };
  for (const line of lines) {
    if (line.startsWith("data:")) {
      dataBuf.push(line.slice(5).trimStart());
    } else if (line.trim() === "") {
      flush();
    }
  }
  flush();
  if (payloads.length === 0) return null;
  for (let i = payloads.length - 1; i >= 0; i--) {
    if (payloads[i] && (payloads[i].result !== undefined || payloads[i].error !== undefined)) {
      return payloads[i];
    }
  }
  return payloads[payloads.length - 1];
}

export function extractMarkedJsonFromRunResult(toolResult) {
  const texts = [];
  if (Array.isArray(toolResult?.content)) {
    for (const item of toolResult.content) {
      if (item && typeof item.text === "string") texts.push(item.text);
    }
  } else if (typeof toolResult === "string") {
    texts.push(toolResult);
  }
  const joined = texts.join("\n");
  const start = joined.indexOf(RESULT_BEGIN);
  if (start !== -1) {
    const end = joined.indexOf(RESULT_END, start + RESULT_BEGIN.length);
    if (end !== -1) {
      const rawJson = joined.slice(start + RESULT_BEGIN.length, end);
      try {
        return { parsed: JSON.parse(rawJson), rawText: joined };
      } catch {
        try {
          const unescaped = JSON.parse(`"${rawJson.replace(/^"|"$/g, "")}"`);
          return { parsed: JSON.parse(unescaped), rawText: joined };
        } catch {}
      }
    }
  }
  if (toolResult?.structuredContent && typeof toolResult.structuredContent === "object") {
    return { parsed: toolResult.structuredContent, rawText: joined };
  }
  return { parsed: null, rawText: joined };
}

export class BrowserOsMcpClient {
  constructor({ serverUrl = DEFAULT_BROWSEROS_MCP_URL, fetchImpl = globalThis.fetch } = {}) {
    this.serverUrl = serverUrl || DEFAULT_BROWSEROS_MCP_URL;
    this.fetchImpl = fetchImpl;
    this.sessionId = "";
    this.reqId = 0;
    this.hasLegacyBrowserTools = false;
    this.hasRunTool = false;
    this.hasReadOutputTool = false;
    this.supportsMaxChars = true;
    this.isNeoPlaywrightMode = false;
  }

  async _postJsonRpc(payload, { signal, timeoutMs = 45_000, expectResponse = true } = {}) {
    if (typeof this.fetchImpl !== "function") {
      throw new Error("当前运行环境缺少 fetch 实现，无法连接 BrowserOS neo MCP");
    }
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new Error(`BrowserOS MCP 请求超时（${timeoutMs}ms）`)),
      timeoutMs,
    );
    const onOuterAbort = () => controller.abort(signal?.reason ?? createAbortError());
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        throw signal.reason instanceof Error ? signal.reason : createAbortError();
      }
      signal.addEventListener("abort", onOuterAbort, { once: true });
    }
    try {
      const headers = {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      };
      if (this.sessionId) {
        headers["mcp-session-id"] = this.sessionId;
      }
      const res = await this.fetchImpl(this.serverUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const returnedSid = res.headers?.get?.("mcp-session-id");
      if (returnedSid) this.sessionId = returnedSid;
      const contentType = String(res.headers?.get?.("content-type") || "");
      const rawText = await res.text();
      if (!res.ok) {
        const err = new Error(`BrowserOS MCP HTTP ${res.status}：${rawText.slice(0, 240)}`);
        err.status = res.status;
        throw err;
      }
      if (!expectResponse || res.status === 202 || res.status === 204) {
        return null;
      }
      const parsed = parseMcpResponseBody(rawText, contentType);
      if (parsed?.error) {
        throw new Error(`BrowserOS MCP 错误：${parsed.error.message || JSON.stringify(parsed.error)}`);
      }
      return parsed?.result ?? null;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onOuterAbort);
    }
  }

  async initialize({ signal, timeoutMs = 8_000 } = {}) {
    this.sessionId = "";
    const result = await this._postJsonRpc(
      {
        jsonrpc: "2.0",
        id: ++this.reqId,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "dsh-banana-canvas", version: "1.1.0" },
        },
      },
      { signal, timeoutMs },
    );
    const serverName = String(result?.serverInfo?.name || "").toLowerCase();
    if (!result?.protocolVersion || !serverName.includes("browseros")) {
      throw new Error(`MCP 端口有响应但不是 BrowserOS neo（serverInfo: ${serverName || "缺失"}）`);
    }
    try {
      await this._postJsonRpc(
        { jsonrpc: "2.0", method: "notifications/initialized" },
        { signal, timeoutMs: Math.min(timeoutMs, 3_000), expectResponse: false },
      );
    } catch {}
    const toolsResult = await this._postJsonRpc(
      { jsonrpc: "2.0", id: ++this.reqId, method: "tools/list", params: {} },
      { signal, timeoutMs },
    );
    const toolsList = Array.isArray(toolsResult?.tools) ? toolsResult.tools : [];
    const toolNames = toolsList.map((tool) => String(tool?.name || "").toLowerCase());
    const runTool = toolsList.find((tool) => String(tool?.name || "").toLowerCase() === "run") || null;
    this.hasLegacyBrowserTools = toolNames.some((name) => /browser|tab|page/.test(name));
    this.hasRunTool = Boolean(runTool);
    this.hasReadOutputTool = toolNames.includes("read_output");
    if (!this.hasLegacyBrowserTools && !this.hasRunTool) {
      throw new Error("MCP 握手通过但未提供 BrowserOS 浏览器工具");
    }
    const runSchema = runTool?.inputSchema || null;
    const runProps = runSchema?.properties || {};
    this.supportsMaxChars =
      !runTool ||
      runSchema?.additionalProperties !== false ||
      Object.prototype.hasOwnProperty.call(runProps, "maxChars");
    this.isNeoPlaywrightMode = this.hasRunTool && !this.hasLegacyBrowserTools && !this.hasReadOutputTool;
    return result;
  }

  async callTool(name, args = {}, { signal, timeoutMs = 50_000 } = {}) {
    if (!this.sessionId) {
      await this.initialize({ signal });
    }
    const invoke = () =>
      this._postJsonRpc(
        {
          jsonrpc: "2.0",
          id: ++this.reqId,
          method: "tools/call",
          params: { name, arguments: args },
        },
        { signal, timeoutMs },
      );

    try {
      const res = await invoke();
      if (res?.isError) {
        const text = Array.isArray(res.content)
          ? res.content.map((c) => c?.text || "").join("\n")
          : JSON.stringify(res);
        throw new Error(text || `BrowserOS 工具 ${name} 执行失败`);
      }
      return res;
    } catch (err) {
      if (err?.status === 404) {
        await this.initialize({ signal });
        const retryRes = await invoke();
        if (retryRes?.isError) {
          const text = Array.isArray(retryRes.content)
            ? retryRes.content.map((c) => c?.text || "").join("\n")
            : JSON.stringify(retryRes);
          throw new Error(text || `BrowserOS 工具 ${name} 执行失败`);
        }
        return retryRes;
      }
      throw err;
    }
  }

  async runScript(code, { timeout = 42_000, maxChars = 140_000, signal } = {}) {
    if (!this.sessionId) {
      await this.initialize({ signal });
    }
    const safeTimeout = Math.max(5_000, Math.min(45_000, Number(timeout) || 42_000));
    const trimmedCode = String(code || "").trim();
    const effectiveCode =
      this.isNeoPlaywrightMode && trimmedCode.startsWith("(")
        ? `return await (${trimmedCode.replace(/;+\s*$/, "")});`
        : code;
    const runArgs = { code: effectiveCode, timeout: safeTimeout };
    if (this.supportsMaxChars) {
      runArgs.maxChars = maxChars;
    }
    const res = await this.callTool("run", runArgs, { signal, timeoutMs: safeTimeout + 12_000 });
    const { parsed, rawText } = extractMarkedJsonFromRunResult(res);
    if (parsed) return parsed;
    const offload = parseNeoOffloadMeta(res, rawText);
    if (offload) {
      const fullText = await this.readFullOutput(offload.outputId, {
        part: offload.part,
        signal,
      });
      const recovered = extractMarkedJsonFromRunResult(fullText);
      if (recovered.parsed) return recovered.parsed;
    }
    throw new Error(`无法解析 Gemini 网页端脚本返回结果：${rawText.slice(0, 280)}`);
  }

  async readFullOutput(outputId, { part = "", signal } = {}) {
    let acc = "";
    let offset = 0;
    if (this.hasReadOutputTool || !this.isNeoPlaywrightMode) {
      for (let i = 0; i < 20; i++) {
        const res = await this.callTool(
          "read_output",
          { outputId, part: part || "return", offset },
          { signal, timeoutMs: 15_000 },
        );
        const chunk = Array.isArray(res?.content) ? res.content.map((c) => c?.text || "").join("") : "";
        if (!chunk) break;
        acc += chunk;
        const nextMatch = chunk.match(/nextOffset[=:\s"]+([0-9]+)/);
        if (!nextMatch) break;
        const next = Number(nextMatch[1]);
        if (!Number.isFinite(next) || next <= offset) break;
        offset = next;
      }
      return acc;
    }
    const targetPart = part || "bytes.txt";
    for (let i = 0; i < NEO_READ_OUTPUT_MAX_CHUNKS; i++) {
      const readCode = `return await neo.readOutput({ outputId: ${JSON.stringify(outputId)}, part: ${JSON.stringify(targetPart)}, offset: ${offset}, limit: ${NEO_READ_OUTPUT_CHUNK_BYTES}, encoding: "text" });`;
      const res = await this.callTool(
        "run",
        { code: readCode, timeout: 15_000 },
        { signal, timeoutMs: 25_000 },
      );
      const firstText = Array.isArray(res?.content) ? String(res.content[0]?.text || "") : "";
      if (!firstText) break;
      let parsedChunk = null;
      try {
        parsedChunk = JSON.parse(firstText);
      } catch {
        break;
      }
      const chunkText = typeof parsedChunk?.text === "string" ? parsedChunk.text : "";
      if (!chunkText) break;
      acc += chunkText;
      if (parsedChunk?.nextOffset === null || parsedChunk?.nextOffset === undefined) break;
      const next = Number(parsedChunk.nextOffset);
      if (!Number.isFinite(next) || next <= offset) break;
      offset = next;
    }
    return acc;
  }
}

export function buildBrowserOsCandidateUrls(serverUrl = DEFAULT_BROWSEROS_MCP_URL) {
  const primary = String(serverUrl || DEFAULT_BROWSEROS_MCP_URL).trim() || DEFAULT_BROWSEROS_MCP_URL;
  const out = [primary];
  try {
    const parsed = new URL(primary);
    const isLocal = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "::1";
    if (isLocal && (parsed.port === "9200" || parsed.port === "9210" || parsed.port === "9010")) {
      for (const fallback of BROWSEROS_COMMON_MCP_URLS) {
        if (!out.includes(fallback)) out.push(fallback);
      }
    }
  } catch {
    // 非法 URL 保持原样由后续报错
  }
  return out;
}

function probeLocalTcpPort(host, port, timeoutMs = 1500, signal = null) {
  return new Promise((resolveProbe) => {
    let settled = false;
    const finish = (ok, errMsg = "") => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {}
      if (signal && onAbort) signal.removeEventListener("abort", onAbort);
      resolveProbe({ ok, error: errMsg });
    };
    const socket = net.createConnection({ host, port });
    const onAbort = () => finish(false, "探测已取消");
    if (signal) {
      if (signal.aborted) {
        finish(false, "探测已取消");
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }
    socket.setTimeout(Math.max(300, Math.min(timeoutMs, 3000)));
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false, `连接超时 (${host}:${port})`));
    socket.once("error", (err) => finish(false, err?.message || `无法连接 ${host}:${port}`));
  });
}

export async function probeGeminiWeb({
  serverUrl = DEFAULT_BROWSEROS_MCP_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 3_000,
  signal,
} = {}) {
  const startedAt = Date.now();
  const candidates = buildBrowserOsCandidateUrls(serverUrl);
  const useLightweightTcp = fetchImpl === globalThis.fetch;

  if (useLightweightTcp) {
    let lastError = "";
    let handshakeError = "";
    for (const candidateUrl of candidates) {
      try {
        const parsed = new URL(candidateUrl);
        const isLocal = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "::1";
        if (isLocal) {
          const port = Number(parsed.port) || (parsed.protocol === "https:" ? 443 : 80);
          const tcpRes = await probeLocalTcpPort(parsed.hostname, port, timeoutMs, signal);
          if (tcpRes.ok) {
            const service = new BrowserOsMcpClient({ serverUrl: candidateUrl, fetchImpl });
            try {
              await service.initialize({ signal, timeoutMs });
              return { ok: true, url: candidateUrl, latencyMs: Date.now() - startedAt };
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              if (/BrowserOS|MCP/.test(msg) && !handshakeError) handshakeError = msg;
              lastError = msg;
              continue;
            }
          }
          lastError = tcpRes.error || `未检测到端口 ${port}`;
          continue;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        continue;
      }
      const client = new BrowserOsMcpClient({ serverUrl: candidateUrl, fetchImpl });
      try {
        await client.initialize({ signal, timeoutMs });
        return {
          ok: true,
          url: candidateUrl,
          latencyMs: Date.now() - startedAt,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/BrowserOS|MCP/.test(msg) && !handshakeError) handshakeError = msg;
        lastError = msg;
      }
    }
    return {
      ok: false,
      url: candidates[0],
      latencyMs: Date.now() - startedAt,
      error: `未检测到正在运行的 BrowserOS neo（${handshakeError || lastError || "请先配套安装并启动 BrowserOS neo"}）`,
    };
  }

  const client = new BrowserOsMcpClient({ serverUrl: candidates[0], fetchImpl });
  try {
    await client.initialize({ signal, timeoutMs });
    return {
      ok: true,
      url: candidates[0],
      latencyMs: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      ok: false,
      url: candidates[0],
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function resolveAvailableBrowserOsMcpUrl({
  serverUrl = DEFAULT_BROWSEROS_MCP_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 1_500,
  signal,
} = {}) {
  const probe = await probeGeminiWeb({ serverUrl, fetchImpl, timeoutMs, signal });
  return probe.ok ? probe.url : "";
}

export function formatGeminiWebPrompt(prompt, aspect = "1:1", hasRefs = false) {
  const clean = String(prompt || "").trim();
  if (!clean) return "";
  if (hasRefs) return clean;
  const hasExplicitDrawIntent =
    /(?:生成(?:一张|一幅)?(?:高质量)?图片|画一张|绘制|帮我画|出图|generate\s+(?:an?\s+)?image|create\s+(?:an?\s+)?image|draw\s+)/i.test(
      clean,
    );
  if (hasExplicitDrawIntent) return clean;
  return `请直接生成一张高质量图片（画幅 ${aspect}），直接输出图片结果：${clean}`;
}

function buildGeminiStage1Code({ promptText, refPaths, refPayloads = [] }) {
  const cfgJson = JSON.stringify({
    promptText: String(promptText || ""),
    refPaths: Array.isArray(refPaths) ? refPaths : [],
    refPayloads: Array.isArray(refPayloads) ? refPayloads : [],
    resultBegin: RESULT_BEGIN,
    resultEnd: RESULT_END,
  });

  const fn = function (CFG) {
    return (async () => {
      const pack = (obj) => CFG.resultBegin + JSON.stringify(obj) + CFG.resultEnd;
      __NEO_RUNTIME_HELPERS__
      const findRef = (snapText, predicates) => {
        const lines = String(snapText || "").split("\n");
        for (const pred of predicates) {
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.includes("[ref=")) continue;
            if (!pred(line)) continue;
            const m = line.match(/\[ref=([a-z0-9]+)\]/i);
            if (m) return { ref: m[1], line };
          }
        }
        return null;
      };
      const isRoleWith = (role, ...parts) => (line) => {
        const lower = line.toLowerCase();
        return lower.includes("- " + role.toLowerCase()) && parts.every((p) => lower.includes(String(p).toLowerCase()));
      };
      const isExactButton = (label) => (line) => line.includes('- button "' + label + '"');

      const opened = await openManagedPage("https://gemini.google.com/app", "banana-gemini-web");
      const { page, pageId, taskId, task } = opened;
      const closeSafely = async () => {
        await closeManaged(page, task);
      };

      const url0 = await getPageUrl(page);
      if (/accounts\.google\.com|signin|ServiceLogin|challenge|captcha|recaptcha/i.test(url0)) {
        await closeSafely();
        return pack({
          ok: false,
          blocked: true,
          reason: "Gemini 网页端需要登录或触发人机校验，请先在 BrowserOS neo 中手动完成登录/校验后重试。",
        });
      }

      const ready = await waitForSel(
        page,
        'button[aria-label="上传和工具"], button[aria-label*="上传和工具"], button[aria-label*="Upload"]',
        18000,
      );

      const gv = await evalPage(page, () => {
        const text = (document.body?.innerText || "").slice(0, 4000);
        const href = location.href || "";
        const loginBlocked =
          /accounts\.google\.com|signin|ServiceLogin/i.test(href) ||
          /(请登录|登录以继续|Sign in to continue|Verify it's you)/i.test(text);
        const captchaBlocked =
          Boolean(document.querySelector('iframe[src*="recaptcha"], iframe[src*="turnstile"], #captcha')) ||
          /(人机身份验证|验证您是真人|I'm not a robot|unusual traffic)/i.test(text);
        return { loginBlocked, captchaBlocked, href };
      });
      if (gv?.loginBlocked || gv?.captchaBlocked) {
        await closeSafely();
        return pack({
          ok: false,
          blocked: true,
          reason: gv.captchaBlocked
            ? "Gemini 网页端触发人机校验，已安全中止，请在 BrowserOS neo 手动处理后重试。"
            : "Gemini 网页端登录状态已失效，已安全中止，请在 BrowserOS neo 重新登录后重试。",
        });
      }

      let snapText = await readSnapText(page);
      if (!ready && !findRef(snapText, [isRoleWith("textbox")])) {
        await closeSafely();
        return pack({
          ok: false,
          blocked: true,
          reason: "Gemini 网页端界面未就绪，请确认 BrowserOS neo 已登录 Gemini 后重试。",
        });
      }

      // 优先开启临时对话，避免污染历史会话列表
      const tempBtn = findRef(snapText, [
        isExactButton("开启临时对话"),
        isRoleWith("button", "开启临时对话"),
        isRoleWith("button", "Temporary chat"),
      ]);
      if (tempBtn) {
        await clickRef(page, tempBtn.ref);
        await waitMs(page, 350);
        snapText = await readSnapText(page);
      }

      // 如有参考图：legacy 走 CDP 静默注入；neo Playwright 走 Buffer payload setInputFiles
      const hasRefs =
        (Array.isArray(CFG.refPaths) && CFG.refPaths.length > 0) ||
        (Array.isArray(CFG.refPayloads) && CFG.refPayloads.length > 0);
      if (hasRefs) {
        const selectors = ['input[type="file"][accept*="image"]', 'input[type="file"]'];
        let uploaded = false;
        if (isNeoPlaywright) {
          const uploadItems =
            Array.isArray(CFG.refPayloads) && CFG.refPayloads.length > 0
              ? CFG.refPayloads.map((it) => ({
                  name: it.name,
                  mimeType: it.mimeType,
                  buffer: Buffer.from(it.b64, "base64"),
                }))
              : CFG.refPaths;
          const tryPlaywrightUpload = async () => {
            for (const sel of selectors) {
              const loc = page.locator(sel).first();
              if ((await loc.count()) > 0) {
                await loc.setInputFiles(uploadItems);
                return true;
              }
            }
            return false;
          };
          uploaded = await tryPlaywrightUpload().catch(() => false);
          if (!uploaded) {
            const toolsBtn = findRef(snapText, [
              isExactButton("上传和工具"),
              isRoleWith("button", "上传和工具"),
              isRoleWith("button", "Upload"),
            ]);
            if (toolsBtn) {
              await clickRef(page, toolsBtn.ref);
              await waitMs(page, 350);
              await pressKey(page, "Escape");
              await waitMs(page, 250);
              uploaded = await tryPlaywrightUpload().catch(() => false);
            }
          }
        } else {
          const findInputNodeId = async () => {
            const doc = await page.cdp("DOM.getDocument", JSON.stringify({ depth: -1, pierce: true }));
            const rootNodeId = doc?.root?.nodeId;
            if (!rootNodeId) return 0;
            for (const sel of selectors) {
              const q = await page.cdp("DOM.querySelector", JSON.stringify({ nodeId: rootNodeId, selector: sel }));
              if (q && q.nodeId) return q.nodeId;
            }
            return 0;
          };

          let targetNodeId = await findInputNodeId();
          if (!targetNodeId) {
            const toolsBtn = findRef(snapText, [
              isExactButton("上传和工具"),
              isRoleWith("button", "上传和工具"),
              isRoleWith("button", "Upload"),
            ]);
            if (toolsBtn) {
              await clickRef(page, toolsBtn.ref);
              await waitMs(page, 350);
              await pressKey(page, "Escape");
              await waitMs(page, 250);
              targetNodeId = await findInputNodeId();
            }
          }
          if (targetNodeId) {
            await page.cdp("DOM.setFileInputFiles", JSON.stringify({ nodeId: targetNodeId, files: CFG.refPaths }));
            uploaded = true;
          }
        }
        if (!uploaded) {
          await closeSafely();
          return pack({ ok: false, reason: "未找到 Gemini 网页端图片上传控件，请刷新后重试。" });
        }

        for (let w = 0; w < 20; w++) {
          await waitMs(page, 450);
          const busy = await evalPage(page, () => {
            const el = document.querySelector(
              'mat-progress-spinner, [role="progressbar"], .file-upload-spinner, .uploading',
            );
            return Boolean(el && el.offsetParent !== null);
          });
          if (!busy) break;
        }
        await waitMs(page, 800);
        snapText = await readSnapText(page);
      }

      const baseVal = (await evalPage(page, () => {
        const responses = document.querySelectorAll("model-response, message-content");
        const imgs = Array.from(document.querySelectorAll("model-response img, message-content img")).filter(
          (img) => img.complete && img.naturalWidth >= 256 && img.naturalHeight >= 256,
        );
        return {
          baselineResponseCount: responses.length,
          baselineImgCount: imgs.length,
        };
      })) || { baselineResponseCount: 0, baselineImgCount: 0 };

      const inputRef = findRef(snapText, [
        isRoleWith("textbox", "为 Gemini 输入提示"),
        isRoleWith("textbox", "Enter a prompt"),
        isRoleWith("textbox"),
      ]);
      if (!inputRef) {
        await closeSafely();
        return pack({ ok: false, reason: "未找到 Gemini 网页端主输入框。" });
      }

      await clickRef(page, inputRef.ref);
      await waitMs(page, 120);
      await insertText(page, CFG.promptText);
      await waitMs(page, 250);
      snapText = await readSnapText(page);

      const sendBtn = findRef(snapText, [
        isExactButton("发送"),
        isExactButton("Send message"),
        isExactButton("Send"),
        isRoleWith("button", "发送"),
        isRoleWith("button", "Send"),
      ]);
      if (!sendBtn) {
        await closeSafely();
        return pack({ ok: false, reason: "已填入提示词但未找到发送按钮。" });
      }

      await clickRef(page, sendBtn.ref);
      await waitMs(page, 600);

      return pack({
        ok: true,
        pageId,
        taskId,
        baselineImgCount: Number(baseVal.baselineImgCount || 0),
        baselineResponseCount: Number(baseVal.baselineResponseCount || 0),
      });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

function buildGeminiStage2PollCode({ pageId, taskId = "", baselineImgCount, baselineResponseCount, maxPollMs = 30_000 }) {
  const cfgJson = JSON.stringify({
    pageId,
    taskId,
    baselineImgCount,
    baselineResponseCount,
    maxPollMs,
    resultBegin: RESULT_BEGIN,
    resultEnd: RESULT_END,
  });

  const fn = function (CFG) {
    return (async () => {
      const pack = (obj) => CFG.resultBegin + JSON.stringify(obj) + CFG.resultEnd;
      __NEO_RUNTIME_HELPERS__
      const { page } = await resolveManagedPage(CFG.pageId, CFG.taskId);
      if (!page) {
        return pack({ ok: false, blocked: true, reason: "Gemini 后台标签页已关闭。" });
      }
      const deadline = Date.now() + CFG.maxPollMs;

      while (Date.now() < deadline) {
        const val = await evalPage(page, (base) => {
          const href = location.href || "";
          const bodyText = (document.body?.innerText || "").slice(0, 6000);
          if (/accounts\.google\.com|signin|ServiceLogin/i.test(href)) {
            return { state: "blocked", reason: "Gemini 网页端登录状态已失效。" };
          }
          if (
            document.querySelector('iframe[src*="recaptcha"], iframe[src*="turnstile"], #captcha') ||
            /(人机身份验证|验证您是真人|I'm not a robot|unusual traffic)/i.test(bodyText)
          ) {
            return { state: "blocked", reason: "Gemini 网页端触发人机校验，已中止生成。" };
          }
          const stopBtn = document.querySelector('button[aria-label*="停止"], button[aria-label*="Stop"]');
          const generating = Boolean(stopBtn && stopBtn.offsetParent !== null && !stopBtn.disabled);

          const responses = Array.from(document.querySelectorAll("model-response"));
          const latestResponse = responses.length > 0 ? responses[responses.length - 1] : null;
          const latestText = latestResponse ? (latestResponse.innerText || "") : "";
          if (
            !generating &&
            /(已达到.*上限|达到.*限制|无法生成图片|请求过于频繁|reached your.*limit|cannot generate images|too many requests)/i.test(
              latestText,
            )
          ) {
            return { state: "blocked", reason: `Gemini 网页端返回限制提示：${latestText.trim().slice(0, 140)}` };
          }

          const scope = latestResponse || document;
          const bigImgs = Array.from(scope.querySelectorAll("img")).filter(
            (img) => img.complete && img.naturalWidth >= 256 && img.naturalHeight >= 256,
          );
          const allBigImgs = Array.from(document.querySelectorAll("model-response img, message-content img")).filter(
            (img) => img.complete && img.naturalWidth >= 256 && img.naturalHeight >= 256,
          );

          const hasNewImage = bigImgs.length > 0 && allBigImgs.length > base.baselineImgCount;
          if (!generating && hasNewImage) {
            return {
              state: "ready",
              imageCount: bigImgs.length,
              width: bigImgs[bigImgs.length - 1].naturalWidth,
              height: bigImgs[bigImgs.length - 1].naturalHeight,
            };
          }
          return { state: "pending", generating, imgCount: allBigImgs.length };
        }, { baselineImgCount: CFG.baselineImgCount, baselineResponseCount: CFG.baselineResponseCount });

        if (val?.state === "ready") {
          return pack({ ok: true, ready: true, width: val.width || 0, height: val.height || 0 });
        }
        if (val?.state === "blocked") {
          return pack({ ok: false, blocked: true, reason: val.reason || "Gemini 网页端中断" });
        }
        await waitMs(page, 1500);
      }

      return pack({ ok: true, ready: false });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

function buildGeminiStage3ExtractCode({ pageId, taskId = "" }) {
  const cfgJson = JSON.stringify({
    pageId,
    taskId,
    resultBegin: RESULT_BEGIN,
    resultEnd: RESULT_END,
  });

  const fn = function (CFG) {
    return (async () => {
      const pack = (obj) => CFG.resultBegin + JSON.stringify(obj) + CFG.resultEnd;
      __NEO_RUNTIME_HELPERS__
      const { page } = await resolveManagedPage(CFG.pageId, CFG.taskId);
      if (!page) {
        return pack({ ok: false, reason: "Gemini 后台标签页已关闭。" });
      }

      const val = await evalPage(page, async () => {
        const responses = Array.from(document.querySelectorAll("model-response"));
        const scope = responses.length > 0 ? responses[responses.length - 1] : document;
        let imgs = Array.from(scope.querySelectorAll("img")).filter(
          (img) => img.complete && img.naturalWidth >= 256 && img.naturalHeight >= 256,
        );
        if (imgs.length === 0) {
          imgs = Array.from(document.querySelectorAll("img")).filter(
            (img) => img.complete && img.naturalWidth >= 256 && img.naturalHeight >= 256,
          );
        }
        const img = imgs[imgs.length - 1];
        if (!img) return { ok: false, reason: "未在 Gemini 回复中找到已加载的大图" };

        const width = img.naturalWidth || img.width || 0;
        const height = img.naturalHeight || img.height || 0;
        const src = img.currentSrc || img.src || "";

        // 优先 fetch(img.src) 获取无损原图字节
        if (src) {
          try {
            const resp = await fetch(src, { credentials: "include" });
            if (resp.ok) {
              const blob = await resp.blob();
              const mimeType = blob.type || "image/png";
              const dataUrl = await new Promise((resolvePromise, rejectPromise) => {
                const reader = new FileReader();
                reader.onload = () => resolvePromise(String(reader.result || ""));
                reader.onerror = () => rejectPromise(new Error("FileReader 失败"));
                reader.readAsDataURL(blob);
              });
              const comma = dataUrl.indexOf(",");
              if (comma > 0) {
                return {
                  ok: true,
                  method: "fetch",
                  mimeType,
                  width,
                  height,
                  dataBase64: dataUrl.slice(comma + 1),
                };
              }
            }
          } catch {}
        }

        // 跨域回退：尝试 canvas.drawImage
        try {
          const cvs = document.createElement("canvas");
          cvs.width = width;
          cvs.height = height;
          const ctx = cvs.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = cvs.toDataURL("image/png");
          const comma = dataUrl.indexOf(",");
          if (comma > 0) {
            return {
              ok: true,
              method: "canvas",
              mimeType: "image/png",
              width,
              height,
              dataBase64: dataUrl.slice(comma + 1),
            };
          }
        } catch {}

        img.scrollIntoView({ block: "center", inline: "center" });
        const rect = img.getBoundingClientRect();
        return {
          ok: false,
          needScreenshot: true,
          rect: {
            x: Math.max(0, Math.round(rect.left)),
            y: Math.max(0, Math.round(rect.top)),
            width: Math.max(1, Math.round(rect.width)),
            height: Math.max(1, Math.round(rect.height)),
          },
          naturalWidth: width,
          naturalHeight: height,
        };
      });

      if (val?.ok && val.dataBase64) {
        return packLarge(val);
      }

      // 兜底：使用 page.screenshot 截取图片元素区域
      if (val?.needScreenshot && typeof page.screenshot === "function") {
        try {
          const shot = await page.screenshot({
            clip: val.rect,
            type: "png",
          });
          const b64 =
            typeof shot === "string"
              ? shot
              : typeof Buffer === "function" && Buffer.isBuffer(shot)
                ? shot.toString("base64")
                : shot?.data || shot?.base64 || "";
          if (b64) {
            return packLarge({
              ok: true,
              method: "screenshot",
              mimeType: "image/png",
              width: val.rect?.width || val.naturalWidth || 0,
              height: val.rect?.height || val.naturalHeight || 0,
              dataBase64: b64.replace(/^data:image\/[a-z+]+;base64,/i, ""),
            });
          }
        } catch {}
      }

      return pack({ ok: false, reason: val?.reason || "无法从 Gemini 网页端提取生成图片" });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

function buildGeminiClosePageCode(target) {
  const pageId = typeof target === "object" && target !== null ? target.pageId : target;
  const taskId = typeof target === "object" && target !== null ? target.taskId || "" : "";
  const cfgJson = JSON.stringify({ pageId, taskId, resultBegin: RESULT_BEGIN, resultEnd: RESULT_END });
  const fn = function (CFG) {
    return (async () => {
      const pack = (obj) => CFG.resultBegin + JSON.stringify(obj) + CFG.resultEnd;
      __NEO_RUNTIME_HELPERS__
      try {
        const { page, task } = await resolveManagedPage(CFG.pageId, CFG.taskId);
        await closeManaged(page, task);
      } catch {}
      return pack({ ok: true });
    })();
  };
  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

export async function runGeminiWebImageGeneration({
  prompt = "",
  aspect = "1:1",
  refPaths = [],
  outputDir,
  serverUrl = DEFAULT_BROWSEROS_MCP_URL,
  fetchImpl = globalThis.fetch,
  mcpClient = null,
  signal,
  onProgress,
} = {}) {
  const cleanPrompt = formatGeminiWebPrompt(prompt, aspect, Array.isArray(refPaths) && refPaths.length > 0);
  if (!cleanPrompt) throw new Error("Gemini 网页端生图提示词不能为空");
  if (!outputDir) throw new Error("Gemini 网页端生图缺少 outputDir 参数");

  const client = mcpClient || new BrowserOsMcpClient({ serverUrl, fetchImpl });
  let pageId = "";
  let taskId = "";

  try {
    if (!mcpClient && !client.sessionId && typeof client.initialize === "function") {
      await client.initialize({ signal });
    }
    const refPayloads = client.isNeoPlaywrightMode ? buildBrowserOsRefPayloads(refPaths, 4) : [];
    onProgress?.("正在连接 BrowserOS neo 打开 Gemini 网页端后台标签页…");
    const stage1 = await client.runScript(
      buildGeminiStage1Code({ promptText: cleanPrompt, refPaths, refPayloads }),
      { timeout: 42_000, signal },
    );
    if (!stage1?.ok || stage1?.pageId === undefined || stage1?.pageId === null || stage1?.pageId === "") {
      throw new Error(stage1?.reason || "Gemini 网页端提交生图请求失败");
    }
    pageId = String(stage1.pageId);
    taskId = String(stage1.taskId || "");
    onProgress?.("已在 Gemini 网页端发送提示词，正在等待生成图像…");

    let ready = false;
    for (let round = 1; round <= 4; round++) {
      if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
      onProgress?.(`Gemini 网页端生成中（第 ${round}/4 轮检查）…`);
      const poll = await client.runScript(
        buildGeminiStage2PollCode({
          pageId,
          taskId,
          baselineImgCount: stage1.baselineImgCount || 0,
          baselineResponseCount: stage1.baselineResponseCount || 0,
          maxPollMs: 28_000,
        }),
        { timeout: 35_000, signal },
      );
      if (poll?.blocked || poll?.ok === false) {
        throw new Error(poll?.reason || "Gemini 网页端生图被中断");
      }
      if (poll?.ready) {
        ready = true;
        break;
      }
    }

    if (!ready) {
      throw new Error("Gemini 网页端生图等待超时（约 2 分钟未返回成品大图），请稍后重试。");
    }

    onProgress?.("Gemini 网页端已出图，正在抓回高清图像并落盘…");
    const extracted = await client.runScript(buildGeminiStage3ExtractCode({ pageId, taskId }), {
      timeout: 40_000,
      maxChars: 8_000_000,
      signal,
    });
    if (!extracted?.ok || !extracted?.dataBase64) {
      throw new Error(extracted?.reason || "未能从 Gemini 网页端提取生成图像");
    }

    const MAX_MCP_IMAGE_BYTES = 32 * 1024 * 1024;
    const rawB64 = String(extracted.dataBase64);
    if (rawB64.length > Math.ceil(MAX_MCP_IMAGE_BYTES * 1.4)) {
      throw new Error("Gemini 网页端返回的图片体积超过安全上限（32MB）");
    }
    const buffer = Buffer.from(rawB64, "base64");
    if (!buffer.length) {
      throw new Error("Gemini 网页端返回的图片内容为空");
    }
    mkdirSync(outputDir, { recursive: true });
    const mimeType = String(extracted.mimeType || "image/png").toLowerCase();
    const ext = MIME_TO_EXT[mimeType] || ".png";
    const fileName = `gemini-web-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    const localPath = join(outputDir, fileName);
    writeFileSync(localPath, buffer);

    return {
      ok: true,
      provider: "gemini-web",
      model: "nano-banana-web",
      images: [
        {
          local_path: localPath,
          width: Number(extracted.width) || 0,
          height: Number(extracted.height) || 0,
          mime_type: mimeType,
        },
      ],
    };
  } finally {
    if (pageId || taskId) {
      try {
        await client.runScript(buildGeminiClosePageCode({ pageId, taskId }), { timeout: 10_000 });
      } catch {
        // 忽略关闭标签页时的次要错误
      }
    }
  }
}

// ============================================================================
// 4. 本地 LocalAI 通道（经 media_broker.py）
// ============================================================================

function parseJsonFromText(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {}
  const lastClose = text.lastIndexOf("}");
  if (lastClose < 0) return null;
  for (let i = text.indexOf("{"); i >= 0 && i < lastClose; i = text.indexOf("{", i + 1)) {
    try {
      return JSON.parse(text.slice(i, lastClose + 1));
    } catch {}
  }
  return null;
}

function runExecFileAsync(execFileFn, bin, args, options = {}) {
  const { signal, ...restOpts } = options || {};
  return new Promise((resolvePromise) => {
    if (signal?.aborted) {
      resolvePromise({
        err: signal.reason instanceof Error ? signal.reason : createAbortError(),
        stdout: "",
        stderr: "",
      });
      return;
    }
    let settled = false;
    let onAbort = null;
    const child = execFileFn(bin, args, restOpts, (err, stdout, stderr) => {
      if (settled) return;
      settled = true;
      if (signal && onAbort) signal.removeEventListener("abort", onAbort);
      resolvePromise({
        err,
        stdout: String(stdout || ""),
        stderr: String(stderr || ""),
      });
    });
    if (signal) {
      onAbort = () => {
        if (settled) return;
        settled = true;
        try {
          child?.kill?.("SIGTERM");
        } catch {}
        resolvePromise({
          err: signal.reason instanceof Error ? signal.reason : createAbortError(),
          stdout: "",
          stderr: "",
        });
      };
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

export function buildLocalAiImageArgs({
  brokerPath = DEFAULT_LOCALAI_BROKER_PATH,
  preset = "qwen21",
  prompt = "",
  aspect = "1:1",
  inputRelativePath = "",
  denoise = 1,
} = {}) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("本地 LocalAI 生图提示词不能为空");
  const hasInput = Boolean(String(inputRelativePath || "").trim());
  const effectivePreset = normalizeLocalAiPreset(preset, hasInput);
  const dims = getLocalAiDimensions(aspect);
  const args = [
    brokerPath,
    "image",
    "--preset",
    effectivePreset,
    "--prompt",
    cleanPrompt,
    "--width",
    String(dims.width),
    "--height",
    String(dims.height),
  ];
  if (hasInput) {
    args.push("--input", String(inputRelativePath).trim(), "--denoise", String(denoise ?? 1));
  }
  return { args, preset: effectivePreset, width: dims.width, height: dims.height };
}

export function resolveLocalAiOutputPath(outputItem, outputsDir = DEFAULT_LOCALAI_OUTPUTS_DIR) {
  if (!outputItem || typeof outputItem !== "object") return "";
  if (outputItem.local_path) return resolve(String(outputItem.local_path));
  if (outputItem.path) return resolve(String(outputItem.path));
  const filename = String(outputItem.filename || "").trim();
  if (!filename) return "";
  const subfolder = String(outputItem.subfolder || "").trim();
  const root = resolve(outputsDir);
  const candidate = subfolder ? resolve(root, subfolder, filename) : resolve(root, filename);
  const rel = relative(root, candidate);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error("LocalAI 输出文件路径越界，已拒绝读取");
  }
  return candidate;
}

export async function probeLocalAi({
  brokerPath = DEFAULT_LOCALAI_BROKER_PATH,
  pythonBin = "python3",
  execFileFn = execFile,
  timeoutMs = 6_000,
} = {}) {
  if (!existsSync(brokerPath)) {
    return {
      ok: false,
      presets: [],
      error: `未找到 LocalAI media_broker.py：${brokerPath}`,
    };
  }
  const { err, stdout, stderr } = await runExecFileAsync(
    execFileFn,
    pythonBin,
    [brokerPath, "routes", "--probe"],
    { timeout: timeoutMs },
  );
  const parsed = parseJsonFromText(stdout);
  if (err && !parsed) {
    return {
      ok: false,
      presets: [],
      error: stderr.trim() || err.message || "探测 LocalAI 路由失败",
    };
  }
  const routes = Array.isArray(parsed?.routes) ? parsed.routes : [];
  const matched = routes.filter((r) => LOCALAI_PRESETS.includes(String(r?.preset || "")));
  return {
    ok: Boolean(parsed?.ok && matched.length > 0),
    presets: matched.map((r) => ({
      preset: r.preset,
      model: r.model || "",
      kind: r.kind || "",
      state: r.state || "offline",
      lifecycle: r.lifecycle || "on_demand",
    })),
    memoryLease: parsed?.memory_lease || null,
    error: parsed?.ok ? undefined : parsed?.error || stderr.trim() || "LocalAI 路由不可用",
  };
}

export async function runLocalAiImageGeneration({
  prompt = "",
  aspect = "1:1",
  refPaths = [],
  preset = "qwen21",
  outputDir,
  brokerPath = DEFAULT_LOCALAI_BROKER_PATH,
  inboxDir = DEFAULT_LOCALAI_INBOX_DIR,
  outputsDir = DEFAULT_LOCALAI_OUTPUTS_DIR,
  pythonBin = "python3",
  execFileFn = execFile,
  signal,
  onProgress,
  pollIntervalMs = 2_000,
  maxWaitMs = 300_000,
} = {}) {
  if (!outputDir) throw new Error("本地 LocalAI 生图缺少 outputDir 参数");
  if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();

  const cleanRefs = (Array.isArray(refPaths) ? refPaths : []).map((p) => String(p || "").trim()).filter(Boolean);
  let inputRelativePath = "";
  let destInInbox = "";
  if (cleanRefs.length > 0) {
    const firstRef = cleanRefs[0];
    if (!existsSync(firstRef)) {
      throw new Error(`参考图文件不存在：${firstRef}`);
    }
    const safeName = basename(firstRef).replace(/[^a-zA-Z0-9._-]/g, "_") || "input.png";
    const relName = join("canvas-edit", `${Date.now()}-${randomUUID().slice(0, 6)}-${safeName}`);
    destInInbox = join(inboxDir, relName);
    mkdirSync(dirname(destInInbox), { recursive: true });
    copyFileSync(firstRef, destInInbox);
    inputRelativePath = relName.replace(/\\/g, "/");
  }

  try {
    // 严格遵守样张关卡：每次只提交 1 张，绝不循环连发或传 --batch
    const built = buildLocalAiImageArgs({
      brokerPath,
      preset,
      prompt,
      aspect,
      inputRelativePath,
      denoise: 1,
    });

    onProgress?.(`正在提交本地 LocalAI 任务（预设：${built.preset}，${built.width}×${built.height}）…`);
    const submitRes = await runExecFileAsync(execFileFn, pythonBin, built.args, {
      timeout: 45_000,
      signal,
    });
    if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
    const submitParsed = parseJsonFromText(submitRes.stdout);

    if (submitRes.err || !submitParsed?.ok || !submitParsed?.job?.id) {
      // 原样透传 8192 保护性报错或 broker 原始错误，绝不掩盖或盲目重试
      const rawDetail =
        submitParsed?.error ||
        submitParsed?.error_type ||
        submitRes.stderr.trim() ||
        submitRes.err?.message ||
        "本地 LocalAI 提交任务失败";
      throw new Error(rawDetail);
    }

    const brokerJobId = String(submitParsed.job.id).trim();
    if (!brokerJobId || brokerJobId.includes("\0") || brokerJobId.startsWith("-")) {
      throw new Error("LocalAI 返回了非法的任务 ID");
    }
    onProgress?.(`本地 LocalAI 已受理任务 ${brokerJobId}，正在等待出图…`);

    const deadline = Date.now() + maxWaitMs;
    let finalJob = submitParsed.job;

    while (Date.now() < deadline) {
      if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
      const st = String(finalJob?.status || "");
      if (st === "done") break;
      if (st === "failed" || st === "lost") {
        throw new Error(finalJob?.error || finalJob?.error_type || `本地 LocalAI 任务失败（${st}）`);
      }

      await sleepWithAbort(pollIntervalMs, signal);

      const statusRes = await runExecFileAsync(execFileFn, pythonBin, [brokerPath, "status", brokerJobId], {
        timeout: 20_000,
        signal,
      });
      if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
      const statusParsed = parseJsonFromText(statusRes.stdout);
      if (statusRes.err && !statusParsed) {
        throw new Error(statusRes.stderr.trim() || statusRes.err.message || `查询本地任务 ${brokerJobId} 失败`);
      }
      if (statusParsed && statusParsed.ok === false) {
        throw new Error(statusParsed.error || `查询本地任务 ${brokerJobId} 失败`);
      }
      if (statusParsed?.job) {
        finalJob = statusParsed.job;
        if (finalJob.wait_reason) {
          onProgress?.(`本地 LocalAI（${brokerJobId}）：${finalJob.wait_reason}`);
        }
      }
    }

    if (String(finalJob?.status || "") !== "done") {
      throw new Error(`本地 LocalAI 任务 ${brokerJobId} 等待超时，当前状态：${finalJob?.status || "unknown"}`);
    }

    const outputs = Array.isArray(finalJob.outputs) ? finalJob.outputs : [];
    if (outputs.length === 0) {
      throw new Error(`本地 LocalAI 任务 ${brokerJobId} 已完成但未返回输出文件`);
    }

    mkdirSync(outputDir, { recursive: true });
    const copiedImages = [];
    for (const outItem of outputs.slice(0, 1)) {
      const srcPath = resolveLocalAiOutputPath(outItem, outputsDir);
      if (!srcPath || !existsSync(srcPath)) {
        throw new Error(`本地 LocalAI 产物文件不存在：${srcPath || JSON.stringify(outItem)}`);
      }
      const ext = extname(srcPath) || ".png";
      const destPath = join(outputDir, `localai-${built.preset}-${Date.now()}-${randomUUID().slice(0, 6)}${ext}`);
      copyFileSync(srcPath, destPath);
      copiedImages.push({
        local_path: destPath,
        width: built.width,
        height: built.height,
      });
    }

    return {
      ok: true,
      provider: "localai",
      model: built.preset,
      jobId: brokerJobId,
      images: copiedImages,
    };
  } finally {
    if (destInInbox) {
      try {
        if (existsSync(destInInbox)) unlinkSync(destInInbox);
      } catch {}
    }
    cleanupStaleFiles(join(inboxDir, "canvas-edit"), {
      matchFn: () => true,
      maxAgeMs: 24 * 60 * 60 * 1000,
    });
  }
}

// ============================================================================
// 5. OpenAI 兼容生图通道配置管理（支持 GPT Image / 豆包 / 硅基流动 / 中转站）
// ============================================================================

export function maskSecret(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.length <= 8) return `${s.slice(0, 2)}***`;
  return `${s.slice(0, 4)}***${s.slice(-4)}`;
}

function sanitizeHttpUrl(rawUrl, fallback = "") {
  const s = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!s) return fallback;
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fallback;
    return s;
  } catch {
    return fallback;
  }
}

export function sanitizeOpenAiProfile(raw, existingMap = new Map()) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || "").trim().replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 48) || `custom-${randomUUID().slice(0, 6)}`;
  const prev = existingMap.get(id);
  const name = String(raw.name || prev?.name || id).trim().slice(0, 60) || id;
  const prevBaseUrl = sanitizeHttpUrl(prev?.baseUrl, "https://api.openai.com/v1");
  const baseUrl = sanitizeHttpUrl(raw.baseUrl, prevBaseUrl) || "https://api.openai.com/v1";
  const model = String(raw.model || prev?.model || "gpt-image-1").trim().slice(0, 120) || "gpt-image-1";
  const supportsEdit = raw.supportsEdit !== undefined ? Boolean(raw.supportsEdit) : prev ? Boolean(prev.supportsEdit) : true;

  let apiKey = prev?.apiKey || "";
  if (raw.clearApiKey === true) {
    apiKey = "";
  } else if (typeof raw.apiKey === "string") {
    const trimmed = raw.apiKey.trim();
    if (trimmed && !trimmed.includes("***")) {
      apiKey = trimmed;
    }
  }

  return {
    id,
    name,
    baseUrl,
    model,
    apiKey,
    supportsEdit,
  };
}

export class ProviderConfigStore {
  constructor(baseDir) {
    this.baseDir = baseDir;
    this.filePath = join(baseDir, "providers-config.json");
  }

  _defaultConfig() {
    const envKey = String(process.env.DSH_BANANA_OPENAI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
    const envBase = String(process.env.DSH_BANANA_OPENAI_BASE_URL || process.env.OPENAI_BASE_URL || "").trim().replace(/\/+$/, "");
    const envModel = String(process.env.DSH_BANANA_OPENAI_MODEL || "").trim();
    const profiles = DEFAULT_OPENAI_PROFILES.map((item, idx) => ({
      ...item,
      baseUrl: idx === 0 && envBase ? envBase : item.baseUrl,
      model: idx === 0 && envModel ? envModel : item.model,
      apiKey: idx === 0 && envKey ? envKey : item.apiKey,
    }));
    return {
      version: 1,
      activeOpenAiProfileId: profiles[0].id,
      openaiProfiles: profiles,
      browserOsMcpUrl: DEFAULT_BROWSEROS_MCP_URL,
      updatedAt: Date.now(),
    };
  }

  loadRaw() {
    const fallback = this._defaultConfig();
    const res = readJsonWithBackup(this.filePath, {
      validate: (p) => p && typeof p === "object" && !Array.isArray(p),
      healPrimary: true,
      mode: 0o600,
    });
    if (!res.ok || !res.data) return fallback;
    const parsed = res.data;
    const rawProfiles = Array.isArray(parsed?.openaiProfiles) ? parsed.openaiProfiles : [];
    const profiles = rawProfiles.map((p) => sanitizeOpenAiProfile(p)).filter(Boolean);
    const finalProfiles = profiles.length > 0 ? profiles : fallback.openaiProfiles;
    const activeId = String(parsed?.activeOpenAiProfileId || finalProfiles[0].id);
    const hasActive = finalProfiles.some((p) => p.id === activeId);
    return {
      version: 1,
      activeOpenAiProfileId: hasActive ? activeId : finalProfiles[0].id,
      openaiProfiles: finalProfiles,
      browserOsMcpUrl: String(parsed?.browserOsMcpUrl || DEFAULT_BROWSEROS_MCP_URL).trim() || DEFAULT_BROWSEROS_MCP_URL,
      updatedAt: Number(parsed?.updatedAt) || Date.now(),
    };
  }

  save(patch = {}) {
    const current = this.loadRaw();
    const existingMap = new Map(current.openaiProfiles.map((p) => [p.id, p]));
    let nextProfiles = current.openaiProfiles;
    if (Array.isArray(patch.openaiProfiles)) {
      const cleaned = patch.openaiProfiles.map((p) => sanitizeOpenAiProfile(p, existingMap)).filter(Boolean);
      if (cleaned.length > 0) nextProfiles = cleaned;
    }
    const candidateActive = String(patch.activeOpenAiProfileId || current.activeOpenAiProfileId || nextProfiles[0].id);
    const activeOpenAiProfileId = nextProfiles.some((p) => p.id === candidateActive)
      ? candidateActive
      : nextProfiles[0].id;
    const browserOsMcpUrl =
      typeof patch.browserOsMcpUrl === "string" && patch.browserOsMcpUrl.trim()
        ? patch.browserOsMcpUrl.trim()
        : current.browserOsMcpUrl;

    const next = {
      version: 1,
      activeOpenAiProfileId,
      openaiProfiles: nextProfiles,
      browserOsMcpUrl,
      updatedAt: Date.now(),
    };
    writeJsonWithBackup(this.filePath, next, { mode: 0o600 });
    return this.getPublicConfig();
  }

  getActiveOpenAiProfile(profileId = "") {
    const cfg = this.loadRaw();
    const wanted = String(profileId || cfg.activeOpenAiProfileId || "").trim();
    return cfg.openaiProfiles.find((p) => p.id === wanted) || cfg.openaiProfiles[0] || null;
  }

  getPublicConfig() {
    const cfg = this.loadRaw();
    return {
      activeOpenAiProfileId: cfg.activeOpenAiProfileId,
      browserOsMcpUrl: cfg.browserOsMcpUrl,
      openaiProfiles: cfg.openaiProfiles.map((p) => ({
        id: p.id,
        name: p.name,
        baseUrl: p.baseUrl,
        model: p.model,
        supportsEdit: Boolean(p.supportsEdit),
        hasApiKey: Boolean(p.apiKey),
        apiKeyMasked: maskSecret(p.apiKey),
      })),
      updatedAt: cfg.updatedAt,
    };
  }
}

export function getOpenAiImageSize(aspect = "1:1") {
  const key = String(aspect || "1:1").trim();
  return OPENAI_ASPECT_SIZES[key] || "1024x1024";
}

export function probeOpenAiCompat(configStore) {
  const pub = configStore ? configStore.getPublicConfig() : { openaiProfiles: [], activeOpenAiProfileId: "" };
  const active =
    pub.openaiProfiles.find((p) => p.id === pub.activeOpenAiProfileId) || pub.openaiProfiles[0] || null;
  const readyProfiles = pub.openaiProfiles.filter((p) => p.hasApiKey && p.baseUrl && p.model);
  return {
    ok: readyProfiles.length > 0,
    activeProfileId: active?.id || "",
    activeProfileName: active?.name || "",
    readyCount: readyProfiles.length,
    profiles: pub.openaiProfiles,
    error: readyProfiles.length > 0 ? undefined : "尚未配置 API Key，请在画布右上角「通道配置」中填入密钥",
  };
}

function guessMimeByExt(filePath) {
  const ext = extname(String(filePath || "")).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

export async function runOpenAiCompatImageGeneration({
  prompt = "",
  aspect = "1:1",
  count = 1,
  refPaths = [],
  profile = null,
  outputDir,
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = 120_000,
  onProgress,
} = {}) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("OpenAI 兼容通道生图提示词不能为空");
  if (!outputDir) throw new Error("OpenAI 兼容通道缺少 outputDir 参数");
  if (!profile || !profile.baseUrl || !profile.model) {
    throw new Error("未选择有效的 OpenAI 兼容通道预设，请先在「通道配置」中设置接口地址和模型");
  }
  if (!profile.apiKey) {
    throw new Error(`通道「${profile.name || profile.id}」尚未填写 API Key，请在画布右上角「通道配置」中补充密钥`);
  }
  if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();

  const baseUrl = sanitizeHttpUrl(profile.baseUrl);
  if (!baseUrl) {
    throw new Error("OpenAI 兼容通道 baseUrl 必须为合法的 http/https 地址");
  }
  const model = String(profile.model).trim();
  const n = Math.max(1, Math.min(4, Number.parseInt(String(count ?? 1), 10) || 1));
  const size = getOpenAiImageSize(aspect);
  const validRefs = Array.isArray(refPaths) ? refPaths.filter((p) => p && existsSync(p)) : [];
  const useEditEndpoint = validRefs.length > 0 && profile.supportsEdit !== false;

  onProgress?.(
    `正在调用 ${profile.name || model}（${useEditEndpoint ? "参考图改图" : "文生图"}，${size}，${n} 张）…`,
  );

  const reqLink = linkAbortSignal(signal, timeoutMs, `${profile.name || model} 请求超时（${timeoutMs}ms）`);
  let resp;
  let rawText = "";
  try {
    if (useEditEndpoint) {
      const form = new FormData();
      form.append("model", model);
      form.append("prompt", cleanPrompt);
      form.append("n", String(n));
      form.append("size", size);
      const fieldName = validRefs.length > 1 ? "image[]" : "image";
      for (const refPath of validRefs.slice(0, 6)) {
        const bytes = readFileSync(refPath);
        const mime = guessMimeByExt(refPath);
        const blob = new Blob([bytes], { type: mime });
        form.append(fieldName, blob, basename(refPath) || "reference.png");
      }
      resp = await fetchImpl(`${baseUrl}/images/edits`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${profile.apiKey}`,
        },
        body: form,
        signal: reqLink.signal,
      });
    } else {
      resp = await fetchImpl(`${baseUrl}/images/generations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${profile.apiKey}`,
        },
        body: JSON.stringify({
          model,
          prompt: cleanPrompt,
          n,
          size,
        }),
        signal: reqLink.signal,
      });
    }
    rawText = await resp.text();
  } finally {
    reqLink.cleanup();
  }

  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = null;
  }

  if (!resp.ok) {
    const errMsg =
      parsed?.error?.message ||
      parsed?.message ||
      rawText.slice(0, 260) ||
      `HTTP ${resp.status}`;
    throw new Error(`${profile.name || model} 接口返回错误（${resp.status}）：${errMsg}`);
  }

  const dataList = Array.isArray(parsed?.data) ? parsed.data : [];
  if (dataList.length === 0) {
    throw new Error(`${profile.name || model} 未返回有效图片数据`);
  }

  mkdirSync(outputDir, { recursive: true });
  const savedImages = [];
  const writtenPaths = [];
  try {
    for (let idx = 0; idx < dataList.length; idx++) {
      if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
      const item = dataList[idx];
      let buffer = null;
      let mimeType = "image/png";
      if (item?.b64_json) {
        buffer = Buffer.from(String(item.b64_json), "base64");
      } else if (item?.url) {
        const safeDownloadUrl = sanitizeHttpUrl(item.url);
        if (!safeDownloadUrl) {
          throw new Error(`返回的图片下载地址协议非法（第 ${idx + 1} 张）`);
        }
        onProgress?.(`正在下载第 ${idx + 1}/${dataList.length} 张成图…`);
        const dlLink = linkAbortSignal(signal, Math.min(timeoutMs, 60_000), `下载返回图片超时（第 ${idx + 1} 张）`);
        try {
          const imgResp = await fetchImpl(safeDownloadUrl, { signal: dlLink.signal });
          if (!imgResp.ok) {
            throw new Error(`下载返回图片失败（HTTP ${imgResp.status}）`);
          }
          mimeType = String(imgResp.headers?.get?.("content-type") || "image/png").split(";")[0].trim().toLowerCase();
          buffer = Buffer.from(await imgResp.arrayBuffer());
        } finally {
          dlLink.cleanup();
        }
      }
      if (!buffer || !buffer.length) continue;
      const ext = MIME_TO_EXT[mimeType] || ".png";
      const fileName = `openai-${Date.now()}-${idx + 1}-${randomUUID().slice(0, 6)}${ext}`;
      const localPath = join(outputDir, fileName);
      writeFileSync(localPath, buffer);
      writtenPaths.push(localPath);
      savedImages.push({
        local_path: localPath,
        mime_type: mimeType,
        revised_prompt: typeof item?.revised_prompt === "string" ? item.revised_prompt : undefined,
      });
    }
  } catch (err) {
    // 失败或取消时清理本次部分落盘的孤儿图片
    for (const p of writtenPaths) {
      try {
        if (existsSync(p)) unlinkSync(p);
      } catch {}
    }
    throw err;
  }

  if (savedImages.length === 0) {
    throw new Error(`${profile.name || model} 返回的图片内容均为空`);
  }

  return {
    ok: true,
    provider: "openai-compat",
    model,
    profileId: profile.id,
    profileName: profile.name,
    images: savedImages,
  };
}

// ============================================================================
// 6. ChatGPT 网页端生图通道（经 BrowserOS neo MCP 后台标签页）
// ============================================================================

export async function probeChatGptWeb({
  serverUrl = DEFAULT_BROWSEROS_MCP_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 3_000,
} = {}) {
  return await probeGeminiWeb({ serverUrl, fetchImpl, timeoutMs });
}

export function formatChatGptWebPrompt(prompt, aspect = "1:1", hasRefs = false) {
  const clean = String(prompt || "").replace(/\r?\n+/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const aspectHint = aspect && aspect !== "1:1" ? ` (aspect ratio ${aspect})` : "";
  if (hasRefs) {
    return `${clean}${aspectHint}`;
  }
  return `${clean}${aspectHint}`;
}

function buildChatGptStage1Code({ promptText, refPaths = [], refPayloads = [] }) {
  const cfgJson = JSON.stringify({
    promptText,
    refPaths: Array.isArray(refPaths) ? refPaths.filter(Boolean).slice(0, 4) : [],
    refPayloads: Array.isArray(refPayloads) ? refPayloads.slice(0, 4) : [],
    beginMark: RESULT_BEGIN,
    endMark: RESULT_END,
  });

  const fn = (cfg) => {
    const pack = (obj) => `${cfg.beginMark}${JSON.stringify(obj)}${cfg.endMark}`;
    return (async () => {
      __NEO_RUNTIME_HELPERS__
      let opened = null;
      try {
        opened = await openManagedPage("https://chatgpt.com/images/", "banana-chatgpt-web");
      } catch (err) {
        return pack({ ok: false, reason: `打开 ChatGPT Images 页面失败：${err?.message || String(err)}` });
      }
      const { page, pageId, taskId, task } = opened;

      await waitForSel(page, "#prompt-textarea, [contenteditable='true'], textarea", 18_000);

      const gate = await evalPage(page, () => {
        const href = String(location.href || "");
        const text = String(document.body?.innerText || "").slice(0, 1200);
        if (/auth\.openai\.com|\/auth\/login/i.test(href) || /Log in|Sign up|登录|注册/i.test(text.slice(0, 300))) {
          const hasEditor = Boolean(document.querySelector("#prompt-textarea, [contenteditable='true']"));
          if (!hasEditor) return { blocked: true, reason: "ChatGPT 网页端尚未登录，请先在 BrowserOS neo 中登录 chatgpt.com。" };
        }
        if (/Just a moment|Checking your browser|Verify you are human/i.test(text)) {
          return { blocked: true, reason: "ChatGPT 网页端触发人机验证，请先在 BrowserOS neo 中手动通过一次验证。" };
        }
        const imgs = Array.from(document.querySelectorAll("img"))
          .filter((img) => (img.naturalWidth || 0) >= 360 && (img.naturalHeight || 0) >= 360)
          .map((img) => img.currentSrc || img.src || "");
        return { blocked: false, baselineSrcs: imgs };
      });

      if (gate?.blocked) {
        await closeManaged(page, task);
        return pack({ ok: false, reason: gate.reason });
      }

      if (cfg.refPaths.length > 0 || cfg.refPayloads.length > 0) {
        try {
          if (isNeoPlaywright) {
            const loc = page.locator("input[type='file']").first();
            if ((await loc.count()) > 0) {
              const items =
                cfg.refPayloads.length > 0
                  ? cfg.refPayloads.map((it) => ({
                      name: it.name,
                      mimeType: it.mimeType,
                      buffer: Buffer.from(it.b64, "base64"),
                    }))
                  : cfg.refPaths;
              await loc.setInputFiles(items);
              await waitMs(page, 1800);
            }
          } else {
            const uploadCheck = await evalPage(page, () => Boolean(document.querySelector("input[type='file']")));
            if (uploadCheck) {
              await page.upload("input[type='file']", cfg.refPaths);
              await waitMs(page, 1800);
            }
          }
        } catch {
          // 忽略上传控件暂不可用时的非致命错误
        }
      }

      const snapText = await readSnapText(page);
      const editorMatch =
        snapText.match(/textbox[^\n]*?(?:与\s*ChatGPT\s*聊天|ChatGPT|Prompt|描述|图片)[^\n]*?\[ref=([a-z0-9]+)\]/i) ||
        snapText.match(/textbox[^\n]*?\[ref=([a-z0-9]+)\]/i);

      if (editorMatch) {
        try {
          await clickRef(page, editorMatch[1]);
          await pressKey(page, isNeoPlaywright ? "ControlOrMeta+a" : "Meta+a");
          await pressKey(page, "Backspace");
          await insertText(page, cfg.promptText);
        } catch {
          await evalPage(page, (txt) => {
            const el = document.querySelector("#prompt-textarea") || document.querySelector("[contenteditable='true']");
            if (!el) return false;
            el.focus();
            document.execCommand("selectAll", false, null);
            document.execCommand("insertText", false, txt);
            el.dispatchEvent(new Event("input", { bubbles: true }));
            return true;
          }, cfg.promptText);
        }
      } else {
        const filled = await evalPage(page, (txt) => {
          const el = document.querySelector("#prompt-textarea") || document.querySelector("[contenteditable='true']");
          if (!el) return false;
          el.focus();
          document.execCommand("selectAll", false, null);
          document.execCommand("insertText", false, txt);
          el.dispatchEvent(new Event("input", { bubbles: true }));
          return true;
        }, cfg.promptText);
        if (!filled) {
          await closeManaged(page, task);
          return pack({ ok: false, reason: "未找到 ChatGPT Images 输入框，请确认页面已登录。" });
        }
      }

      await waitMs(page, 500);
      const sentText = await readSnapText(page);
      const sendMatch =
        sentText.match(/button\s+"(?:发送提示|发送|Send prompt|Send|Create image|生成)"[^\n]*?\[ref=([a-z0-9]+)\]/i) ||
        sentText.match(/button[^\n]*?(?:发送|Send)[^\n]*?\[ref=([a-z0-9]+)\]/i);

      if (sendMatch) {
        await clickRef(page, sendMatch[1]);
      } else {
        await pressKey(page, "Enter");
      }

      return pack({
        ok: true,
        pageId,
        taskId,
        baselineSrcs: Array.isArray(gate?.baselineSrcs) ? gate.baselineSrcs : [],
      });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

function buildChatGptStage2PollCode({ pageId, taskId = "", baselineSrcs = [], maxPollMs = 28_000 }) {
  const cfgJson = JSON.stringify({
    pageId,
    taskId,
    baselineSrcs,
    maxPollMs,
    beginMark: RESULT_BEGIN,
    endMark: RESULT_END,
  });

  const fn = (cfg) => {
    const pack = (obj) => `${cfg.beginMark}${JSON.stringify(obj)}${cfg.endMark}`;
    return (async () => {
      __NEO_RUNTIME_HELPERS__
      const { page: target } = await resolveManagedPage(cfg.pageId, cfg.taskId);
      if (!target) return pack({ ok: false, blocked: true, reason: "ChatGPT 后台标签页已关闭" });

      const deadline = Date.now() + cfg.maxPollMs;
      while (Date.now() < deadline) {
        const probe = await evalPage(target, (baseSrcs) => {
          const baseSet = new Set(Array.isArray(baseSrcs) ? baseSrcs : []);
          const bodyText = String(document.body?.innerText || "");
          if (/Just a moment|Verify you are human/i.test(bodyText.slice(0, 600))) {
            return { blocked: true, reason: "ChatGPT 触发人机验证，请手动处理。" };
          }
          const isCreating = /正在创建图片|Creating image|Getting started/i.test(bodyText.slice(-800));
          const createdMark = /已生成图片|Image created/i.test(bodyText.slice(-1200));
          const candidates = Array.from(document.querySelectorAll("img")).filter((img) => {
            const src = img.currentSrc || img.src || "";
            if (!src || baseSet.has(src)) return false;
            if (/avatar|profile|icon|logo/i.test(src)) return false;
            return (img.naturalWidth || 0) >= 380 && (img.naturalHeight || 0) >= 380 && img.complete;
          });
          if (candidates.length > 0 && (createdMark || !isCreating)) {
            const last = candidates[candidates.length - 1];
            return {
              ready: true,
              src: last.currentSrc || last.src || "",
              width: last.naturalWidth || 0,
              height: last.naturalHeight || 0,
            };
          }
          return { ready: false };
        }, cfg.baselineSrcs);

        if (probe?.blocked) return pack({ ok: false, blocked: true, reason: probe.reason });
        if (probe?.ready) return pack({ ok: true, ready: true, ...probe });
        await waitMs(target, 3000);
      }
      return pack({ ok: true, ready: false });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

function buildChatGptStage3ExtractCode({ pageId, taskId = "", targetSrc = "" }) {
  const cfgJson = JSON.stringify({
    pageId,
    taskId,
    targetSrc,
    beginMark: RESULT_BEGIN,
    endMark: RESULT_END,
  });

  const fn = (cfg) => {
    const pack = (obj) => `${cfg.beginMark}${JSON.stringify(obj)}${cfg.endMark}`;
    return (async () => {
      __NEO_RUNTIME_HELPERS__
      const { page: target } = await resolveManagedPage(cfg.pageId, cfg.taskId);
      if (!target) return pack({ ok: false, reason: "ChatGPT 后台标签页已关闭" });

      const extracted = await evalPage(target, async (wantedSrc) => {
        const imgs = Array.from(document.querySelectorAll("img")).filter(
          (img) => (img.naturalWidth || 0) >= 380 && (img.naturalHeight || 0) >= 380 && img.complete,
        );
        const img = imgs.find((i) => (i.currentSrc || i.src) === wantedSrc) || imgs[imgs.length - 1];
        if (!img) return { ok: false, reason: "页面上未找到生成的成品大图" };
        const src = img.currentSrc || img.src || "";
        try {
          const resp = await fetch(src, { credentials: "include" });
          if (resp.ok) {
            const blob = await resp.blob();
            const dataUrl = await new Promise((resolveUrl, rejectUrl) => {
              const reader = new FileReader();
              reader.onloadend = () => resolveUrl(String(reader.result || ""));
              reader.onerror = () => rejectUrl(new Error("读取图片流失败"));
              reader.readAsDataURL(blob);
            });
            const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (m) {
              return {
                ok: true,
                mimeType: m[1],
                dataBase64: m[2],
                width: img.naturalWidth || 0,
                height: img.naturalHeight || 0,
              };
            }
          }
        } catch {
          // 回退到 Canvas 导出
        }
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL("image/png");
          const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (m) {
            return {
              ok: true,
              mimeType: m[1],
              dataBase64: m[2],
              width: img.naturalWidth || 0,
              height: img.naturalHeight || 0,
            };
          }
        } catch (err) {
          return { ok: false, reason: `提取图像失败：${err?.message || String(err)}` };
        }
        return { ok: false, reason: "无法读取生成的图片字节" };
      }, cfg.targetSrc);

      return packLarge(extracted || { ok: false, reason: "提取返回空值" });
    })();
  };

  return `(${fn.toString().replace("__NEO_RUNTIME_HELPERS__", buildNeoRuntimeHelpersSnippet())})(${cfgJson})`;
}

export async function runChatGptWebImageGeneration({
  prompt = "",
  aspect = "1:1",
  refPaths = [],
  outputDir,
  serverUrl = DEFAULT_BROWSEROS_MCP_URL,
  fetchImpl = globalThis.fetch,
  mcpClient = null,
  signal,
  onProgress,
} = {}) {
  const cleanPrompt = formatChatGptWebPrompt(prompt, aspect, Array.isArray(refPaths) && refPaths.length > 0);
  if (!cleanPrompt) throw new Error("ChatGPT 网页端生图提示词不能为空");
  if (!outputDir) throw new Error("ChatGPT 网页端生图缺少 outputDir 参数");

  const client = mcpClient || new BrowserOsMcpClient({ serverUrl, fetchImpl });
  let pageId = "";
  let taskId = "";

  try {
    if (!mcpClient && !client.sessionId && typeof client.initialize === "function") {
      await client.initialize({ signal });
    }
    const refPayloads = client.isNeoPlaywrightMode ? buildBrowserOsRefPayloads(refPaths, 4) : [];
    onProgress?.("正在连接 BrowserOS neo 打开 ChatGPT Images 后台标签页…");
    const stage1 = await client.runScript(
      buildChatGptStage1Code({ promptText: cleanPrompt, refPaths, refPayloads }),
      {
        timeout: 45_000,
        signal,
      },
    );
    if (!stage1?.ok || stage1?.pageId === undefined || stage1?.pageId === null || stage1?.pageId === "") {
      throw new Error(stage1?.reason || "ChatGPT 网页端提交生图请求失败");
    }
    pageId = String(stage1.pageId);
    taskId = String(stage1.taskId || "");
    onProgress?.("已在 ChatGPT 网页端发送提示词，正在等待生成图像…");

    let readyInfo = null;
    for (let round = 1; round <= 5; round++) {
      if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : createAbortError();
      onProgress?.(`ChatGPT 网页端生成中（第 ${round}/5 轮检查）…`);
      const poll = await client.runScript(
        buildChatGptStage2PollCode({
          pageId,
          taskId,
          baselineSrcs: stage1.baselineSrcs || [],
          maxPollMs: 28_000,
        }),
        { timeout: 35_000, signal },
      );
      if (poll?.blocked || poll?.ok === false) {
        throw new Error(poll?.reason || "ChatGPT 网页端生图被中断");
      }
      if (poll?.ready) {
        readyInfo = poll;
        break;
      }
    }

    if (!readyInfo) {
      throw new Error("ChatGPT 网页端生图等待超时（约 2.5 分钟未返回成品大图），请稍后重试。");
    }

    onProgress?.("ChatGPT 网页端已出图，正在抓回原图并落盘…");
    const extracted = await client.runScript(
      buildChatGptStage3ExtractCode({ pageId, taskId, targetSrc: readyInfo.src || "" }),
      {
        timeout: 40_000,
        maxChars: 8_000_000,
        signal,
      },
    );
    if (!extracted?.ok || !extracted?.dataBase64) {
      throw new Error(extracted?.reason || "未能从 ChatGPT 网页端提取生成图像");
    }

    const MAX_MCP_IMAGE_BYTES = 32 * 1024 * 1024;
    const rawB64 = String(extracted.dataBase64);
    if (rawB64.length > Math.ceil(MAX_MCP_IMAGE_BYTES * 1.4)) {
      throw new Error("ChatGPT 网页端返回的图片体积超过安全上限（32MB）");
    }
    const buffer = Buffer.from(rawB64, "base64");
    if (!buffer.length) {
      throw new Error("ChatGPT 网页端返回的图片内容为空");
    }
    mkdirSync(outputDir, { recursive: true });
    const mimeType = String(extracted.mimeType || "image/png").toLowerCase();
    const ext = MIME_TO_EXT[mimeType] || ".png";
    const fileName = `chatgpt-web-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    const localPath = join(outputDir, fileName);
    writeFileSync(localPath, buffer);

    return {
      ok: true,
      provider: "chatgpt-web",
      model: "chatgpt-images-web",
      images: [
        {
          local_path: localPath,
          width: Number(extracted.width) || 0,
          height: Number(extracted.height) || 0,
          mime_type: mimeType,
        },
      ],
    };
  } finally {
    if (pageId || taskId) {
      try {
        await client.runScript(buildGeminiClosePageCode({ pageId, taskId }), { timeout: 10_000 });
      } catch {
        // 忽略关闭标签页时的次要错误
      }
    }
  }
}

// ============================================================================
// 7. 智能接力路由器（executeWithProviderRouter）
// ============================================================================

export async function executeWithProviderRouter({
  provider = "auto",
  hasRefs = false,
  usageTracker,
  execGflow,
  execGeminiWeb,
  execChatGptWeb,
  execOpenAiCompat,
  execLocalAi,
  allowOpenAiFallback = false,
  allowLocalAiFallback = false,
  signal,
  onProgress,
} = {}) {
  const throwIfAborted = (err = null) => {
    if (signal?.aborted) {
      throw signal.reason instanceof Error ? signal.reason : createAbortError();
    }
    if (err && isAbortError(err)) {
      throw err;
    }
  };
  throwIfAborted();

  const requested = normalizeProvider(provider);

  const recordSuccess = (usedProvider, result) => {
    throwIfAborted();
    const imgCount = Array.isArray(result?.images) ? result.images.length : 1;
    if (usageTracker && imgCount > 0) {
      usageTracker.recordUsage(usedProvider, imgCount);
    }
    return result;
  };

  if (requested === "gflow") {
    const res = await execGflow();
    return recordSuccess("gflow", {
      ...res,
      provider: "gflow",
      fallbackFrom: "",
      fallbackReason: "",
    });
  }

  if (requested === "gemini-web") {
    const res = await execGeminiWeb();
    return recordSuccess("gemini-web", {
      ...res,
      provider: "gemini-web",
      fallbackFrom: "",
      fallbackReason: "",
    });
  }

  if (requested === "chatgpt-web") {
    const res = await execChatGptWeb();
    return recordSuccess("chatgpt-web", {
      ...res,
      provider: "chatgpt-web",
      fallbackFrom: "",
      fallbackReason: "",
    });
  }

  if (requested === "openai-compat") {
    const res = await execOpenAiCompat();
    return recordSuccess("openai-compat", {
      ...res,
      provider: "openai-compat",
      fallbackFrom: "",
      fallbackReason: "",
    });
  }

  if (requested === "localai") {
    const res = await execLocalAi();
    return recordSuccess("localai", {
      ...res,
      provider: "localai",
      fallbackFrom: "",
      fallbackReason: "",
    });
  }

  // 智能接力（auto）策略
  const dailyReached = Boolean(usageTracker?.isGflowDailyLimitReached?.());
  const dailyLimit = usageTracker?.gflowDailyLimit ?? DEFAULT_GFLOW_DAILY_LIMIT;
  let fallbackReason = "";

  if (hasRefs) {
    fallbackReason = "本次包含参考图上传，为避免无头 GFlow 触发反人机风控，已自动切至 BrowserOS neo（Gemini 网页端）";
    onProgress?.(`⚡ ${fallbackReason}`);
  } else if (!dailyReached) {
    try {
      const res = await execGflow();
      return recordSuccess("gflow", {
        ...res,
        provider: "gflow",
        fallbackFrom: "",
        fallbackReason: "",
      });
    } catch (err) {
      throwIfAborted(err);
      const errMsg = err instanceof Error ? err.message : String(err);
      const isAntiBot = isAntiBotOrRiskError(errMsg);
      const isQuotaOrMissing = isQuotaExhaustedError(errMsg) || /ENOENT|not found|未安装/i.test(errMsg);
      if (!isAntiBot && !isQuotaOrMissing) {
        throw err;
      }
      fallbackReason = isAntiBot
        ? `GFlow 触发反人机/风控验证（${errMsg.slice(0, 80)}），已自动无缝切至 BrowserOS neo（Gemini 网页端）`
        : `GFlow 不可用或配额耗尽（${errMsg.slice(0, 80)}），已自动接力至 Gemini 网页端`;
      onProgress?.(`⚡ ${fallbackReason}`);
    }
  } else {
    fallbackReason = `GFlow 今日已达上限（${dailyLimit}/${dailyLimit}），已自动接力至 Gemini 网页端`;
    onProgress?.(`⚡ ${fallbackReason}`);
  }

  throwIfAborted();

  // 自动接力到 Gemini 网页端
  try {
    const webRes = await execGeminiWeb();
    return recordSuccess("gemini-web", {
      ...webRes,
      provider: "gemini-web",
      fallbackFrom: "gflow",
      fallbackReason,
    });
  } catch (webErr) {
    throwIfAborted(webErr);
    const webMsg = webErr instanceof Error ? webErr.message : String(webErr);
    if (allowOpenAiFallback && typeof execOpenAiCompat === "function") {
      const apiReason = `${fallbackReason}；Gemini 网页端暂不可用，已自动兜底至 OpenAI 兼容接口`;
      onProgress?.(`⚡ ${apiReason}`);
      const apiRes = await execOpenAiCompat();
      return recordSuccess("openai-compat", {
        ...apiRes,
        provider: "openai-compat",
        fallbackFrom: "gflow",
        fallbackReason: apiReason,
      });
    }
    if (allowLocalAiFallback && typeof execLocalAi === "function") {
      const localReason = `${fallbackReason}；Gemini 网页端暂不可用，已自动兜底至本地 LocalAI`;
      onProgress?.(`⚡ ${localReason}`);
      const localRes = await execLocalAi();
      return recordSuccess("localai", {
        ...localRes,
        provider: "localai",
        fallbackFrom: "gflow",
        fallbackReason: localReason,
      });
    }
    throw new Error(
      `智能接力失败：${fallbackReason}，但 Gemini 网页端执行失败（${webMsg}）。请确认 BrowserOS neo 已打开，或在右上角「通道配置」填入 OpenAI 兼容 API Key 后切换通道。`,
    );
  }
}
