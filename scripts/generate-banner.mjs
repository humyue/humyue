#!/usr/bin/env node
// 读取 profile.config.json，生成极简像素小猫动态 Banner（assets/banner.svg）并更新 README.md。
// 依赖：Node 18+，无需安装任何第三方包，也不需要 GITHUB_TOKEN。

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = join(ROOT, "profile.config.json");
const BANNER_PATH = join(ROOT, "assets", "banner.svg");
const README_PATH = join(ROOT, "README.md");

const W = 720;
const H = 204;

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[c]));

// 按字符宽度粗略估算像素宽度（英文/数字 ~7.2px，中文等全角字符 ~12.5px）
function estimateTextWidth(text, unitAscii = 7.2, unitWide = 12.5) {
  let width = 0;
  for (const ch of String(text)) {
    width += ch.codePointAt(0) > 0x7f ? unitWide : unitAscii;
  }
  return Math.ceil(width);
}

export function renderBanner(config) {
  const handle = config.handle || "@humyue";
  const title = config.title || "Hi, I'm humyue";
  const slogan = config.slogan || "";
  const tags = Array.isArray(config.tags) ? config.tags.slice(0, 4) : [];

  const handleW = Math.max(76, estimateTextWidth(handle, 7.0, 12.0) + 36);
  const cursorX = Math.min(480, 28 + estimateTextWidth(title, 15.1, 29) + 6);

  let tagX = 0;
  const tagNodes = tags.map((tag) => {
    const w = Math.max(64, estimateTextWidth(tag, 7.4, 12.2) + 22);
    const node = [
      `<rect x="${tagX}" y="0" width="${w}" height="26" rx="6" class="tag-bg"/>`,
      `<text x="${tagX + w / 2}" y="17" text-anchor="middle" class="tag-tx">${escapeXml(tag)}</text>`,
    ].join("\n      ");
    tagX += w + 10;
    return node;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(title)}">
  <style>
    .bg { fill: #FDFCF8; stroke: rgba(28, 25, 23, 0.12); stroke-width: 1; }
    .linen-a { fill: rgba(120, 88, 52, 0.055); }
    .linen-b { fill: rgba(120, 88, 52, 0.032); }
    .linen-hi { fill: rgba(255, 255, 255, 0.55); }
    .accent { fill: #D97706; }
    .chip { fill: #FEF3C7; stroke: #FDE68A; stroke-width: 1; }
    .chip-tx { fill: #92400E; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; font-weight: 500; }
    .title { fill: #1C1917; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 30px; font-weight: 600; letter-spacing: -0.5px; }
    .slogan { fill: #57534E; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 14px; font-weight: 400; }
    .tag-bg { fill: #F5F1E6; stroke: #E7E0D0; stroke-width: 1; }
    .tag-tx { fill: #57534E; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; font-weight: 400; }

    /* 浅色模式：暖橘猫与白天小场景 */
    .cat-main { fill: #E68A3E; }
    .cat-dark { fill: #BA5A1B; }
    .cat-light { fill: #FFF6E9; }
    .cat-ear { fill: #F4B3A8; }
    .cat-eye { fill: #1C1917; }
    .cat-shine { fill: #FFFFFF; }
    .cat-nose { fill: #D96B52; }
    .cat-mat { fill: #EFE8D8; }
    .cat-mat-edge { fill: #DDD3BC; }
    .cat-rim { opacity: 0; }
    .day-only { opacity: 1; }
    .night-only { opacity: 0; }

    @media (prefers-color-scheme: dark) {
      .bg { fill: #1C1917; stroke: rgba(231, 229, 228, 0.13); }
      .linen-a { fill: rgba(255, 246, 232, 0.048); }
      .linen-b { fill: rgba(255, 246, 232, 0.025); }
      .linen-hi { fill: rgba(0, 0, 0, 0.26); }
      .accent { fill: #F59E0B; }
      .chip { fill: #451A03; stroke: #92400E; }
      .chip-tx { fill: #FDE68A; }
      .title { fill: #F5F5F4; }
      .slogan { fill: #A8A29E; }
      .tag-bg { fill: #292524; stroke: #3F3935; }
      .tag-tx { fill: #A8A29E; }

      /* 深色模式：纯正暗夜黑猫（漆黑毛色 + 清晰月光轮廓描边 + 亮琥珀眼） */
      .cat-main { fill: #0D0C0B; }
      .cat-dark { fill: #050505; }
      .cat-light { fill: #191716; }
      .cat-ear { fill: #5C3D35; }
      .cat-eye { fill: #FBBF24; }
      .cat-shine { fill: #FFFBEB; }
      .cat-nose { fill: #D97706; }
      .cat-mat { fill: #352F2A; }
      .cat-mat-edge { fill: #4A423B; }
      .cat-rim { opacity: 1; }
      .day-only { opacity: 0; }
      .night-only { opacity: 1; }
    }

    @keyframes blink-cursor {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes cat-blink {
      0%, 90%, 100% { transform: scaleY(1); }
      94%, 96% { transform: scaleY(0.12); }
    }
    @keyframes tail-wag {
      0%, 100% { transform: rotate(0deg); }
      50% { transform: rotate(10deg); }
    }
    @keyframes float-bubble {
      0%, 15% { opacity: 0; transform: translateY(4px); }
      30%, 70% { opacity: 1; transform: translateY(0px); }
      88%, 100% { opacity: 0; transform: translateY(-4px); }
    }
    @keyframes twinkle {
      0%, 100% { opacity: 0.25; }
      50% { opacity: 0.95; }
    }

    .px-cursor { animation: blink-cursor 1.1s steps(1) infinite; }
    .cat-eyes { transform-box: fill-box; transform-origin: center; animation: cat-blink 4.6s infinite; }
    .cat-tail { transform-origin: 626px 146px; animation: tail-wag 2.6s steps(2, end) infinite; }
    .cat-bubble { animation: float-bubble 4.2s ease-in-out infinite; }
    .tw-1 { animation: twinkle 3.2s ease-in-out infinite; }
    .tw-2 { animation: twinkle 4.1s ease-in-out 1.1s infinite; }
    .tw-3 { animation: twinkle 2.8s ease-in-out 0.6s infinite; }
  </style>

  <defs>
    <clipPath id="banner-clip">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12"/>
    </clipPath>
    <!-- 经纬交织亚麻底纹 -->
    <pattern id="linen" width="16" height="16" patternUnits="userSpaceOnUse">
      <rect x="0" y="1" width="16" height="1" class="linen-b"/>
      <rect x="0" y="5" width="10" height="1" class="linen-a"/>
      <rect x="12" y="5" width="4" height="1" class="linen-hi"/>
      <rect x="4" y="9" width="12" height="1" class="linen-b"/>
      <rect x="0" y="13" width="7" height="1" class="linen-hi"/>
      <rect x="8" y="13" width="8" height="1" class="linen-a"/>
      <rect x="2" y="0" width="1" height="16" class="linen-b"/>
      <rect x="6" y="3" width="1" height="11" class="linen-a"/>
      <rect x="10" y="0" width="1" height="8" class="linen-hi"/>
      <rect x="10" y="9" width="1" height="7" class="linen-b"/>
      <rect x="14" y="2" width="1" height="12" class="linen-a"/>
    </pattern>
  </defs>

  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" class="bg"/>
  <g clip-path="url(#banner-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#linen)"/>
    <rect x="0" y="0" width="${W}" height="3" class="accent"/>
  </g>

  <!-- 左侧：克制排版 -->
  <g>
    <rect x="28" y="28" width="${handleW}" height="22" rx="11" class="chip"/>
    <rect x="38" y="36" width="6" height="6" class="accent" shape-rendering="crispEdges"/>
    <text x="50" y="43" class="chip-tx">${escapeXml(handle)}</text>

    <text x="28" y="92" class="title">${escapeXml(title)}</text>
    <rect x="${cursorX}" y="70" width="9" height="22" class="accent px-cursor" shape-rendering="crispEdges"/>

    <text x="28" y="122" class="slogan">${escapeXml(slogan)}</text>

    <g transform="translate(28, 146)">
      ${tagNodes.join("\n      ")}
    </g>
  </g>

  <!-- 右侧：像素小猫伴侣（昼夜双形态） -->
  <g shape-rendering="crispEdges">
    <g class="day-only">
      <rect x="524" y="42" width="16" height="4" fill="#EFE8D8"/>
      <rect x="520" y="46" width="24" height="4" fill="#EFE8D8"/>
      <rect x="652" y="34" width="12" height="12" fill="#FDE68A"/>
      <rect x="656" y="38" width="4" height="4" fill="#F59E0B"/>
    </g>

    <g class="night-only">
      <rect x="530" y="44" width="4" height="4" fill="#FDE68A" class="tw-1"/>
      <rect x="668" y="64" width="4" height="4" fill="#F59E0B" class="tw-2"/>
      <rect x="560" y="30" width="4" height="4" fill="#A8A29E" class="tw-3"/>
      <rect x="656" y="30" width="8" height="4" fill="#FDE68A"/>
      <rect x="652" y="34" width="4" height="8" fill="#FDE68A"/>
      <rect x="656" y="42" width="8" height="4" fill="#FDE68A"/>
    </g>

    <rect x="534" y="162" width="128" height="8" class="cat-mat"/>
    <rect x="538" y="170" width="120" height="4" class="cat-mat-edge"/>

    <g class="cat-bubble">
      <g class="day-only" transform="translate(556, 48)">
        <rect x="4" y="0" width="4" height="4" fill="#D97706"/>
        <rect x="12" y="0" width="4" height="4" fill="#D97706"/>
        <rect x="0" y="4" width="20" height="4" fill="#D97706"/>
        <rect x="4" y="8" width="12" height="4" fill="#D97706"/>
        <rect x="8" y="12" width="4" height="4" fill="#D97706"/>
      </g>
      <g class="night-only" transform="translate(558, 48)">
        <rect x="0" y="0" width="12" height="3" fill="#FDE68A"/>
        <rect x="6" y="3" width="3" height="3" fill="#FDE68A"/>
        <rect x="3" y="6" width="3" height="3" fill="#FDE68A"/>
        <rect x="0" y="9" width="12" height="3" fill="#FDE68A"/>
      </g>
    </g>

    <g class="cat-tail">
      <g class="cat-rim">
        <rect x="634" y="115" width="14" height="9" fill="#6E655D"/>
        <rect x="639" y="120" width="14" height="19" fill="#6E655D"/>
        <rect x="634" y="130" width="14" height="19" fill="#6E655D"/>
        <rect x="624" y="140" width="14" height="14" fill="#6E655D"/>
      </g>
      <rect x="626" y="142" width="10" height="10" class="cat-main"/>
      <rect x="636" y="132" width="10" height="15" class="cat-main"/>
      <rect x="641" y="122" width="10" height="15" class="cat-dark"/>
      <rect x="636" y="117" width="10" height="5" class="cat-main"/>
    </g>

    <g transform="translate(556, 72)">
      <!-- 深色模式黑猫月光外轮廓描边（让纯黑猫在暗色背景上清晰立体） -->
      <g class="cat-rim" fill="#6E655D">
        <rect x="8" y="-2" width="9" height="9"/>
        <rect x="8" y="3" width="14" height="14"/>
        <rect x="53" y="-2" width="9" height="9"/>
        <rect x="48" y="3" width="14" height="14"/>
        <rect x="8" y="13" width="54" height="39"/>
        <rect x="3" y="18" width="64" height="29"/>
        <rect x="8" y="48" width="59" height="39"/>
        <rect x="3" y="53" width="69" height="34"/>
        <rect x="13" y="78" width="19" height="14"/>
        <rect x="38" y="78" width="19" height="14"/>
      </g>

      <rect x="10" y="0" width="5" height="5" class="cat-dark"/>
      <rect x="10" y="5" width="10" height="10" class="cat-main"/>
      <rect x="15" y="10" width="5" height="5" class="cat-ear"/>

      <rect x="55" y="0" width="5" height="5" class="cat-dark"/>
      <rect x="50" y="5" width="10" height="10" class="cat-main"/>
      <rect x="50" y="10" width="5" height="5" class="cat-ear"/>

      <rect x="10" y="15" width="50" height="35" class="cat-main"/>
      <rect x="5" y="20" width="60" height="25" class="cat-main"/>

      <rect x="30" y="15" width="10" height="5" class="cat-dark"/>
      <rect x="32.5" y="20" width="5" height="5" class="cat-dark"/>
      <rect x="5" y="25" width="5" height="5" class="cat-dark"/>
      <rect x="60" y="25" width="5" height="5" class="cat-dark"/>

      <rect x="20" y="35" width="30" height="15" class="cat-light"/>

      <g class="cat-eyes">
        <rect x="15" y="27" width="10" height="10" class="cat-eye"/>
        <rect x="17" y="29" width="3" height="3" class="cat-shine"/>
        <rect x="45" y="27" width="10" height="10" class="cat-eye"/>
        <rect x="47" y="29" width="3" height="3" class="cat-shine"/>
      </g>

      <rect x="32.5" y="37" width="5" height="4" class="cat-nose"/>
      <rect x="27.5" y="42" width="5" height="3" class="cat-dark"/>
      <rect x="37.5" y="42" width="5" height="3" class="cat-dark"/>

      <rect x="10" y="50" width="55" height="35" class="cat-main"/>
      <rect x="5" y="55" width="65" height="30" class="cat-main"/>
      <rect x="22.5" y="50" width="25" height="30" class="cat-light"/>
      <rect x="55" y="58" width="10" height="5" class="cat-dark"/>
      <rect x="58" y="68" width="10" height="5" class="cat-dark"/>

      <rect x="15" y="80" width="15" height="10" class="cat-light"/>
      <rect x="40" y="80" width="15" height="10" class="cat-light"/>
      <rect x="20" y="85" width="2.5" height="5" class="cat-dark"/>
      <rect x="47.5" y="85" width="2.5" height="5" class="cat-dark"/>
    </g>
  </g>
</svg>
`;
}

const README_CONTENT = `<!-- PROFILE:START -->
![humyue](./assets/banner.svg)
<!-- PROFILE:END -->
`;

export async function main() {
  const raw = await readFile(CONFIG_PATH, "utf8");
  const config = JSON.parse(raw);

  await mkdir(join(ROOT, "assets"), { recursive: true });
  await writeFile(BANNER_PATH, renderBanner(config), "utf8");
  await writeFile(README_PATH, README_CONTENT, "utf8");

  console.log("已生成 assets/banner.svg 并更新 README.md");
}

const invokedDirectly =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (invokedDirectly) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
