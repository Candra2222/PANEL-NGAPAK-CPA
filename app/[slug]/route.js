import { NextResponse } from "next/server";
import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizeVideoUrl, DEFAULT_VIDEO_URL } from "@/lib/links";

const BOT_RE =
  /(bot|crawler|spider|preview|facebookexternalhit|facebookcatalog|meta-externalagent|googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex|sogou|exabot|facebot|ia_archiver|twitterbot|whatsapp|telegrambot|discordbot|slackbot|skypeuripreview|pinterest|pinterestbot|tumblr|linkedinbot|vkshare|applebot|bytespider|semrushbot|ahrefsbot|google-inspectiontool|tiktok|redditbot|outbrain|pocket|embeds)/i;

// Unambiguous social crawler user agents — mereka DIPAKSA untuk tidak
// mengikuti redirect (tanpa meta refresh) agar preview OG ter-scrape
// dari halaman kita, bukan dari smartlink tujuan.
const SOCIAL_BOT_RE =
  /(facebookexternalhit|facebookcatalog|meta-externalagent|facebot|twitterbot|whatsapp|telegrambot|discordbot|slackbot|skypeuripreview|pinterestbot|tumblr|linkedinbot|vkshare|snapbot|redditbot|outbrain|pocket|applebot|bytespider|ahrefsbot|semrushbot|googlebot|bingbot|slurp|yandex|embeds)/i;

function isBot(ua) {
  return BOT_RE.test(ua || "");
}

function isSocialBot(ua) {
  return SOCIAL_BOT_RE.test(ua || "");
}

function detectBrowser(ua) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/opr\//i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return null;
}

