/**
 * setup-launcher.js — NEON TITAN v4.0 Dynamic 23-Icon & Adaptive Android Launcher Engine
 * Fixes V45 mismatch bug (10 vs 23 aliases): builds ALL 23 icons across mdpi..xxxhdpi + Adaptive XMLs,
 * adds resetDefault() & pinCustomIconShortcut() via ShortcutManager, and patches MainActivity idempotently.
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const PRESETS = [
  {
    "alias": "Launcher1",
    "res": "ic_preset_1",
    "label": "المكاتب 11",
    "useUserIcon": true,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg1\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#6B3F00\"/><stop offset=\"100%\" stop-color=\"#2E1A00\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg1)\"/><circle cx=\"256\" cy=\"256\" r=\"184\" stroke=\"#F59E0B\" stroke-width=\"18\" stroke-dasharray=\"48 22\"/><circle cx=\"256\" cy=\"256\" r=\"142\" fill=\"#3B2200\" stroke=\"#FBBF24\" stroke-width=\"8\"/><rect x=\"196\" y=\"198\" width=\"38\" height=\"142\" rx=\"14\" fill=\"#FFFDF7\"/><rect x=\"278\" y=\"198\" width=\"38\" height=\"142\" rx=\"14\" fill=\"#FFFDF7\"/><polygon points=\"256,118 267,146 297,146 273,164 282,192 256,175 230,192 239,164 215,146 245,146\" fill=\"#FBBF24\"/></svg>",
    "bgColor": "#064E3B"
  },
  {
    "alias": "Launcher2",
    "res": "ic_preset_2",
    "label": "البوصلة",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg2\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#784208\"/><stop offset=\"100%\" stop-color=\"#2A1602\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg2)\"/><circle cx=\"256\" cy=\"256\" r=\"172\" stroke=\"#FBBF24\" stroke-width=\"16\"/><polygon points=\"256,104 308,256 256,408 204,256\" fill=\"#F59E0B\"/><polygon points=\"256,104 308,256 256,256\" fill=\"#FFFDF7\"/><circle cx=\"256\" cy=\"256\" r=\"24\" fill=\"#2A1602\" stroke=\"#FFFDF7\" stroke-width=\"8\"/></svg>",
    "bgColor": "#4A2C00"
  },
  {
    "alias": "Launcher3",
    "res": "ic_preset_3",
    "label": "الدرع والغصن",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg3\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#2F5E4E\"/><stop offset=\"100%\" stop-color=\"#153329\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg3)\"/><path d=\"M256 88 L404 146 V258 C404 352 338 416 256 444 C174 416 108 352 108 258 V146 Z\" fill=\"#1F473A\" stroke=\"#86EFAC\" stroke-width=\"16\" stroke-linejoin=\"round\"/><path d=\"M188 260 L238 310 L334 202\" stroke=\"#FFFDF7\" stroke-width=\"26\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "bgColor": "#153329"
  },
  {
    "alias": "Launcher4",
    "res": "ic_preset_4",
    "label": "الهدى",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg4\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#1E3A8A\"/><stop offset=\"100%\" stop-color=\"#0B192C\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg4)\"/><path d=\"M312 112 C218 112 142 184 142 276 C142 362 214 424 304 424 C340 424 372 412 396 392 C362 400 326 394 294 378 C232 346 204 274 228 206 C246 156 288 124 342 116 C332 113 322 112 312 112 Z\" fill=\"#FBBF24\"/><polygon points=\"348,148 364,190 408,190 372,216 386,258 348,232 310,258 324,216 288,190 332,190\" fill=\"#FFFDF7\"/></svg>",
    "bgColor": "#0B192C"
  },
  {
    "alias": "Launcher5",
    "res": "ic_preset_5",
    "label": "الميزان",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg5\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#243342\"/><stop offset=\"100%\" stop-color=\"#0F172A\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg5)\"/><rect x=\"242\" y=\"126\" width=\"28\" height=\"252\" rx=\"12\" fill=\"#FBBF24\"/><rect x=\"172\" y=\"366\" width=\"168\" height=\"30\" rx=\"14\" fill=\"#F59E0B\"/><rect x=\"116\" y=\"158\" width=\"280\" height=\"22\" rx=\"11\" fill=\"#FFFDF7\"/><circle cx=\"256\" cy=\"132\" r=\"24\" fill=\"#FBBF24\"/></svg>",
    "bgColor": "#0F172A"
  },
  {
    "alias": "Launcher6",
    "res": "ic_preset_6",
    "label": "الإنجاز",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg6\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#0F766E\"/><stop offset=\"100%\" stop-color=\"#072624\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg6)\"/><rect x=\"108\" y=\"294\" width=\"70\" height=\"114\" rx=\"16\" fill=\"#5EEAD4\" opacity=\"0.75\"/><rect x=\"221\" y=\"220\" width=\"70\" height=\"188\" rx=\"16\" fill=\"#2DD4BF\"/><rect x=\"334\" y=\"138\" width=\"70\" height=\"270\" rx=\"16\" fill=\"#FFFDF7\"/><path d=\"M118 232 L242 162 L364 102\" stroke=\"#FBBF24\" stroke-width=\"20\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "bgColor": "#072624"
  },
  {
    "alias": "Launcher7",
    "res": "ic_preset_7",
    "label": "الخلية",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg7\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#9A3412\"/><stop offset=\"100%\" stop-color=\"#431407\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg7)\"/><polygon points=\"256,82 406,168 406,344 256,430 106,344 106,168\" fill=\"#7C2D12\" stroke=\"#FDBA74\" stroke-width=\"16\" stroke-linejoin=\"round\"/><circle cx=\"256\" cy=\"256\" r=\"42\" fill=\"#FFFDF7\"/></svg>",
    "bgColor": "#431407"
  },
  {
    "alias": "Launcher8",
    "res": "ic_preset_8",
    "label": "مفكرتي",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg8\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#4D7C0F\"/><stop offset=\"100%\" stop-color=\"#1A2E05\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"url(#lg8)\"/><rect x=\"132\" y=\"102\" width=\"248\" height=\"308\" rx=\"28\" fill=\"#FFFDF7\"/><rect x=\"132\" y=\"102\" width=\"44\" height=\"308\" rx=\"14\" fill=\"#A3E635\"/><rect x=\"208\" y=\"168\" width=\"136\" height=\"20\" rx=\"10\" fill=\"#365314\"/><rect x=\"208\" y=\"222\" width=\"112\" height=\"18\" rx=\"9\" fill=\"#65A30D\"/><rect x=\"208\" y=\"274\" width=\"128\" height=\"18\" rx=\"9\" fill=\"#65A30D\"/></svg>",
    "bgColor": "#1A2E05"
  },
  {
    "alias": "Launcher9",
    "res": "ic_preset_9",
    "label": "الجرس 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg9\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#F59E0B\"/><stop offset=\"100%\" stop-color=\"#B45309\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#FAF4E6\"/><path d=\"M256 104 C188 104 148 152 148 224 V298 L118 338 V358 H394 V338 L364 298 V224 C364 152 324 104 256 104 Z\" fill=\"url(#lg9)\" stroke=\"#FFFDF7\" stroke-width=\"10\"/><circle cx=\"256\" cy=\"392\" r=\"30\" fill=\"#D97706\"/><circle cx=\"368\" cy=\"142\" r=\"36\" fill=\"#EF4444\" stroke=\"#FFFDF7\" stroke-width=\"8\"/></svg>",
    "bgColor": "#FAF4E6"
  },
  {
    "alias": "Launcher10",
    "res": "ic_preset_10",
    "label": "العدسة 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg10\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#475569\"/><stop offset=\"100%\" stop-color=\"#1E293B\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#F1F5F9\"/><rect x=\"96\" y=\"156\" width=\"320\" height=\"224\" rx=\"44\" fill=\"url(#lg10)\"/><rect x=\"176\" y=\"116\" width=\"108\" height=\"46\" rx=\"16\" fill=\"#334155\"/><circle cx=\"256\" cy=\"268\" r=\"68\" fill=\"#1E293B\" stroke=\"#9BCEEC\" stroke-width=\"14\"/><circle cx=\"256\" cy=\"268\" r=\"28\" fill=\"#38BDF8\"/></svg>",
    "bgColor": "#F1F5F9"
  },
  {
    "alias": "Launcher11",
    "res": "ic_preset_11",
    "label": "الشعلة الزرقاء",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg11\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#38BDF8\"/><stop offset=\"100%\" stop-color=\"#1D4ED8\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#EEF3FB\"/><path d=\"M268 96 C268 164 176 204 176 286 C176 346 218 396 276 396 C326 396 360 356 360 308 C360 272 336 244 312 224 C320 256 304 282 282 282 C256 282 246 254 256 220 C268 178 286 138 268 96 Z\" fill=\"url(#lg11)\"/></svg>",
    "bgColor": "#EEF3FB"
  },
  {
    "alias": "Launcher12",
    "res": "ic_preset_12",
    "label": "الهرم والشمس",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg12\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#FBBF24\"/><stop offset=\"100%\" stop-color=\"#D97706\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#FDF5E6\"/><circle cx=\"352\" cy=\"148\" r=\"52\" fill=\"#F59E0B\" opacity=\"0.45\"/><polygon points=\"236,144 96,388 376,388\" fill=\"url(#lg12)\"/><polygon points=\"236,144 376,388 272,388\" fill=\"#B45309\" opacity=\"0.55\"/></svg>",
    "bgColor": "#FDF5E6"
  },
  {
    "alias": "Launcher13",
    "res": "ic_preset_13",
    "label": "مركز التحكم 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#F3F4F6\"/><rect x=\"104\" y=\"104\" width=\"140\" height=\"140\" rx=\"34\" fill=\"#3B82F6\"/><rect x=\"268\" y=\"104\" width=\"140\" height=\"140\" rx=\"34\" fill=\"#22C55E\"/><rect x=\"104\" y=\"268\" width=\"140\" height=\"140\" rx=\"34\" fill=\"#EF4444\"/><rect x=\"268\" y=\"268\" width=\"140\" height=\"140\" rx=\"34\" fill=\"#F59E0B\"/><circle cx=\"174\" cy=\"174\" r=\"36\" fill=\"#FFFDF7\" opacity=\"0.28\"/><circle cx=\"338\" cy=\"174\" r=\"36\" fill=\"#FFFDF7\" opacity=\"0.28\"/></svg>",
    "bgColor": "#F3F4F6"
  },
  {
    "alias": "Launcher14",
    "res": "ic_preset_14",
    "label": "المخطط الذكي",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#0E3A47\"/><rect x=\"116\" y=\"128\" width=\"280\" height=\"268\" rx=\"38\" fill=\"#FFFDF7\"/><rect x=\"116\" y=\"128\" width=\"280\" height=\"78\" rx=\"38\" fill=\"#F59E0B\"/><circle cx=\"332\" cy=\"306\" r=\"52\" fill=\"none\" stroke=\"#0E3A47\" stroke-width=\"18\" stroke-dasharray=\"260 330\"/></svg>",
    "bgColor": "#0E3A47"
  },
  {
    "alias": "Launcher15",
    "res": "ic_preset_15",
    "label": "النبض الأخضر",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#18181B\"/><circle cx=\"256\" cy=\"256\" r=\"146\" fill=\"#65F21D\"/><path d=\"M182 266 L256 202 L330 266 V336 H282 V290 H230 V336 H182 Z\" stroke=\"#18181B\" stroke-width=\"20\" stroke-linejoin=\"round\"/></svg>",
    "bgColor": "#18181B"
  },
  {
    "alias": "Launcher16",
    "res": "ic_preset_16",
    "label": "كوب الصباح",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><rect width=\"512\" height=\"512\" rx=\"96\" fill=\"#FAF6F0\"/><path d=\"M132 212 H356 V318 C356 364 318 398 272 398 H216 C170 398 132 364 132 318 Z\" fill=\"#5C3720\"/><path d=\"M356 232 H396 C418 232 434 248 434 270 V284 C434 306 418 322 396 322 H356\" stroke=\"#5C3720\" stroke-width=\"22\" stroke-linecap=\"round\"/><path d=\"M204 128 C192 152 216 164 204 188 M256 120 C244 146 268 158 256 184 M308 128 C296 152 320 164 308 188\" stroke=\"#C68B59\" stroke-width=\"16\" stroke-linecap=\"round\"/></svg>",
    "bgColor": "#FAF6F0"
  },
  {
    "alias": "Launcher17",
    "res": "ic_preset_17",
    "label": "المكعب 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg17a\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#F59E0B\"/><stop offset=\"100%\" stop-color=\"#C86432\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"108\" fill=\"#FBF6F0\"/><polygon points=\"256,104 396,184 256,264 116,184\" fill=\"url(#lg17a)\"/><polygon points=\"116,184 256,264 256,416 116,336\" fill=\"#8A4B28\"/><polygon points=\"396,184 256,264 256,416 396,336\" fill=\"#4E2D1A\"/></svg>",
    "bgColor": "#FBF6F0"
  },
  {
    "alias": "Launcher18",
    "res": "ic_preset_18",
    "label": "الدرع الكروي 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><radialGradient id=\"lg18\" cx=\"35%\" cy=\"30%\" r=\"70%\"><stop offset=\"0%\" stop-color=\"#7DD3FC\"/><stop offset=\"55%\" stop-color=\"#2563EB\"/><stop offset=\"100%\" stop-color=\"#14284B\"/></radialGradient></defs><rect width=\"512\" height=\"512\" rx=\"108\" fill=\"#E9EFF8\"/><circle cx=\"256\" cy=\"256\" r=\"154\" fill=\"url(#lg18)\"/><path d=\"M188 262 L236 310 L330 206\" stroke=\"#FFFFFF\" stroke-width=\"24\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    "bgColor": "#E9EFF8"
  },
  {
    "alias": "Launcher19",
    "res": "ic_preset_19",
    "label": "الكبسولة الزمردية",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg19\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#10B981\"/><stop offset=\"55%\" stop-color=\"#065F46\"/><stop offset=\"100%\" stop-color=\"#042F2E\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#F3F2F0\"/><rect x=\"86\" y=\"86\" width=\"340\" height=\"340\" rx=\"74\" fill=\"url(#lg19)\"/><rect x=\"228\" y=\"196\" width=\"56\" height=\"120\" rx=\"28\" fill=\"#FFFFFF\" opacity=\"0.96\"/><circle cx=\"388\" cy=\"124\" r=\"34\" fill=\"#F59E0B\"/></svg>",
    "bgColor": "#065F46"
  },
  {
    "alias": "Launcher20",
    "res": "ic_preset_20",
    "label": "التاج الذهبي 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg20\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#FDE047\"/><stop offset=\"55%\" stop-color=\"#F59E0B\"/><stop offset=\"100%\" stop-color=\"#B45309\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#1F1B17\"/><polygon points=\"104,356 132,168 214,256 256,144 298,256 380,168 408,356\" fill=\"url(#lg20)\"/><rect x=\"104\" y=\"366\" width=\"304\" height=\"36\" rx=\"16\" fill=\"#FBBF24\"/></svg>",
    "bgColor": "#1F1B17"
  },
  {
    "alias": "Launcher21",
    "res": "ic_preset_21",
    "label": "الجوهرة 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg21\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#38BDF8\"/><stop offset=\"50%\" stop-color=\"#10B981\"/><stop offset=\"100%\" stop-color=\"#047857\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#0F172A\"/><polygon points=\"160,128 352,128 424,224 256,400 88,224\" fill=\"url(#lg21)\"/><polygon points=\"160,128 352,128 256,224\" fill=\"#FFFFFF\" opacity=\"0.35\"/></svg>",
    "bgColor": "#0F172A"
  },
  {
    "alias": "Launcher22",
    "res": "ic_preset_22",
    "label": "الانطلاقة 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><linearGradient id=\"lg22\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#FB923C\"/><stop offset=\"100%\" stop-color=\"#EA580C\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#111827\"/><path d=\"M256 96 C324 148 348 232 324 328 L188 328 C164 232 188 148 256 96 Z\" fill=\"url(#lg22)\"/><circle cx=\"256\" cy=\"214\" r=\"34\" fill=\"#FFFFFF\"/><path d=\"M188 268 L136 320 L188 328 Z M324 268 L376 320 L324 328 Z\" fill=\"#FBBF24\"/></svg>",
    "bgColor": "#111827"
  },
  {
    "alias": "Launcher23",
    "res": "ic_preset_23",
    "label": "الأفق المشرق 3D",
    "useUserIcon": false,
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\" fill=\"none\"><defs><radialGradient id=\"lg23\" cx=\"50%\" cy=\"50%\" r=\"55%\"><stop offset=\"0%\" stop-color=\"#FEF08A\"/><stop offset=\"65%\" stop-color=\"#F59E0B\"/><stop offset=\"100%\" stop-color=\"#D97706\"/></radialGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#FBF6F0\"/><circle cx=\"256\" cy=\"256\" r=\"118\" fill=\"url(#lg23)\"/><circle cx=\"256\" cy=\"256\" r=\"164\" stroke=\"#F59E0B\" stroke-width=\"14\" stroke-dasharray=\"28 24\" opacity=\"0.55\"/></svg>",
    "bgColor": "#FBF6F0"
  }
];

const DENSITIES = [
  { dir: "mipmap-mdpi", size: 48, fg: 108 },
  { dir: "mipmap-hdpi", size: 72, fg: 162 },
  { dir: "mipmap-xhdpi", size: 96, fg: 216 },
  { dir: "mipmap-xxhdpi", size: 144, fg: 324 },
  { dir: "mipmap-xxxhdpi", size: 192, fg: 432 }
];

function findMainActivity(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (ent.name === "MainActivity.java") {
      return full;
    }
  }
  return null;
}

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function isValidImageFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const meta = await sharp(filePath).metadata();
    return !!(meta && meta.width > 0 && meta.height > 0);
  } catch (err) {
    console.warn(`[Launcher] Ignoring unsupported image (${filePath}): ${err.message}`);
    return false;
  }
}

async function renderIconToFile(source, fallbackSvg, size, outPath) {
  try {
    await sharp(source).resize(size, size, { fit: "cover" }).png().toFile(outPath);
    return;
  } catch (err) {
    console.warn(`[Launcher] Primary failed for ${outPath}, using SVG fallback: ${err.message}`);
  }
  try {
    await sharp(Buffer.from(fallbackSvg, "utf8")).resize(size, size, { fit: "cover" }).png().toFile(outPath);
    return;
  } catch (err2) {
    await sharp({ create: { width: size, height: size, channels: 4, background: { r: 6, g: 95, b: 70, alpha: 1 } } }).png().toFile(outPath);
  }
}

async function renderAdaptiveForeground(source, fallbackSvg, fgSize, outPath) {
  const inner = Math.round(fgSize * 0.74);
  const pad = Math.floor((fgSize - inner) / 2);
  let innerBuf;
  try {
    innerBuf = await sharp(source).resize(inner, inner, { fit: "cover" }).png().toBuffer();
  } catch (e) {
    innerBuf = await sharp(Buffer.from(fallbackSvg, "utf8")).resize(inner, inner, { fit: "cover" }).png().toBuffer();
  }
  await sharp({ create: { width: fgSize, height: fgSize, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: innerBuf, left: pad, top: pad }])
    .png()
    .toFile(outPath);
}

async function generateIcons() {
  const resRoot = path.join("android", "app", "src", "main", "res");
  const userIconPath = path.join("assets", "icon.png");
  const hasValidUserIcon = await isValidImageFile(userIconPath);

  const splashPath = path.join(resRoot, "drawable", "splash.png");
  if (fs.existsSync(splashPath) && !(await isValidImageFile(splashPath))) {
    await renderIconToFile(Buffer.from(PRESETS[0].svg, "utf8"), PRESETS[0].svg, 512, splashPath);
  }

  for (const d of DENSITIES) fs.mkdirSync(path.join(resRoot, d.dir), { recursive: true });
  const anydpiDir = path.join(resRoot, "mipmap-anydpi-v26");
  const valuesDir = path.join(resRoot, "values");
  fs.mkdirSync(anydpiDir, { recursive: true });
  fs.mkdirSync(valuesDir, { recursive: true });

  const bgColorEntries = PRESETS.map(p => `    <color name="off11_bg_${p.res}">${p.bgColor || "#064E3B"}</color>`).join("\n");
  fs.writeFileSync(
    path.join(valuesDir, "off11_icon_bg.xml"),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="off11_icon_bg">#064E3B</color>\n${bgColorEntries}\n</resources>\n`,
    "utf8"
  );

  for (const p of PRESETS) {
    const inputSource = (p.useUserIcon && hasValidUserIcon) ? userIconPath : Buffer.from(p.svg, "utf8");
    for (const d of DENSITIES) {
      await renderIconToFile(inputSource, p.svg, d.size, path.join(resRoot, d.dir, `${p.res}.png`));
      await renderAdaptiveForeground(inputSource, p.svg, d.fg, path.join(resRoot, d.dir, `${p.res}_fg.png`));
    }
    const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/off11_bg_${p.res}"/>\n    <foreground android:drawable="@mipmap/${p.res}_fg"/>\n</adaptive-icon>\n`;
    fs.writeFileSync(path.join(anydpiDir, `${p.res}.xml`), adaptiveXml, "utf8");
  }
  console.log(`[Launcher] Generated all ${PRESETS.length} adaptive + legacy icon sets (mdpi..xxxhdpi).`);
}

function writeNativePlugin() {
  const javaRoot = path.join("android", "app", "src", "main", "java");
  const mainActPath = findMainActivity(javaRoot);
  if (!mainActPath) throw new Error("MainActivity.java not found under " + javaRoot);

  let mainContent = fs.readFileSync(mainActPath, "utf8");
  const pkgMatch = mainContent.match(/package\s+([a-zA-Z0-9_.]+)\s*;/);
  const pkgName = pkgMatch ? pkgMatch[1] : "com.offices11.localapp";
  const javaDir = path.dirname(mainActPath);
  const aliasListJava = PRESETS.map(p => `"${p.alias}"`).join(", ");

  const pluginJava = `package ${pkgName};

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LauncherSwitch")
public class LauncherSwitchPlugin extends Plugin {
    private static final String[] ALIASES = new String[] { ${aliasListJava} };

    private boolean isValidAlias(String alias) {
        if (alias == null) return false;
        for (String a : ALIASES) {
            if (a.equals(alias)) return true;
        }
        return false;
    }

    @PluginMethod
    public void getCurrent(PluginCall call) {
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();
        String pkg = ctx.getPackageName();
        String active = "Launcher1";
        for (String alias : ALIASES) {
            ComponentName cn = new ComponentName(pkg, pkg + "." + alias);
            int state = pm.getComponentEnabledSetting(cn);
            if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                active = alias;
                break;
            }
        }
        JSObject ret = new JSObject();
        ret.put("alias", active);
        ret.put("count", ALIASES.length);
        call.resolve(ret);
    }

    private void applyAlias(String target, PluginCall call) {
        if (!isValidAlias(target)) {
            call.reject("INVALID_ALIAS: " + target);
            return;
        }
        Context ctx = getContext();
        PackageManager pm = ctx.getPackageManager();
        String pkg = ctx.getPackageName();
        try {
            ComponentName enableCn = new ComponentName(pkg, pkg + "." + target);
            pm.setComponentEnabledSetting(enableCn, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String alias : ALIASES) {
                if (!alias.equals(target)) {
                    ComponentName disableCn = new ComponentName(pkg, pkg + "." + alias);
                    pm.setComponentEnabledSetting(disableCn, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
                }
            }
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("alias", target);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("SWITCH_FAILED: " + e.getMessage());
        }
    }

    @PluginMethod
    public void resetDefault(PluginCall call) {
        applyAlias("Launcher1", call);
    }

    @PluginMethod
    public void setAlias(PluginCall call) {
        applyAlias(call.getString("alias"), call);
    }

    @PluginMethod
    public void pinCustomIconShortcut(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            ret.put("supported", false);
            ret.put("pinned", false);
            call.resolve(ret);
            return;
        }
        String label = call.getString("label", "منظومة المكاتب 11");
        String b64 = call.getString("base64Png", "");
        if (b64 == null || b64.isEmpty()) {
            call.reject("EMPTY_ICON");
            return;
        }
        try {
            Context ctx = getContext();
            ShortcutManager sm = ctx.getSystemService(ShortcutManager.class);
            if (sm == null || !sm.isRequestPinShortcutSupported()) {
                ret.put("supported", false);
                ret.put("pinned", false);
                call.resolve(ret);
                return;
            }
            String clean = b64.contains(",") ? b64.substring(b64.indexOf(",") + 1) : b64;
            byte[] bytes = Base64.decode(clean, Base64.DEFAULT);
            Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (bmp == null) {
                call.reject("INVALID_IMAGE_BYTES");
                return;
            }
            Intent launchIntent = new Intent(ctx, MainActivity.class);
            launchIntent.setAction(Intent.ACTION_VIEW);
            launchIntent.putExtra("widget_route", "today");
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            ShortcutInfo info = new ShortcutInfo.Builder(ctx, "off11_custom_" + System.currentTimeMillis())
                    .setShortLabel(label.length() > 22 ? label.substring(0, 22) : label)
                    .setIcon(Icon.createWithBitmap(bmp))
                    .setIntent(launchIntent)
                    .build();
            boolean req = sm.requestPinShortcut(info, null);
            ret.put("supported", true);
            ret.put("pinned", req);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("PIN_SHORTCUT_ERR: " + e.getMessage());
        }
    }
}
`;
  fs.writeFileSync(path.join(javaDir, "LauncherSwitchPlugin.java"), pluginJava, "utf8");

  if (/registerPlugin\s*\(\s*LauncherSwitchPlugin\.class\s*\)/.test(mainContent)) {
    console.log("[Launcher] LauncherSwitchPlugin already registered in MainActivity.java.");
  } else if (/super\.onCreate\s*\([^;]*\)\s*;/.test(mainContent)) {
    mainContent = mainContent.replace(
      /([ \t]*)(super\.onCreate\s*\([^;]*\)\s*;)/,
      `$1registerPlugin(LauncherSwitchPlugin.class);\n$1$2`
    );
    fs.writeFileSync(mainActPath, mainContent, "utf8");
  } else {
    const clsRe = /(class\s+MainActivity\s+extends\s+[^{]+\{)/;
    mainContent = mainContent.replace(
      clsRe,
      `$1\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(LauncherSwitchPlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n`
    );
    fs.writeFileSync(mainActPath, mainContent, "utf8");
  }
  console.log(`[Launcher] Installed 23-alias LauncherSwitchPlugin.java in ${pkgName}`);
}

function patchManifest() {
  const manifestPath = path.join("android", "app", "src", "main", "AndroidManifest.xml");
  let xml = fs.readFileSync(manifestPath, "utf8");

  if (!xml.includes("android.permission.USE_BIOMETRIC")) {
    xml = xml.replace("<application", '    <uses-permission android:name="android.permission.USE_BIOMETRIC" />\n\n    <application');
  }

  const mainActNameMatch = xml.match(/android:name="([^"]*MainActivity)"/);
  const targetActivity = mainActNameMatch ? mainActNameMatch[1] : ".MainActivity";

  const launcherFilterRe = /<intent-filter\b[^>]*>(?:(?!<\/intent-filter>)[\s\S])*?android\.intent\.category\.LAUNCHER(?:(?!<\/intent-filter>)[\s\S])*?<\/intent-filter>/g;
  if (launcherFilterRe.test(xml)) xml = xml.replace(launcherFilterRe, "");

  xml = xml.replace(/<activity-alias[\s\S]*?<\/activity-alias>/g, "");

  const aliasesXml = PRESETS.map((p, idx) => {
    const enabled = idx === 0 ? "true" : "false";
    return `
        <activity-alias
            android:name=".${p.alias}"
            android:targetActivity="${targetActivity}"
            android:enabled="${enabled}"
            android:exported="true"
            android:icon="@mipmap/${p.res}"
            android:roundIcon="@mipmap/${p.res}"
            android:label="${xmlEscape(p.label)}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity-alias>`;
  }).join("\n");

  if (!xml.includes("</application>")) throw new Error("</application> not found");
  xml = xml.replace("</application>", `${aliasesXml}\n\n    </application>`);
  fs.writeFileSync(manifestPath, xml, "utf8");
  console.log(`[Launcher] Patched AndroidManifest.xml with ALL ${PRESETS.length} activity-aliases.`);
}

async function main() {
  await generateIcons();
  writeNativePlugin();
  patchManifest();
  console.log("[Launcher] 23-Icon Dynamic Launcher Engine completed successfully!");
}

main().catch(err => { console.error("[Launcher] FATAL:", err); process.exit(1); });
