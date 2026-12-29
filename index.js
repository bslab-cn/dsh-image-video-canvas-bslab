import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  createReadStream,
  existsSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_BROWSEROS_MCP_URL,
  DEFAULT_GFLOW_DAILY_LIMIT,
  DEFAULT_LOCALAI_BROKER_PATH,
  ProviderConfigStore,
  UsageTracker,
  cleanupStaleFiles,
  executeWithProviderRouter,
  isAbortError,
  isQuotaExhaustedError,
  normalizeLocalAiPreset,
  normalizeProvider,
  probeChatGptWeb,
  probeGeminiWeb,
  resolveAvailableBrowserOsMcpUrl,
  probeLocalAi,
  probeOpenAiCompat,
  readJsonWithBackup,
  runChatGptWebImageGeneration,
  runGeminiWebImageGeneration,
  runLocalAiImageGeneration,
  runOpenAiCompatImageGeneration,
  writeJsonWithBackup,
} from "./providers.js";
import { registerBananaCanvasDshGoNative } from "./dsh-go-native.js";

export const name = "dsh-banana-canvas";
export const inject = ["commands"];

export const DEFAULT_GFLOW_BIN = process.env.DSH_BANANA_GFLOW_BIN || join(homedir(), ".local", "bin", "gflow");
export const DEFAULT_CUTOUT_BIN =
  process.env.DSH_BANANA_CUTOUT_BIN || join(homedir(), "LocalAI", "tools", "matting", "cutout_cli.py");
export const DEFAULT_PROJECT_ID = String(process.env.DSH_BANANA_PROJECT_ID || "").trim();
export const DEFAULT_BASE_DIR = join(homedir(), ".dsh", "banana-canvas");
export const DEFAULT_GFLOW_DOWNLOAD_DIR = join(homedir(), "Downloads", "gflow-cli");

export const SUPPORTED_MODELS = [
  {
    id: "nano3",
    label: "Banana 3 (原生 2K)",
    shortLabel: "Banana 3",
    maxRefs: 14,
    supportsThinking: true,
    default: true,
  },
  {
    id: "nano2.1",
    label: "Banana 2.1",
    shortLabel: "Banana 2.1",
    maxRefs: 10,
    supportsThinking: false,
  },
  {
    id: "nano-pro",
    label: "Banana Pro",
    shortLabel: "Banana Pro",
    maxRefs: 10,
    supportsThinking: false,
  },
  {
    id: "nano2-lite",
    label: "Banana 2 Lite",
    shortLabel: "Banana 2 Lite",
    maxRefs: 3,
    supportsThinking: false,
  },
];

export const SUPPORTED_ASPECTS = ["1:1", "16:9", "9:16", "4:3", "3:4"];
export const SUPPORTED_THINKING_LEVELS = ["", "low", "medium", "high"];
export const SUPPORTED_VIDEO_MODELS = [
  { id: "omni-1.2-flash", label: "Omni 1.2 Flash", minDuration: 3, maxDuration: 15, maxEndFrameDuration: 10, defaultDuration: 5, default: true },
  { id: "veo-lite", label: "Veo 3.1 Lite", allowedDurations: [4, 6, 8], defaultDuration: 6 },
  { id: "omni-flash", label: "Omni Flash", allowedDurations: [4, 6, 8, 10], defaultDuration: 6 },
];
export const SUPPORTED_VIDEO_ASPECTS = ["16:9", "9:16"];

const IMAGE_MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

const VIDEO_MIME_BY_EXT = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mkv": "video/x-matroska",
  ".avi": "video/x-msvideo",
};

const MEDIA_MIME_BY_EXT = {
  ...IMAGE_MIME_BY_EXT,
  ...VIDEO_MIME_BY_EXT,
};

const EXT_BY_MIME = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/bmp": ".bmp",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
};

const CIRCLED_NUMBERS = [
  "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩",
  "⑪", "⑫", "⑬", "⑭", "⑮", "⑯", "⑰", "⑱", "⑲", "⑳",
];

const MAX_JSON_BODY_BYTES = 48 * 1024 * 1024; // 48 MiB（允许高清标注引导图与上传图）
const MAX_MEDIA_IMAGE_BYTES = 48 * 1024 * 1024; // 单张图片最大读取/导入体积 48 MiB
const SVG_MAX_IMAGE_BYTES = 24 * 1024 * 1024; // 封装透明分层 SVG 的最大位图体积 24 MiB
const SVG_MAX_DIMENSION = 8192; // 分层 SVG 宽高安全上限
const MAX_SUBPROCESS_OUTPUT_BYTES = 2 * 1024 * 1024; // 子进程日志输出最大保留 2 MiB 防 OOM
const DEFAULT_IMAGE_JOB_TIMEOUT_MS = 240_000;
const DEFAULT_VIDEO_JOB_TIMEOUT_MS = 420_000;
const DEFAULT_CUTOUT_TIMEOUT_MS = 90_000;
const MAX_FINISHED_JOBS = 200;
const FINISHED_JOB_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_LOG_LINES = 60;

export function formatCircledNumber(index) {
  if (index >= 1 && index <= CIRCLED_NUMBERS.length) return CIRCLED_NUMBERS[index - 1];
  return `(${index})`;
}

export function sanitizeSessionId(raw) {
  const s = String(raw || "default").trim();
  if (!s) return "default";
  const cleaned = s.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 96);
  return cleaned || "default";
}

export function normalizeModelAlias(raw) {
  const s = String(raw || "nano3").trim().toLowerCase();
  const map = {
    nano3: "nano3",
    "nano-3": "nano3",
    "nano-banana-3": "nano3",
    banana3: "nano3",
    "nano2.1": "nano2.1",
    nano21: "nano2.1",
    "nano-2.1": "nano2.1",
    nano2: "nano2.1",
    "nano-pro": "nano-pro",
    nanopro: "nano-pro",
    "nano2-lite": "nano2-lite",
    "nano-2-lite": "nano2-lite",
  };
  return map[s] || "nano3";
}

export function getModelSpec(modelId) {
  const normalized = normalizeModelAlias(modelId);
  return SUPPORTED_MODELS.find((m) => m.id === normalized) || SUPPORTED_MODELS[0];
}

export function normalizeAspect(raw) {
  const s = String(raw || "1:1").trim();
  return SUPPORTED_ASPECTS.includes(s) ? s : "1:1";
}

export function normalizeThinkingLevel(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return ["low", "medium", "high"].includes(s) ? s : "";
}

export function normalizeCount(raw) {
  const n = Number.parseInt(String(raw ?? "1"), 10);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(4, n));
}