function detectApp(ua) {
  if (/fbav|fban|facebookexternalhit|facebook/i.test(ua)) return "Facebook";
  if (/instagram/i.test(ua)) return "Instagram";
  if (/threads/i.test(ua)) return "Threads";
  if (/tiktok|musical_ly/i.test(ua)) return "TikTok";
  if (/whatsapp/i.test(ua)) return "WhatsApp";
  if (/telegram|android.*tg/i.test(ua)) return "Telegram";
  if (/youtube|com\.google\.android\.youtube/i.test(ua)) return "YouTube";
  if (/messenger/i.test(ua)) return "Messenger";
  if (/line\//i.test(ua)) return "LINE";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/twitter|tweetdeck/i.test(ua)) return "X";
  return null;
}

function detectOS(ua) {
  if (/windows/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return null;
}

function clientInfo(request) {
  const ua = request.headers.get("user-agent") || "";
  return {
    ip:
      request.headers.get("cf-connecting-ip")?.trim() ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null,
    country:
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      null,
    browser: detectBrowser(ua),
    os: detectOS(ua),
    app: detectApp(ua),
  };
}

const cityCache = new Map();

async function resolveCity(ip, headers) {
  if (!ip) return null;
  if (cityCache.has(ip)) return cityCache.get(ip);

  let loc = null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1200);
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,regionName,city,zip`,
      { signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const d = await res.json();
      if (d && d.status === "success") {
        loc = {
          region: d.regionName || null,
          city: d.city || null,
          postal_code: d.zip || null,
        };
      }
    }
  } catch {}

  if (!loc) {
    const headerCity = headers.get("cf-ipcity") || headers.get("x-vercel-ip-city");
    if (headerCity && headerCity.trim()) {
      loc = { region: null, city: headerCity.trim(), postal_code: null };
    }
  }

  cityCache.set(ip, loc);
  return loc;
}

function absoluteImageUrl(value, requestUrl) {
  const v = (value || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  let origin = "";
  try {
    origin = new URL(requestUrl).origin;
  } catch {}
  if (v.startsWith("//")) return `${origin ? origin.replace(/^http:/, "https:") : "https:"}${v}`;
  if (v.startsWith("/") && origin) return origin + v;
  return v;
}

function ogHtml(redirect, requestUrl, autoRedirect) {
  const title = redirect.og_title || redirect.link_name || "Lihat Penawaran";
  const desc = redirect.og_description || "";
  const image = absoluteImageUrl(redirect.og_image, requestUrl);
  const url = redirect.destination_url || "";
  const refresh = autoRedirect ? `<meta http-equiv="refresh" content="0;url=${escapeHtml(url)}" />` : "";
  const twitterCard = image ? "summary_large_image" : "summary";
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(title)}</title>
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${escapeHtml(requestUrl || "")}" />
${desc ? `<meta property="og:description" content="${escapeHtml(desc)}" />` : ""}
${image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : ""}
<meta property="og:image:alt" content="${escapeHtml(title)}" />
<meta property="og:locale" content="id_ID" />
<meta property="og:site_name" content="CPA Link Panel" />
<meta name="twitter:card" content="${twitterCard}" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
${desc ? `<meta name="twitter:description" content="${escapeHtml(desc)}" />` : ""}
${image ? `<meta name="twitter:image" content="${escapeHtml(image)}" />` : ""}
${refresh}
</head>
<body style="background:#0d1117;color:#8b949e;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0">
  <a href="${escapeHtml(url)}" style="color:#10b981">Membuka...</a>
</body>
</html>`;
}

const SPINNER_LANG = {
  id: { searching: 'Mencari pasangan', in: 'di', preparing: 'Menyiapkan profil kamu...' },
  en: { searching: 'Finding a match', in: 'in', preparing: 'Setting up your profile...' },
  ms: { searching: 'Mencari pasangan', in: 'di', preparing: 'Menyediakan profil anda...' },
  tl: { searching: 'Naghahanap ng kapareha', in: 'sa', preparing: 'Inihahanda ang profile mo...' },
  th: { searching: 'กำลังหาคู่', in: 'ใน', preparing: 'กำลังเตรียมโปรไฟล์ของคุณ...' },
  vi: { searching: 'Đang tìm match', in: 'ở', preparing: 'Đang chuẩn bị hồ sơ...' },
  zh: { searching: '正在寻找配对', in: '在', preparing: '正在准备你的资料...' },
  ja: { searching: 'パートナーを探しています', in: 'で', preparing: 'プロフィールを準備中...' },
  ko: { searching: '파트너를 찾고 있습니다', in: '에서', preparing: '프로필을 준비 중...' },
  ar: { searching: 'جاري البحث عن شريك', in: 'في', preparing: 'جاري تجهيز ملفك الشخصي...' },
  es: { searching: 'Buscando pareja', in: 'en', preparing: 'Preparando tu perfil...' },
  pt: { searching: 'Procurando parceiro', in: 'em', preparing: 'Preparando seu perfil...' },
  fr: { searching: 'Recherche de partenaire', in: 'à', preparing: 'Préparation de votre profil...' },
  de: { searching: 'Suche Partner', in: 'in', preparing: 'Profil wird vorbereitet...' },
  ru: { searching: 'Поиск партнёра', in: 'в', preparing: 'Подготовка профиля...' },
  hi: { searching: 'साथी खोज रहे हैं', in: 'में', preparing: 'आपकी प्रोफ़ाइल तैयार हो रही है...' },
  tr: { searching: 'Eşleşme aranıyor', in: '', preparing: 'Profiliniz hazırlanıyor...' },
  it: { searching: 'Ricerca partner', in: 'a', preparing: 'Preparazione profilo...' },
  nl: { searching: 'Op zoek naar een match', in: 'in', preparing: 'Profiel wordt voorbereid...' },
  pl: { searching: 'Szukam partnera', in: 'w', preparing: 'Przygotowywanie profilu...' },
  uk: { searching: 'Пошук партнера', in: 'в', preparing: 'Підготовка профілю...' },
  bn: { searching: 'সঙ্গী খুঁজছে', in: '-এ', preparing: 'প্রোফাইল প্রস্তুত হচ্ছে...' },
  ur: { searching: 'ساتھی تلاش کر رہے ہیں', in: 'میں', preparing: 'آپ کی پروفائل تیار ہو رہی ہے...' },
  fa: { searching: 'جستجوی شریک', in: 'در', preparing: 'آماده‌سازی پروفایل شما...' },
  sw: { searching: 'Inatafuta mwenzi', in: 'katika', preparing: 'Kuandaa wasifu wako...' },
};

function spinnerHtml(redirect, city, videoSrc) {
  const url = redirect.destination_url || "";
  const cityName = city || "...";
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<meta http-equiv="refresh" content="3;url=${escapeHtml(url)}" />
<title>Mencari pasangan...</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#000;overflow:hidden;font-family:system-ui,-apple-system,sans-serif;height:100vh;height:100dvh}

  .bg{position:fixed;inset:0;z-index:0}
  .bg video{width:100%;height:100%;object-fit:cover;display:block;filter:brightness(0.6)}

  .overlay{position:fixed;inset:0;z-index:1;background:rgba(0,0,0,0.35);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;animation:overlayFadeIn .8s ease-out both}
  @keyframes overlayFadeIn{from{opacity:0}to{opacity:1}}

  .card{background:rgba(255,255,255,0.06);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.08);border-radius:24px;padding:40px 36px 36px;display:flex;flex-direction:column;align-items:center;gap:4px;animation:cardFloat 6s ease-in-out infinite,cardSlideUp .6s cubic-bezier(.22,1,.36,1) both}
  @keyframes cardSlideUp{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
  @keyframes cardFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}

  .avatar-wrap{position:relative;margin-bottom:8px}
  .avatar{width:76px;height:76px;border-radius:50%;border:3px solid #ff1e1e;object-fit:cover;box-shadow:0 0 24px rgba(255,30,30,0.25);animation:avatarPulse 2.5s ease-in-out infinite}
  .avatar-ring{position:absolute;inset:-8px;border-radius:50%;border:2px solid rgba(255,30,30,0.25);animation:ringExpand 2.5s ease-in-out infinite}
  @keyframes avatarPulse{0%,100%{transform:scale(1);box-shadow:0 0 24px rgba(255,30,30,0.25)}50%{transform:scale(1.04);box-shadow:0 0 32px rgba(255,30,30,0.4)}}
  @keyframes ringExpand{0%,100%{transform:scale(1);opacity:0.6}50%{transform:scale(1.15);opacity:0}}

  .live-tag{display:inline-flex;align-items:center;gap:5px;background:rgba(255,30,30,0.12);border:1px solid rgba(255,30,30,0.18);border-radius:8px;padding:4px 12px;margin-bottom:14px;animation:liveFadeIn .8s .3s ease both}
  .live-dot{width:6px;height:6px;border-radius:50%;background:#ff1e1e;animation:pulse 1.5s infinite}
  @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(1.5)}}
  .live-text{color:rgba(255,255,255,0.65);font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}
  @keyframes liveFadeIn{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}

  .text{color:#fff;font-size:17px;font-weight:700;text-align:center;padding:0 8px;line-height:1.4;animation:textFadeIn .7s .2s ease both}
  .subtext{color:rgba(255,255,255,0.4);font-size:12px;margin-top:6px;text-align:center;animation:textFadeIn .7s .35s ease both}
  @keyframes textFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}

  .city{background:linear-gradient(135deg,#34d399,#10b981,#06b6d4);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;filter:drop-shadow(0 0 6px rgba(16,185,129,0.4));animation:cityShimmer 2s ease-in-out infinite alternate}
  @keyframes cityShimmer{0%{filter:drop-shadow(0 0 6px rgba(16,185,129,0.4))}100%{filter:drop-shadow(0 0 12px rgba(6,182,212,0.6))}}

  .dots::after{content:'';animation:dots 1.5s steps(4,end) infinite}
  @keyframes dots{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}

  .spinner-area{position:relative;width:56px;height:56px;margin-top:24px;animation:spinnerFadeIn .5s .5s ease both}
  @keyframes spinnerFadeIn{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
  .spinner-ring{position:absolute;inset:0;border-radius:50%;border:3px solid transparent}
  .spinner-outer{border-top-color:#10b981;border-right-color:rgba(16,185,129,0.3);animation:spinA 1.2s cubic-bezier(.6,.1,.3,.9) infinite}
  .spinner-inner{inset:7px;border-bottom-color:#34d399;border-left-color:rgba(52,211,153,0.3);animation:spinB 1.8s cubic-bezier(.6,.1,.3,.9) infinite}
  .spinner-glow{position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(from 0deg,transparent,rgba(16,185,129,0.15),transparent);animation:spinA 2s linear infinite;filter:blur(4px)}
  @keyframes spinA{to{transform:rotate(360deg)}}
  @keyframes spinB{to{transform:rotate(-360deg)}}

  .countdown{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:#10b981;text-shadow:0 0 12px rgba(16,185,129,0.5);z-index:2;animation:countPop .35s cubic-bezier(.22,1,.36,1) both}
  @keyframes countPop{from{opacity:0;transform:scale(1.6)}to{opacity:1;transform:scale(1)}}

  .progress-wrap{width:100%;max-width:160px;height:3px;background:rgba(255,255,255,0.08);border-radius:99px;margin-top:20px;overflow:hidden;animation:spinnerFadeIn .5s .6s ease both}
  .progress-bar{height:100%;width:0%;background:linear-gradient(90deg,#10b981,#34d399);border-radius:99px;animation:progressFill 3s linear forwards}
  @keyframes progressFill{0%{width:0%}100%{width:100%}}
</style>
</head>
<body>
  <div class="bg">
    <video autoplay muted loop playsinline>
      <source src="${escapeHtml(videoSrc)}"${/\.mp4(?:[?#]|$)/i.test(videoSrc) ? ' type="video/mp4"' : ""}>
    </video>
  </div>
  <div class="overlay">
    <div class="card">
      <div class="avatar-wrap">
        <img class="avatar" src="/direck/bg1.jpg" alt="" onerror="this.style.display='none'">
        <div class="avatar-ring"></div>
      </div>
      <div class="live-tag"><span class="live-dot"></span><span class="live-text">LIVE</span></div>
      <div class="text">
        <span data-s="searching">Mencari pasangan</span>
        <span data-s="in"> di </span>
        <span data-s="city" class="city">${escapeHtml(cityName)}</span>
        <span class="dots"></span>
      </div>
      <div class="subtext" data-s="preparing">Menyiapkan profil kamu...</div>
      <div class="spinner-area">
        <div class="spinner-glow"></div>
        <div class="spinner-ring spinner-outer"></div>
        <div class="spinner-ring spinner-inner"></div>
        <div class="countdown" id="cd">3</div>
      </div>
      <div class="progress-wrap"><div class="progress-bar"></div></div>
    </div>
  </div>
  <script>
    var DEST_URL=${JSON.stringify(url)};
    var CITY=${JSON.stringify(cityName)};
    var SPINNER_LANG=${JSON.stringify(SPINNER_LANG)};
    function getLang(){var l=(navigator.language||navigator.userLanguage||'en').substring(0,2).toLowerCase();return SPINNER_LANG[l]?l:'en'}
    var T=SPINNER_LANG[getLang()];
    var s=document.querySelectorAll('[data-s]');
    s.forEach(function(el){var k=el.getAttribute('data-s');if(T[k])el.textContent=T[k]});
    if(CITY){var c=document.querySelector('[data-s="city"]');if(c)c.textContent=CITY}
    var cdEl=document.getElementById('cd');
    var count=3;
    cdEl.textContent=count;
    var iv=setInterval(function(){
      count--;
      if(count>0){
        cdEl.textContent=count;
        cdEl.style.animation='none';
        cdEl.offsetHeight;
        cdEl.style.animation='countPop .35s cubic-bezier(.22,1,.36,1) both';
      }else{
        clearInterval(iv);
        cdEl.textContent='';
      }
    },1000);
    setTimeout(function(){window.location.replace(DEST_URL)},3000);
  </script>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const REDIRECT_COLS_BASE =
  "id, panel_id, sub_id, destination_url, link_name, og_title, og_description, og_image, redirect_mode, landing_page";
const REDIRECT_COLS_WITH_NETWORK = `${REDIRECT_COLS_BASE}, network_name, video_url`;
const REDIRECT_COLS_WITHOUT_VIDEO = `${REDIRECT_COLS_BASE}, network_name`;

export async function GET(request, { params }) {
  const { slug } = await params;
  const supabase = supabaseAdmin();

  let redirect = null;
  let error = null;
  for (const cols of [REDIRECT_COLS_WITH_NETWORK, REDIRECT_COLS_WITHOUT_VIDEO, REDIRECT_COLS_BASE]) {
    const res = await supabase.from("redirects").select(cols).eq("slug", slug).maybeSingle();
    redirect = res.data;
    error = res.error;
    if (!error) break;
    // Fallback bila migration 003/005 (network_name / video_url) belum dijalankan.
    if (!/video_url|network_name/i.test(error.message || "")) break;
  }

  if (error || !redirect) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const videoSrc = normalizeVideoUrl(redirect.video_url) || DEFAULT_VIDEO_URL;

  const ua = request.headers.get("user-agent") || "";

  if (isBot(ua) || isSocialBot(ua)) {
    // Crawler sosial (FB/IG/Threads/Twitter/WA/Telegram/dll) disajikan
    // halaman preview TANPA auto-redirect agar preview gambar/title/deskripsi
    // muncul. UA seperti in-app browser IG/TikTok tetap mendapat redirect.
    return new Response(ogHtml(redirect, request.url, !isSocialBot(ua)), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const info = clientInfo(request);
  after(async () => {
    try {
      const loc = await resolveCity(info.ip, request.headers);
      const row = {
        redirect_id: redirect.id,
        panel_id: redirect.panel_id,
        sub_id: redirect.sub_id,
        ip_address: info.ip,
        country: info.country,
        region: loc ? loc.region : null,
        city: loc ? loc.city : null,
        postal_code: loc ? loc.postal_code : null,
        browser_app: info.browser,
        os_device: info.os,
        app: info.app,
        network_name: redirect.network_name || "Trafee",
      };
      let { error: insertError } = await supabase.from("traffic_logs").insert(row);
      if (insertError && /network_name/i.test(insertError.message || "")) {
        const fallback = { ...row };
        delete fallback.network_name;
        await supabase.from("traffic_logs").insert(fallback);
      } else if (insertError) {
        const fallback = { ...row };
        delete fallback.region;
        delete fallback.city;
        delete fallback.postal_code;
        await supabase.from("traffic_logs").insert(fallback);
      }
    } catch {}
  });

  const destination = redirect.destination_url;

  if (redirect.redirect_mode === "live" || redirect.landing_page === "live") {
    const liveUrl = new URL("/live", request.url);
    liveUrl.searchParams.set("dest", destination);
    if (videoSrc !== DEFAULT_VIDEO_URL) {
      liveUrl.searchParams.set("v", videoSrc);
    }
    const originalParams = new URL(request.url).searchParams;
    for (const [key, value] of originalParams.entries()) {
      if (key !== "dest") {
        liveUrl.searchParams.set(key, value);
      }
    }
    return NextResponse.redirect(liveUrl, { status: 302 });
  }

  if (redirect.redirect_mode === "spinner") {
    let city = null;
    try {
      const loc = await resolveCity(info.ip, request.headers);
      city = loc ? loc.city : null;
    } catch {}
    return new Response(spinnerHtml(redirect, city, videoSrc), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return NextResponse.redirect(destination, { status: 302 });
}
