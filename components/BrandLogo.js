"use client";

import {
  FaAndroid,
  FaApple,
  FaWindows,
  FaLinux,
  FaChrome,
  FaSafari,
  FaEdge,
  FaFirefoxBrowser,
  FaOpera,
  FaFacebook,
  FaInstagram,
  FaWhatsapp,
  FaTelegram,
  FaYoutube,
  FaLine,
  FaXTwitter,
  FaTiktok,
} from "react-icons/fa6";
import { SiThreads, SiMessenger } from "react-icons/si";
import { countries as COUNTRY_CODES, hasFlag } from "country-flag-icons";
import * as Flags from "country-flag-icons/react/3x2";

const DEVICE_ICONS = {
  Android: { Icon: FaAndroid, color: "#3ddc84" },
  iPhone: { Icon: FaApple, color: "#ffffff" },
  iPad: { Icon: FaApple, color: "#ffffff" },
  iOS: { Icon: FaApple, color: "#ffffff" },
  macOS: { Icon: FaApple, color: "#ffffff" },
  Windows: { Icon: FaWindows, color: "#00adef" },
  Linux: { Icon: FaLinux, color: "#fcc624" },
  "Desktop Windows": { Icon: FaWindows, color: "#00adef" },
  "Desktop Linux": { Icon: FaLinux, color: "#fcc624" },
};

const APP_ICONS = {
  Facebook: { Icon: FaFacebook, color: "#1877f2" },
  Instagram: { Icon: FaInstagram, color: "#e4405f" },
  Threads: { Icon: SiThreads, color: "#ffffff" },
  X: { Icon: FaXTwitter, color: "#ffffff" },
  TikTok: { Icon: FaTiktok, color: "#ffffff" },
  WhatsApp: { Icon: FaWhatsapp, color: "#25d366" },
  Telegram: { Icon: FaTelegram, color: "#229ed9" },
  YouTube: { Icon: FaYoutube, color: "#ff0000" },
  Messenger: { Icon: SiMessenger, color: "#00b2ff" },
  LINE: { Icon: FaLine, color: "#06c755" },
};

const BROWSER_ICONS = {
  Chrome: { Icon: ChromeBrand },
  Safari: { Icon: FaSafari, color: "#00b2ff" },
  Edge: { Icon: FaEdge, color: "#0078d4" },
  Firefox: { Icon: FaFirefoxBrowser, color: "#ff7139" },
  Opera: { Icon: FaOpera, color: "#ff1b2d" },
  "Samsung Internet": { Icon: FaChrome, color: "#1428a0" },
};

const NETWORK_LOGOS = {
  Trafee: "/trafee.png",
  iMonetizeIt: "/imo.png",
};

function ChromeBrand({ size = 16, title }) {
  return (
    <svg
      viewBox="8 8 176 176.01"
      width={size}
      height={size}
      style={{ borderRadius: "50%", overflow: "hidden" }}
      aria-label={title}
      role="img"
    >
      <path d="M21.97 8v108h39.39L96 56h88V8z" fill="#db4437" />
      <path d="M8 184h83.77l38.88-38.88V116H61.36L8 24.48z" fill="#0f9d58" />
      <path d="M96 56l34.65 60-38.88 68H184V56z" fill="#ffcd40" />
      <circle cx="96" cy="96" r="40" fill="#f1f1f1" />
      <circle cx="96" cy="96" r="32" fill="#4285f4" />
    </svg>
  );
}

export function DeviceLogo({ device, size = 16 }) {
  const meta = DEVICE_ICONS[device] || { Icon: FaAndroid, color: "#3ddc84" };
  const Icon = meta.Icon;
  return <Icon size={size} color={meta.color} title={device} />;
}

export function AppLogo({ app, size = 16 }) {
  const meta = APP_ICONS[app] || { Icon: FaInstagram, color: "#e4405f" };
  const Icon = meta.Icon;
  return <Icon size={size} color={meta.color} title={app} />;
}

export function BrowserLogo({ browser, size = 16 }) {
  const meta = BROWSER_ICONS[browser] || { Icon: ChromeBrand };
  const Icon = meta.Icon;
  return <Icon size={size} color={meta.color} title={browser} />;
}