export function normalizeLocalPath(rawInput) {
  if (typeof rawInput !== "string") return "";
  let s = rawInput.trim();
  if (!s || s.includes("\0")) return "";
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith("`") && s.endsWith("`"))
  ) {
    s = s.slice(1, -1).trim();
  }
  if (/^file:\/\//i.test(s)) {
    try {
      s = fileURLToPath(s);
    } catch {
      s = decodeURIComponent(s.replace(/^file:\/\//i, ""));
    }
  }
  if (s === "~") {
    s = homedir();
  } else if (s.startsWith("~/")) {
    s = resolve(homedir(), s.slice(2));
  }
  if (!s || !isAbsolute(s)) return "";
  return resolve(s);
}

export function detectImageDimensions(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24) return { width: 0, height: 0 };
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  // GIF
  if (buffer.slice(0, 3).toString("ascii") === "GIF") {
    return {
      width: buffer.readUInt16LE(6),
      height: buffer.readUInt16LE(8),
    };
  }
  // WebP
  if (
    buffer.slice(0, 4).toString("ascii") === "RIFF" &&
    buffer.slice(8, 12).toString("ascii") === "WEBP"
  ) {
    const chunk = buffer.slice(12, 16).toString("ascii");
    if (chunk === "VP8X" && buffer.length >= 30) {
      const w = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const h = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      return { width: w, height: h };
    }
    if (chunk === "VP8 " && buffer.length >= 30) {
      return {
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }
    if (chunk === "VP8L" && buffer.length >= 25) {
      const b0 = buffer[21];
      const b1 = buffer[22];
      const b2 = buffer[23];
      const b3 = buffer[24];
      const bits = b0 | (b1 << 8) | (b2 << 16) | (b3 << 24);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
  }
  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      const segLen = buffer.readUInt16BE(offset + 2);
      if (segLen < 2) break;
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (offset + 9 <= buffer.length) {
          return {
            height: buffer.readUInt16BE(offset + 5),
            width: buffer.readUInt16BE(offset + 7),
          };
        }
      }
      offset += 2 + segLen;
    }
  }
  // SVG（UTF-8 文本解析 viewBox 或 width/height）
  const headText = buffer.slice(0, Math.min(buffer.length, 4096)).toString("utf8");
  if (/<svg[\s>]/i.test(headText)) {
    const vbMatch = headText.match(/viewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
    if (vbMatch) {
      const w = Math.round(Number(vbMatch[1]));
      const h = Math.round(Number(vbMatch[2]));
      if (w > 0 && h > 0) return { width: w, height: h };
    }
    const wMatch = headText.match(/\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
    const hMatch = headText.match(/\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
    if (wMatch && hMatch) {
      const w = Math.round(Number(wMatch[1]));
      const h = Math.round(Number(hMatch[1]));
      if (w > 0 && h > 0) return { width: w, height: h };
    }
  }
  return { width: 0, height: 0 };
}

function stripInvalidXmlChars(raw) {
  // 剥离 XML 1.0 非法控制字符（保留 \t \n \r），防止破坏 SVG 文档解析
  return String(raw || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
}

function escapeXmlText(raw) {
  return stripInvalidXmlChars(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const UNSAFE_SVG_PATTERN =
  /<(?:[a-z0-9_-]+:)?(?:script|foreignObject)\b|javascript\s*:|&#(?:x0*6a|0*106|x0*4a|0*74);|\bon[a-z]+\s*=/i;

function stripSvgLeadingProlog(text) {
  let pos = 0;
  const len = text.length;
  while (pos < len) {
    while (pos < len && /\s/.test(text[pos])) pos += 1;
    if (text.startsWith("<?xml", pos)) {
      const end = text.indexOf("?>", pos + 5);
      if (end < 0) return "";
      pos = end + 2;
      continue;
    }
    if (text.startsWith("<!--", pos)) {
      const end = text.indexOf("-->", pos + 4);
      if (end < 0) return "";
      pos = end + 3;
      continue;
    }
    if (/^<!DOCTYPE\b/i.test(text.slice(pos, pos + 10))) {
      let cursor = pos + 9;
      let bracketDepth = 0;
      let quote = "";
      let closed = false;
      while (cursor < len) {
        const ch = text[cursor];
        if (quote) {
          if (ch === quote) quote = "";
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === "[") {
          bracketDepth += 1;
        } else if (ch === "]" && bracketDepth > 0) {
          bracketDepth -= 1;
        } else if (ch === ">" && bracketDepth === 0) {
          pos = cursor + 1;
          closed = true;
          break;
        }
        cursor += 1;
      }
      if (!closed) return "";
      continue;
    }
    break;
  }
  return text.slice(pos);
}

export function isValidSvgDocument(svgText, { requireClosingTag = true } = {}) {
  const normalized = String(svgText || "").replace(/^\uFEFF/, "");
  if (!normalized.trim()) return false;
  const body = stripSvgLeadingProlog(normalized.slice(0, Math.min(normalized.length, 16384)));
  if (!/^<svg[\s>/]/i.test(body)) return false;
  if (requireClosingTag && !/<\/svg\s*>/i.test(normalized)) return false;
  if (UNSAFE_SVG_PATTERN.test(normalized)) return false;
  return true;
}

export function isValidVideoHeader(buffer, mime = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  const normalizedMime = String(mime || "").toLowerCase();
  const isEbml =
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3;
  const isFtyp = buffer.length >= 8 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
  const isAvi =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "AVI ";
  if (normalizedMime === "video/webm" || normalizedMime === "video/x-matroska") return isEbml;
  if (normalizedMime === "video/x-msvideo") return isAvi;
  if (normalizedMime === "video/mp4" || normalizedMime === "video/quicktime") return isFtyp;
  return isFtyp || isEbml || isAvi;
}

export function buildDisambiguatedFileName(fileName, usedNamesLower) {
  const raw = basename(String(fileName || "file")) || "file";
  if (!usedNamesLower.has(raw.toLowerCase())) return raw;
  const dot = raw.lastIndexOf(".");
  const hasExt = dot > 0 && dot < raw.length - 1;
  const stem = hasExt ? raw.slice(0, dot) : raw;
  const ext = hasExt ? raw.slice(dot) : "";
  let idx = 2;
  while (usedNamesLower.has(`${stem}-${idx}${ext}`.toLowerCase())) {
    idx += 1;
  }
  return `${stem}-${idx}${ext}`;
}

export function isValidRasterImageHeader(buffer, mime = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  const normalizedMime = String(mime || "").toLowerCase();
  const head4 = buffer.slice(0, 4);
  const isPng = head4[0] === 0x89 && head4[1] === 0x50 && head4[2] === 0x4e && head4[3] === 0x47;
  const isJpg = head4[0] === 0xff && head4[1] === 0xd8;
  const isGif = buffer.length >= 6 && (buffer.slice(0, 6).toString("ascii") === "GIF87a" || buffer.slice(0, 6).toString("ascii") === "GIF89a");
  const isWebp =
    buffer.length >= 12 &&
    buffer.slice(0, 4).toString("ascii") === "RIFF" &&
    buffer.slice(8, 12).toString("ascii") === "WEBP";
  const isBmp = head4[0] === 0x42 && head4[1] === 0x4d;
  const isAvif = buffer.length >= 12 && buffer.slice(4, 8).toString("ascii") === "ftyp";
  if (normalizedMime === "image/png") return isPng;
  if (normalizedMime === "image/jpeg" || normalizedMime === "image/jpg") return isJpg;
  if (normalizedMime === "image/gif") return isGif;
  if (normalizedMime === "image/webp") return isWebp;
  if (normalizedMime === "image/bmp") return isBmp;
  if (normalizedMime === "image/avif") return isAvif;
  return isPng || isJpg || isGif || isWebp || isBmp || isAvif;
}

/**
 * 自由积木：将任意透明/常规位图封装为自包含、透明底、可分层的 SVG 素材。
 * 含三个清晰语义分组：layer-backdrop（透明底板）、layer-subject（主体图）、layer-text（可编辑活字层）。
 */
export function buildLayeredTransparentSvg({
  imageBuffer,
  mime = "image/png",
  width = 1024,
  height = 1024,
  title = "透明分层素材",
  overlayText = "",
  transparent = false,
} = {}) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new Error("缺少有效的源图像数据，无法封装透明分层 SVG");
  }
  if (imageBuffer.length > SVG_MAX_IMAGE_BYTES) {
    throw new Error(`源图像体积过大（超过 ${Math.round(SVG_MAX_IMAGE_BYTES / (1024 * 1024))}MB），已拒绝封装分层 SVG`);
  }
  const safeMime = EXT_BY_MIME[mime] && mime !== "image/svg+xml" ? mime : "image/png";
  if (!isValidRasterImageHeader(imageBuffer, safeMime)) {
    throw new Error("源图像文件头损坏或并非有效的位图格式，无法封装透明分层 SVG");
  }

  const rawW = Number(width);
  const rawH = Number(height);
  const safeW = Number.isFinite(rawW) && rawW > 0 ? Math.min(SVG_MAX_DIMENSION, Math.max(1, Math.round(rawW))) : 1024;
  const safeH = Number.isFinite(rawH) && rawH > 0 ? Math.min(SVG_MAX_DIMENSION, Math.max(1, Math.round(rawH))) : 1024;

  const b64 = imageBuffer.toString("base64");
  const safeTitle = escapeXmlText(stripInvalidXmlChars(title || "透明分层素材").slice(0, 120) || "透明分层素材");

  const overlayLines = stripInvalidXmlChars(overlayText)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((line) => line.slice(0, 80));

  const longestLineChars = overlayLines.reduce((max, l) => Math.max(max, [...l].length), 0);
  const baseFontSize = Math.max(18, Math.round(Math.min(safeW, safeH) * 0.045));
  const widthFitFontSize = longestLineChars > 0 ? Math.max(12, Math.floor((safeW * 0.88) / longestLineChars)) : baseFontSize;
  const textFontSize = Math.min(baseFontSize, widthFitFontSize);
  const lineHeight = Math.round(textFontSize * 1.28);

  let textLayerInner = "\n    <!-- 可在此层直接添加可编辑矢量活字 -->\n  ";
  if (overlayLines.length > 0) {
    const startY = Math.max(textFontSize, Math.round(safeH - textFontSize * 0.9 - (overlayLines.length - 1) * lineHeight));
    const centerX = Math.round(safeW / 2);
    if (overlayLines.length === 1) {
      textLayerInner = `\n    <text x="${centerX}" y="${startY}" text-anchor="middle" font-family="PingFang SC, Helvetica Neue, Arial, sans-serif" font-size="${textFontSize}" font-weight="600" fill="#111827">${escapeXmlText(overlayLines[0])}</text>\n  `;
    } else {
      const tspans = overlayLines
        .map((line, idx) => `<tspan x="${centerX}" dy="${idx === 0 ? 0 : lineHeight}">${escapeXmlText(line)}</tspan>`)
        .join("");
      textLayerInner = `\n    <text x="${centerX}" y="${startY}" text-anchor="middle" font-family="PingFang SC, Helvetica Neue, Arial, sans-serif" font-size="${textFontSize}" font-weight="600" fill="#111827">${tspans}</text>\n  `;
    }
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${safeW} ${safeH}" width="${safeW}" height="${safeH}" data-generator="dsh-banana-canvas-layered-svg" data-transparent="${transparent ? "true" : "false"}">`,
    `  <title>${safeTitle}</title>`,
    `  <g id="layer-backdrop" data-layer-name="透明底板"/>`,
    `  <g id="layer-subject" data-layer-name="透明主体">`,
    `    <image x="0" y="0" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet" href="data:${safeMime};base64,${b64}"/>`,
    `  </g>`,
    `  <g id="layer-text" data-layer-name="可编辑活字层">${textLayerInner}</g>`,
    `</svg>`,
    "",
  ].join("\n");
}

export function readFileHeaderBytes(filePath, maxBytes = 64) {
  const limit = Math.max(0, Math.floor(Number(maxBytes) || 0));
  if (limit === 0) return Buffer.alloc(0);
  let fd = -1;
  try {
    fd = openSync(filePath, "r");
    const buf = Buffer.allocUnsafe(limit);
    const bytesRead = readSync(fd, buf, 0, limit, 0);
    if (bytesRead <= 0) return Buffer.alloc(0);
    return buf.subarray(0, bytesRead);
  } finally {
    if (fd >= 0) {
      try {
        closeSync(fd);
      } catch {}
    }
  }
}

export function readImageDimensionsFromFile(filePath) {
  try {
    // 只读前 64KB 文件头解析宽高，避免大文件整包 readFileSync 引发 OOM
    const header = readFileHeaderBytes(filePath, 65536);
    if (header.length === 0) return { width: 0, height: 0 };
    return detectImageDimensions(header);
  } catch {
    return { width: 0, height: 0 };
  }
}

export function isBlockedSensitivePath(targetPath) {
  if (typeof targetPath !== "string" || !targetPath || targetPath.includes("\0")) return true;
  const norm = resolve(targetPath).replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  const home = homedir().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();

  for (const prefix of [
    `${home}/.ssh`,
    `${home}/.aws`,
    `${home}/.gnupg`,
    `${home}/.kube`,
    `${home}/.dsh/agy-accounts`,
    `${home}/.dsh/auth`,
    `${home}/library/keychains`,
  ]) {
    if (lower === prefix || lower.startsWith(`${prefix}/`)) return true;
  }

  for (const exact of [
    `${home}/.dsh/.credentials.yaml`,
    `${home}/.dsh/.credentials.yml`,
    `${home}/.gemini/oauth_creds.json`,
    `${home}/.gemini/google_accounts.json`,
    `${home}/.docker/config.json`,
    `${home}/.npmrc`,
    `${home}/.pypirc`,
    `${home}/.netrc`,
    `${home}/.git-credentials`,
  ]) {
    if (lower === exact) return true;
  }

  if (/\/(?:\.ssh|\.aws|\.gnupg|\.kube)(?:\/|$)/i.test(norm)) return true;
  if (/^\/(?:private\/)?etc\/(?:shadow|master\.passwd|sudoers|passwd)(?:\/|$)/i.test(norm)) return true;
  if (/^\/(?:proc|dev)(?:\/|$)/i.test(norm)) return true;

  const base = basename(norm).toLowerCase();
  if (base === ".credentials.yaml" || base === ".credentials.yml") return true;
  if ((base === ".env" || base.startsWith(".env.")) && !/^\.env\.(?:example|sample|template|dist)$/i.test(base)) {
    return true;
  }
  if (/^(?:id_rsa|id_dsa|id_ecdsa|id_ed25519)(?:\.pub)?$/i.test(base)) return true;
  if (/\.(?:pem|key|p12|pfx)$/i.test(base)) return true;
  return false;
}

function isBlockedWorkspaceDir(targetDir) {
  if (isBlockedSensitivePath(targetDir)) return true;
  const norm = resolve(targetDir).replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  const home = homedir().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  if (lower === `${home}/.dsh` || lower.startsWith(`${home}/.dsh/`)) return true;
  if (/^\/(?:private\/etc|etc|system|usr|bin|sbin|library\/keychains)(?:\/|$)/i.test(norm)) return true;
  return false;
}

export function isSubPath(parentDir, candidatePath) {
  const rel = relative(resolve(parentDir), resolve(candidatePath));
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

function safeRealpath(targetPath) {
  try {
    return realpathSync(targetPath);
  } catch {
    return "";
  }
}

export function isPathAllowedForRead(rawPath, { baseDir = DEFAULT_BASE_DIR, allowedRoots = [], registeredPaths = new Set() } = {}) {
  const normalized = normalizeLocalPath(rawPath);
  if (!normalized) return { ok: false, reason: "无效的媒体路径" };
  if (isBlockedSensitivePath(normalized)) {
    return { ok: false, reason: "路径指向敏感目录或凭据文件，已拒绝访问" };
  }
  const ext = extname(normalized).toLowerCase();
  const mime = MEDIA_MIME_BY_EXT[ext];
  if (!mime) return { ok: false, reason: "仅允许读取常见图片或视频格式文件" };

  const roots = [baseDir, DEFAULT_GFLOW_DOWNLOAD_DIR, ...allowedRoots].filter(Boolean);
  const realCandidate = safeRealpath(normalized);

  // 如果目标存在于文件系统，校验其真实物理路径（防止白名单目录内含软链接指向越界文件）
  if (realCandidate) {
    if (isBlockedSensitivePath(realCandidate)) {
      return { ok: false, reason: "符号链接指向了敏感目录或凭据文件，已拒绝访问" };
    }
    const candidateExt = extname(realCandidate).toLowerCase();
    if (!MEDIA_MIME_BY_EXT[candidateExt]) {
      return { ok: false, reason: "符号链接指向了非媒体类型文件，已拒绝访问" };
    }
    let isFileSymlink = false;
    try {
      isFileSymlink = lstatSync(normalized).isSymbolicLink();
    } catch {}

    if (registeredPaths) {
      if (registeredPaths.has(normalized)) {
        // 若文件自身是符号链接，必须目标也在白名单内或本身已登记，防止被恶意替换为指向敏感路径的软链接
        if (!isFileSymlink || realCandidate === normalized || registeredPaths.has(realCandidate)) {
          return { ok: true, path: normalized, mime };
        }
      }
      if (registeredPaths.has(realCandidate)) {
        return { ok: true, path: normalized, mime };
      }
    }
    for (const root of roots) {
      const realRoot = safeRealpath(root) || resolve(root);
      if (isSubPath(realRoot, realCandidate)) {
        return { ok: true, path: normalized, mime };
      }
    }
    return { ok: false, reason: "路径或符号链接指向不在画布安全白名单范围内，已拒绝访问" };
  }

  if (registeredPaths && registeredPaths.has(normalized)) {
    return { ok: true, path: normalized, mime };
  }
  for (const root of roots) {
    if (isSubPath(root, normalized)) {
      return { ok: true, path: normalized, mime };
    }
  }
  return { ok: false, reason: "路径不在画布安全白名单范围内，已拒绝访问" };
}

export function createDefaultState(sessionId = "default") {
  return {
    version: 2,
    stateRevision: 0,
    sessionId: sanitizeSessionId(sessionId),
    viewport: { x: 40, y: 40, zoom: 1 },
    nodes: [],
    edges: [],
    frames: [],
    settings: {
      provider: "auto",
      localaiPreset: "qwen21",
      model: "nano3",
      aspect: "1:1",
      count: 1,
      thinkingLevel: "",
      projectId: DEFAULT_PROJECT_ID,
      workspaceDir: "",
    },
    updatedAt: Date.now(),
  };
}

const toolNameMap = {
  pin: "图钉标错位置",
  ellipse: "椭圆圈选区域",
  rect: "矩形框选区域",
  arrow: "箭头指向位置",
  brush: "画笔涂抹区域",
  highlighter: "荧光笔高亮区域",
  text: "文字标注位置",
};

function isAnnotationObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function annotationNumber(value) {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) ? n : 0;
}

function annotationCoordinate(value) {
  return Math.min(1, Math.max(0, annotationNumber(value)));
}

function annotationPoint(point) {
  return { x: annotationCoordinate(point.x), y: annotationCoordinate(point.y) };
}

function annotationText(value, limit) {
  return typeof value === "string" ? value.slice(0, limit).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "") : "";
}

// 保存与摘要共用轻量字段白名单，读取摘要时无需复制笔迹。
function annotationSummary(item, index) {
  const entry = {
    id: annotationText(item.id, 64).trim() || `ann-${index}`,
    index,
    tool: typeof item.tool === "string" && Object.hasOwn(toolNameMap, item.tool) ? item.tool : "pin",
    instruction: annotationText(item.instruction, 1000),
    text: annotationText(item.text, 500),
    resolved: item.resolved === true,
  };
  if (isAnnotationObject(item.point)) entry.point = annotationPoint(item.point);
  if (isAnnotationObject(item.box)) {
    entry.box = { ...annotationPoint(item.box), w: annotationCoordinate(item.box.w), h: annotationCoordinate(item.box.h) };
  }
  return entry;
}

export function sanitizeNodeAnnotations(rawList) {
  if (!Array.isArray(rawList)) return [];
  const annotations = [];
  for (const item of rawList) {
    if (!isAnnotationObject(item)) continue;
    const strokeWidth = annotationNumber(item.strokeWidth);
    const createdAt = annotationNumber(item.createdAt);
    const entry = {
      ...annotationSummary(item, annotations.length + 1),
      color: typeof item.color === "string" && /^#[0-9a-fA-F]{3,8}$/.test(item.color) ? item.color : "#ef4444",
      strokeWidth: strokeWidth > 0 ? Math.min(48, Math.max(1, strokeWidth)) : 4,
      label: annotationText(item.label, 200),
      createdAt: createdAt > 0 ? createdAt : Date.now(),
    };
    if (isAnnotationObject(item.start)) entry.start = annotationPoint(item.start);
    if (isAnnotationObject(item.end)) entry.end = annotationPoint(item.end);
    if (Array.isArray(item.points)) {
      entry.points = item.points.slice(0, 600).filter(isAnnotationObject).map(annotationPoint);
    }
    annotations.push(entry);
    if (annotations.length === 100) break;
  }
  return annotations;
}

function summarizeNodeAnnotations(rawList) {
  const annotations = [];
  let annotationCount = 0;
  let unresolvedAnnotationCount = 0;
  for (const item of Array.isArray(rawList) ? rawList : []) {
    if (!isAnnotationObject(item)) continue;
    annotationCount++;
    if (item.resolved !== true) unresolvedAnnotationCount++;
    if (annotations.length < 50) {
      const index = Number.isSafeInteger(item.index) && item.index > 0 ? item.index : annotationCount;
      annotations.push(annotationSummary(item, index));
    }
  }
  return { annotations, annotationCount, unresolvedAnnotationCount };
}

function isTextNode(node) {
  return node.kind === "note" || node.kind === "text";
}

export function buildAnnotatedEditPrompt({ prompt = "", annotations = [], extraRefCount = 0 } = {}) {
  const items = Array.isArray(annotations) ? annotations : [];
  // 旧圈选工具只传编号、工具、标签和指令，保留其画笔名称。
  const legacyGuide = items.every((item) =>
    item?.id == null && item?.resolved == null && !item?.points && !["pin", "ellipse", "highlighter"].includes(item?.tool),
  );
  const validItems = items
    .map((item, idx) => ({
      index: Number(item?.index) > 0 ? Number(item.index) : idx + 1,
      tool: String(item?.tool || "brush"),
      instruction: String(item?.instruction || item?.text || "").trim(),
      label: String(item?.label || "").trim(),
      resolved: item?.resolved === true,
    }))
    .filter((item) => !item.resolved && (item.instruction || item.label));

  const lines = [
    "这是一次基于位置引导图的精准局部改图任务（Precision Localized Image Editing）：",
    "- 参考图 1（Image 1）：原始干净底图，作为最终成图的基底，保留其构图、光影、质感与主体身份。",
    "- 参考图 2（Image 2）：与图 1 像素严格对齐的位置引导图，图钉、圈选、箭头、画笔涂抹区域、荧光笔高亮、文字与 ①②③ 数字编号仅用于定位，以待改清单为准。",
  ];

  if (extraRefCount > 0) {
    lines.push(
      `- 参考图 3 至 图 ${2 + extraRefCount}（Image 3..${2 + extraRefCount}）：额外提供的外观/风格/道具参考图，按下方要求自然融入目标区域。`,
    );
  }

  if (validItems.length > 0) {
    lines.push("", "请严格按照编号位置逐项执行修改（Localized Edit Instructions）：");
    for (const item of validItems) {
      const badge = formatCircledNumber(item.index);
      const regionDesc = legacyGuide && item.tool === "brush" ? "涂抹区域"
        : Object.hasOwn(toolNameMap, item.tool) ? toolNameMap[item.tool] : "标注区域";
      const detail = item.instruction || item.label;
      lines.push(`${badge} [${regionDesc}]：${detail}`);
    }
  }

  const trimmedPrompt = String(prompt || "").trim();
  if (trimmedPrompt) {
    lines.push("", `整体补充要求（Global Guidance）：${trimmedPrompt}`);
  }

  lines.push(
    "",
    "硬性视觉约束（CRITICAL CONSTRAINTS）：",
    "1. 严禁将参考图 2 中的任何红圈、图钉、椭圆、矩形框、箭头、画笔/荧光笔高亮、涂抹色块、文字批注或 ①②③ 数字编号绘制或残留在最终成品图中！（NEVER render any red circles, pins, ellipses, boxes, arrows, brush strokes, highlights, text labels, or circled numbers from Image 2 into the final output image.）",
    "2. 所有未被标注的区域必须与参考图 1 保持高度一致，不得随意改变人物五官、背景结构、视角与整体色调。（Keep all unannotated regions strictly faithful to Image 1.）",
    "3. 修改区域与周围环境的光影、透视、景深和边缘融合必须自然真实，无贴图感。",
  );

  return lines.join("\n");
}

export function buildCompositeBlendPrompt({ prompt = "", foregroundCount = 1 } = {}) {
  const fgNum = Math.max(1, Number.parseInt(String(foregroundCount ?? 1), 10) || 1);
  const fgRangeText = fgNum === 1 ? "参考图 2（Image 2）" : `参考图 2 至 图 ${1 + fgNum}（Image 2..${1 + fgNum}）`;
  const bgIndex = 2 + fgNum;

  const lines = [
    "这是一次高精度自由摆位商业光影融合任务（High-Precision Composite Relighting & Harmonization）：",
    "- 参考图 1（Image 1）：用户在画布上精确摆好位置、大小与构图关系的拼贴布局图（Composite Layout Guide）。请严格以图 1 的前景摆位、比例与透视关系为唯一构图基准。",
    `- ${fgRangeText}：干净的透明底前景商品/主体原图，用于像素级还原前景的所有外观细节、包装文字、数字与 Logo 标识。`,
    `- 参考图 ${bgIndex}（Image ${bgIndex}）：干净的原始背景场景图，作为光照方向、环境色温与空间纵深的依据。`,
    "",
    "硬性保真与光影融合约束（CRITICAL RELIGHTING CONSTRAINTS）：",
    "1. 严格锁定前景主体的位置、大小比例、外形轮廓、包装印刷文字、图案与品牌 Logo 100% 保持原样，严禁变形、重绘文字、篡改 Logo 或擅自移动主体位置！（STRICTLY preserve the foreground subject's exact position, scale, silhouette, packaging typography, text, and brand logos 100% unchanged.）",
    "2. 为前景主体与背景交界处补齐真实自然的物理接触阴影（contact shadows）、环境遮蔽（ambient occlusion）与桌面/地面微弱倒影反射（environmental reflections）。",
    "3. 根据背景主光源方向为前景边缘补齐自然的环境融光（edge light wrap）、柔和反光与全局色温/影调统一（global lighting & color grading harmonization），彻底消除硬抠图粘贴感，呈现原生实拍商业摄影质感。",
  ];

  const trimmed = String(prompt || "").trim();
  if (trimmed) {
    lines.push("", `补充光影与氛围要求（Additional Guidance）：${trimmed}`);
  }

  return lines.join("\n");
}

export function buildGflowArgs({
  mode = "t2i",
  prompt = "",
  refs = [],
  model = "nano3",
  aspect = "1:1",
  count = 1,
  thinkingLevel = "",
  projectId = "",
  outDir = "",
  mediaId = "",
  scale = "2k",
} = {}) {
  const normalizedMode = String(mode || "t2i").toLowerCase();

  if (normalizedMode === "upscale") {
    const cleanMediaId = String(mediaId || "").trim();
    if (!cleanMediaId) throw new Error("缺少待超分图片的 mediaId");
    if (cleanMediaId.startsWith("-") || cleanMediaId.includes("\0")) {
      throw new Error("非法的 mediaId 参数");
    }
    const cleanScale = String(scale || "2k").trim().toLowerCase();
    if (cleanScale !== "2k" && cleanScale !== "4k") {
      throw new Error("超分倍率仅支持 2k 或 4k");
    }
    const cleanProjectId = projectId ? String(projectId).trim() : "";
    if (cleanProjectId && (cleanProjectId.startsWith("-") || cleanProjectId.includes("\0"))) {
      throw new Error("非法的 projectId 参数");
    }
    const cleanOutDir = outDir ? String(outDir).trim() : "";
    if (cleanOutDir && (cleanOutDir.startsWith("-") || cleanOutDir.includes("\0"))) {
      throw new Error("非法的 outDir 参数");
    }
    const args = ["image", "upscale", cleanMediaId, "--scale", cleanScale, "--json"];
    if (cleanProjectId) {
      args.push("--project", cleanProjectId);
    }
    if (cleanOutDir) {
      args.push("--out", cleanOutDir);
    }
    return args;
  }

  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("提示词不能为空");
  if (cleanPrompt.includes("\0")) throw new Error("提示词包含非法控制字符");

  const cleanProjectId = projectId ? String(projectId).trim() : "";
  if (cleanProjectId && (cleanProjectId.startsWith("-") || cleanProjectId.includes("\0"))) {
    throw new Error("非法的 projectId 参数");
  }
  const cleanOutDir = outDir ? String(outDir).trim() : "";
  if (cleanOutDir && (cleanOutDir.startsWith("-") || cleanOutDir.includes("\0"))) {
    throw new Error("非法的 outDir 参数");
  }

  const modelSpec = getModelSpec(model);
  const cleanAspect = normalizeAspect(aspect);
  const cleanCount = normalizeCount(count);
  const cleanThinking = normalizeThinkingLevel(thinkingLevel);
  const cleanRefs = (Array.isArray(refs) ? refs : []).map((r) => String(r || "").trim()).filter(Boolean);
  for (const r of cleanRefs) {
    if (r.startsWith("-") || r.includes("\0")) {
      throw new Error("非法的参考图路径参数");
    }
  }

  if (normalizedMode === "i2i" || cleanRefs.length > 0) {
    if (cleanRefs.length === 0) throw new Error("图生图模式至少需要一张参考图");
    const limitedRefs = cleanRefs.slice(0, modelSpec.maxRefs);
    const args = ["image", "i2i", cleanPrompt];
    for (const refPath of limitedRefs) {
      args.push("--ref", refPath);
    }
    args.push("--model", modelSpec.id, "--aspect", cleanAspect, "-n", String(cleanCount), "--json");
    if (cleanProjectId) {
      args.push("--project", cleanProjectId);
    }
    if (cleanThinking) {
      args.push("--thinking-level", cleanThinking);
    }
    if (cleanOutDir) {
      args.push("--out", cleanOutDir);
    }
    return args;
  }

  const args = [
    "image",
    "t2i",
    cleanPrompt,
    "--model",
    modelSpec.id,
    "--aspect",
    cleanAspect,
    "-n",
    String(cleanCount),
    "--json",
  ];
  if (cleanProjectId) {
    args.push("--project", cleanProjectId);
  }
  if (cleanThinking) {
    args.push("--thinking-level", cleanThinking);
  }
  if (cleanOutDir) {
    args.push("--out", cleanOutDir);
  }
  return args;
}

export function normalizeVideoModel(raw) {
  const s = String(raw || "omni-1.2-flash").trim().toLowerCase();
  const map = {
    "omni-1.2-flash": "omni-1.2-flash",
    "omni1.2-flash": "omni-1.2-flash",
    "omni-1.2": "omni-1.2-flash",
    "veo-lite": "veo-lite",
    "veo-3.1-lite": "veo-lite",
    "veo3.1-lite": "veo-lite",
    "omni-flash": "omni-flash",
  };
  return map[s] || "omni-1.2-flash";
}

export function normalizeVideoAspect(raw) {
  const s = String(raw || "16:9").trim();
  return SUPPORTED_VIDEO_ASPECTS.includes(s) ? s : "16:9";
}

export function normalizeVideoDuration(raw, model = "omni-1.2-flash", hasEndFrame = false) {
  const normalizedModel = normalizeVideoModel(model);
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  if (normalizedModel === "veo-lite") {
    const allowed = [4, 6, 8];
    if (!Number.isFinite(parsed)) return 6;
    return allowed.reduce((best, cur) => (Math.abs(cur - parsed) < Math.abs(best - parsed) ? cur : best), allowed[0]);
  }
  if (normalizedModel === "omni-flash") {
    const allowed = [4, 6, 8, 10];
    if (!Number.isFinite(parsed)) return 6;
    return allowed.reduce((best, cur) => (Math.abs(cur - parsed) < Math.abs(best - parsed) ? cur : best), allowed[0]);
  }
  // omni-1.2-flash: 3~15s，带尾帧最多 10s
  const maxDur = hasEndFrame ? 10 : 15;
  if (!Number.isFinite(parsed)) return 5;
  return Math.max(3, Math.min(maxDur, parsed));
}

export function buildGflowVideoArgs({
  prompt = "",
  startImagePath = "",
  endImagePath = "",
  model = "omni-1.2-flash",
  aspect = "16:9",
  duration = 5,
  projectId = "",
} = {}) {
  const cleanStart = String(startImagePath || "").trim();
  if (!cleanStart) throw new Error("缺少首帧图片路径 startImagePath");
  if (cleanStart.startsWith("-") || cleanStart.includes("\0")) throw new Error("非法的首帧图片路径参数");
  const cleanEnd = String(endImagePath || "").trim();
  if (cleanEnd && (cleanEnd.startsWith("-") || cleanEnd.includes("\0"))) throw new Error("非法的尾帧图片路径参数");
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("视频动作描述不能为空");
  if (cleanPrompt.includes("\0")) throw new Error("视频动作描述包含非法控制字符");

  const normalizedModel = normalizeVideoModel(model);
  const normalizedAspect = normalizeVideoAspect(aspect);
  const normalizedDuration = normalizeVideoDuration(duration, normalizedModel, Boolean(cleanEnd));
  const cleanProjectId = String(projectId || "").trim();
  if (cleanProjectId && (cleanProjectId.startsWith("-") || cleanProjectId.includes("\0"))) {
    throw new Error("非法的 projectId 参数");
  }

  return [
    "video",
    "i2v",
    "--initial-frame",
    cleanStart,
    ...(cleanEnd ? ["--end-frame", cleanEnd] : []),
    cleanPrompt,
    "--model",
    normalizedModel,
    "--aspect",
    normalizedAspect,
    "--duration",
    String(normalizedDuration),
    ...(cleanProjectId ? ["--project", cleanProjectId] : []),
    "--json",
  ];
}

export function parseGflowJsonOutput(stdout) {
  const raw = String(stdout || "").trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {}
  // 容错提取最后一个完整 JSON 对象（避免前置日志污染）
  const lastClose = raw.lastIndexOf("}");
  if (lastClose < 0) return null;
  for (let i = raw.indexOf("{"); i >= 0 && i < lastClose; i = raw.indexOf("{", i + 1)) {
    const candidate = raw.slice(i, lastClose + 1);
    try {
      return JSON.parse(candidate);
    } catch {}
  }
  return null;
}

export function computeCardGeometry(width, height, baseWidth = 280) {
  const w = Number(width) > 0 ? Number(width) : 1024;
  const h = Number(height) > 0 ? Number(height) : 1024;
  const ratio = h / w;
  const cardWidth = baseWidth;
  const imageHeight = Math.max(140, Math.min(440, Math.round(cardWidth * ratio)));
  const cardHeight = imageHeight + 48; // 底部元数据条高度
  return { cardWidth, cardHeight };
}

export function computeNextNodePositions(existingNodes, parentNode, count, cardWidth = 280, cardHeight = 328) {
  const nodes = Array.isArray(existingNodes) ? existingNodes : [];
  const gapX = 56;
  const gapY = 48;
  const padX = 28;
  const padY = 28;
  // 卡片实际渲染包含顶部标题栏与底部操作条，碰撞高度需保留安全余量防止视觉重叠
  const visualHeight = (h) => (Number(h) || 328) + 48;

  const occupied = nodes.map((n) => ({
    x: Number(n.x) || 0,
    y: Number(n.y) || 0,
    w: Number(n.cardWidth) || 280,
    h: visualHeight(n.cardHeight),
  }));

  const findBlockingBox = (x, y, w, h) =>
    occupied.find(
      (b) =>
        x < b.x + b.w + padX &&
        x + w + padX > b.x &&
        y < b.y + b.h + padY &&
        y + h + padY > b.y,
    ) || null;

  let baseX = 120;
  let baseY = 120;
  if (parentNode && Number.isFinite(parentNode.x) && Number.isFinite(parentNode.y)) {
    const pw = Number(parentNode.cardWidth) || 280;
    baseX = Math.round(parentNode.x + pw + gapX);
    baseY = Math.round(parentNode.y);
  } else if (nodes.length > 0) {
    let maxRight = 0;
    let anchorY = 120;
    for (const n of nodes) {
      const right = (Number(n.x) || 0) + (Number(n.cardWidth) || 280);
      if (right >= maxRight) {
        maxRight = right;
        anchorY = Number(n.y) || 120;
      }
    }
    baseX = Math.round(maxRight + gapX);
    baseY = Math.round(anchorY);
  }

  const targetVisualH = visualHeight(cardHeight);
  const positions = [];
  for (let i = 0; i < count; i++) {
    let x = baseX;
    let y = baseY + i * (targetVisualH + gapY);

    if (parentNode && Number.isFinite(parentNode.x) && Number.isFinite(parentNode.y)) {
      // 优先在父节点同一水平行向右寻找最近空位，避免一路向下砸穿下方画板
      let blocker = findBlockingBox(x, y, cardWidth, targetVisualH);
      while (blocker) {
        x = Math.round(blocker.x + blocker.w + padX + 8);
        blocker = findBlockingBox(x, y, cardWidth, targetVisualH);
      }
    } else {
      while (findBlockingBox(x, y, cardWidth, targetVisualH)) {
        y += Math.round(targetVisualH * 0.6) + gapY;
      }
    }

    positions.push({ x, y });
    occupied.push({ x, y, w: cardWidth, h: targetVisualH });
  }
  return positions;
}

export function isAllowedOrigin(req) {
  const secFetchSite = String(req?.headers?.["sec-fetch-site"] || "").trim().toLowerCase();
  if (secFetchSite === "cross-site") return false;
  const origin = req?.headers?.origin;
  if (!origin) return true;
  if (origin === "null") return false;
  if (origin.startsWith("dsh-app://")) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "::1" || parsed.hostname === "[::1]";
  } catch {
    return false;
  }
}

async function readJsonBody(req, maxBytes = MAX_JSON_BODY_BYTES) {
  if (req && typeof req.body === "object" && req.body !== null) {
    const approxBytes = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    if (approxBytes > maxBytes) {
      const err = new Error("请求体超过大小限制");
      err.status = 413;
      throw err;
    }
    return req.body;
  }
  return await new Promise((resolvePromise, rejectPromise) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (message, status) => {
      if (settled) return;
      settled = true;
      const err = new Error(message);
      err.status = status;
      rejectPromise(err);
    };
    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      total += buf.length;
      if (total > maxBytes) {
        fail("请求体超过大小限制", 413);
        try {
          req.destroy?.();
        } catch {}
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString("utf8").trim();
      if (!text) return resolvePromise({});
      try {
        resolvePromise(JSON.parse(text));
      } catch {
        const err = new Error("请求体不是合法的 JSON 格式");
        err.status = 400;
        rejectPromise(err);
      }
    });
    req.on("error", (err) => fail(err instanceof Error ? err.message : "读取请求失败", 400));
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

function defaultRevealFile(targetPath) {
  return new Promise((resolvePromise) => {
    if (typeof targetPath !== "string" || !targetPath || targetPath.includes("\0") || targetPath.startsWith("-")) {
      resolvePromise({ ok: false, error: "非法文件路径" });
      return;
    }
    const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
    const args =
      process.platform === "darwin"
        ? ["-R", "--", targetPath]
        : process.platform === "win32"
          ? [`/select,${targetPath}`]
          : ["--", dirname(targetPath)];
    execFile(cmd, args, { timeout: 10_000 }, (err) => {
      if (err) resolvePromise({ ok: false, error: err.message || "无法在访达中打开" });
      else resolvePromise({ ok: true });
    });
  });
}

export function createBananaCanvasRuntime({
  baseDir = DEFAULT_BASE_DIR,
  gflowBin = DEFAULT_GFLOW_BIN,
  cutoutBin = DEFAULT_CUTOUT_BIN,
  defaultProjectId = DEFAULT_PROJECT_ID,
  gflowDailyLimit = DEFAULT_GFLOW_DAILY_LIMIT,
  browserOsMcpUrl = DEFAULT_BROWSEROS_MCP_URL,
  localAiBrokerPath = DEFAULT_LOCALAI_BROKER_PATH,
  spawnFn = spawn,
  execFileFn = execFile,
  revealFn = defaultRevealFile,
  allowedRoots = [],
  execGflow = null,
  execGflowVideo = null,
  execCutout = null,
  execZip = null,
  downloadsDir = join(homedir(), "Downloads"),
  execGeminiWeb = null,
  execChatGptWeb = null,
  execOpenAiCompat = null,
  execLocalAi = null,
  probeProviders = null,
  usageTracker: externalUsageTracker = null,
  providerConfigStore: externalConfigStore = null,
  imageJobTimeoutMs = DEFAULT_IMAGE_JOB_TIMEOUT_MS,
  videoJobTimeoutMs = DEFAULT_VIDEO_JOB_TIMEOUT_MS,
  cutoutTimeoutMs = DEFAULT_CUTOUT_TIMEOUT_MS,
} = {}) {
  const sessionsRoot = join(baseDir, "sessions");
  const writeQueues = new Map();
  const jobs = new Map();
  const activeProcs = new Map();
  const activeControllers = new Map();
  const registeredPaths = new Set();
  const changeListeners = new Set();
  let runtimeDisposed = false;
  function notifyRuntimeChange(sessionId) {
    const payload = { sessionId: sanitizeSessionId(sessionId || "default"), state: null };
    for (const listener of changeListeners) { try { listener(payload); } catch {} }
  }
  const svgInFlightKeys = new Set();
  const usageTracker =
    externalUsageTracker || new UsageTracker({ baseDir, gflowDailyLimit });
  const providerConfigStore = externalConfigStore || new ProviderConfigStore(baseDir);

  function ensureSessionDirs(sessionId) {
    const safeId = sanitizeSessionId(sessionId);
    const sessionDir = join(sessionsRoot, safeId);
    const assetsDir = join(sessionDir, "assets");
    mkdirSync(assetsDir, { recursive: true });
    return {
      safeId,
      sessionDir,
      assetsDir,
      statePath: join(sessionDir, "state.json"),
    };
  }

  function registerStatePaths(state) {
    if (!state || !Array.isArray(state.nodes)) return;
    for (const node of state.nodes) {
      if (node?.imagePath) {
        const p = normalizeLocalPath(node.imagePath);
        if (p) registeredPaths.add(p);
      }
      if (node?.videoPath) {
        const p = normalizeLocalPath(node.videoPath);
        if (p) registeredPaths.add(p);
      }
      if (node?.annotatedPath) {
        const p = normalizeLocalPath(node.annotatedPath);
        if (p) registeredPaths.add(p);
      }
      if (node?.annotatedPreviewPath) {
        const p = normalizeLocalPath(node.annotatedPreviewPath);
        if (p) registeredPaths.add(p);
      }
      if (node?.rawGeneratedPath) {
        const p = normalizeLocalPath(node.rawGeneratedPath);
        if (p) registeredPaths.add(p);
      }
    }
  }

  function normalizeLoadedState(safeId, parsed) {
    const base = createDefaultState(safeId);
    const merged = {
      ...base,
      ...parsed,
      sessionId: safeId,
      viewport:
        parsed?.viewport && typeof parsed.viewport === "object"
          ? { ...base.viewport, ...parsed.viewport }
          : base.viewport,
      nodes: Array.isArray(parsed?.nodes) ? parsed.nodes : [],
      edges: Array.isArray(parsed?.edges) ? parsed.edges : [],
      frames: Array.isArray(parsed?.frames) ? parsed.frames : [],
      settings: {
        ...base.settings,
        projectId: defaultProjectId,
        ...(parsed?.settings && typeof parsed.settings === "object" ? parsed.settings : {}),
      },
    };
    registerStatePaths(merged);
    return merged;
  }

  const hydratedSessions = new Set();
  const cleanedSessions = new Set();
  let pendingHydrateEntries = null;
  let hydrationCursor = 0;
  let allPathsHydrated = false;
  let hydrationDone = false;
  let hydrationTimer = null;
  const HYDRATION_BATCH_SIZE = 4;
  const HYDRATION_BATCH_DELAY_MS = 10;

  function hydrateSingleSession(entry, { cleanup = false } = {}) {
    const safeEntry = String(entry || "");
    if (!safeEntry || safeEntry.includes("/") || safeEntry.includes("\\") || safeEntry === "." || safeEntry === "..") {
      return false;
    }
    const sessionDir = join(sessionsRoot, safeEntry);
    let newlyRegistered = false;
    if (!hydratedSessions.has(safeEntry)) {
      hydratedSessions.add(safeEntry);
      newlyRegistered = true;
      try {
        const sp = join(sessionDir, "state.json");
        if (existsSync(sp) || existsSync(`${sp}.bak`)) {
          const res = readJsonWithBackup(sp, {
            validate: (p) => p && typeof p === "object" && !Array.isArray(p),
            healPrimary: false,
          });
          if (res.ok && res.data) {
            registerStatePaths(res.data);
          }
        }
      } catch {}
    }
    if (cleanup && !cleanedSessions.has(safeEntry)) {
      cleanedSessions.add(safeEntry);
      try {
        // 清理 24 小时以上的残留 .tmp/.heal 文件与未入画布的 svg-cutout 临时文件
        cleanupStaleFiles(sessionDir, {
          matchFn: (name) => name.startsWith("state.json.tmp.") || name.startsWith("state.json.heal."),
          maxAgeMs: 24 * 60 * 60 * 1000,
        });
        cleanupStaleFiles(join(sessionDir, "assets"), {
          matchFn: (name) => name.startsWith("svg-cutout-"),
          maxAgeMs: 60 * 60 * 1000,
        });
      } catch {}
    }
    return newlyRegistered;
  }

  function listPendingSessionEntries() {
    if (pendingHydrateEntries === null) {
      try {
        pendingHydrateEntries = existsSync(sessionsRoot) ? readdirSync(sessionsRoot) : [];
      } catch {
        pendingHydrateEntries = [];
      }
      hydrationCursor = 0;
    }
    return pendingHydrateEntries;
  }

  function canPotentiallyBeRegisteredMedia(rawPath) {
    const normalized = normalizeLocalPath(rawPath);
    if (!normalized || isBlockedSensitivePath(normalized)) return false;
    const ext = extname(normalized).toLowerCase();
    return Boolean(MEDIA_MIME_BY_EXT[ext]);
  }

  function hydrateRemainingPathsLazilyForRead(rawPath) {
    if (allPathsHydrated || !canPotentiallyBeRegisteredMedia(rawPath)) return false;
    const entries = listPendingSessionEntries();
    let matched = false;
    for (const entry of entries) {
      if (hydratedSessions.has(entry)) continue;
      hydrateSingleSession(entry, { cleanup: false });
      if (isPathAllowedForRead(rawPath, { baseDir, allowedRoots, registeredPaths }).ok) {
        matched = true;
        break;
      }
    }
    if (!matched) {
      allPathsHydrated = true;
    }
    return matched;
  }

  function checkPathAllowedForRead(rawPath, sessionIdHint = "") {
    const first = isPathAllowedForRead(rawPath, { baseDir, allowedRoots, registeredPaths });
    if (first.ok) return first;
    if (sessionIdHint) {
      const safeHint = sanitizeSessionId(sessionIdHint);
      if (!hydratedSessions.has(safeHint)) {
        hydrateSingleSession(safeHint, { cleanup: false });
        const second = isPathAllowedForRead(rawPath, { baseDir, allowedRoots, registeredPaths });
        if (second.ok) return second;
      }
    }
    if (hydrateRemainingPathsLazilyForRead(rawPath)) {
      const third = isPathAllowedForRead(rawPath, { baseDir, allowedRoots, registeredPaths });
      if (third.ok) return third;
    }
    return first;
  }

  function loadSessionState(sessionId) {
    const { safeId, statePath } = ensureSessionDirs(sessionId);
    const res = readJsonWithBackup(statePath, {
      validate: (p) => p && typeof p === "object" && !Array.isArray(p),
      healPrimary: true,
    });
    if (!res.ok || !res.data) {
      if (existsSync(statePath) || existsSync(`${statePath}.bak`)) {
        const error = new Error("画布状态文件损坏且备份不可恢复，已停止读取与保存以保护原数据。");
        error.status = 500;
        error.code = "CANVAS_STATE_UNRECOVERABLE";
        throw error;
      }
      hydratedSessions.add(safeId);
      const fresh = createDefaultState(safeId);
      fresh.settings.projectId = defaultProjectId;
      return fresh;
    }
    hydratedSessions.add(safeId);
    return normalizeLoadedState(safeId, res.data);
  }

  function writeStateAtomically(statePath, state) {
    writeJsonWithBackup(statePath, state);
  }

  function enqueueSessionWrite(sessionId, mutator, expectedRevision = null) {
    const safeId = sanitizeSessionId(sessionId);
    const prev = writeQueues.get(safeId) || Promise.resolve();
    const next = prev
      .catch(() => {})
      .then(async () => {
        const { statePath } = ensureSessionDirs(safeId);
        const current = loadSessionState(safeId);
        if (runtimeDisposed) { const error = new Error("画布运行时已卸载，已取消等待中的写入"); error.name = "AbortError"; throw error; }
        if (expectedRevision !== null && Number(expectedRevision) !== Number(current.stateRevision || 0)) {
          const error = new Error("画布已在其他窗口更新，请重新加载后再保存。");
          error.status = 409;
          error.code = "CANVAS_REVISION_CONFLICT";
          throw error;
        }
        const updated = await mutator(current);
        const finalState = {
          ...(updated || current),
          sessionId: safeId,
          stateRevision: Number(current.stateRevision || 0) + 1,
          updatedAt: Date.now(),
        };
        registerStatePaths(finalState);
        writeStateAtomically(statePath, finalState);
        for (const listener of changeListeners) { try { listener({ sessionId: safeId, state: finalState }); } catch {} }
        return finalState;
      });
    const tracked = next.finally(() => {
      if (writeQueues.get(safeId) === tracked) {
        writeQueues.delete(safeId);
      }
    });
    writeQueues.set(safeId, tracked);
    return tracked;
  }

  // 后台分批异步预热已有会话路径白名单（含 .bak 自愈支持）并清理过期孤儿临时文件，避免阻塞插件冷启动
  function scheduleBackgroundHydrationAndCleanup() {
    if (runtimeDisposed || hydrationDone) return;
    hydrationTimer = setTimeout(() => {
      hydrationTimer = null;
      if (runtimeDisposed) return;
      try {
        const entries = listPendingSessionEntries();
        const end = Math.min(entries.length, hydrationCursor + HYDRATION_BATCH_SIZE);
        while (hydrationCursor < end) {
          if (runtimeDisposed) return;
          const entry = entries[hydrationCursor];
          hydrationCursor += 1;
          hydrateSingleSession(entry, { cleanup: true });
        }
        if (hydrationCursor >= entries.length) {
          allPathsHydrated = true;
          hydrationDone = true;
          return;
        }
      } catch {
        hydrationDone = true;
        return;
      }
      scheduleBackgroundHydrationAndCleanup();
    }, HYDRATION_BATCH_DELAY_MS);
    hydrationTimer.unref?.();
  }
  scheduleBackgroundHydrationAndCleanup();

  function buildFileUrl(filePath) {
    return `/plugins/banana-canvas/file?path=${encodeURIComponent(filePath)}`;
  }

  function assertValidImageBuffer(buffer, mime) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error("图片数据为空");
    }
    if (buffer.length > MAX_MEDIA_IMAGE_BYTES) {
      throw new Error(`图片文件超过安全体积上限（${Math.round(MAX_MEDIA_IMAGE_BYTES / (1024 * 1024))}MB）`);
    }
    if (mime === "image/svg+xml") {
      const fullText = buffer.toString("utf8").replace(/^\uFEFF/, "");
      const body = stripSvgLeadingProlog(fullText.slice(0, Math.min(fullText.length, 16384)));
      if (!/^<svg[\s>/]/i.test(body)) {
        throw new Error("SVG 文件内容无效");
      }
      if (UNSAFE_SVG_PATTERN.test(fullText)) {
        throw new Error("SVG 包含不安全脚本或事件处理器，已拒绝导入");
      }
      return;
    }
    if (!isValidRasterImageHeader(buffer, mime)) {
      throw new Error("图片文件头损坏或与扩展名不匹配");
    }
  }

  function saveDataUrlToAssets(sessionId, dataUrl, prefix = "img") {
    const match = String(dataUrl || "").match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) {
      throw new Error("无效的图片数据格式，仅支持常见图片的 Base64 DataURL");
    }
    const mime = match[1].toLowerCase();
    const ext = EXT_BY_MIME[mime];
    if (!ext) {
      throw new Error(`不支持的图片类型：${mime}`);
    }
    if (match[2].length > Math.ceil(MAX_MEDIA_IMAGE_BYTES * 1.4)) {
      throw new Error(`图片数据超过安全体积上限（${Math.round(MAX_MEDIA_IMAGE_BYTES / (1024 * 1024))}MB）`);
    }
    const buffer = Buffer.from(match[2], "base64");
    assertValidImageBuffer(buffer, mime);
    const { assetsDir } = ensureSessionDirs(sessionId);
    const id = `${prefix}-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const filePath = join(assetsDir, `${id}${ext}`);
    writeFileSync(filePath, buffer);
    registeredPaths.add(filePath);
    const dims = detectImageDimensions(buffer);
    return {
      id,
      path: filePath,
      url: buildFileUrl(filePath),
      width: dims.width,
      height: dims.height,
    };
  }

  function registerLocalImage(sessionId, rawPath, prefix = "local") {
    const normalized = normalizeLocalPath(rawPath);
    if (!normalized) throw new Error("无效的本地图片路径");
    if (isBlockedSensitivePath(normalized)) throw new Error("禁止导入敏感目录或凭据路径");
    const ext = extname(normalized).toLowerCase();
    const mime = IMAGE_MIME_BY_EXT[ext];
    if (!mime) throw new Error("仅支持导入 PNG/JPG/WebP/GIF/BMP/AVIF/SVG 图片");
    if (!existsSync(normalized)) throw new Error("图片文件不存在");
    const realPath = safeRealpath(normalized) || normalized;
    if (isBlockedSensitivePath(realPath)) throw new Error("禁止通过符号链接导入敏感文件");
    const realExt = extname(realPath).toLowerCase();
    if (!IMAGE_MIME_BY_EXT[realExt]) throw new Error("符号链接目标不是合法图片格式");
    const st = statSync(realPath);
    if (!st.isFile()) throw new Error("目标路径不是普通文件");
    if (st.size > MAX_MEDIA_IMAGE_BYTES) {
      throw new Error(`图片文件超过安全体积上限（${Math.round(MAX_MEDIA_IMAGE_BYTES / (1024 * 1024))}MB）`);
    }
    if (mime === "image/svg+xml" || IMAGE_MIME_BY_EXT[realExt] === "image/svg+xml") {
      assertValidImageBuffer(readFileSync(realPath), "image/svg+xml");
    }
    ensureSessionDirs(sessionId);
    registeredPaths.add(normalized);
    const dims = readImageDimensionsFromFile(realPath);
    const id = `${prefix}-${Date.now()}-${randomUUID().slice(0, 8)}`;
    return {
      id,
      path: normalized,
      url: buildFileUrl(normalized),
      width: dims.width,
      height: dims.height,
      fileName: basename(normalized),
    };
  }

  function copyLocalImageToAssets(sessionId, rawPath, prefix = "import") {
    const normalized = normalizeLocalPath(rawPath);
    if (!normalized) throw new Error("无效的本地图片路径");
    if (isBlockedSensitivePath(normalized)) throw new Error("禁止导入敏感目录或凭据路径");
    const ext = extname(normalized).toLowerCase();
    const mime = IMAGE_MIME_BY_EXT[ext];
    if (!mime) throw new Error("仅支持导入 PNG/JPG/WebP/GIF/BMP/AVIF/SVG 图片");
    if (!existsSync(normalized)) throw new Error("图片文件不存在");
    const realPath = safeRealpath(normalized) || normalized;
    if (isBlockedSensitivePath(realPath)) throw new Error("禁止通过符号链接导入敏感文件");
    const realExt = extname(realPath).toLowerCase();
    if (!IMAGE_MIME_BY_EXT[realExt]) throw new Error("符号链接目标不是合法图片格式");
    const st = statSync(realPath);
    if (!st.isFile()) throw new Error("目标路径不是普通文件");
    if (st.size > MAX_MEDIA_IMAGE_BYTES) {
      throw new Error(`图片文件超过安全体积上限（${Math.round(MAX_MEDIA_IMAGE_BYTES / (1024 * 1024))}MB）`);
    }
    if (mime === "image/svg+xml" || IMAGE_MIME_BY_EXT[realExt] === "image/svg+xml") {
      assertValidImageBuffer(readFileSync(realPath), "image/svg+xml");
    }
    const { assetsDir } = ensureSessionDirs(sessionId);
    const id = `${prefix}-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const destPath = join(assetsDir, `${id}${ext}`);
    copyFileSync(realPath, destPath);
    registeredPaths.add(destPath);
    const dims = readImageDimensionsFromFile(destPath);
    return {
      id,
      path: destPath,
      url: buildFileUrl(destPath),
      width: dims.width,
      height: dims.height,
    };
  }

  function checkGflowBinary() {
    return new Promise((resolvePromise) => {
      const binExists = existsSync(gflowBin);
      if (!binExists) {
        resolvePromise({
          ok: false,
          gflowPath: gflowBin,
          gflowInstalled: false,
          version: "",
          error: `未找到 gflow 可执行文件：${gflowBin}`,
        });
        return;
      }
      execFileFn(gflowBin, ["--version"], { timeout: 6000 }, (err, stdout, stderr) => {
        const versionText = String(stdout || stderr || "").trim();
        resolvePromise({
          ok: !err,
          gflowPath: gflowBin,
          gflowInstalled: true,
          version: versionText || "unknown",
          error: err ? err.message : undefined,
        });
      });
    });
  }

  async function checkHealth() {
    const usage = usageTracker.getTodayUsage();
    const gflowInfo = await checkGflowBinary();
    const providerConfig = providerConfigStore.getPublicConfig();
    const effectiveMcpUrl = providerConfig.browserOsMcpUrl || browserOsMcpUrl;

    let geminiWebProbe;
    let chatgptWebProbe;
    let localAiProbe;
    if (typeof probeProviders === "function") {
      const custom = (await probeProviders()) || {};
      geminiWebProbe = custom.geminiWeb || { ok: false, url: effectiveMcpUrl, latencyMs: 0 };
      chatgptWebProbe = custom.chatgptWeb || geminiWebProbe;
      localAiProbe = custom.localai || { ok: false, presets: [] };
    } else {
      [geminiWebProbe, localAiProbe] = await Promise.all([
        probeGeminiWeb({ serverUrl: effectiveMcpUrl, timeoutMs: 3_000 }),
        probeLocalAi({ brokerPath: localAiBrokerPath, execFileFn, timeoutMs: 5_000 }),
      ]);
      chatgptWebProbe = geminiWebProbe;
    }

    const openaiProbe = probeOpenAiCompat(providerConfigStore);

    const providers = {
      gflow: {
        ok: gflowInfo.ok,
        version: gflowInfo.version,
        dailyCount: usage.gflow,
        dailyLimit: usage.gflowLimit,
        limitReached: usage.gflowLimitReached,
      },
      geminiWeb: {
        ok: Boolean(geminiWebProbe?.ok),
        url: geminiWebProbe?.url || effectiveMcpUrl,
        latencyMs: Number(geminiWebProbe?.latencyMs) || 0,
        dailyCount: usage["gemini-web"],
        error: geminiWebProbe?.error,
      },
      chatgptWeb: {
        ok: Boolean(chatgptWebProbe?.ok),
        url: chatgptWebProbe?.url || effectiveMcpUrl,
        latencyMs: Number(chatgptWebProbe?.latencyMs) || 0,
        dailyCount: usage["chatgpt-web"] || 0,
        error: chatgptWebProbe?.error,
      },
      openaiCompat: {
        ...openaiProbe,
        dailyCount: usage["openai-compat"] || 0,
      },
      localai: {
        ok: Boolean(localAiProbe?.ok),
        presets: Array.isArray(localAiProbe?.presets) ? localAiProbe.presets : [],
        dailyCount: usage.localai,
        error: localAiProbe?.error,
      },
    };

    return {
      ok: Boolean(
        gflowInfo.ok ||
          providers.geminiWeb.ok ||
          providers.chatgptWeb.ok ||
          providers.openaiCompat.ok ||
          providers.localai.ok,
      ),
      gflowPath: gflowInfo.gflowPath,
      gflowInstalled: gflowInfo.gflowInstalled,
      version: gflowInfo.version,
      models: SUPPORTED_MODELS,
      aspects: SUPPORTED_ASPECTS,
      videoModels: SUPPORTED_VIDEO_MODELS,
      videoAspects: SUPPORTED_VIDEO_ASPECTS,
      defaultProjectId,
      capabilities: {
        localCutout: Boolean(cutoutBin && existsSync(cutoutBin)),
      },
      providers,
      providerConfig,
      usage,
      error: gflowInfo.error,
    };
  }

  function serializeJob(job) {
    if (!job) return null;
    return {
      id: job.id,
      sessionId: job.sessionId,
      type: job.type,
      mode: job.mode,
      status: job.status,
      requestedProvider: job.requestedProvider || "auto",
      provider: job.provider || "gflow",
      localaiPreset: job.localaiPreset || "qwen21",
      openaiProfileId: job.openaiProfileId || "",
      fallbackFrom: job.fallbackFrom || "",
      fallbackReason: job.fallbackReason || "",
      prompt: job.prompt,
      finalPrompt: job.finalPrompt,
      model: job.model,
      aspect: job.aspect,
      count: job.count,
      thinkingLevel: job.thinkingLevel,
      projectId: job.projectId,
      sourceNodeId: job.sourceNodeId,
      endNodeId: job.endNodeId || "",
      duration: job.duration || 0,
      refNodeIds: job.refNodeIds,
      scale: job.scale,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      elapsedMs:
        job.finishedAt && job.startedAt
          ? job.finishedAt - job.startedAt
          : job.startedAt
            ? Date.now() - job.startedAt
            : 0,
      progressText: job.progressText || (job.logs.length > 0 ? job.logs[job.logs.length - 1] : ""),
      logs: job.logs.slice(-20),
      outputs: job.outputs,
      createdNodeIds: job.createdNodeIds,
      error: job.error,
    };
  }

  function appendJobLog(job, text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      job.logs.push(line.slice(0, 300));
    }
    if (job.logs.length > MAX_LOG_LINES) {
      job.logs = job.logs.slice(-MAX_LOG_LINES);
    }
  }

  function pruneFinishedJobs(nowMs = Date.now()) {
    const finished = [];
    for (const [id, item] of jobs.entries()) {
      if (item.status === "completed" || item.status === "failed" || item.status === "cancelled") {
        const doneAt = item.finishedAt || item.createdAt || 0;
        if (doneAt > 0 && nowMs - doneAt >= FINISHED_JOB_TTL_MS) {
          jobs.delete(id);
        } else {
          finished.push({ id, doneAt });
        }
      }
    }
    if (finished.length > MAX_FINISHED_JOBS) {
      finished.sort((a, b) => a.doneAt - b.doneAt);
      const dropCount = finished.length - MAX_FINISHED_JOBS;
      for (let i = 0; i < dropCount; i++) {
        jobs.delete(finished[i].id);
      }
    }
  }

  function cleanupOrphanAnnotatedAsset(job) {
    if (!job?.annotatedPath || (Array.isArray(job.createdNodeIds) && job.createdNodeIds.length > 0)) {
      return;
    }
    const target = job.annotatedPath;
    try {
      if (existsSync(target)) unlinkSync(target);
      registeredPaths.delete(target);
    } catch {}
  }

  function assertAllowedRefPath(rawPath, label = "参考图", sessionIdHint = "") {
    const check = checkPathAllowedForRead(rawPath, sessionIdHint);
    if (!check.ok) {
      throw new Error(`${label}${check.reason}`);
    }
    if (!existsSync(check.path)) {
      throw new Error(`${label}文件不存在：${basename(check.path)}`);
    }
    return check.path;
  }

  const MAX_RETAINED_JOBS = 120;
  const cutoutInFlightKeys = new Set();

  function trackJob(job) {
    jobs.set(job.id, job);
    if (jobs.size <= MAX_RETAINED_JOBS) return;
    const finished = [];
    for (const [id, item] of jobs.entries()) {
      if (item.status === "completed" || item.status === "failed" || item.status === "cancelled") {
        finished.push([id, item.finishedAt || item.createdAt || 0]);
      }
    }
    finished.sort((a, b) => a[1] - b[1]);
    while (jobs.size > MAX_RETAINED_JOBS && finished.length > 0) {
      const [oldId] = finished.shift();
      jobs.delete(oldId);
    }
  }

  function startGenerateJob(payload = {}) {
    pruneFinishedJobs();
    const sessionId = sanitizeSessionId(payload.sessionId || "default");
    const requestedProvider = normalizeProvider(payload.provider || "auto");
    const modelSpec = getModelSpec(payload.model || "nano3");
    const aspect = normalizeAspect(payload.aspect || "1:1");
    const count = normalizeCount(payload.count ?? 1);
    const thinkingLevel = normalizeThinkingLevel(payload.thinkingLevel || "");
    const projectId =
      payload.projectId !== undefined ? String(payload.projectId || "").trim() : defaultProjectId;
    const rawPrompt = String(payload.prompt || "").trim();
    const annotations = Array.isArray(payload.annotations) ? payload.annotations : [];
    const sourceNodeId = String(payload.sourceNodeId || "").trim();
    const extraRefNodeIds = Array.isArray(payload.extraRefNodeIds)
      ? payload.extraRefNodeIds.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const allowLocalAiFallback = Boolean(payload.allowLocalAiFallback);

    const refs = [];
    let annotatedPath = "";
    const rawExtraRefs = Array.isArray(payload.extraRefPaths)
      ? payload.extraRefPaths.map((p) => String(p || "").trim()).filter(Boolean)
      : [];
    const extraRefs = rawExtraRefs.map((p) => assertAllowedRefPath(p, "额外参考图", sessionId));

    const rawSourcePath = String(payload.sourceImagePath || "").trim();
    const sourceImagePath = rawSourcePath ? assertAllowedRefPath(rawSourcePath, "源图片", sessionId) : "";
    const requestedMode = String(payload.mode || "").trim().toLowerCase();
    const isBlendMode = requestedMode === "blend";
    const isAnnotatedMode = !isBlendMode && Boolean(payload.annotatedImageDataUrl) && Boolean(sourceImagePath);

    let finalPrompt = rawPrompt;
    let effectiveMode = requestedMode;
    let jobType = requestedMode || "t2i";

    if (isBlendMode) {
      if (!payload.compositeLayoutDataUrl) {
        throw new Error("光影融合模式缺少画布拼贴布局图 compositeLayoutDataUrl");
      }
      const rawBgPath = String(payload.backgroundImagePath || payload.sourceImagePath || "").trim();
      const backgroundImagePath = rawBgPath ? assertAllowedRefPath(rawBgPath, "背景图片", sessionId) : "";
      const foregroundPaths = (Array.isArray(payload.foregroundPaths) ? payload.foregroundPaths : [])
        .map((p) => String(p || "").trim())
        .filter(Boolean)
        .map((p) => assertAllowedRefPath(p, "前景图片", sessionId));
      const savedLayout = saveDataUrlToAssets(sessionId, payload.compositeLayoutDataUrl, "blend-layout");
      annotatedPath = savedLayout.path;
      const rawRefSeq = [annotatedPath, ...foregroundPaths, backgroundImagePath, ...extraRefs].filter(Boolean);
      const dedupedRefs = [];
      for (const p of rawRefSeq) {
        if (!dedupedRefs.includes(p)) dedupedRefs.push(p);
      }
      for (const p of dedupedRefs.slice(0, modelSpec.maxRefs)) {
        refs.push(p);
      }
      finalPrompt = buildCompositeBlendPrompt({
        prompt: rawPrompt,
        foregroundCount: Math.max(1, foregroundPaths.length),
      });
      effectiveMode = "i2i";
      jobType = "blend";
    } else if (isAnnotatedMode) {
      const savedGuide = saveDataUrlToAssets(sessionId, payload.annotatedImageDataUrl, "guide");
      annotatedPath = savedGuide.path;
      refs.push(sourceImagePath, annotatedPath, ...extraRefs);
      finalPrompt = buildAnnotatedEditPrompt({
        prompt: rawPrompt,
        annotations,
        extraRefCount: extraRefs.length,
      });
      effectiveMode = "i2i";
      jobType = "annotated-edit";
    } else {
      if (sourceImagePath) refs.push(sourceImagePath);
      for (const p of extraRefs) {
        if (!refs.includes(p)) refs.push(p);
      }
      effectiveMode = refs.length > 0 ? "i2i" : "t2i";
      jobType = effectiveMode;
    }

    if (!finalPrompt) {
      cleanupOrphanAnnotatedAsset({ annotatedPath, createdNodeIds: [] });
      throw new Error("请输入提示词或至少一条编号修改要求");
    }

    const localaiPreset = normalizeLocalAiPreset(payload.localaiPreset || "qwen21", refs.length > 0);
    const openaiProfileId = String(payload.openaiProfileId || "").trim();
    const { assetsDir } = ensureSessionDirs(sessionId);
    let args;
    try {
      args = buildGflowArgs({
        mode: effectiveMode,
        prompt: finalPrompt,
        refs,
        model: modelSpec.id,
        aspect,
        count,
        thinkingLevel,
        projectId,
        outDir: assetsDir,
      });
    } catch (err) {
      cleanupOrphanAnnotatedAsset({ annotatedPath, createdNodeIds: [] });
      throw err;
    }

    const jobId = `job-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const job = {
      id: jobId,
      sessionId,
      type: jobType,
      mode: isBlendMode ? "blend" : effectiveMode,
      status: "queued",
      requestedProvider,
      provider: requestedProvider === "auto" ? "gflow" : requestedProvider,
      localaiPreset,
      openaiProfileId,
      fallbackFrom: "",
      fallbackReason: "",
      prompt: rawPrompt || (isBlendMode ? "光影融合" : finalPrompt.slice(0, 120)),
      finalPrompt,
      model: modelSpec.id,
      aspect,
      count,
      thinkingLevel,
      projectId,
      sourceNodeId,
      refNodeIds: extraRefNodeIds,
      annotations,
      annotatedPath,
      createdAt: Date.now(),
      startedAt: 0,
      finishedAt: 0,
      logs: [],
      outputs: [],
      createdNodeIds: [],
      error: null,
    };
    trackJob(job);

    const runPromise = runRoutedGenerateJob(job, {
      args,
      refs,
      assetsDir,
      allowLocalAiFallback,
    }).finally(() => {
      job._promise = null;
    });
    job._promise = runPromise;
    return { job: serializeJob(job), promise: runPromise };
  }

  function startUpscaleJob(payload = {}) {
    const sessionId = sanitizeSessionId(payload.sessionId || "default");
    const sourceNodeId = String(payload.sourceNodeId || "").trim();
    const scale = String(payload.scale || "2k").trim().toLowerCase();
    if (scale !== "2k" && scale !== "4k") {
      throw new Error("超分倍率仅支持 2k 或 4k");
    }
    const state = loadSessionState(sessionId);
    const sourceNode = sourceNodeId ? state.nodes.find((n) => n.id === sourceNodeId) : null;
    const mediaId = String(payload.mediaName || payload.mediaId || sourceNode?.mediaName || "").trim();
    if (!mediaId) {
      throw new Error("该图片缺少 Flow 媒体编号（仅支持对 Flow 生成的图片进行 2K/4K 超清放大）");
    }
    const projectId =
      String(payload.projectId || sourceNode?.projectId || state.settings?.projectId || defaultProjectId).trim();
    const { assetsDir } = ensureSessionDirs(sessionId);
    const args = buildGflowArgs({
      mode: "upscale",
      mediaId,
      scale,
      projectId,
      outDir: assetsDir,
    });

    const jobId = `upscale-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const job = {
      id: jobId,
      sessionId,
      type: "upscale",
      mode: "upscale",
      status: "queued",
      requestedProvider: "gflow",
      provider: "gflow",
      localaiPreset: "",
      fallbackFrom: "",
      fallbackReason: "",
      prompt: `${scale.toUpperCase()} 超清放大`,
      finalPrompt: `${scale.toUpperCase()} 超清放大`,
      model: sourceNode?.model || "nano3",
      aspect: sourceNode?.aspect || "1:1",
      count: 1,
      thinkingLevel: "",
      projectId,
      sourceNodeId,
      refNodeIds: [],
      scale,
      createdAt: Date.now(),
      startedAt: 0,
      finishedAt: 0,
      logs: [],
      outputs: [],
      createdNodeIds: [],
      error: null,
    };
    trackJob(job);

    const runPromise = runUpscaleGflowJob(job, args).finally(() => {
      job._promise = null;
    });
    job._promise = runPromise;
    return { job: serializeJob(job), promise: runPromise };
  }

  function killProcGracefully(child) {
    if (!child) return;
    try {
      child.kill("SIGTERM");
    } catch {}
    const killTimer = setTimeout(() => {
      try {
        if (!child.killed) child.kill("SIGKILL");
      } catch {}
    }, 2000);
    killTimer.unref?.();
  }

  function spawnTrackedGflowProcess(
    job,
    args,
    signal,
    { isVideo = false, timeoutMs = DEFAULT_IMAGE_JOB_TIMEOUT_MS } = {},
  ) {
    return new Promise((resolvePromise, rejectPromise) => {
      if (signal?.aborted) {
        rejectPromise(new Error("用户已取消任务"));
        return;
      }
      appendJobLog(
        job,
        `${isVideo ? "启动视频通道 GFlow" : "启动通道 GFlow"}：gflow ${args.slice(0, 3).join(" ")}`,
      );
      let stdout = "";
      let stderr = "";
      let settled = false;
      let timedOut = false;
      let child;

      try {
        child = spawnFn(gflowBin, args, {
          stdio: ["ignore", "pipe", "pipe"],
          env: { ...process.env },
        });
      } catch (err) {
        rejectPromise(err instanceof Error ? err : new Error(String(err)));
        return;
      }

      activeProcs.set(job.id, child);
      let timeoutTimer = null;
      const cleanup = () => {
        if (timeoutTimer) clearTimeout(timeoutTimer);
        activeProcs.delete(job.id);
        if (signal) signal.removeEventListener("abort", onAbort);
      };

      const finishReject = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        rejectPromise(err);
      };

      const onAbort = () => {
        killProcGracefully(child);
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });

      if (timeoutMs > 0) {
        timeoutTimer = setTimeout(() => {
          timedOut = true;
          appendJobLog(job, `任务执行超过 ${Math.round(timeoutMs / 1000)} 秒，已触发超时中止`);
          killProcGracefully(child);
          finishReject(new Error(`GFlow 任务执行超时（超过 ${Math.round(timeoutMs / 1000)} 秒）`));
        }, timeoutMs);
      }

      const appendBounded = (buf, text) => {
        if (buf.length >= MAX_SUBPROCESS_OUTPUT_BYTES) return buf;
        const next = buf + text;
        return next.length > MAX_SUBPROCESS_OUTPUT_BYTES ? next.slice(-MAX_SUBPROCESS_OUTPUT_BYTES) : next;
      };

      child.stdout?.on("data", (chunk) => {
        const text = chunk.toString("utf8");
        stdout = appendBounded(stdout, text);
        appendJobLog(job, text);
      });
      child.stderr?.on("data", (chunk) => {
        const text = chunk.toString("utf8");
        stderr = appendBounded(stderr, text);
        appendJobLog(job, text);
      });

      child.on("error", (err) => {
        finishReject(err instanceof Error ? err : new Error(String(err)));
      });

      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (timedOut) {
          rejectPromise(new Error(`GFlow 任务执行超时（超过 ${Math.round(timeoutMs / 1000)} 秒）`));
          return;
        }
        if (job.status === "cancelled" || signal?.aborted) {
          rejectPromise(new Error("用户已取消任务"));
          return;
        }
        const parsed = parseGflowJsonOutput(stdout);
        if (isVideo) {
          const rawVideos = extractOutputVideos(parsed);
          if (code !== 0 || rawVideos.length === 0) {
            const detail =
              parsed?.error ||
              parsed?.message ||
              stderr.trim().split(/\r?\n/).slice(-3).join(" | ") ||
              `gflow video 退出码 ${code}`;
            rejectPromise(new Error(detail));
            return;
          }
          resolvePromise({
            ok: true,
            provider: "gflow",
            model: job.model,
            project_id: String(parsed?.project_id || job.projectId || ""),
            videos: rawVideos,
          });
          return;
        }
        const rawImages = extractOutputImages(parsed);
        if (code !== 0 || rawImages.length === 0) {
          const detail =
            parsed?.error ||
            parsed?.message ||
            stderr.trim().split(/\r?\n/).slice(-3).join(" | ") ||
            `gflow 退出码 ${code}`;
          rejectPromise(new Error(detail));
          return;
        }
        resolvePromise({
          ok: true,
          provider: "gflow",
          model: job.model,
          project_id: String(parsed?.project_id || job.projectId || ""),
          images: rawImages,
        });
      });
    });
  }

  function runGflowSubprocess(job, args, signal) {
    return spawnTrackedGflowProcess(job, args, signal, {
      isVideo: false,
      timeoutMs: imageJobTimeoutMs,
    });
  }

  async function persistJobOutputsToCanvas(job, result) {
    const rawImages = extractOutputImages(result);
    if (rawImages.length === 0) {
      throw new Error("未收到任何有效生成图片");
    }

    const outputs = rawImages.map((img) => {
      const normalizedPath = normalizeLocalPath(img.local_path || img.path || "");
      if (!normalizedPath || !existsSync(normalizedPath) || !statSync(normalizedPath).isFile() || statSync(normalizedPath).size === 0) throw new Error("生成结果文件不存在、为空或不可读取，未写入画布");
      const imageHeader = readFileHeaderBytes(normalizedPath, 64);
      const mime = IMAGE_MIME_BY_EXT[extname(normalizedPath).toLowerCase()] || "image/png";
      if (!isValidRasterImageHeader(imageHeader, mime)) throw new Error("生成结果不是有效图片，未写入画布");
      if (normalizedPath) registeredPaths.add(normalizedPath);
      let width = Number(img.dimensions?.width || img.width || 0);
      let height = Number(img.dimensions?.height || img.height || 0);
      if ((!width || !height) && normalizedPath && existsSync(normalizedPath)) {
        const dims = readImageDimensionsFromFile(normalizedPath);
        width = dims.width;
        height = dims.height;
      }
      return {
        path: normalizedPath,
        url: normalizedPath ? buildFileUrl(normalizedPath) : "",
        mediaName: String(img.media_name || img.media_id || img.id || ""),
        width,
        height,
        projectId: String(result?.project_id || job.projectId || ""),
      };
    });

    job.outputs = outputs;
    const effectiveProvider = result.provider || job.provider || "gflow";
    const effectiveModel = result.model || job.model;
    const fallbackFrom = result.fallbackFrom || "";
    const fallbackReason = result.fallbackReason || "";

    job.provider = effectiveProvider;
    job.model = effectiveModel;
    job.fallbackFrom = fallbackFrom;
    job.fallbackReason = fallbackReason;

    const createdIds = [];
    await enqueueSessionWrite(job.sessionId, (state) => {
      if (job.status === "cancelled") { const error = new Error("任务已取消"); error.name = "AbortError"; throw error; }
      const parentNode = job.sourceNodeId
        ? state.nodes.find((n) => n.id === job.sourceNodeId) || null
        : null;
      const firstDims = computeCardGeometry(outputs[0]?.width, outputs[0]?.height);
      const positions = computeNextNodePositions(
        state.nodes,
        parentNode,
        outputs.length,
        firstDims.cardWidth,
        firstDims.cardHeight,
      );

      for (let i = 0; i < outputs.length; i++) {
        const out = outputs[i];
        const geom = computeCardGeometry(out.width, out.height);
        const nodeId = `node-${Date.now()}-${randomUUID().slice(0, 6)}`;
        const node = {
          id: nodeId,
          kind: "image",
          mode: job.mode || job.type || "t2i",
          title:
            job.type === "upscale"
              ? `${(job.scale || "2k").toUpperCase()} 超清版`
              : job.mode === "blend"
                ? (job.prompt || "光影融合").slice(0, 32)
                : (job.prompt || "生成图像").slice(0, 32),
          imagePath: out.path,
          url: out.url,
          mediaName: out.mediaName,
          width: out.width,
          height: out.height,
          x: positions[i].x,
          y: positions[i].y,
          cardWidth: geom.cardWidth,
          cardHeight: geom.cardHeight,
          prompt: job.prompt,
          finalPrompt: job.finalPrompt,
          model: effectiveModel,
          provider: effectiveProvider,
          fallbackFrom,
          fallbackReason,
          aspect: job.aspect,
          thinkingLevel: job.thinkingLevel,
          projectId: out.projectId || job.projectId,
          parentNodeId: job.sourceNodeId || "",
          refNodeIds: job.refNodeIds || [],
          annotatedPath: job.annotatedPath || "",
          scale: job.scale || "",
          createdAt: Date.now(),
        };
        state.nodes.push(node);
        createdIds.push(nodeId);

        if (job.sourceNodeId) {
          state.edges.push({
            id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
            from: job.sourceNodeId,
            to: nodeId,
            kind: job.type === "upscale" ? "upscale" : job.mode === "blend" ? "blend" : "parent",
            prompt: job.prompt,
            model: effectiveModel,
            provider: effectiveProvider,
            createdAt: Date.now(),
          });
        }
        for (const refId of job.refNodeIds || []) {
          if (refId && refId !== job.sourceNodeId) {
            state.edges.push({
              id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
              from: refId,
              to: nodeId,
              kind: job.mode === "blend" ? "blend" : "ref",
              prompt: job.prompt,
              model: effectiveModel,
              provider: effectiveProvider,
              createdAt: Date.now(),
            });
          }
        }
      }
      return state;
    });

    job.createdNodeIds = createdIds;
    job.status = "completed";
    notifyRuntimeChange(job.sessionId);
    job.finishedAt = Date.now();
    appendJobLog(job, `已完成（通道：${effectiveProvider}），新增 ${createdIds.length} 个画布节点`);
  }

  async function runRoutedGenerateJob(job, { args, refs, assetsDir, allowLocalAiFallback }) {
    const controller = new AbortController();
    activeControllers.set(job.id, controller);
    job.status = "running";
    job.startedAt = Date.now();

    const onProgress = (msg) => {
      if (msg) {
        job.progressText = String(msg);
        appendJobLog(job, msg);
      }
    };

    try {
      const result = await executeWithProviderRouter({
        provider: job.requestedProvider,
        hasRefs: Array.isArray(refs) && refs.length > 0,
        usageTracker,
        allowLocalAiFallback,
        signal: controller.signal,
        onProgress,
        execGflow: async () => {
          job.provider = "gflow";
          if (typeof execGflow === "function") {
            return await execGflow({ job, args, refs, outputDir: assetsDir, signal: controller.signal, onProgress });
          }
          return await runGflowSubprocess(job, args, controller.signal);
        },
        execGeminiWeb: async () => {
          job.provider = "gemini-web";
          const configuredMcpUrl = providerConfigStore.loadRaw().browserOsMcpUrl || browserOsMcpUrl;
          const effectiveMcpUrl = await resolveAvailableBrowserOsMcpUrl({
            serverUrl: configuredMcpUrl,
            signal: controller.signal,
          });
          if (!effectiveMcpUrl && typeof execGeminiWeb !== "function") throw new Error("BrowserOS neo 服务未就绪，已停止启动 Gemini 网页任务。");
          if (typeof execGeminiWeb === "function") {
            return await execGeminiWeb({
              job,
              prompt: job.finalPrompt,
              aspect: job.aspect,
              refPaths: refs,
              outputDir: assetsDir,
              signal: controller.signal,
              onProgress,
            });
          }
          return await runGeminiWebImageGeneration({
            prompt: job.finalPrompt,
            aspect: job.aspect,
            refPaths: refs,
            outputDir: assetsDir,
            serverUrl: effectiveMcpUrl,
            signal: controller.signal,
            onProgress,
          });
        },
        execChatGptWeb: async () => {
          job.provider = "chatgpt-web";
          const configuredMcpUrl = providerConfigStore.loadRaw().browserOsMcpUrl || browserOsMcpUrl;
          const effectiveMcpUrl = await resolveAvailableBrowserOsMcpUrl({
            serverUrl: configuredMcpUrl,
            signal: controller.signal,
          });
          if (!effectiveMcpUrl && typeof execChatGptWeb !== "function") throw new Error("BrowserOS neo 服务未就绪，已停止启动 ChatGPT 网页任务。");
          if (typeof execChatGptWeb === "function") {
            return await execChatGptWeb({
              job,
              prompt: job.finalPrompt,
              aspect: job.aspect,
              refPaths: refs,
              outputDir: assetsDir,
              signal: controller.signal,
              onProgress,
            });
          }
          return await runChatGptWebImageGeneration({
            prompt: job.finalPrompt,
            aspect: job.aspect,
            refPaths: refs,
            outputDir: assetsDir,
            serverUrl: effectiveMcpUrl,
            signal: controller.signal,
            onProgress,
          });
        },
        execOpenAiCompat: async () => {
          job.provider = "openai-compat";
          const profile = providerConfigStore.getActiveOpenAiProfile(job.openaiProfileId);
          if (typeof execOpenAiCompat === "function") {
            return await execOpenAiCompat({
              job,
              prompt: job.finalPrompt,
              aspect: job.aspect,
              count: job.count,
              refPaths: refs,
              profile,
              outputDir: assetsDir,
              signal: controller.signal,
              onProgress,
            });
          }
          return await runOpenAiCompatImageGeneration({
            prompt: job.finalPrompt,
            aspect: job.aspect,
            count: job.count,
            refPaths: refs,
            profile,
            outputDir: assetsDir,
            signal: controller.signal,
            onProgress,
          });
        },
        allowOpenAiFallback: Boolean(providerConfigStore.getActiveOpenAiProfile(job.openaiProfileId)?.apiKey),
        execLocalAi: async () => {
          job.provider = "localai";
          if (typeof execLocalAi === "function") {
            return await execLocalAi({
              job,
              prompt: job.finalPrompt,
              aspect: job.aspect,
              refPaths: refs,
              preset: job.localaiPreset,
              outputDir: assetsDir,
              signal: controller.signal,
              onProgress,
            });
          }
          return await runLocalAiImageGeneration({
            prompt: job.finalPrompt,
            aspect: job.aspect,
            refPaths: refs,
            preset: job.localaiPreset,
            outputDir: assetsDir,
            brokerPath: localAiBrokerPath,
            execFileFn,
            signal: controller.signal,
            onProgress,
          });
        },
      });

      if (job.status === "cancelled" || controller.signal.aborted) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
        cleanupOrphanAnnotatedAsset(job);
        return serializeJob(job);
      }

      await persistJobOutputsToCanvas(job, result);
    } catch (err) {
      if (job.status === "cancelled" || controller.signal.aborted || isAbortError(err)) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
      } else {
        job.status = "failed";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = Date.now();
        const detail = err instanceof Error ? err.message : String(err);
        job.error = detail.startsWith("生成失败：") || detail.startsWith("智能接力失败：") ? detail : `生成失败：${detail}`;
        appendJobLog(job, job.error);
      }
      cleanupOrphanAnnotatedAsset(job);
    } finally {
      activeControllers.delete(job.id);
      pruneFinishedJobs();
    }
    return serializeJob(job);
  }

  async function runUpscaleGflowJob(job, args) {
    const controller = new AbortController();
    activeControllers.set(job.id, controller);
    job.status = "running";
    job.startedAt = Date.now();
    try {
      const result =
        typeof execGflow === "function"
          ? await execGflow({ job, args, refs: [], signal: controller.signal })
          : await runGflowSubprocess(job, args, controller.signal);
      if (job.status === "cancelled" || controller.signal.aborted) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
        return serializeJob(job);
      }
      await persistJobOutputsToCanvas(job, { ...result, provider: "gflow" });
    } catch (err) {
      if (job.status === "cancelled" || controller.signal.aborted) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
      } else {
        job.status = "failed";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = Date.now();
        job.error = `生成失败：${err instanceof Error ? err.message : String(err)}`;
        appendJobLog(job, job.error);
      }
    } finally {
      activeControllers.delete(job.id);
      pruneFinishedJobs();
    }
    return serializeJob(job);
  }

  function extractOutputImages(parsed) {
    if (!parsed || typeof parsed !== "object") return [];
    if (Array.isArray(parsed.images) && parsed.images.length > 0) {
      return parsed.images.filter((img) => img && (img.local_path || img.path));
    }
    if (parsed.local_path || parsed.path) {
      return [parsed];
    }
    if (parsed.image && (parsed.image.local_path || parsed.image.path)) {
      return [parsed.image];
    }
    return [];
  }

  function extractOutputVideos(parsed) {
    if (!parsed || typeof parsed !== "object") return [];
    if (parsed.video && (parsed.video.local_path || parsed.video.path)) {
      return [parsed.video];
    }
    if (Array.isArray(parsed.videos) && parsed.videos.length > 0) {
      return parsed.videos.filter((v) => v && (v.local_path || v.path));
    }
    if (parsed.local_path || parsed.path) {
      return [parsed];
    }
    return [];
  }

  function runVideoGflowSubprocess(job, args, signal) {
    return spawnTrackedGflowProcess(job, args, signal, {
      isVideo: true,
      timeoutMs: videoJobTimeoutMs,
    });
  }

  async function persistVideoOutputsToCanvas(job, result) {
    const rawVideos = extractOutputVideos(result);
    if (rawVideos.length === 0) {
      throw new Error("未收到任何有效生成视频");
    }
    const outputs = rawVideos.map((vid) => {
      const normalizedPath = normalizeLocalPath(vid.local_path || vid.path || "");
      if (!normalizedPath || !existsSync(normalizedPath) || !statSync(normalizedPath).isFile() || statSync(normalizedPath).size === 0) throw new Error("生成视频文件不存在或为空，未写入画布");
      const videoHeader = readFileHeaderBytes(normalizedPath, 64);
      const videoMime = VIDEO_MIME_BY_EXT[extname(normalizedPath).toLowerCase()] || "";
      if (!isValidVideoHeader(videoHeader, videoMime)) throw new Error("生成结果不是有效 MP4 视频，未写入画布");
      if (normalizedPath) registeredPaths.add(normalizedPath);
      return {
        path: normalizedPath,
        url: normalizedPath ? buildFileUrl(normalizedPath) : "",
        duration: Number(vid.duration || job.duration || 5),
        mediaName: String(vid.media_name || vid.media_id || vid.id || ""),
        projectId: String(result?.project_id || job.projectId || ""),
      };
    });

    job.outputs = outputs;
    const createdIds = [];
    await enqueueSessionWrite(job.sessionId, (state) => {
      if (job.status === "cancelled") { const error = new Error("任务已取消"); error.name = "AbortError"; throw error; }
      const parentNode = job.sourceNodeId
        ? state.nodes.find((n) => n.id === job.sourceNodeId) || null
        : null;
      const isPortrait = job.aspect === "9:16";
      const cardWidth = isPortrait ? 240 : 340;
      const cardHeight = isPortrait ? 408 : 230;
      const positions = computeNextNodePositions(
        state.nodes,
        parentNode,
        outputs.length,
        cardWidth,
        cardHeight,
      );

      for (let i = 0; i < outputs.length; i++) {
        const out = outputs[i];
        const nodeId = `video-${Date.now()}-${randomUUID().slice(0, 6)}`;
        const node = {
          id: nodeId,
          kind: "video",
          mode: "i2v",
          title: (job.prompt || "图生视频").slice(0, 32),
          videoPath: out.path,
          imagePath: "",
          url: out.url,
          mediaName: out.mediaName,
          duration: out.duration,
          model: job.model,
          provider: "gflow",
          aspect: job.aspect,
          width: isPortrait ? 720 : 1280,
          height: isPortrait ? 1280 : 720,
          x: positions[i].x,
          y: positions[i].y,
          cardWidth,
          cardHeight,
          prompt: job.prompt,
          projectId: out.projectId || job.projectId,
          parentId: job.sourceNodeId || "",
          parentNodeId: job.sourceNodeId || "",
          endParentId: job.endNodeId || "",
          createdAt: Date.now(),
        };
        state.nodes.push(node);
        createdIds.push(nodeId);

        if (job.sourceNodeId) {
          state.edges.push({
            id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
            from: job.sourceNodeId,
            to: nodeId,
            kind: "video",
            role: "start",
            prompt: job.prompt,
            model: job.model,
            provider: "gflow",
            createdAt: Date.now(),
          });
        }
        if (job.endNodeId && job.endNodeId !== job.sourceNodeId) {
          state.edges.push({
            id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
            from: job.endNodeId,
            to: nodeId,
            kind: "video",
            role: "end",
            prompt: job.prompt,
            model: job.model,
            provider: "gflow",
            createdAt: Date.now(),
          });
        }
      }
      return state;
    });

    job.createdNodeIds = createdIds;
    job.status = "completed";
    notifyRuntimeChange(job.sessionId);
    job.finishedAt = Date.now();
    appendJobLog(job, `视频生成完成，新增 ${createdIds.length} 个视频节点`);
  }

  async function runVideoGflowJob(job, args) {
    const controller = new AbortController();
    activeControllers.set(job.id, controller);
    job.status = "running";
    job.startedAt = Date.now();
    try {
      const result =
        typeof execGflowVideo === "function"
          ? await execGflowVideo({ job, args, signal: controller.signal })
          : await runVideoGflowSubprocess(job, args, controller.signal);
      if (job.status === "cancelled" || controller.signal.aborted) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
        return serializeJob(job);
      }
      await persistVideoOutputsToCanvas(job, result);
    } catch (err) {
      if (job.status === "cancelled" || controller.signal.aborted) {
        job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = job.finishedAt || Date.now();
      } else {
        job.status = "failed";
    notifyRuntimeChange(job.sessionId);
        job.finishedAt = Date.now();
        job.error = `视频生成失败：${err instanceof Error ? err.message : String(err)}`;
        appendJobLog(job, job.error);
      }
    } finally {
      activeControllers.delete(job.id);
      pruneFinishedJobs();
    }
    return serializeJob(job);
  }

  function startVideoJob(payload = {}) {
    pruneFinishedJobs();
    const sessionId = sanitizeSessionId(payload.sessionId || "default");
    const state = loadSessionState(sessionId);
    const startNodeId = String(payload.startNodeId || payload.sourceNodeId || "").trim();
    const endNodeId = String(payload.endNodeId || "").trim();
    const startNode = startNodeId ? state.nodes.find((n) => n.id === startNodeId) || null : null;
    const endNode = endNodeId ? state.nodes.find((n) => n.id === endNodeId) || null : null;

    const rawStart = String(payload.startImagePath || startNode?.imagePath || "").trim();
    if (!rawStart) throw new Error("缺少首帧图片路径");
    const startCheck = checkPathAllowedForRead(rawStart, sessionId);
    if (!startCheck.ok) throw new Error(startCheck.reason);
    if (!existsSync(startCheck.path)) throw new Error("首帧图片文件不存在");

    let cleanEndPath = "";
    const rawEnd = String(payload.endImagePath || endNode?.imagePath || "").trim();
    if (rawEnd) {
      const endCheck = checkPathAllowedForRead(rawEnd, sessionId);
      if (!endCheck.ok) throw new Error(endCheck.reason);
      if (!existsSync(endCheck.path)) throw new Error("尾帧图片文件不存在");
      cleanEndPath = endCheck.path;
    }

    const prompt = String(payload.prompt || "").trim();
    if (!prompt) throw new Error("视频动作描述不能为空");

    const model = normalizeVideoModel(payload.model || "omni-1.2-flash");
    const aspect = normalizeVideoAspect(payload.aspect || "16:9");
    const duration = normalizeVideoDuration(payload.duration ?? 5, model, Boolean(cleanEndPath));
    const projectId =
      payload.projectId !== undefined
        ? String(payload.projectId || "").trim()
        : String(state.settings?.projectId || defaultProjectId).trim();

    const args = buildGflowVideoArgs({
      prompt,
      startImagePath: startCheck.path,
      endImagePath: cleanEndPath,
      model,
      aspect,
      duration,
      projectId,
    });

    const jobId = `video-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const job = {
      id: jobId,
      sessionId,
      type: "video",
      mode: "i2v",
      status: "queued",
      requestedProvider: "gflow",
      provider: "gflow",
      localaiPreset: "",
      openaiProfileId: "",
      fallbackFrom: "",
      fallbackReason: "",
      prompt,
      finalPrompt: prompt,
      model,
      aspect,
      duration,
      count: 1,
      thinkingLevel: "",
      projectId,
      sourceNodeId: startNodeId,
      endNodeId,
      refNodeIds: endNodeId ? [endNodeId] : [],
      scale: "",
      createdAt: Date.now(),
      startedAt: 0,
      finishedAt: 0,
      logs: [],
      outputs: [],
      createdNodeIds: [],
      error: null,
    };
    trackJob(job);

    const runPromise = runVideoGflowJob(job, args).finally(() => {
      job._promise = null;
    });
    job._promise = runPromise;
    return { job: serializeJob(job), promise: runPromise };
  }

  function buildCanvasSummary(sessionId) {
    const safeId = sanitizeSessionId(sessionId || "default");
    const state = loadSessionState(safeId);
    const activeJobs = listJobs(safeId).filter((j) => j.status === "queued" || j.status === "running");
    const nodes = (state.nodes || []).map((n) => ({
      id: n.id,
      kind: n.kind || "image",
      title: n.title || "",
      path: isTextNode(n) ? "" : n.kind === "video" ? n.videoPath || "" : n.imagePath || "",
      prompt: String(n.prompt || "").slice(0, 400),
      aspect: n.aspect || "",
      locked: Boolean(n.locked),
      zIndex: Number.isFinite(Number(n.zIndex)) ? Number(n.zIndex) : 0,
      text: isTextNode(n) ? String(n.text || "").slice(0, 1000) : "",
      bgColor: n.kind === "note" ? String(n.bgColor || "") : "",
      annotatedPreviewPath: n.annotatedPreviewPath || "",
      ...summarizeNodeAnnotations(n.annotations),
      width: Number(n.width) || 0,
      height: Number(n.height) || 0,
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      cardWidth: Number(n.cardWidth) || 280,
      cardHeight: Number(n.cardHeight) || 280,
      model: n.model || "",
      provider: n.provider || "",
      duration: Number(n.duration) || 0,
      isRef: Boolean(n.isRef),
      isCutout: Boolean(n.isCutout),
      pixelLocked: Boolean(n.pixelLocked),
      parentId: n.parentId || n.parentNodeId || "",
      endParentId: n.endParentId || "",
    }));
    const frames = (state.frames || []).map((f) => ({
      id: f.id,
      title: f.title || "画板",
      x: Number(f.x) || 0,
      y: Number(f.y) || 0,
      width: Number(f.width) || 400,
      height: Number(f.height) || 320,
      color: f.color || "",
    }));
    const edges = (state.edges || []).map((e) => ({
      id: e.id,
      from: e.from,
      to: e.to,
      kind: e.kind || "parent",
      role: e.role || "",
    }));
    return {
      sessionId: safeId,
      nodeCount: nodes.length,
      imageCount: nodes.filter((n) => n.kind !== "video" && !isTextNode(n)).length,
      videoCount: nodes.filter((n) => n.kind === "video").length,
      noteCount: nodes.filter(isTextNode).length,
      totalAnnotationCount: nodes.reduce((total, n) => total + n.annotationCount, 0),
      unresolvedAnnotationCount: nodes.reduce((total, n) => total + n.unresolvedAnnotationCount, 0),
      frameCount: frames.length,
      edgeCount: edges.length,
      activeJobCount: activeJobs.length,
      nodes,
      frames,
      edges,
      activeJobs,
    };
  }

  async function arrangeCanvasNodes(sessionId, { nodeIds = [], cols = 0, gapX = 56, gapY = 56, startX = 100, startY = 100 } = {}) {
    const safeId = sanitizeSessionId(sessionId || "default");
    const targetSet = Array.isArray(nodeIds) && nodeIds.length > 0 ? new Set(nodeIds.map((x) => String(x))) : null;
    let arrangedCount = 0;

    const updatedState = await enqueueSessionWrite(safeId, (state) => {
      const targets = state.nodes.filter((n) => n.locked !== true && (!targetSet || targetSet.has(n.id)));
      if (targets.length === 0) return state;

      // 保持稳定顺序（按当前 y 再 x，或创建时间）
      targets.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));

      const colCount =
        Number(cols) > 0
          ? Number(cols)
          : Math.min(4, Math.max(2, Math.ceil(Math.sqrt(targets.length))));

      let curX = startX;
      let curY = startY;
      let rowMaxH = 0;
      const posById = new Map();

      for (let i = 0; i < targets.length; i++) {
        const n = targets[i];
        const colIdx = i % colCount;
        if (colIdx === 0 && i > 0) {
          curX = startX;
          curY += rowMaxH + gapY;
          rowMaxH = 0;
        }
        const cw = Number(n.cardWidth) || 280;
        let ch = Number(n.cardHeight) || 280;
        if (n.kind !== "video" && !isTextNode(n) && Number(n.width) > 0 && Number(n.height) > 0) {
          ch = Math.max(120, Math.min(480, Math.round(cw * (Number(n.height) / Number(n.width)))));
        }
        posById.set(n.id, { x: Math.round(curX), y: Math.round(curY) });
        curX += cw + gapX;
        rowMaxH = Math.max(rowMaxH, ch);
      }

      arrangedCount = posById.size;
      state.nodes = state.nodes.map((n) => {
        const pos = posById.get(n.id);
        return pos ? { ...n, x: pos.x, y: pos.y } : n;
      });
      return state;
    });

    return { ok: true, nodes: updatedState.nodes, arrangedCount, stateRevision: updatedState.stateRevision, state: updatedState };
  }

  async function exportNodesToZip({ sessionId = "default", nodeIds = [], title = "banana-canvas-export", reveal = true } = {}) {
    const safeId = sanitizeSessionId(sessionId);
    const state = loadSessionState(safeId);
    const idSet = Array.isArray(nodeIds) && nodeIds.length > 0 ? new Set(nodeIds.map((x) => String(x))) : null;
    const selectedNodes = idSet
      ? state.nodes.filter((n) => idSet.has(n.id))
      : state.nodes;

    if (selectedNodes.length === 0) {
      return { ok: false, status: 400, error: "没有可导出的画布节点" };
    }

    const filePaths = [];
    for (const n of selectedNodes) {
      if (isTextNode(n)) continue;
      const rawPath = n.kind === "video" ? n.videoPath : n.imagePath;
      if (!rawPath) continue;
      const check = checkPathAllowedForRead(rawPath, safeId);
      if (!check.ok) {
        return { ok: false, status: 403, error: check.reason };
      }
      if (!existsSync(check.path)) {
        return { ok: false, status: 404, error: `素材文件不存在：${basename(check.path)}` };
      }
      const fileStat = statSync(check.path);
      if (!fileStat.isFile() || fileStat.size === 0) return { ok: false, status: 400, error: `素材文件为空或无效：${basename(check.path)}` };
      if (n.kind === "video") {
        const head = readFileHeaderBytes(check.path, 64);
        if (!isValidVideoHeader(head, check.mime)) return { ok: false, status: 400, error: `视频文件无效：${basename(check.path)}` };
      } else if (check.mime === "image/svg+xml") {
        const svg = readFileSync(check.path, "utf8");
        if (!isValidSvgDocument(svg, { requireClosingTag: true })) return { ok: false, status: 400, error: `SVG 文件无效：${basename(check.path)}` };
      } else if (!isValidRasterImageHeader(readFileHeaderBytes(check.path, 64), check.mime)) {
        return { ok: false, status: 400, error: `图片文件无效：${basename(check.path)}` };
      }
      if (!filePaths.includes(check.path)) {
        filePaths.push(check.path);
      }
    }

    if (filePaths.length === 0) {
      return { ok: false, status: 400, error: "选中节点不包含可导出的本地图片或视频文件" };
    }

    const safeTitle =
      String(title || "banana-canvas-export")
        .trim()
        .replace(/[\/\\:*?"<>|\s]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "banana-canvas-export";
    const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    mkdirSync(downloadsDir, { recursive: true });
    const zipPath = join(downloadsDir, `${safeTitle}-${ts}-${randomUUID().slice(0, 8)}.zip`);

    if (typeof execZip === "function") {
      await execZip({ zipPath, filePaths, title: safeTitle });
    } else {
      const stagingDir = mkdtempSync(join(tmpdir(), "dbc-zip-stage-"));
      try {
        const usedNames = new Set();
        const stagedPaths = [];
        for (const srcPath of filePaths) {
          const entryName = buildDisambiguatedFileName(basename(srcPath), usedNames);
          usedNames.add(entryName.toLowerCase());
          const destPath = join(stagingDir, entryName);
          try {
            linkSync(srcPath, destPath);
          } catch {
            copyFileSync(srcPath, destPath);
          }
          stagedPaths.push(destPath);
        }
        await new Promise((resolvePromise, rejectPromise) => {
          execFileFn("zip", ["-j", zipPath, "--", ...stagedPaths], { timeout: 30_000 }, (err, _stdout, stderr) => {
            if (err) {
              rejectPromise(new Error(String(stderr || err.message || "打包 ZIP 失败").trim()));
            } else {
              resolvePromise();
            }
          });
        });
      } finally {
        rmSync(stagingDir, { recursive: true, force: true });
      }
    }

    if (reveal !== false) {
      try {
        await revealFn(zipPath);
      } catch {}
    }

    return { ok: true, status: 200, zipPath, fileCount: filePaths.length };
  }

  function cancelJob(jobId) {
    const job = jobs.get(String(jobId || ""));
    if (!job) return { ok: false, error: "未找到对应的任务" };
    if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
      return { ok: true, job: serializeJob(job) };
    }
    job.status = "cancelled";
    notifyRuntimeChange(job.sessionId);
    notifyRuntimeChange(job.sessionId);
    job.finishedAt = Date.now();
    job.error = "用户已取消任务";
    appendJobLog(job, "用户主动取消任务");
    const ctrl = activeControllers.get(job.id);
    if (ctrl) {
      try {
        ctrl.abort(new Error("用户已取消任务"));
      } catch {}
      activeControllers.delete(job.id);
    }
    const proc = activeProcs.get(job.id);
    if (proc) {
      try {
        proc.kill("SIGTERM");
        const killTimer = setTimeout(() => {
          try {
            if (!proc.killed) proc.kill("SIGKILL");
          } catch {}
        }, 2000);
        killTimer.unref?.();
      } catch {}
      activeProcs.delete(job.id);
    }
    return { ok: true, job: serializeJob(job) };
  }

  function getJob(jobId) {
    return serializeJob(jobs.get(String(jobId || "")));
  }

  function listJobs(sessionId) {
    const safeId = sessionId ? sanitizeSessionId(sessionId) : "";
    const list = [];
    for (const job of jobs.values()) {
      if (!safeId || job.sessionId === safeId) {
        list.push(serializeJob(job));
      }
    }
    list.sort((a, b) => b.createdAt - a.createdAt);
    return list.slice(0, 50);
  }

  async function handleHealth(req, res) {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      return sendJson(res, 405, { ok: false, error: "仅支持 GET 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const result = await checkHealth();
    return sendJson(res, 200, result);
  }

  function safeParseRequestUrl(req) {
    try {
      return new URL(req.url || "/", "http://127.0.0.1");
    } catch {
      return null;
    }
  }

  async function handleState(req, res) {
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const method = (req.method || "GET").toUpperCase();
    const parsedUrl = safeParseRequestUrl(req);
    if (!parsedUrl) return sendJson(res, 400, { ok: false, error: "无效的请求地址" });

    if (method === "GET") {
      const sessionId = sanitizeSessionId(parsedUrl.searchParams.get("sessionId") || "default");
      try { return sendJson(res, 200, { ok: true, state: loadSessionState(sessionId) }); }
      catch (err) { return sendJson(res, err?.status || 500, { ok: false, code: err?.code || "CANVAS_STATE_ERROR", error: err.message }); }
    }

    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        const sessionId = sanitizeSessionId(
          body.sessionId || parsedUrl.searchParams.get("sessionId") || "default",
        );
        const saved = await enqueueSessionWrite(sessionId, (current) => {
          if (body.expectedRevision == null && (current.nodes?.length || current.edges?.length || current.frames?.length)) {
            const error = new Error("画布已存在内容，旧客户端未提供版本号，请重新加载后再保存。");
            error.status = 409; error.code = "CANVAS_REVISION_REQUIRED"; throw error;
          }
          return ({
          ...current,
          viewport: body.viewport && typeof body.viewport === "object" ? body.viewport : current.viewport,
          nodes: Array.isArray(body.nodes) ? body.nodes : current.nodes,
          edges: Array.isArray(body.edges) ? body.edges : current.edges,
          frames: Array.isArray(body.frames) ? body.frames : current.frames,
          settings:
            body.settings && typeof body.settings === "object"
              ? { ...current.settings, ...body.settings }
              : current.settings,
          });
        }, body.expectedRevision ?? null);
        return sendJson(res, 200, { ok: true, state: saved });
      } catch (err) {
        return sendJson(res, err?.status || 400, { ok: false, code: err?.code || "CANVAS_STATE_ERROR", error: err instanceof Error ? err.message : String(err) });
      }
    }

    return sendJson(res, 405, { ok: false, error: "仅支持 GET 或 POST 请求" });
  }

  async function handleAnnotationsSave(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });

    let savedPreview;
    let updatedNode;
    let updatedState;
    try {
      const body = await readJsonBody(req);
      const nodeId = typeof body?.nodeId === "string" ? body.nodeId.trim() : "";
      if (!nodeId) return sendJson(res, 400, { ok: false, error: "请提供节点 ID" });
      const sessionId = sanitizeSessionId(body.sessionId || "default");
      const annotations = sanitizeNodeAnnotations(body.annotations);
      const preview = body.annotatedPreviewDataUrl;
      updatedState = await enqueueSessionWrite(sessionId, (state) => {
        const node = state.nodes.find((n) => n?.id === nodeId);
        if (!node) {
          const error = new Error("未找到目标画布节点");
          error.status = 404;
          throw error;
        }
        // 在同一写入队列内先校验版本和节点，再创建预览文件。
        if (annotations.length && preview != null && typeof preview !== "string") {
          throw new Error("预览图必须是图片 DataURL");
        }
        if (annotations.length && preview?.trim()) {
          savedPreview = saveDataUrlToAssets(sessionId, preview.trim(), "annotated-review");
        }
        const keepPreview = annotations.length > 0 && body.clearPreview !== true;
        node.annotations = annotations;
        node.annotatedPreviewPath = savedPreview?.path ?? (keepPreview ? node.annotatedPreviewPath || "" : "");
        node.annotatedPreviewUrl = savedPreview?.url ?? (keepPreview ? node.annotatedPreviewUrl || "" : "");
        node.annotationsUpdatedAt = Date.now();
        updatedNode = node;
        return state;
      }, body.expectedRevision ?? null);
    } catch (err) {
      if (savedPreview) cleanupOrphanAnnotatedAsset({ annotatedPath: savedPreview.path });
      return sendJson(res, err?.status || (err?.code ? 500 : 400), {
        ok: false,
        code: err?.code || "CANVAS_ANNOTATIONS_ERROR",
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return sendJson(res, 200, {
      ok: true,
      node: updatedNode,
      annotatedPreviewPath: updatedNode.annotatedPreviewPath,
      annotatedPreviewUrl: updatedNode.annotatedPreviewUrl,
      stateRevision: updatedState.stateRevision,
      state: updatedState,
    });
  }

  async function handleUpload(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const sessionId = sanitizeSessionId(body.sessionId || "default");
      let saved;
      if (body.dataUrl) {
        saved = saveDataUrlToAssets(sessionId, body.dataUrl, "upload");
      } else if (body.localPath) {
        saved = registerLocalImage(sessionId, body.localPath, "local");
      } else if (body.path) {
        saved = copyLocalImageToAssets(sessionId, body.path, "import");
      } else {
        return sendJson(res, 400, { ok: false, error: "请提供 dataUrl、localPath 或本地图片绝对路径" });
      }
      return sendJson(res, 200, { ok: true, ...saved });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  function handleFile(req, res) {
    const sendText = (status, text) => {
      res.writeHead(status, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(text);
    };
    if ((req.method || "GET").toUpperCase() !== "GET") return sendText(405, "仅支持 GET 请求");
    if (!isAllowedOrigin(req)) return sendText(403, "拒绝跨站访问");
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
    } catch {
      return sendText(400, "请求地址无效");
    }
    const rawPath = parsedUrl.searchParams.get("path") || "";
    const sessionIdHint = parsedUrl.searchParams.get("sessionId") || "";
    const check = checkPathAllowedForRead(rawPath, sessionIdHint);
    if (!check.ok) return sendText(403, check.reason);
    if (!existsSync(check.path)) return sendText(404, "媒体文件不存在");
    try {
      const st = statSync(check.path);
      if (!st.isFile()) return sendText(403, "目标不是有效文件");
      const totalSize = st.size;
      const rangeHeader = String(req.headers?.range || "").trim();

      if (rangeHeader && /^bytes=/i.test(rangeHeader)) {
        const rangeSpec = rangeHeader.replace(/^bytes=/i, "").split(",")[0].trim();
        const [rawStart, rawEnd] = rangeSpec.split("-");
        let start;
        let end;
        if (rawStart === "" && rawEnd !== "") {
          const suffixLen = Number.parseInt(rawEnd, 10);
          if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
            res.writeHead(416, { "Content-Range": `bytes */${totalSize}` });
            res.end();
            return;
          }
          start = Math.max(0, totalSize - suffixLen);
          end = totalSize - 1;
        } else {
          start = Number.parseInt(rawStart, 10);
          end = rawEnd === "" ? totalSize - 1 : Number.parseInt(rawEnd, 10);
        }

        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          start < 0 ||
          end >= totalSize ||
          start > end
        ) {
          res.writeHead(416, { "Content-Range": `bytes */${totalSize}` });
          res.end();
          return;
        }

        const pipeStream = (stream) => {
          let closed = false;
          const cleanupStream = () => {
            if (closed) return;
            closed = true;
            try {
              stream.destroy();
            } catch {}
          };
          res.on("close", cleanupStream);
          stream.on("error", () => {
            cleanupStream();
            if (!res.headersSent) {
              sendText(500, "读取媒体文件流失败");
            } else {
              try {
                res.end();
              } catch {}
            }
          });
          stream.pipe(res);
        };

        const chunkLen = end - start + 1;
        const baseHeaders = {
          "Content-Type": check.mime,
          "X-Content-Type-Options": "nosniff",
          ...(check.mime === "image/svg+xml"
            ? { "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" }
            : {}),
        };
        res.writeHead(206, {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkLen),
          "Cache-Control": "private, max-age=3600",
        });
        pipeStream(createReadStream(check.path, { start, end }));
        return;
      }

      res.writeHead(200, {
        "Content-Type": check.mime,
        "X-Content-Type-Options": "nosniff",
        ...(check.mime === "image/svg+xml"
          ? { "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" }
          : {}),
        "Accept-Ranges": "bytes",
        "Content-Length": String(totalSize),
        "Cache-Control": "private, max-age=3600",
      });
      const fullStream = createReadStream(check.path);
      res.on("close", () => {
        try {
          fullStream.destroy();
        } catch {}
      });
      fullStream.on("error", () => {
        try {
          fullStream.destroy();
        } catch {}
        if (!res.headersSent) {
          sendText(500, "读取媒体文件流失败");
        } else {
          try {
            res.end();
          } catch {}
        }
      });
      fullStream.pipe(res);
    } catch (err) {
      return sendText(500, `读取媒体文件失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function handleGenerate(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const { job } = startGenerateJob(body);
      return sendJson(res, 202, { ok: true, job });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  function handleJob(req, res) {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      return sendJson(res, 405, { ok: false, error: "仅支持 GET 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const parsedUrl = safeParseRequestUrl(req);
    if (!parsedUrl) return sendJson(res, 400, { ok: false, error: "无效的请求地址" });
    const id = parsedUrl.searchParams.get("id") || "";
    const job = getJob(id);
    if (!job) return sendJson(res, 404, { ok: false, error: "未找到该任务" });
    return sendJson(res, 200, { ok: true, job });
  }

  function handleJobs(req, res) {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      return sendJson(res, 405, { ok: false, error: "仅支持 GET 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const parsedUrl = safeParseRequestUrl(req);
    if (!parsedUrl) return sendJson(res, 400, { ok: false, error: "无效的请求地址" });
    const sessionId = parsedUrl.searchParams.get("sessionId") || "";
    return sendJson(res, 200, { ok: true, jobs: listJobs(sessionId) });
  }

  async function handleJobCancel(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
      const id = body.id || parsedUrl.searchParams.get("id") || "";
      const result = cancelJob(id);
      return sendJson(res, result.ok ? 200 : 404, result);
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleUpscale(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const { job } = startUpscaleJob(body);
      return sendJson(res, 202, { ok: true, job });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleReveal(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
      const rawPath = body.path || parsedUrl.searchParams.get("path") || "";
      const check = checkPathAllowedForRead(rawPath, body.sessionId || "");
      if (!check.ok) return sendJson(res, 403, { ok: false, error: check.reason });
      if (!existsSync(check.path)) return sendJson(res, 404, { ok: false, error: "图片文件不存在" });
      const opened = await revealFn(check.path);
      return sendJson(res, opened.ok ? 200 : 500, opened.ok ? { ok: true, path: check.path } : opened);
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleSaveToWorkspace(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const check = checkPathAllowedForRead(body.path || "", body.sessionId || "");
      if (!check.ok) return sendJson(res, 403, { ok: false, error: check.reason });
      if (!existsSync(check.path)) return sendJson(res, 404, { ok: false, error: "源图片文件不存在" });
      const targetDir = normalizeLocalPath(body.workspaceDir || "");
      if (!targetDir) return sendJson(res, 400, { ok: false, error: "请提供有效的目标工作区目录绝对路径" });
      if (isBlockedWorkspaceDir(targetDir)) {
        return sendJson(res, 403, { ok: false, error: "禁止将文件保存到敏感系统或凭据目录" });
      }
      mkdirSync(targetDir, { recursive: true });
      const realTargetDir = safeRealpath(targetDir) || targetDir;
      if (isBlockedWorkspaceDir(realTargetDir)) {
        return sendJson(res, 403, { ok: false, error: "目标工作区目录解析到敏感路径，已拒绝写入" });
      }
      const rawFileName = String(body.fileName || basename(check.path))
        .replace(/[\/\\:*?"<>|\x00-\x1f]/g, "_")
        .replace(/^\.+$/, "");
      const ext = extname(check.path) || ".png";
      const baseSafe = rawFileName || `export-${Date.now()}`;
      const finalName = extname(baseSafe) ? baseSafe : `${baseSafe}${ext}`;
      const destPath = resolve(targetDir, finalName);
      const realDestPath = resolve(realTargetDir, finalName);
      if (!isSubPath(targetDir, destPath) || !isSubPath(realTargetDir, realDestPath) || isBlockedSensitivePath(destPath) || isBlockedSensitivePath(realDestPath)) {
        return sendJson(res, 403, { ok: false, error: "目标文件名非法，禁止越界写入工作区之外" });
      }
      try {
        if (existsSync(destPath) && lstatSync(destPath).isSymbolicLink()) {
          return sendJson(res, 403, { ok: false, error: "目标位置存在符号链接，禁止穿透覆写" });
        }
      } catch {}
      copyFileSync(safeRealpath(check.path) || check.path, destPath);
      return sendJson(res, 200, { ok: true, sourcePath: check.path, destPath });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleProvidersConfig(req, res) {
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const method = (req.method || "GET").toUpperCase();
    if (method === "GET") {
      return sendJson(res, 200, { ok: true, config: providerConfigStore.getPublicConfig() });
    }
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        const saved = providerConfigStore.save(body || {});
        return sendJson(res, 200, { ok: true, config: saved });
      } catch (err) {
        return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    }
    return sendJson(res, 405, { ok: false, error: "仅支持 GET 或 POST 请求" });
  }

  async function runCutoutSubprocess(inputPath, outputPath, despill = true, signal = null) {
    if (signal?.aborted) {
      throw new Error("用户已取消离线抠图任务");
    }
    if (typeof execCutout === "function") {
      try {
        await execCutout({ inputPath, outputPath, despill: Boolean(despill), cutoutBin, signal });
      } catch (err) {
        try {
          if (existsSync(outputPath)) unlinkSync(outputPath);
        } catch {}
        throw err;
      }
      return;
    }
    const cliArgs = ["--input", inputPath, "--output", outputPath];
    if (despill) cliArgs.push("--despill");

    let hasExecBit = false;
    try {
      hasExecBit = Boolean(statSync(cutoutBin).mode & 0o111);
    } catch {}

    const cmd = hasExecBit ? cutoutBin : "python3";
    const spawnArgs = hasExecBit ? cliArgs : [cutoutBin, ...cliArgs];
    const procKey = `cutout-${Date.now()}-${randomUUID().slice(0, 6)}`;

    await new Promise((resolvePromise, rejectPromise) => {
      let stderr = "";
      let settled = false;
      let timedOut = false;
      let child;
      try {
        child = spawnFn(cmd, spawnArgs, {
          stdio: ["ignore", "pipe", "pipe"],
          env: { ...process.env },
        });
      } catch (err) {
        rejectPromise(err instanceof Error ? err : new Error(String(err)));
        return;
      }

      activeProcs.set(procKey, child);
      let timeoutTimer = null;
      const cleanupProc = () => {
        if (timeoutTimer) clearTimeout(timeoutTimer);
        activeProcs.delete(procKey);
        if (signal) signal.removeEventListener("abort", onAbort);
      };
      const cleanupPartial = () => {
        try {
          if (existsSync(outputPath)) unlinkSync(outputPath);
        } catch {}
      };
      const onAbort = () => {
        killProcGracefully(child);
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });

      if (cutoutTimeoutMs > 0) {
        timeoutTimer = setTimeout(() => {
          if (settled) return;
          settled = true;
          timedOut = true;
          cleanupProc();
          killProcGracefully(child);
          cleanupPartial();
          rejectPromise(new Error(`离线抠图超时（超过 ${Math.round(cutoutTimeoutMs / 1000)} 秒）`));
        }, cutoutTimeoutMs);
        timeoutTimer.unref?.();
      }

      child.stderr?.on("data", (chunk) => {
        if (stderr.length < 65536) {
          stderr += chunk.toString("utf8");
        }
      });
      child.on("error", (err) => {
        if (settled) return;
        settled = true;
        cleanupProc();
        cleanupPartial();
        rejectPromise(err instanceof Error ? err : new Error(String(err)));
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        cleanupProc();
        if (timedOut) {
          cleanupPartial();
          rejectPromise(new Error(`离线抠图超时（超过 ${Math.round(cutoutTimeoutMs / 1000)} 秒）`));
          return;
        }
        if (signal?.aborted) {
          cleanupPartial();
          rejectPromise(new Error("离线抠图任务已取消"));
          return;
        }
        if (code !== 0) {
          cleanupPartial();
          const tail = stderr.trim().split(/\r?\n/).slice(-3).join(" | ");
          rejectPromise(new Error(tail || `离线抠图工具退出码 ${code}`));
          return;
        }
        resolvePromise();
      });
    });
  }

  async function handleCutout(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const sessionId = sanitizeSessionId(body.sessionId || "default");
      const sourceNodeId = String(body.sourceNodeId || "").trim();
      const despill = body.despill !== false;

      const currentState = loadSessionState(sessionId);
      const sourceNode = sourceNodeId ? currentState.nodes.find((n) => n.id === sourceNodeId) || null : null;
      const rawSrc = String(body.sourceImagePath || sourceNode?.imagePath || "").trim();
      if (!rawSrc) {
        return sendJson(res, 400, { ok: false, error: "缺少待抠图的源图片路径" });
      }
      const check = checkPathAllowedForRead(rawSrc, sessionId);
      if (!check.ok) {
        return sendJson(res, 403, { ok: false, error: check.reason });
      }
      if (!existsSync(check.path)) {
        return sendJson(res, 404, { ok: false, error: "源图片文件不存在" });
      }

      if (typeof execCutout !== "function" && (!cutoutBin || !existsSync(cutoutBin))) {
        return sendJson(res, 200, {
          ok: false,
          fallbackSuggested: "banana-alpha",
          error: "未检测到本地离线抠图工具，可直接使用 Banana 3 透明底生成",
        });
      }

      const cutoutKey = `${sessionId}::${sourceNodeId || check.path}`;
      if (cutoutInFlightKeys.has(cutoutKey)) {
        return sendJson(res, 409, { ok: false, error: "当前图片正在执行离线抠图，请勿重复并发操作" });
      }
      cutoutInFlightKeys.add(cutoutKey);
      const cutoutAc = new AbortController();
      const onResClose = () => {
        if (!res.writableEnded) cutoutAc.abort(new Error("客户端连接已断开"));
      };
      let outputPath = "";
      try {
        res.on?.("close", onResClose);
        const { assetsDir } = ensureSessionDirs(sessionId);
        const outFileName = `cutout-${Date.now()}-${randomUUID().slice(0, 8)}.png`;
        outputPath = join(assetsDir, outFileName);
        await runCutoutSubprocess(check.path, outputPath, despill, cutoutAc.signal);
      } finally {
        res.off?.("close", onResClose);
        cutoutInFlightKeys.delete(cutoutKey);
      }

      if (!existsSync(outputPath) || statSync(outputPath).size <= 0) {
        return sendJson(res, 500, { ok: false, error: "离线抠图未生成有效透明 PNG 文件" });
      }

      registeredPaths.add(outputPath);
      const dims = readImageDimensionsFromFile(outputPath);
      const geom = computeCardGeometry(dims.width, dims.height);

      let createdNode = null;
      let createdEdge = null;
      await enqueueSessionWrite(sessionId, (state) => {
        const parentNode = sourceNodeId ? state.nodes.find((n) => n.id === sourceNodeId) || null : null;
        const positions = computeNextNodePositions(state.nodes, parentNode, 1, geom.cardWidth, geom.cardHeight);
        const nodeId = `node-${Date.now()}-${randomUUID().slice(0, 6)}`;
        const baseTitle = (parentNode?.title || basename(check.path, extname(check.path)) || "图像").slice(0, 22);
        createdNode = {
          id: nodeId,
          kind: "image",
          title: `${baseTitle} · 透明底`,
          imagePath: outputPath,
          url: buildFileUrl(outputPath),
          width: dims.width,
          height: dims.height,
          x: positions[0].x,
          y: positions[0].y,
          cardWidth: geom.cardWidth,
          cardHeight: geom.cardHeight,
          isCutout: true,
          hasAlpha: true,
          parentId: sourceNodeId || "",
          parentNodeId: sourceNodeId || "",
          provider: "local-birefnet",
          model: "birefnet",
          createdAt: Date.now(),
        };
        state.nodes.push(createdNode);

        if (sourceNodeId) {
          createdEdge = {
            id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
            from: sourceNodeId,
            to: nodeId,
            kind: "cutout",
            prompt: "离线 BiRefNet 秒抠透明底",
            model: "birefnet",
            provider: "local-birefnet",
            createdAt: Date.now(),
          };
          state.edges.push(createdEdge);
        }
        return state;
      });

      const savedRevision = loadSessionState(sessionId).stateRevision;

      return sendJson(res, 200, {
        ok: true,
        stateRevision: savedRevision,
        state: loadSessionState(sessionId),
        node: createdNode,
        edge: createdEdge,
        engine: "local-birefnet",
      });
    } catch (err) {
      return sendJson(res, err?.status || 500, { ok: false, error: `离线抠图失败：${err instanceof Error ? err.message : String(err)}` });
    }
  }

  async function convertNodeToLayeredSvg({
    sessionId: rawSessionId = "default",
    sourceNodeId = "",
    sourceImagePath = "",
    autoCutout = true,
    despill = true,
    overlayText = "",
  } = {}) {
    const sessionId = sanitizeSessionId(rawSessionId || "default");
    const nodeIdStr = String(sourceNodeId || "").trim();
    const currentState = loadSessionState(sessionId);
    const sourceNode = nodeIdStr ? currentState.nodes.find((n) => n.id === nodeIdStr) || null : null;
    const rawSrc = String(sourceImagePath || sourceNode?.imagePath || "").trim();
    if (!rawSrc) {
      return { ok: false, status: 400, error: "缺少待转 SVG 的源图片路径" };
    }
    const check = checkPathAllowedForRead(rawSrc, sessionId);
    if (!check.ok) {
      return { ok: false, status: 403, error: check.reason };
    }
    if (!existsSync(check.path)) {
      return { ok: false, status: 404, error: "源图片文件不存在" };
    }
    const srcStat = statSync(check.path);
    if (!srcStat.isFile() || srcStat.size <= 0) {
      return { ok: false, status: 400, error: "源图片文件为空或不是有效文件" };
    }
    if (srcStat.size > SVG_MAX_IMAGE_BYTES) {
      return {
        ok: false,
        status: 400,
        error: `源图片体积超过 ${Math.round(SVG_MAX_IMAGE_BYTES / (1024 * 1024))}MB 上限，请先裁剪或压缩后再转分层 SVG`,
      };
    }
    const srcExt = extname(check.path).toLowerCase();
    if (srcExt === ".svg") {
      return { ok: false, status: 400, error: "当前素材已经是 SVG 格式" };
    }
    if (!IMAGE_MIME_BY_EXT[srcExt]) {
      return { ok: false, status: 400, error: "仅支持将位图格式转换为透明分层 SVG（不支持视频或非图像格式）" };
    }

    const inFlightKey = `${sessionId}::${nodeIdStr || check.path}`;
    if (svgInFlightKeys.has(inFlightKey)) {
      return { ok: false, status: 409, error: "当前素材正在转换为透明分层 SVG，请勿重复并发操作" };
    }
    svgInFlightKeys.add(inFlightKey);

    const { assetsDir } = ensureSessionDirs(sessionId);
    const alreadyAlpha = Boolean(sourceNode?.isCutout || sourceNode?.hasAlpha);
    const canCutout = typeof execCutout === "function" || Boolean(cutoutBin && existsSync(cutoutBin));

    let workingPath = check.path;
    let workingMime = check.mime || "image/png";
    let usedCutout = false;
    let cutoutNote = "";
    let tempCutoutPath = "";

    try {
      if (autoCutout && !alreadyAlpha && canCutout) {
        tempCutoutPath = join(assetsDir, `svg-cutout-${Date.now()}-${randomUUID().slice(0, 8)}.png`);
        try {
          await runCutoutSubprocess(check.path, tempCutoutPath, despill);
          if (existsSync(tempCutoutPath) && statSync(tempCutoutPath).size > 0) {
            workingPath = tempCutoutPath;
            workingMime = "image/png";
            usedCutout = true;
          }
        } catch (err) {
          cutoutNote = `（离线抠图跳过：${err instanceof Error ? err.message : String(err)}，已直接封装原图）`;
        }
      }

      const workStat = statSync(workingPath);
      if (workStat.size > SVG_MAX_IMAGE_BYTES) {
        return {
          ok: false,
          status: 400,
          error: `处理后图像体积超过 ${Math.round(SVG_MAX_IMAGE_BYTES / (1024 * 1024))}MB 上限，无法封装分层 SVG`,
        };
      }

      const imageBuffer = readFileSync(workingPath);
      const dims = detectImageDimensions(imageBuffer);
      const width = dims.width || Number(sourceNode?.width) || 1024;
      const height = dims.height || Number(sourceNode?.height) || 1024;
      const baseTitle = (sourceNode?.title || basename(check.path, extname(check.path)) || "图像").slice(0, 22);
      let svgContent;
      try {
        svgContent = buildLayeredTransparentSvg({
          imageBuffer,
          mime: workingMime,
          width,
          height,
          title: `${baseTitle} · ${usedCutout ? "透明分层SVG" : "分层SVG"}`,
          overlayText,
          transparent: usedCutout,
        });
      } catch (err) {
        return {
          ok: false,
          status: 400,
          error: err instanceof Error ? err.message : String(err),
        };
      }

      const outFileName = `layered-${Date.now()}-${randomUUID().slice(0, 8)}.svg`;
      const outputPath = join(assetsDir, outFileName);
      const tmpSvgPath = `${outputPath}.tmp.${process.pid}.${randomUUID().slice(0, 6)}`;
      try {
        writeFileSync(tmpSvgPath, svgContent, "utf8");
        renameSync(tmpSvgPath, outputPath);
      } finally {
        try {
          if (existsSync(tmpSvgPath)) unlinkSync(tmpSvgPath);
        } catch {}
      }
      registeredPaths.add(outputPath);

      const safeW = Math.min(SVG_MAX_DIMENSION, Math.max(1, Math.round(Number(width) || 1024)));
      const safeH = Math.min(SVG_MAX_DIMENSION, Math.max(1, Math.round(Number(height) || 1024)));
      const geom = computeCardGeometry(safeW, safeH);
      let createdNode = null;
      let createdEdge = null;
      await enqueueSessionWrite(sessionId, (state) => {
        const parentNode = nodeIdStr ? state.nodes.find((n) => n.id === nodeIdStr) || null : null;
        const positions = computeNextNodePositions(state.nodes, parentNode, 1, geom.cardWidth, geom.cardHeight);
        const newNodeId = `node-${Date.now()}-${randomUUID().slice(0, 6)}`;
        createdNode = {
          id: newNodeId,
          kind: "image",
          title: `${baseTitle} · 分层SVG`,
          imagePath: outputPath,
          url: buildFileUrl(outputPath),
          width: safeW,
          height: safeH,
          x: positions[0].x,
          y: positions[0].y,
          cardWidth: geom.cardWidth,
          cardHeight: geom.cardHeight,
          isSvg: true,
          isCutout: usedCutout,
          hasAlpha: usedCutout,
          parentId: nodeIdStr || "",
          parentNodeId: nodeIdStr || "",
          provider: usedCutout ? "local-birefnet+svg" : "layered-svg",
          model: "layered-svg",
          createdAt: Date.now(),
        };
        state.nodes.push(createdNode);

        if (nodeIdStr) {
          createdEdge = {
            id: `edge-${Date.now()}-${randomUUID().slice(0, 6)}`,
            from: nodeIdStr,
            to: newNodeId,
            kind: "svg",
            prompt: usedCutout
              ? "自由积木：离线自动抠透明底 → 分层透明 SVG"
              : "自由积木：封装为普通分层 SVG（未抠透明底）",
            model: "layered-svg",
            provider: usedCutout ? "local-birefnet+svg" : "layered-svg",
            createdAt: Date.now(),
          };
          state.edges.push(createdEdge);
        }
        return state;
      });

      return {
        ok: true,
        status: 200,
        node: createdNode,
        edge: createdEdge,
        usedCutout,
        note: cutoutNote,
        engine: usedCutout ? "local-birefnet+layered-svg" : "layered-svg",
      };
    } finally {
      svgInFlightKeys.delete(inFlightKey);
      // 图像已内联封装到 SVG，清理临时抠图文件防止孤儿 PNG 残留
      if (tempCutoutPath) {
        try {
          if (existsSync(tempCutoutPath)) unlinkSync(tempCutoutPath);
        } catch {}
      }
    }
  }

  async function handleToSvg(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const result = await convertNodeToLayeredSvg({
        sessionId: body.sessionId || "default",
        sourceNodeId: body.sourceNodeId || "",
        sourceImagePath: body.sourceImagePath || "",
        autoCutout: body.autoCutout !== false,
        despill: body.despill !== false,
        overlayText: body.overlayText || "",
      });
      return sendJson(res, result.status || (result.ok ? 200 : 400), {
        ok: result.ok,
        ...(result.ok
          ? {
              stateRevision: loadSessionState(body.sessionId || "default").stateRevision,
              state: loadSessionState(body.sessionId || "default"),
              node: result.node,
              edge: result.edge,
              usedCutout: result.usedCutout,
              note: result.note,
              engine: result.engine,
            }
          : { error: result.error }),
      });
    } catch (err) {
      return sendJson(res, err?.status || 500, { ok: false, error: `转分层 SVG 失败：${err instanceof Error ? err.message : String(err)}` });
    }
  }

  async function handleStitchSave(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const sessionId = sanitizeSessionId(body.sessionId || "default");
      const nodeId = String(body.nodeId || "").trim();
      const stitchedDataUrl = String(body.stitchedDataUrl || "").trim();
      const featherPx = Math.max(0, Number(body.featherPx) || 0);

      if (!nodeId) {
        return sendJson(res, 400, { ok: false, error: "缺少目标节点 nodeId" });
      }
      if (!stitchedDataUrl) {
        return sendJson(res, 400, { ok: false, error: "缺少羽化回贴图 stitchedDataUrl" });
      }

      const saved = saveDataUrlToAssets(sessionId, stitchedDataUrl, "stitched");
      let updatedNode = null;
      await enqueueSessionWrite(sessionId, (state) => {
        const idx = state.nodes.findIndex((n) => n.id === nodeId);
        if (idx < 0) return state;
        const target = state.nodes[idx];
        const rawGeneratedPath = target.rawGeneratedPath || target.imagePath || "";
        if (rawGeneratedPath) {
          const normRaw = normalizeLocalPath(rawGeneratedPath);
          if (normRaw) registeredPaths.add(normRaw);
        }
        updatedNode = {
          ...target,
          rawGeneratedPath,
          rawGeneratedUrl: rawGeneratedPath ? buildFileUrl(rawGeneratedPath) : "",
          imagePath: saved.path,
          url: saved.url,
          width: saved.width > 0 ? saved.width : target.width,
          height: saved.height > 0 ? saved.height : target.height,
          pixelLocked: true,
          featherPx,
        };
        state.nodes[idx] = updatedNode;
        return state;
      });

      if (!updatedNode) {
        return sendJson(res, 404, { ok: false, error: "未找到对应的画布节点" });
      }

      return sendJson(res, 200, { ok: true, node: updatedNode });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleVideo(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const { job } = startVideoJob(body);
      return sendJson(res, 202, { ok: true, job });
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  function handleSummary(req, res) {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      return sendJson(res, 405, { ok: false, error: "仅支持 GET 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    const parsedUrl = safeParseRequestUrl(req);
    if (!parsedUrl) return sendJson(res, 400, { ok: false, error: "无效的请求地址" });
    const sessionId = sanitizeSessionId(parsedUrl.searchParams.get("sessionId") || "default");
    return sendJson(res, 200, { ok: true, summary: buildCanvasSummary(sessionId) });
  }

  async function handleArrange(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const sessionId = sanitizeSessionId(body.sessionId || "default");
      const result = await arrangeCanvasNodes(sessionId, {
        nodeIds: Array.isArray(body.nodeIds) ? body.nodeIds : [],
        cols: Number(body.cols) || 0,
      });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function handleExportZip(req, res) {
    if ((req.method || "GET").toUpperCase() !== "POST") {
      return sendJson(res, 405, { ok: false, error: "仅支持 POST 请求" });
    }
    if (!isAllowedOrigin(req)) return sendJson(res, 403, { ok: false, error: "拒绝跨站访问" });
    try {
      const body = await readJsonBody(req);
      const result = await exportNodesToZip({
        sessionId: body.sessionId || "default",
        nodeIds: Array.isArray(body.nodeIds) ? body.nodeIds : [],
        title: body.title || "banana-canvas-export",
        reveal: body.reveal !== false,
      });
      return sendJson(res, result.status || (result.ok ? 200 : 400), {
        ok: result.ok,
        ...(result.ok ? { zipPath: result.zipPath, fileCount: result.fileCount } : { error: result.error }),
      });
    } catch (err) {
      return sendJson(res, err?.status || 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  function getRoutes() {
    return [
      { kind: "exact", path: "/plugins/banana-canvas/health", handler: (req, res) => void handleHealth(req, res) },
      {
        kind: "exact",
        path: "/plugins/banana-canvas/providers-config",
        handler: (req, res) => void handleProvidersConfig(req, res),
      },
      { kind: "exact", path: "/plugins/banana-canvas/state", handler: (req, res) => void handleState(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/annotations-save", handler: (req, res) => void handleAnnotationsSave(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/summary", handler: (req, res) => void handleSummary(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/arrange", handler: (req, res) => void handleArrange(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/upload", handler: (req, res) => void handleUpload(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/file", handler: (req, res) => void handleFile(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/generate", handler: (req, res) => void handleGenerate(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/video", handler: (req, res) => void handleVideo(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/cutout", handler: (req, res) => void handleCutout(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/to-svg", handler: (req, res) => void handleToSvg(req, res) },
      {
        kind: "exact",
        path: "/plugins/banana-canvas/stitch-save",
        handler: (req, res) => void handleStitchSave(req, res),
      },
      { kind: "exact", path: "/plugins/banana-canvas/job", handler: (req, res) => void handleJob(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/jobs", handler: (req, res) => void handleJobs(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/job/cancel", handler: (req, res) => void handleJobCancel(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/upscale", handler: (req, res) => void handleUpscale(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/export-zip", handler: (req, res) => void handleExportZip(req, res) },
      { kind: "exact", path: "/plugins/banana-canvas/reveal", handler: (req, res) => void handleReveal(req, res) },
      {
        kind: "exact",
        path: "/plugins/banana-canvas/save-to-workspace",
        handler: (req, res) => void handleSaveToWorkspace(req, res),
      },
    ];
  }

  function dispose() {
    runtimeDisposed = true;
    if (hydrationTimer) {
      clearTimeout(hydrationTimer);
      hydrationTimer = null;
    }
    for (const job of jobs.values()) {
      if (job.status === "queued" || job.status === "running") { job.status = "cancelled";
    notifyRuntimeChange(job.sessionId); job.error = "插件卸载，中止任务"; notifyRuntimeChange(job.sessionId); }
    }
    for (const [jobId, ctrl] of activeControllers.entries()) {
      try {
        ctrl.abort(new Error("插件卸载，中止任务"));
      } catch {}
      activeControllers.delete(jobId);
    }
    for (const [jobId, proc] of activeProcs.entries()) {
      try {
        proc.kill("SIGTERM");
      } catch {}
      activeProcs.delete(jobId);
    }
  }

  return {
    baseDir,
    subscribeChange(listener) { if (typeof listener !== "function") return () => {}; changeListeners.add(listener); return () => changeListeners.delete(listener); },
    usageTracker,
    providerConfigStore,
    loadSessionState,
    enqueueSessionWrite,
    saveDataUrlToAssets,
    registerLocalImage,
    copyLocalImageToAssets,
    checkHealth,
    startGenerateJob,
    startVideoJob,
    startUpscaleJob,
    convertNodeToLayeredSvg,
    buildCanvasSummary,
    arrangeCanvasNodes,
    exportNodesToZip,
    cancelJob,
    getJob,
    listJobs,
    getRoutes,
    dispose,
    handlers: {
      handleHealth,
      handleState,
      handleAnnotationsSave,
      handleSummary,
      handleArrange,
      handleUpload,
      handleFile,
      handleGenerate,
      handleVideo,
      handleCutout,
      handleStitchSave,
      handleJob,
      handleJobs,
      handleJobCancel,
      handleUpscale,
      handleExportZip,
      handleReveal,
      handleSaveToWorkspace,
    },
  };
}

function safeCtxGet(ctx, key) {
  try {
    return ctx?.[key] ?? ctx?.get?.(key) ?? null;
  } catch {
    return null;
  }
}

export function checkDshConnectionRejection(connection, req) {
  if (!connection) return 401;
  if (typeof connection.requestRejection === "function") {
    return connection.requestRejection(req);
  }
  if (typeof connection.admit === "function") {
    const admission = connection.admit(req);
    return admission && "rejection" in admission ? admission.rejection : undefined;
  }
  return 401;
}

export function guardDshRouteHandler(connection, handler) {
  return (req, res, peer) => {
    const preAdmitted = Boolean(peer && typeof peer === "object" && !peer.signal?.aborted);
    if (!preAdmitted) {
      const rejection = checkDshConnectionRejection(connection, req);
      if (rejection !== undefined) {
        res.writeHead(rejection, {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        });
        res.end(rejection === 401 ? "unauthorized" : "forbidden");
        return;
      }
    }
    return handler(req, res, peer);
  };
}

function hasDshConnectionGate(connection) {
  return Boolean(
    connection &&
      (typeof connection.requestRejection === "function" || typeof connection.admit === "function"),
  );
}

function mountRoutes(scope, webServer, connection, runtime) {
  if (!webServer || typeof webServer.register !== "function") return false;
  if (!hasDshConnectionGate(connection)) return false;
  const routes = runtime.getRoutes().map((route) => ({
    ...route,
    handler: guardDshRouteHandler(connection, route.handler),
  }));
  const host = globalThis;
  const ownerKey = Symbol.for("bslab.canvas.host");
  const owners = host[ownerKey] || (host[ownerKey] = new Map());
  const registry = owners.get(webServer) || { active: null, candidates: [] };
  if (!owners.has(webServer)) owners.set(webServer, registry);
  const lease = { webServer, connection, routes };
  const activate = (candidate) => {
    const disposers = candidate.routes.map((route) => candidate.webServer.register(route));
    candidate.cleanup = () => { for (const d of disposers) { try { if (typeof d === "function") d(); else d?.dispose?.(); } catch {} } };
    registry.active = candidate;
  };
  const registerAll = () => {
    registry.candidates.push(lease);
    if (!registry.active) activate(lease);
    return () => {
      const i = registry.candidates.indexOf(lease);
      if (i >= 0) registry.candidates.splice(i, 1);
      if (registry.active !== lease) return;
      try { lease.cleanup?.(); } catch {}
      registry.active = null;
      if (registry.candidates[0]) activate(registry.candidates[0]);
      else { owners.delete(webServer); if (owners.size === 0) { try { delete host[ownerKey]; } catch {} } }
    };
  };
  if (typeof scope?.effect === "function") {
    scope.effect(registerAll);
  } else {
    registerAll();
  }
  return true;
}

function registerSharedHostAction(kind, service, name, definition) {
  const key = `${kind}:${name}`;
  const host = globalThis;
  const ownerKey = Symbol.for("bslab.canvas.host.actions");
  const registry = host[ownerKey] || (host[ownerKey] = new Map());
  let serviceGroups = registry.get(service);
  if (!serviceGroups) { serviceGroups = new Map(); registry.set(service, serviceGroups); }
  let group = serviceGroups.get(key);
  if (!group) { group = { active: null, candidates: [] }; serviceGroups.set(key, group); }
  const candidate = { service, definition, cleanup: null };
  const activate = (item) => {
    try { const d = item.service.register(item.definition); item.cleanup = () => { try { if (typeof d === "function") d(); else d?.dispose?.(); } catch {} }; }
    catch { item.cleanup = null; }
    group.active = item;
  };
  group.candidates.push(candidate);
  if (!group.active) activate(candidate);
  return () => {
    const i = group.candidates.indexOf(candidate);
    if (i >= 0) group.candidates.splice(i, 1);
    if (group.active !== candidate) return;
    try { candidate.cleanup?.(); } catch {}
    group.active = null;
    if (group.candidates[0]) activate(group.candidates[0]);
    else { serviceGroups.delete(key); if (serviceGroups.size === 0) registry.delete(service); if (registry.size === 0) { try { delete host[ownerKey]; } catch {} } }
  };
}

export function apply(ctx, config = {}) {
  if (config?.enabled === false) return;

  const runtime =
    config?.runtime ||
    createBananaCanvasRuntime({
      baseDir: config?.baseDir || DEFAULT_BASE_DIR,
      gflowBin: config?.gflowBin || DEFAULT_GFLOW_BIN,
      defaultProjectId: config?.defaultProjectId ?? DEFAULT_PROJECT_ID,
      execGflow: typeof config?.execGflow === "function" ? config.execGflow : null,
      execGflowVideo: typeof config?.execGflowVideo === "function" ? config.execGflowVideo : null,
      execZip: typeof config?.execZip === "function" ? config.execZip : null,
    });

  if (typeof ctx?.effect === "function") {
    ctx.effect(() => () => runtime.dispose());
  }
  registerBananaCanvasDshGoNative(ctx, { runtime });

  let routesMounted = false;
  const directWs = safeCtxGet(ctx, "webServer");
  const directConn = safeCtxGet(ctx, "connection");
  if (directWs && directConn) {
    routesMounted = mountRoutes(ctx, directWs, directConn, runtime);
  }
  if (!routesMounted && typeof ctx?.inject === "function") {
    ctx.inject(["webServer", "connection"], (sub) => {
      if (routesMounted) return;
      const ws = safeCtxGet(sub, "webServer");
      const conn = safeCtxGet(sub, "connection");
      if (ws && conn) routesMounted = mountRoutes(sub, ws, conn, runtime);
    });
  }

  const commandsSvc = safeCtxGet(ctx, "commands");
  if (commandsSvc && typeof commandsSvc.register === "function") {
    try {
      const disposeCmd = registerSharedHostAction("command", commandsSvc, "canvas", {
        name: "canvas",
        description:
          "打开 Banana 无限画布，或执行生图/套图/排版命令（/canvas gen | batch | list | arrange | status）",
        input: { hint: "[留空 | gen <提示词> | batch [--aspects 1:1,3:4,16:9] <提示词> | list | arrange | status]" },
        handler: async (invocation) => {
          const raw = String(invocation?.rawInput ?? invocation?.input ?? "").trim();
          const sessionId = sanitizeSessionId(
            invocation?.session?.id ??
              invocation?.session?.sessionId ??
              invocation?.sessionId ??
              "default",
          );

          if (!raw) {
            return [
              "请点击右侧栏 **「Banana 画布」** 页签，或点击会话顶部操作栏的 **「🍌 画布」** 按钮展开无限画布。",
              "- `/canvas gen <提示词>`：直接生图并自动贴入当前画布",
              "- `/canvas batch [--aspects 1:1,3:4,16:9] <提示词>`：一键并发生成多比例套图并自动网格排版",
              "- `/canvas list`：列出图片、视频、便签、文字节点及待改批注数",
              "- `/canvas arrange`：一键网格排布当前画布中未锁定的节点",
              "- `/canvas status`：查看当前会话画布的节点数、连线数与运行中任务",
            ].join("\n");
          }

          if (/^status$/i.test(raw)) {
            const state = runtime.loadSessionState(sessionId);
            const activeJobs = runtime
              .listJobs(sessionId)
              .filter((j) => j.status === "queued" || j.status === "running");
            const refCount = state.nodes.filter((n) => Boolean(n.isRef)).length;
            const videoCount = state.nodes.filter((n) => n.kind === "video").length;
            const noteCount = state.nodes.filter(isTextNode).length;
            const frameCount = Array.isArray(state.frames) ? state.frames.length : 0;
            const health = await runtime.checkHealth();
            const p = health.providers || {};
            const u = health.usage || { gflow: 0, "gemini-web": 0, localai: 0, gflowLimit: DEFAULT_GFLOW_DAILY_LIMIT };
            return [
              `**Banana 画布状态（会话：${sessionId}）**`,
              `- 画布图像节点：${state.nodes.length - videoCount - noteCount} 张（视频节点：${videoCount} 段，便签与文字：${noteCount} 条，画板分组框：${frameCount} 个）`,
              `- 血缘与参考连线：${state.edges.length} 条`,
              `- 已标记参考图：${refCount} 张`,
              `- 运行中任务：${activeJobs.length} 个`,
              `- 通道状态：GFlow ${p.gflow?.ok ? "✅ 在线" : "⚠️ 离线"}（今日 ${u.gflow}/${u.gflowLimit}）｜Gemini 网页端 ${p.geminiWeb?.ok ? "✅ 在线" : "⚠️ 离线"}（今日 ${u["gemini-web"] || 0}）｜本地 LocalAI ${p.localai?.ok ? "✅ 就绪" : "⚠️ 未就绪"}（今日 ${u.localai || 0}）`,
            ].join("\n");
          }

          if (/^list$/i.test(raw)) {
            const summary = runtime.buildCanvasSummary(sessionId);
            if (summary.nodes.length === 0) {
              return `当前会话（${sessionId}）画布为空。可用 \`/canvas gen <提示词>\` 或拖入图片开始创作。`;
            }
            const lines = [
              `**Banana 画布节点清单（会话：${sessionId}，共 ${summary.nodes.length} 个节点，${summary.frameCount} 个画板）**`,
            ];
            summary.nodes.forEach((n, idx) => {
              const typeBadge = n.kind === "note" ? "📝 便签" : n.kind === "text" ? "🔤 文字"
                : n.kind === "video" ? "🎬 视频" : n.isCutout ? "✂️ 透明底" : "🖼️ 图片";
              const pending = n.unresolvedAnnotationCount > 0 ? ` 💬 ${n.unresolvedAnnotationCount}条待改` : "";
              const extra = n.kind === "video" && n.duration ? ` (${n.duration}s)` : n.width && n.height ? ` (${n.width}×${n.height})` : "";
              const media = isTextNode(n) ? "" : `${extra} — \`${n.path || "(无路径)"}\``;
              lines.push(`${idx + 1}. [${typeBadge}] **${n.title || n.id}**${pending}${media}`);
            });
            return lines.join("\n");
          }

          if (/^arrange$/i.test(raw)) {
            const arranged = await runtime.arrangeCanvasNodes(sessionId);
            if (!arranged.arrangedCount) {
              return `当前会话（${sessionId}）画布暂无可排布的节点。`;
            }
            return `已为当前会话（${sessionId}）自动网格对齐排布 **${arranged.arrangedCount}** 个画布节点并落盘保存。`;
          }

          const batchMatch = raw.match(/^batch\s+([\s\S]+)$/i);
          if (batchMatch) {
            let rest = batchMatch[1].trim();
            let aspects = ["1:1", "3:4", "16:9"];
            const aspectFlag = rest.match(/--aspects(?:=|\s+)([^\s]+)/i);
            if (aspectFlag) {
              const parsedAspects = aspectFlag[1]
                .split(",")
                .map((s) => s.trim())
                .filter((s) => SUPPORTED_ASPECTS.includes(s));
              if (parsedAspects.length > 0) aspects = Array.from(new Set(parsedAspects));
              rest = rest.replace(aspectFlag[0], "").trim();
            }
            if (!rest) {
              return "请在 `/canvas batch` 后输入提示词，例如：`/canvas batch --aspects 1:1,3:4,16:9 一只戴墨镜的橘猫`";
            }
            const state = runtime.loadSessionState(sessionId);
            const dispatched = aspects.map((asp) => ({
              aspect: asp,
              ...runtime.startGenerateJob({
                sessionId,
                mode: "t2i",
                provider: state.settings?.provider || "auto",
                localaiPreset: state.settings?.localaiPreset || "qwen21",
                prompt: rest,
                model: state.settings?.model || "nano3",
                aspect: asp,
                count: 1,
                thinkingLevel: state.settings?.thinkingLevel || "",
                projectId: state.settings?.projectId ?? DEFAULT_PROJECT_ID,
              }),
            }));
            const results = await Promise.all(dispatched.map((d) => d.promise));
            const createdNodeIds = [];
            const lines = [`**批量套图完成（共 ${aspects.length} 个比例：${aspects.join(" / ")}）**`];
            results.forEach((res, idx) => {
              const asp = aspects[idx];
              if (res.status === "completed" && res.outputs?.length) {
                createdNodeIds.push(...(res.createdNodeIds || []));
                lines.push(`- ✅ \`${asp}\`：\`${res.outputs[0].path}\``);
              } else {
                lines.push(`- ⚠️ \`${asp}\`：${res.error || res.status}`);
              }
            });
            if (createdNodeIds.length > 0) {
              await runtime.arrangeCanvasNodes(sessionId);
              lines.push(`已自动将画布节点网格对齐排布。`);
            }
            return lines.join("\n");
          }

          const genMatch = raw.match(/^gen\s+([\s\S]+)$/i);
          if (genMatch) {
            const promptText = genMatch[1].trim();
            const state = runtime.loadSessionState(sessionId);
            const { promise } = runtime.startGenerateJob({
              sessionId,
              mode: "t2i",
              provider: state.settings?.provider || "auto",
              localaiPreset: state.settings?.localaiPreset || "qwen21",
              prompt: promptText,
              model: state.settings?.model || "nano3",
              aspect: state.settings?.aspect || "1:1",
              count: 1,
              thinkingLevel: state.settings?.thinkingLevel || "",
              projectId: state.settings?.projectId ?? DEFAULT_PROJECT_ID,
            });
            const result = await promise;
            if (result.status !== "completed" || !result.outputs?.length) {
              return `Nano Banana 3 生图未完成：${result.error || result.status}`;
            }
            const first = result.outputs[0];
            const dimStr = first.width && first.height ? `${first.width}×${first.height}` : "原始分辨率";
            const sec = (result.elapsedMs / 1000).toFixed(1);
            return [
              `已通过 **Nano Banana 3** 生成图片并自动贴入当前会话画布（耗时 ${sec} 秒，${dimStr}）：`,
              `- 本地路径：\`${first.path}\``,
              first.mediaName ? `- Flow 媒体编号：\`${first.mediaName}\`` : "",
            ]
              .filter(Boolean)
              .join("\n");
          }

          return "未识别的 `/canvas` 子命令。可用：`/canvas`、`/canvas gen <提示词>`、`/canvas batch [--aspects 1:1,3:4,16:9] <提示词>`、`/canvas list`、`/canvas arrange`、`/canvas status`。";
        },
      });
      if (typeof ctx?.effect === "function") {
        ctx.effect(() => () => {
          if (typeof disposeCmd === "function") disposeCmd();
          else disposeCmd?.dispose?.();
        });
      }
    } catch {}
  }

  // 安全注册轻量 AI 原生画布工具（若宿主不支持 tools 服务则安静跳过）
  try {
    const toolsSvc = safeCtxGet(ctx, "tools");
    if (toolsSvc && typeof toolsSvc.register === "function") {
      const toolDisposers = [];
      const registerSafeTool = (def) => {
        try {
          const d = registerSharedHostAction("tool", toolsSvc, def.name, def);
          if (d) toolDisposers.push(d);
        } catch {}
      };

      registerSafeTool({
        name: "banana_canvas_inspect",
        description: "查看当前会话 Banana 无限画布的图片、视频、便签和文字节点、画板分组、参考关系与运行中任务。可直接读取每个节点的 ①②③ 批注问题清单、解决状态和带标注审稿图路径，供主对话 AI 对照分析修改。",
        parameters: {
          type: "object",
          properties: {
            sessionId: { type: "string", description: "会话 ID，默认 default" },
          },
        },
        execute: async (args = {}) => runtime.buildCanvasSummary(args?.sessionId || "default"),
      });

      registerSafeTool({
        name: "banana_canvas_generate",
        description: "在 Banana 无限画布中生成图片并自动落盘贴入画布",
        parameters: {
          type: "object",
          properties: {
            sessionId: { type: "string", description: "会话 ID，默认 default" },
            prompt: { type: "string", description: "图像生成提示词" },
            aspect: { type: "string", description: "画幅比例，如 1:1 / 3:4 / 16:9" },
            model: { type: "string", description: "模型 ID，默认 nano3" },
            count: { type: "number", description: "生成张数（1~4）" },
          },
          required: ["prompt"],
        },
        execute: async (args = {}) => {
          const { promise } = runtime.startGenerateJob({
            sessionId: args?.sessionId || "default",
            mode: "t2i",
            prompt: args?.prompt || "",
            aspect: args?.aspect || "1:1",
            model: args?.model || "nano3",
            count: args?.count || 1,
          });
          return await promise;
        },
      });

      registerSafeTool({
        name: "banana_canvas_arrange",
        description: "将当前会话 Banana 无限画布中的节点按整洁网格自动对齐排布并保存",
        parameters: {
          type: "object",
          properties: {
            sessionId: { type: "string", description: "会话 ID，默认 default" },
            nodeIds: { type: "array", items: { type: "string" }, description: "可选，仅排布指定节点 IDs" },
          },
        },
        execute: async (args = {}) =>
          await runtime.arrangeCanvasNodes(args?.sessionId || "default", {
            nodeIds: Array.isArray(args?.nodeIds) ? args.nodeIds : [],
          }),
      });

      registerSafeTool({
        name: "banana_canvas_to_svg",
        description: "自由积木：将画布中任意来源的图片节点自动抠透明底并封装为可编辑分层透明 SVG 素材",
        parameters: {
          type: "object",
          properties: {
            sessionId: { type: "string", description: "会话 ID，默认 default" },
            sourceNodeId: { type: "string", description: "画布源节点 ID" },
            sourceImagePath: { type: "string", description: "可选，源图片本地路径" },
            autoCutout: { type: "boolean", description: "是否自动先做离线透明底抠图，默认 true" },
            overlayText: { type: "string", description: "可选，写入活字层的文字" },
          },
        },
        execute: async (args = {}) =>
          await runtime.convertNodeToLayeredSvg({
            sessionId: args?.sessionId || "default",
            sourceNodeId: args?.sourceNodeId || "",
            sourceImagePath: args?.sourceImagePath || "",
            autoCutout: args?.autoCutout !== false,
            overlayText: args?.overlayText || "",
          }),
      });

      if (typeof ctx?.effect === "function" && toolDisposers.length > 0) {
        ctx.effect(() => () => {
          for (const d of toolDisposers) {
            try {
              if (typeof d === "function") d();
              else d?.dispose?.();
            } catch {}
          }
        });
      }
    }
  } catch {}
}

export default { name, inject, apply };