export function NetworkLogo({ network, size = 16 }) {
  const src = NETWORK_LOGOS[network];
  if (!src) {
    const label =
      network === "iMonetizeIt" ? "iMI" : network === "All Network" ? "ALL" : network;
    return (
      <span
        className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-surface-2 border border-line text-muted"
        title={network}
      >
        {label}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={network}
      title={network}
      style={{
        height: size,
        width: "auto",
        objectFit: "contain",
        display: "inline-block",
        verticalAlign: "middle",
      }}
    />
  );
}

const COUNTRY_CODE_ALIASES = {
  UK: "GB",
  UKM: "GB",
};

let _countryNameToCode = null;
function getCountryNameToCode() {
  if (_countryNameToCode) return _countryNameToCode;
  const map = new Map();
  let dn = null;
  try {
    dn = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {}
  for (const code of COUNTRY_CODES || []) {
    const upper = String(code).toUpperCase();
    if (dn) {
      try {
        const name = dn.of(upper);
        if (name && typeof name === "string") {
          map.set(name.toLowerCase(), upper);
        }
      } catch {}
    }
  }
  // common aliases
  map.set("united kingdom", "GB");
  map.set("uk", "GB");
  map.set("russia", "RU");
  map.set("south korea", "KR");
  map.set("north korea", "KP");
  map.set("iran", "IR");
  map.set("syria", "SY");
  map.set("laos", "LA");
  map.set("vietnam", "VN");
  map.set("bolivia", "BO");
  map.set("venezuela", "VE");
  map.set("tanzania", "TZ");
  map.set("moldova", "MD");
  map.set("taiwan", "TW");
  map.set("palestine", "PS");
  _countryNameToCode = map;
  return map;
}

function toCountryTitleCase(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/(^|[\s\-('])([a-z])/g, (m, sep, c) => sep + c.toUpperCase());
}

function countryDisplayName(code, fallback) {
  const upper = String(code || "").toUpperCase();
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    const name = dn.of(upper);
    if (name && name !== upper) return name;
  } catch {}
  return fallback || upper;
}

function resolveCountry(country) {
  const raw = String(country ?? "").trim().replace(/\s+/g, " ");
  if (!raw) return { raw: "", code: "", name: "" };

  const upper = raw.toUpperCase();
  const alias = COUNTRY_CODE_ALIASES[upper];

  // ISO-2 code input (e.g. "ID", "us")
  if (alias || /^[A-Z]{2}$/.test(upper)) {
    const code = alias || upper;
    if (hasFlag(code)) {
      return { raw, code, name: countryDisplayName(code, toCountryTitleCase(raw)) };
    }
  }

  // Full country name input (e.g. "Indonesia", "UNITED STATES")
  const byName = getCountryNameToCode().get(raw.toLowerCase());
  if (byName && hasFlag(byName)) {
    return { raw, code: byName, name: countryDisplayName(byName, toCountryTitleCase(raw)) };
  }

  // Fallback: keep a readable name
  return { raw, code: "", name: /^[A-Z]{2}$/.test(upper) ? upper : toCountryTitleCase(raw) };
}

export function flagEmoji(country) {
  const { code } = resolveCountry(country);
  if (code.length !== 2 || !hasFlag(code)) return "???";
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

export function CountryFlag({ country, size = 18 }) {
  const { raw, code, name } = resolveCountry(country);
  if (!raw) {
    return <span className="text-xs text-muted">-</span>;
  }

  const Flag = code.length === 2 && hasFlag(code) ? Flags[code] : null;
  const label = name || raw;

  if (Flag) {
    return (
      <span className="inline-flex items-center gap-1.5" title={label} aria-label={label}>
        <Flag
          width={size}
          height={Math.round(size * 0.75)}
          style={{ display: "inline-block", verticalAlign: "middle", borderRadius: 2, flexShrink: 0 }}
        />
      </span>
    );
  }

  // Fallback: tampilkan nama/kode negara agar tidak kosong saat format tidak dikenali.
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-surface-2 border border-line text-muted"
      title={label}
      aria-label={label}
    >
      {label.length > 14 ? label.slice(0, 14) + "?" : label}
    </span>
  );
}
