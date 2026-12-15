import { normalizeVideoUrl, DEFAULT_VIDEO_URL } from "@/lib/links";

function escapeAttr(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const dest = searchParams.get("dest") || "#";
  const videoSrc = normalizeVideoUrl(searchParams.get("v")) || DEFAULT_VIDEO_URL;
  const extraParams = [];
  for (const [key, value] of searchParams.entries()) {
    if (key !== "dest" && key !== "v") {
      extraParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  }
  const extraQuery = extraParams.length > 0 ? `&${extraParams.join("&")}` : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<meta name="robots" content="noindex, nofollow">
<title>Live Stream</title>
<script src="https://cdn.tailwindcss.com"><\/script>
<style type="text/tailwindcss">
@layer utilities {
  .text-shadow-sm { text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
  .text-shadow-xs { text-shadow: 0 1px 3px rgba(0,0,0,0.5); }
  .text-shadow-md { text-shadow: 0 1px 3px rgba(0,0,0,0.6); }
}
</style>
<style>
@keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.4); } }
@keyframes floatHeart { 0% { opacity: 1; transform: translateY(0) scale(0.4) rotate(0deg); } 15% { opacity: 1; transform: translateY(-30px) scale(1.1) rotate(-8deg); } 50% { opacity: 0.9; transform: translateY(-120px) scale(0.9) rotate(8deg); } 100% { opacity: 0; transform: translateY(-240px) scale(0.5) rotate(-3deg); } }
@keyframes slideComment { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
@keyframes typingBounce { 0%, 60%, 100% { transform: translateY(0); opacity: 0.3; } 30% { transform: translateY(-3px); opacity: 1; } }
@keyframes rotateGlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes orbFloat { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(8px, -6px) scale(1.15); } }
@keyframes ringRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes fadeInScale { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
@keyframes textSlideUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
@keyframes btnReveal { from { opacity: 0; transform: translateY(14px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes btnGradient { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes borderGlow { 0%, 100% { background-position: 0% 50%; opacity: 0.3; } 50% { background-position: 100% 50%; opacity: 0.6; } }
@keyframes btnShimmer { 0% { left: -100%; } 40%, 100% { left: 100%; } }
@keyframes counterPulse { 0% { opacity: 0; transform: scale(0.9); } 60% { opacity: 1; transform: scale(1.05); } 100% { opacity: 1; transform: scale(1); } }
@keyframes starTwinkle { 0%, 100% { opacity: 0; transform: scale(0.5); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes joinSlideIn { 0% { opacity: 0; transform: translateX(-100%) scale(0.8); } 12% { opacity: 1; transform: translateX(0) scale(1); } 88% { opacity: 1; transform: translateX(0) scale(1); } 100% { opacity: 0; transform: translateX(-100%) scale(0.8); } }

.highlight { background: linear-gradient(135deg, #ff6b6b, #ff8e8e); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }

.popup-overlay { display: none !important; opacity: 0 !important; transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), background 0.5s ease, backdrop-filter 0.5s ease; }
.popup-overlay.show { display: flex !important; opacity: 1 !important; background: rgba(0,0,0,0.65) !important; backdrop-filter: blur(6px) !important; -webkit-backdrop-filter: blur(6px) !important; }
.popup-box { opacity: 0 !important; transform: scale(0.75) translateY(2.5rem) !important; transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
.popup-overlay.show .popup-box { opacity: 1 !important; transform: scale(1) translateY(0) !important; }
.popup-overlay.show .popup-avatar-ring { animation: ringRotate 3s linear infinite, fadeInScale 0.5s ease 0.2s forwards; }
.popup-overlay.show .popup-avatar-img { animation: fadeInScale 0.5s ease 0.3s forwards; }
.popup-overlay.show .popup-live-tag { animation: fadeInScale 0.4s ease 0.5s forwards; }
.popup-overlay.show .popup-viewers-live { animation: textSlideUp 0.5s ease 0.35s forwards; }
.popup-overlay.show .popup-title { animation: textSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards; }
.popup-overlay.show .popup-desc { animation: textSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.5s forwards; }
.popup-overlay.show .popup-btn { animation: btnReveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.6s forwards; }
.popup-overlay.show .popup-trust { animation: textSlideUp 0.4s ease 0.8s forwards; }
.popup-overlay.show .popup-counter { animation: counterPulse 0.5s ease 0.45s forwards; }

.popup-box::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: conic-gradient(from 0deg, transparent, rgba(255,30,30,0.08), transparent, rgba(255,60,120,0.06), transparent); animation: rotateGlow 6s linear infinite; pointer-events: none; }
.popup-box::after { content: ''; position: absolute; top: 1px; left: 1px; right: 1px; bottom: 1px; border-radius: 27px; background: linear-gradient(160deg, rgba(20,20,40,0.98), rgba(30,15,35,0.99)); z-index: 0; pointer-events: none; }
.popup-box > * { position: relative; z-index: 1; }

.popup-btn:active { transform: scale(0.96) !important; }
.popup-btn.primary::before { content: ''; position: absolute; inset: -2px; border-radius: 18px; background: linear-gradient(135deg, #ff1e1e, #ff6b6b, #ff8e57, #ff1e1e); background-size: 300% 300%; animation: borderGlow 2.5s ease infinite; z-index: -1; opacity: 0.5; filter: blur(6px); }
.popup-btn.primary::after { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent); animation: btnShimmer 2s ease-in-out infinite; animation-delay: 1.2s; }
.popup-btn.primary:hover { box-shadow: 0 10px 36px rgba(255,30,30,0.5), 0 0 0 1px rgba(255,255,255,0.2) inset; transform: translateY(-1px); }

.side-btn:active .icon-circle { transform: scale(0.85); }

.join-toast {
    display: flex; align-items: center; gap: 7px;
    background: rgba(0,0,0,0.45); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px; padding: 5px 12px 5px 5px;
    pointer-events: none;
    animation: joinSlideIn 3.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.join-toast-avatar {
    width: 24px; height: 24px; border-radius: 50%;
    background: linear-gradient(135deg, #ff6b6b, #ff8e53);
    background-size: cover; background-position: center;
    flex-shrink: 0;
}
.join-toast-text {
    color: rgba(255,255,255,0.9); font-size: 11.5px; line-height: 1.3;
    white-space: nowrap; text-shadow: 0 1px 3px rgba(0,0,0,0.4);
}
.join-toast-name { color: #fbbf24; font-weight: 700; }
.typing-indicator.show { display: flex; }

.comment { margin-bottom: 5px; animation: slideComment 0.35s ease-out; max-width: 80%; }
.comment-body { display: inline; }
.comment-name { font-size: 12px; font-weight: 700; margin-right: 5px; }
.comment-text { color: rgba(255,255,255,0.9); font-size: 13px; line-height: 1.3; word-break: break-word; text-shadow: 0 1px 3px rgba(0,0,0,0.5); }
.floating-heart { position: absolute; z-index: 25; pointer-events: none; animation: floatHeart 1.8s ease-out forwards; }
.comment-name.color-0 { color: #ffe066; }
.comment-name.color-1 { color: #6ee7b7; }
.comment-name.color-2 { color: #93c5fd; }
.comment-name.color-3 { color: #f9a8d4; }
.comment-name.color-4 { color: #fbbf24; }
.comment-name.color-5 { color: #a78bfa; }
</style>
</head>
<body class="h-screen overflow-hidden bg-black font-sans lg:flex lg:items-center lg:justify-center lg:bg-[#0a0a0a]">

<div data-area="video" class="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] lg:w-[400px] lg:h-[min(88vh,820px)] lg:rounded-[20px] lg:shadow-[0_20px_80px_rgba(0,0,0,0.7)]">
    <video class="w-full h-full object-cover block" autoplay muted loop playsinline>
        <source src="${escapeAttr(videoSrc)}"${/\.mp4(?:[?#]|$)/i.test(videoSrc) ? ' type="video/mp4"' : ""}>
    </video>
    <div class="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65 pointer-events-none lg:rounded-[20px]"></div>

    <div class="absolute top-0 left-0 right-0 flex items-center justify-between p-3 pt-[max(12px,env(safe-area-inset-top))] z-20 md:p-4 md:px-5 lg:p-4 lg:px-5">
        <div class="flex items-center gap-2">
            <div class="w-[38px] h-[38px] rounded-full border-2 border-red-600 p-0.5 shrink-0">
                <img class="w-full h-full rounded-full object-cover" src="/direck/bg1.jpg" alt="Host" onerror="this.parentElement.innerHTML='<div class=&quot;w-full h-full rounded-full bg-gradient-to-br from-red-600 to-red-500 flex items-center justify-center text-white text-sm font-extrabold&quot;>D</div>'">
            </div>
            <div class="flex flex-col">
                <span class="text-white text-[13px] font-bold text-shadow-sm md:text-[14px]" data-i18n="hostName">direck_live</span>
                <span class="text-white/55 text-[10px]" data-i18n="followers">24.3K followers</span>
            </div>
        </div>
        <div class="flex items-center gap-1.5">
            <div class="inline-flex items-center gap-1 bg-white/18 backdrop-blur-sm py-0.5 px-2 rounded">
                <span class="w-[5px] h-[5px] bg-red-600 rounded-full animate-[pulse_1.5s_infinite]"></span>
                <span class="text-white text-[10px] font-bold tracking-wider">LIVE</span>
            </div>
            <div class="inline-flex items-center gap-1 bg-black/40 backdrop-blur-sm py-0.5 px-2 rounded text-white text-[11px] font-semibold">
                <span>&#128065;</span>
                <span id="viewer-count">1,247</span>
            </div>
        </div>
    </div>

    <div id="join-container" class="absolute left-3 top-[55px] z-20 flex flex-col gap-1.5 pointer-events-none lg:top-[60px] lg:left-4"></div>

    <div class="absolute right-2.5 bottom-[100px] flex flex-col items-center gap-3.5 z-20 md:right-4 md:bottom-[120px] md:gap-4 lg:right-3 lg:bottom-[240px]">
        <div class="flex flex-col items-center gap-0.5 cursor-pointer select-none" id="btn-like" onclick="triggerLike()">
            <div class="w-[42px] h-[42px] rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-lg transition-transform relative md:w-[46px] md:h-[46px] md:text-xl" id="like-icon">&#10084;</div>
            <span class="text-white/75 text-[9px] font-semibold text-shadow-md" id="like-count">32.1K</span>
        </div>
        <div class="flex flex-col items-center gap-0.5 cursor-pointer select-none">
            <div class="w-[42px] h-[42px] rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-lg transition-transform relative md:w-[46px] md:h-[46px] md:text-xl">&#128172;</div>
            <span class="text-white/75 text-[9px] font-semibold text-shadow-md" data-i18n="chat">Chat</span>
        </div>
        <div class="flex flex-col items-center gap-0.5 cursor-pointer select-none" id="btn-gift" onclick="triggerGift()">
            <div class="w-[42px] h-[42px] rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-lg transition-transform relative md:w-[46px] md:h-[46px] md:text-xl">&#127873;</div>
            <span class="text-white/75 text-[9px] font-semibold text-shadow-md" data-i18n="gift">Gift</span>
        </div>
        <div class="flex flex-col items-center gap-0.5 cursor-pointer select-none">
            <div class="w-[42px] h-[42px] rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-lg transition-transform relative md:w-[46px] md:h-[46px] md:text-xl">&#8943;</div>
            <span class="text-white/75 text-[9px] font-semibold text-shadow-md" data-i18n="more">More</span>
        </div>
    </div>

    <div class="absolute bottom-0 left-0 right-[60px] z-20 flex flex-col pointer-events-none max-h-[38%] pb-[max(8px,env(safe-area-inset-bottom))] lg:right-0 lg:max-h-none lg:rounded-b-[20px]">
        <div class="hidden items-center gap-[5px] px-2.5 pb-1 pointer-events-none" id="typing-indicator">
            <div class="flex gap-0.5"><span class="w-1 h-1 rounded-full bg-white/40 animate-[typingBounce_1.2s_infinite]"></span><span class="w-1 h-1 rounded-full bg-white/40 animate-[typingBounce_1.2s_infinite] [animation-delay:150ms]"></span><span class="w-1 h-1 rounded-full bg-white/40 animate-[typingBounce_1.2s_infinite] [animation-delay:300ms]"></span></div>
            <span class="text-white/35 text-[10px]" data-i18n="typing">someone is typing...</span>
        </div>
        <div class="flex-1 min-h-0 overflow-hidden flex flex-col justify-end px-2.5 pb-1.5 pointer-events-auto lg:h-[200px] lg:justify-start lg:pt-2" id="comments-list"></div>
        <div class="flex items-center gap-1.5 px-2.5 py-1.5 pb-[max(6px,env(safe-area-inset-bottom))] pointer-events-auto shrink-0 lg:pb-2.5">
            <input class="flex-1 h-[34px] bg-white/10 border-none rounded-full px-3.5 text-white text-xs outline-none placeholder:text-white/35 focus:bg-white/15" type="text" id="comment-input" data-i18n-placeholder="placeholder" placeholder="Say something..." autocomplete="off">
            <button class="w-8 h-8 rounded-full bg-gradient-to-br from-red-600 to-red-500 border-none text-white text-sm cursor-pointer flex items-center justify-center shrink-0 active:scale-90" onclick="sendUserComment()">&#10148;</button>
        </div>
    </div>
</div>

<div class="popup-overlay fixed inset-0 z-[100] items-center justify-center p-5" id="popup-overlay" style="display:none;opacity:0">
    <div class="popup-box bg-gradient-to-br from-[rgba(20,20,40,0.92)] to-[rgba(30,15,35,0.95)] border border-white/[0.08] rounded-[28px] p-0 max-w-[340px] w-full text-center transition-all duration-[600ms] relative overflow-hidden shadow-[0_0_0_1px_rgba(255,255,255,0.06)_inset,0_30px_80px_rgba(0,0,0,0.5)] md:max-w-[380px]">
        <div class="absolute inset-0 pointer-events-none z-0 overflow-hidden">
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:8%;left:15%;animation-delay:0s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:12%;left:78%;animation-delay:0.4s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:25%;left:60%;animation-delay:0.8s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:40%;left:22%;animation-delay:1.2s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:55%;left:85%;animation-delay:0.6s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:70%;left:35%;animation-delay:1.0s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:82%;left:70%;animation-delay:1.5s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:90%;left:10%;animation-delay:0.2s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:35%;left:92%;animation-delay:1.8s"></div>
            <div class="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-[starTwinkle_2s_ease-in-out_infinite]" style="top:65%;left:50%;animation-delay:0.3s"></div>
        </div>
        <div class="absolute rounded-full blur-[40px] pointer-events-none animate-[orbFloat_4s_ease-in-out_infinite] w-[120px] h-[120px] bg-[radial-gradient(circle,rgba(255,30,30,0.2),transparent_70%)] -top-5 -right-2.5"></div>
        <div class="absolute rounded-full blur-[40px] pointer-events-none animate-[orbFloat_4s_ease-in-out_infinite] w-20 h-20 bg-[radial-gradient(circle,rgba(255,100,150,0.15),transparent_70%)] top-5 -left-[15px] [animation-delay:-2s]"></div>
        <div class="pt-8 px-7 md:pt-9 md:px-8">
            <div class="w-20 h-20 mx-auto mb-4 relative">
                <div class="popup-avatar-ring absolute -inset-1 rounded-full bg-[conic-gradient(from_0deg,#ff1e1e,#ff6b6b,#ff1e1e,#ff6b6b,#ff1e1e)]"></div>
                <img class="popup-avatar-img w-20 h-20 rounded-full object-cover border-[3px] border-[rgba(20,20,40,0.9)] relative z-[1]" src="/direck/bg1.jpg">
                <div class="popup-live-tag absolute -bottom-0.5 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[8px] font-extrabold py-0.5 px-2 rounded-md tracking-wider z-[2] whitespace-nowrap">LIVE</div>
            </div>
            <div class="popup-viewers-live inline-flex items-center gap-[5px] bg-white/[0.06] border border-white/[0.06] rounded-[20px] py-1 px-3 mb-4">
                <div class="w-1.5 h-1.5 rounded-full bg-red-600 animate-[pulse_1.5s_infinite]"></div>
                <span class="text-white/60 text-[11px] font-semibold" id="popup-viewer-count">2.4K</span>
                <span class="text-white/60 text-[11px] font-semibold" data-i18n="liveViewers">menonton sekarang</span>
            </div>
            <div class="popup-spots inline-flex items-center gap-[5px] bg-red-600/10 border border-red-600/15 rounded-lg py-[5px] px-3 mb-5">
                <div class="w-[5px] h-[5px] rounded-full bg-red-600 animate-[pulse_1.2s_infinite]"></div>
                <span class="text-white/50 text-[11px]" data-i18n="spotsLeft">Tersisa</span>
                <strong class="text-red-400 text-xs font-bold" id="popup-spots">3</strong>
                <span class="text-white/50 text-[11px]" data-i18n="spotsLeft2">slot gratis</span>
            </div>
        </div>
        <div class="px-7 pb-7 md:px-8 md:pb-8">
            <div class="popup-title text-white text-xl font-extrabold mb-2 tracking-tight leading-[1.25]" data-i18n="popupTitle">Akses <span class="highlight">Live Gratis</span></div>
            <div class="popup-desc text-white/40 text-[12.5px] leading-relaxed mb-6" data-i18n="popupDesc">Kamu adalah salah satu dari sedikit orang yang dipilih untuk menonton live eksklusif saya secara gratis. Akses ini terbatas dan tidak akan bertahan lama.</div>
            <button class="popup-btn primary block w-full py-[15px] rounded-2xl border-none text-[15px] font-extrabold cursor-pointer transition-all duration-300 translate-y-3.5 relative overflow-hidden tracking-[0.3px] bg-gradient-to-br from-red-600 via-red-500 to-red-400 bg-[length:200%_200%] animate-[btnReveal_0.6s_cubic-bezier(0.16,1,0.3,1)_0.6s_forwards,btnGradient_3s_ease_infinite] text-white shadow-[0_6px_24px_rgba(255,30,30,0.35),0_0_0_1px_rgba(255,255,255,0.15)_inset] hover:shadow-[0_10px_36px_rgba(255,30,30,0.5),0_0_0_1px_rgba(255,255,255,0.2)_inset] hover:-translate-y-px" data-i18n="popupBtn" onclick="handleRedirect()">Buka Akses Sekarang</button>
            <div class="popup-trust flex items-center justify-center gap-1 mt-3.5">
                <span class="text-[9px] opacity-40">&#128274;</span>
                <span class="text-white/25 text-[10px]" data-i18n="popupTrust">Aman &amp; Privat</span>
            </div>
        </div>
    </div>
</div>

<script>
(function() {
    var DEST_URL = ${JSON.stringify(dest)};
    var EXTRA_PARAMS = ${JSON.stringify(extraQuery)};

    if (DEST_URL && DEST_URL !== '#' && window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
    }

    var LANG_DATA = {
        id: {
            hostName: 'Ayu Lestari', followers: '24,3K pengikut', joined: 'bergabung', chat: 'Obrolan', gift: 'Hadiah', more: 'Lainnya',
            typing: 'seseorang sedang mengetik...', placeholder: 'Kirim komentar...',
            popupTitle: 'Akses <span class="highlight">Live Gratis</span>',
            popupDesc: 'Kamu adalah salah satu dari sedikit orang yang dipilih untuk menonton live eksklusif saya secara gratis. Akses ini terbatas dan tidak akan bertahan lama.',
            popupBtn: 'Buka Akses Sekarang', liveViewers: 'menonton sekarang', spotsLeft: 'Tersisa', spotsLeft2: 'slot gratis', popupTrust: 'Aman & Privat', you: 'Anda',
            names: ['Andi','Budi','Citra','Dewi','Eka','Fajar','Gita','Hadi','Intan','Joko','Kiki','Luna','Maya','Nanda','Omar','Putri','Rian','Sari','Tono','Ulia','Vina','Wawan','Yoga','Zara','Raka','Nisa','Dimas','Salsa','Arif','Lestari'],
            comments: ['Halo semua!','Keren banget!','Asik asik!','Semangat terus!','Baru join nih','Suka kontennya','Next live kapan?','Rame banget!','Hello from Jakarta!','Mantap jiwa!','Auto subscribe','Lucu banget wkwk','Tiap hari nonton','Baru pertama join','Add me!','Kocak wkwk','Bener banget','Gas terus!','Lagi dimana?','Keren abis','Gue juga mau','Shoutout dong!','Collab yuk','Seru wkwk','Love from Bandung','Apa kabar?','Rame pol nih','Paling suka ini','LOL','Next event kapan?','Salam Surabaya','Makin kece','Wuih keren','Hype banget!']
        },
        en: {
            hostName: 'Sophie Grace', followers: '24.3K followers', joined: 'joined', chat: 'Chat', gift: 'Gift', more: 'More',
            typing: 'someone is typing...', placeholder: 'Say something...',
            popupTitle: 'Free <span class="highlight">Live Access</span>',
            popupDesc: 'You are one of the few lucky people chosen to watch my exclusive live stream for free. This access is limited and won\\'t last long.',
            popupBtn: 'Unlock Access Now', liveViewers: 'watching now', spotsLeft: 'Only', spotsLeft2: 'spots left', popupTrust: 'Safe & Private', you: 'You',
            names: ['John','Mike','Sarah','Emma','James','Olivia','Liam','Sophia','Noah','Ava','William','Isabella','Ethan','Mia','Mason','Charlotte','Lucas','Amelia','Aiden','Harper','Elijah','Evelyn','Daniel','Luna','Matthew','Aria','David','Chloe','Joseph','Grace'],
            comments: ['Hello everyone!','So cool!','Love it!','Keep going!','Just joined','Love the content','Next live when?','So crowded!','Hey from Texas!','Amazing!','Auto sub','So funny lol','Watching every day','First time here','Add me!','Hilarious','Totally agree','Let\\'s go!','Where are you?','Awesome!','Me too!','Shoutout please!','Let\\'s collab','So fun','Love from NYC','How are you?','Wild in here','My fave','LOL','Next event when?','Greetings from LA','Looking good','Wow amazing','Hype train!']
        },
        ms: {
            hostName: 'Aisyah Putri', followers: '24.3K pengikut', joined: 'menyertai', chat: 'Sembang', gift: 'Hadiah', more: 'Lagi',
            typing: 'seseorang sedang menaip...', placeholder: 'Hantar mesej...',
            popupTitle: 'Akses <span class="highlight">Live Percuma</span>',
            popupDesc: 'Anda adalah antara segelintir orang yang dipilih untuk menonton live eksklusif saya secara percuma. Akses ini terhad dan tidak akan lama.',
            popupBtn: 'Buka Akses Sekarang', liveViewers: 'menonton sekarang', spotsLeft: 'Tinggal', spotsLeft2: 'slot percuma', popupTrust: 'Selamat & Privat', you: 'Anda',
            names: ['Amir','Siti','Aisha','Rizal','Nurul','Farah','Haziq','Aina','Imran','Nabil','Syafiq','Dina','Azman','Mira','Rafiq','Alya','Hakim','Yasmin','Faisal','Nadia','Khalil','Sara','Irfan','Lina','Danial','Nur','Afiq','Maya','Rizwan','Amani'],
            comments: ['Hai semua!','Best gila!','Best best!','Teruskan!','Baru join','Suka sangat','Next live bila?','Meriah gila!','Hello from KL!','Mantap!','Auto sub','Kelakar gila','Tengok tiap hari','Pertama kali join','Add me!','Klawak ah','Betul tu','Jom!','Kat mana?','Hebat!','Saya pun mahu','Shoutout dong!','Collab jom!','Best ah','Love from Penang','Apa khabar?','Meriah sangat','Paling suka','LOL','Next event bila?','Salam Johor','Nampak okay','Wah best','Hype ah!']
        },
        tl: {
            hostName: 'Maria Clara', followers: '24.3K followers', joined: 'sumali', chat: 'Chat', gift: 'Regalo', more: 'Paano pa',
            typing: 'may nagta-type...', placeholder: 'Mag-type ng mensahe...',
            popupTitle: 'Libreng <span class="highlight">Access sa Live</span>',
            popupDesc: 'Ikaw ang isa sa mga pinalad na mapanood ang aking exclusive live nang libre. Limitado ang access na ito at hindi tatagal!',
            popupBtn: 'I-unlock Na', liveViewers: 'nanonood ngayon', spotsLeft: 'May natitira', spotsLeft2: 'libreng slot', popupTrust: 'Ligtas & Pribado', you: 'Ikaw',
            names: ['Juan','Maria','Jose','Ana','Pedro','Rose','Mark','Jenny','Carlo','Grace','Brian','Joy','Ronald','Liza','Dennis','Mae','Patrick','Cathy','Alvin','Bella','Ramon','Tina','Eduard','Ning','Leo','Chel','Jun','Bea','Sam','Iris'],
            comments: ['Hello sa lahat!','Ang galing!','Nice nice!','Sige lang!','Bago lang','Gusto ko to','Next live kelan?','Ang dami!','Hello from Manila!','Grabe!','Auto sub','Nakakatawa','Nanonood araw araw','Unang beses ko','Add me!','Ang funny','Tama nga','Tara!','Nasaan ka?','Ang cool!','Gusto ko rin','Shoutout naman!','Collab tayo','Ang saya','Love from Cebu','Kamusta ka?','Ang rito','Fav ko to','LOL','Next event kelan?','Kumusta from Davao','Ayos ah','Grabe ang galing','Saya nito!']
        },
        th: {
            hostName: '\u0e19\u0e32\u0e23\u0e35 \u0e28\u0e23\u0e35', followers: '24.3K \u0e1c\u0e39\u0e49\u0e15\u0e34\u0e14\u0e21\u0e31\u0e07', joined: '\u0e40\u0e02\u0e32\u0e23\u0e32\u0e22\u0e44\u0e21\u0e49', chat: '\u0e41\u0e0a\u0e1a', gift: '\u0e02\u0e49\u0e21\u0e32\u0e27\u0e23\u0e32\u0e22', more: '\u0e40\u0e1e\u0e34\u0e48\u0e21\u0e40\u0e15\u0e47\u0e21',
            typing: '\u0e21\u0e35\u0e04\u0e23\u0e31\u0e27\u0e01\u0e32\u0e23\u0e1e\u0e32\u0e19\u0e01\u0e32\u0e23...', placeholder: '\u0e1e\u0e34\u0e21\u0e1e\u0e34\u0e40\u0e1e\u0e35\u0e22\u0e27\u0e01\u0e32\u0e23...',
            popupTitle: '\u0e40\u0e02\u0e32\u0e28\u0e27\u0e23\u0e4c<span class="highlight">\u0e44\u0e25\u0e49\u0e40\u0e1f\u0e23\u0e35</span>',
            popupDesc: '\u0e04\u0e38\u0e13\u0e40\u0e1b\u0e47\u0e14\u0e2b\u0e21\u0e32\u0e40\u0e1e\u0e35\u0e22\u0e27\u0e01\u0e32\u0e23 \u0e44\u0e21\u0e49\u0e01\u0e32\u0e23\u0e40\u0e25\u0e49\u0e19\u0e44\u0e02\u0e48\u0e40\u0e1e\u0e35\u0e22\u0e27\u0e44\u0e25\u0e49\u0e21\u0e31\u0e07\u0e2a\u0e38\u0e1a\u0e0e\u0e32\u0e19\u0e02\u0e49\u0e32\u0e27\u0e40\u0e1f\u0e23\u0e35 \u0e01\u0e32\u0e23\u0e40\u0e02\u0e32\u0e16\u0e48\u0e32\u0e23\u0e20\u0e31\u0e22!',
            popupBtn: '\u0e42\u0e1b\u0e25\u0e14\u0e25\u0e2d\u0e01\u0e23\u0e2d\u0e22\u0e19\u0e15\u0e32\u0e19\u0e35', liveViewers: '\u0e01\u0e32\u0e23\u0e14\u0e39\u0e2d\u0e22\u0e32\u0e07', spotsLeft: '\u0e25\u0e32\u0e1a\u0e40\u0e1e\u0e35\u0e22\u0e27\u0e31\u0e22', spotsLeft2: '\u0e17\u0e35\u0e48\u0e27\u0e32\u0e07\u0e40\u0e1f\u0e23\u0e35', popupTrust: '\u0e2b\u0e32\u0e14\u0e20\u0e32\u0e22 \u0e25\u0e30 & \u0e40\u0e1b\u0e48\u0e32\u0e15\u0e49\u0e19', you: '\u0e04\u0e38\u0e13',
            names: ['\u0e2a\u0e33\u0e23\u0e33','\u0e2a\u0e33\u0e23\u0e35','\u0e27\u0e34\u0e0a\u0e32\u0e27','\u0e1e\u0e34\u0e21\u0e1e\u0e4c','\u0e2a\u0e38\u0e23\u0e0a\u0e31\u0e22','\u0e13\u0e32','\u0e21\u0e33\u0e35','\u0e27\u0e31\u0e19','\u0e20\u0e32\u0e19\u0e38','\u0e19\u0e34\u0e15\u0e22'],
            comments: ['\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e49\u0e27\u0e22!','\u0e40\u0e22\u0e47\u0e07\u0e21\u0e32\u0e01!','\u0e22\u0e2b\u0e32\u0e25\u0e4c!','\u0e2a\u0e38\u0e1a\u0e23\u0e32!','\u0e40\u0e1e\u0e35\u0e22\u0e44\u0e02\u0e48\u0e32','\u0e22\u0e2d\u0e14\u0e04\u0e2d\u0e19\u0e40\u0e15\u0e34\u0e19','Live \u0e1a\u0e32\u0e21\u0e40\u0e23\u0e32\u0e27?','\u0e04\u0e39\u0e21\u0e23\u0e32\u0e22\u0e01\u0e32\u0e23!','\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e49\u0e27\u0e22\u0e01\u0e32\u0e23\u0e20\u0e32\u0e22!','\u0e22\u0e2d\u0e14\u0e40\u0e22\u0e47\u0e07!','Follow \u0e41\u0e25\u0e49\u0e27','\u0e15\u0e2d\u0e27\u0e01\u0e23\u0e25!','\u0e21\u0e31\u0e25\u0e14\u0e17\u0e31\u0e49\u0e07','\u0e40\u0e23\u0e32\u0e40\u0e23\u0e32\u0e23\u0e32\u0e40\u0e21\u0e32\u0e1a']
        },
        vi: {
            hostName: 'M\u0103i Ph\u01b0\u01a1ng', followers: '24.3K ng\u01b0\u1eddi theo d\u00f5i', joined: '\u0111\u00e3 tham gia', chat: 'Tr\u00f2 chuy\u1ec7n', gift: 'Qu\u00e0 t\u1eb7ng', more: 'Th\u00eam',
            typing: '\u0111ang c\u00f3 ng\u01b0\u1eddi nh\u1eadp...', placeholder: 'Nh\u1eadp b\u00ecnh lu\u1eadn...',
            popupTitle: 'Xem <span class="highlight">Live Mi\u1ec5n Ph\u00ed</span>',
            popupDesc: 'B\u1ea1n l\u00e0 m\u1ed9t trong s\u1ed1 \u00edt ng\u01b0\u1eddi may m\u1eafn \u0111\u01b0\u1ee3c ch\u1ecdn xem live \u0111\u1ed9c quy\u1ec1n c\u1ee7a t\u00f4i mi\u1ec5n ph\u00ed.',
            popupBtn: 'M\u1edf Kh\u00f3a Ngay', liveViewers: '\u0111ang xem', spotsLeft: 'Ch\u1ec9 c\u00f2n', spotsLeft2: 'ch\u1ed1 mi\u1ec5n ph\u00ed', popupTrust: 'An to\u00e0n & Ri\u00eang t\u01b0', you: 'B\u1ea1n',
            names: ['Minh','Lan','H\u00f9ng','Hoa','T\u00f9ng','Mai','Nam','Thu','D\u0169ng','Linh','S\u01a1n','H\u01b0\u01a1ng','Khoa','Nga','Tu\u1ea5n','Ph\u01b0\u1ea3ng','Th\u1eafng','Di\u1ec7u','Tr\u00ed','V\u00e2n'],
            comments: ['Xin ch\u00e0o m\u1ecdi ng\u01b0\u1eddi!','Hay qu\u00e1!','Tuy\u1ec7t v\u1eddi!','C\u1edf l\u00ean!','V\u1eeba m\u1edbi v\u00e0o','Th\u00edch n\u1ed9i dung','Live ti\u1ebfp khi n\u00e0o?','\u0110\u00f4ng qu\u00e1!','Xin ch\u00e0o t\u1eeb H\u00e0 N\u1ed9i!','Tuy\u1ec7t!','Follow l\u00fblu\u00e2n','Bu\u1ed3n c\u01b0\u1eddi qu\u00e1','Xem m\u1ed7i ng\u00e0y','L\u1ea7n \u0111\u00e2u v\u00e0o','Add m\u00ecnh!','H\u00e0i qu\u00e1','\u0110\u00fang r\u1ed3i','\u0110i th\u00f4i!','B\u1ea1n \u1edf \u0111\u00e2u?','Si\u00eau hay!']
        },
        zh: {
            hostName: '\u6797\u5c0f\u7f8e', followers: '24.3K \u7c89\u4e1d', joined: '\u52a0\u5165\u4e86', chat: '\u804a\u5929', gift: '\u793c\u7269', more: '\u66f4\u591a',
            typing: '\u6709\u4eba\u6b63\u5728\u8f93\u5165...', placeholder: '\u53d1\u9001\u8bc4\u8bba...',
            popupTitle: '\u514d\u8d39\u89c2\u770b<span class="highlight">\u76f4\u64ad</span>',
            popupDesc: '\u4f60\u662f\u5c11\u6570\u88ab\u9009\u4e2d\u514d\u8d39\u89c2\u770b\u6211\u7684\u72ec\u5bb6\u76f4\u64ad\u7684\u4eba\u4e4b\u4e00\u3002\u540d\u989d\u6709\u9650\uff0c\u5373\u5c06\u622a\u6b62\uff01',
            popupBtn: '\u7acb\u5373\u89e3\u9501', liveViewers: '\u6b63\u5728\u89c2\u770b', spotsLeft: '\u4ec5\u5269', spotsLeft2: '\u4e2a\u514d\u8d39\u540d\u989d', popupTrust: '\u5b89\u5168 & \u79c1\u5bc6', you: '\u4f60',
            names: ['\u5c0f\u660e','\u5c0f\u7ea2','\u5c0f\u521a','\u5c0f\u4e3d','\u5927\u4f1f','\u82b3\u82b3','\u5fd7\u5f3a','\u7f8e\u73b2','\u5efa\u56fd','\u79c0\u82f1'],
            comments: ['\u5927\u5bb6\u597d\uff01','\u592a\u9177\u4e86\uff01','\u559c\u6b22\u559c\u6b22\uff01','\u52a0\u6cb9\uff01','\u521a\u6765','\u559c\u6b22\u8fd9\u5185\u5bb9','\u4e0b\u6b21\u76f4\u64ad\u4ec0\u4e48\u65f6\u5019\uff1f','\u597d\u591a\u4eba\uff01','\u5927\u5bb6\u597d\u6765\u81ea\u5317\u4eac\uff01','\u592a\u68d2\u4e86\uff01','\u5173\u6ce8\u4e86','\u597d\u641e\u7b11','\u6bcf\u5929\u90fd\u770b','\u7b2c\u4e00\u6b21\u6765','\u52a0\u6211\uff01','\u7b11\u6b7b\u4e86','\u8bf4\u5f97\u5bf9','\u8d70\u8d77\uff01','\u4f60\u5728\u54ea\uff1f','\u8d85\u8d5e\uff01']
        },
        ja: {
            hostName: '\u4f50\u85e4 \u7f8e\u54a5', followers: '24.3K \u30d5\u30a9\u30ed\u30ef\u30fc', joined: '\u304c\u53c2\u52a0\u3057\u307e\u3057\u305f', chat: '\u30c1\u30e3\u30c3\u30c8', gift: '\u30ae\u30d5\u30c8', more: '\u3082\u3063\u3068',
            typing: '\u5165\u529b\u4e2d...', placeholder: '\u30b3\u30e1\u30f3\u30c8\u3092\u9001\u4fe1...',
            popupTitle: '\u30e9\u30a4\u30d6<span class="highlight">\u7121\u6599\u8996\u8074</span>',
            popupDesc: '\u3042\u306a\u305f\u306f\u79c1\u306e\u9650\u5b9a\u30e9\u30a4\u30d6\u3092\u7121\u6599\u3067\u8996\u8074\u3067\u304d\u308b\u6570\u5c11\u306e\u30e9\u30c3\u30ad\u30fc\u306a\u65b9\u3067\u3059\u3002',
            popupBtn: '\u4eca\u3059\u3050\u89e3\u9664\u3059\u308b', liveViewers: '\u8996\u8074\u4e2d', spotsLeft: '\u6b8b\u308a\u308f\u304b\u304b', spotsLeft2: '\u679a\u7121\u6599', popupTrust: '\u5b89\u5168 & \u30d7\u30e9\u30a4\u30d9\u30fc\u30c8', you: '\u3042\u306a\u305f',
            names: ['\u592a\u90ce','\u82b1\u5b50','\u4e00\u90ce','\u7531\u7f8e','\u5065\u592a','\u3081\u3050\u307f','\u7fd4\u592a','\u771f\u7531','\u5927\u8f14','\u9ebb\u8863'],
            comments: ['\u307f\u3055\u3093\u306b\u3061\u306f\u3053\u3093\u306b\u3061\u306f\uff01','\u304b\u3063\u3053\u3044\uff01','\u3044\u3044\u306d\uff01','\u9811\u5f35\u3063\u3066\uff01','\u521d\u3081\u3066\u307e\u3057\u3066','\u30b3\u30f3\u30c6\u30f3\u30c4\u6700\u9ad8','\u6b21\u3044\u3064\uff1f','\u3059\u3054\u3044\u4eba\uff01','\u6771\u4eac\u304b\u3089\u3053\u3093\u306b\u3061\u306f\uff01'],
        },
        ko: {
            hostName: '\uae40\uc608\uc9c4', followers: '24.3K \ud314\ub85c\uc6cc', joined: '\ub2d0 \ucc38\uc5d0\ud558\uc2dc\uc5c8\uc2b5\ub2c8\ub2e4', chat: '\ucc44\ud305', gift: '\uc120\ubb3c', more: '\ub354\ubcf4\uae30',
            typing: '\uc785\ub825 \uc911...', placeholder: '\ub313\uae00\uc744 \ub0b4\uc8fc\uc138\uc694...',
            popupTitle: '\ub77c\uc774\ube0c <span class="highlight">\ubb34\ub8cc \uc2dc\uccad</span>',
            popupDesc: '\uc81c \ub3c5\uc811 \ub77c\uc774\ube0c\ub97c \ubb34\ub8cc\ub85c \uc2dc\uccad\ud560 \uc218 \uc788\ub294 \uc18c\uc218\uc758 \ud589\uc6b0\uc57c \uc911 \ud558\uba74 \ud558\ub298 \uc911 \ud558\uc600\uc2b5\ub2c8\ub2e4.',
            popupBtn: '\uc9c0\uae08 \ubc14\ub85c \uc811\uc18d', liveViewers: '\uc2dc\uccad \uc911', spotsLeft: '\ub2e8', spotsLeft2: '\ubb34\ub8cc \uc88c\uc11d', popupTrust: '\uc548\uc808 & \ud504\ub77c\uc774\ubc8c', you: '\ub098',
            names: ['\ubbfc\uc218','\uc9c0\uc601','\ud604\uc6b0','\uc218\uc9c4','\uc900\ud638','\ubbf8\ub774','\uc9c0\ud6c8','\uc608\ub9b8','\uc131\ubbf8','\ud558\uc740'],
            comments: ['\uc5ec\ub7ec\ubd84 \uc548\ub155\ud558\uc138\uc694!','\ub300\ud314!','\uc88b\uc544\uc694!','\ud654\uc774\ud2b9!','\ubc29\uae78 \uc654\uc5b4\uc694','\ucf58\ud150\uce20 \ucd5c\uace0','\ub2e4\uc74c \ub77c\uc774\ube0c \uc5b8\uc81c?','\uc0ac\ub78c \ub9ce\ub2e4!','\uc11c\uc6b8\uc5d0\uc11c \uc548\ub155\ud558\uc138\uc694!'],
        },
        ar: {
            hostName: '\u0641\u0627\u0637\u0645\u0629 \u0627\u0644\u0632\u0647\u0631\u0627\u0621', followers: '24.3K \u0645\u062a\u0627\u0628\u0639', joined: '\u0627\u0646\u0636\u0645', chat: '\u0645\u062d\u0627\u062f\u062b\u0629', gift: '\u0647\u062f\u064a\u0629', more: '\u0627\u0644\u0645\u0632\u064a\u062f',
            typing: '\u0634\u062e\u0635 \u0645\u0627 \u064a\u0643\u062a\u0628...', placeholder: '\u0627\u0643\u062a\u0628 \u062a\u0639\u0644\u064a\u0642\u0627\u064b...',
            popupTitle: '\u0645\u0634\u0627\u0647\u062f\u0629 <span class="highlight">\u0627\u0644\u0628\u062b \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0645\u062c\u0627\u0646\u0627\u064b</span>',
            popupDesc: '\u0623\u0646\u062a \u0623\u062d\u062f \u0627\u0644\u0642\u0644\u0627\u0626\u0644 \u0627\u0644\u0645\u062d\u0638\u0648\u0638\u064a\u0646 \u0627\u0644\u0645\u062e\u062a\u0627\u0631\u064a\u0646 \u0644\u0645\u0634\u0627\u0647\u062f\u0629 \u0628\u062b\u064a \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0645\u062c\u0627\u0646\u0627\u064b.',
            popupBtn: '\u0641\u062a\u062d \u0627\u0644\u0648\u0635\u0644 \u0627\u0644\u0622\u0646', liveViewers: '\u064a\u0634\u0627\u0647\u062f\u0648\u0646 \u0627\u0644\u0622\u0646', spotsLeft: '\u0628\u0642\u064a', spotsLeft2: '\u0645\u0642\u0627\u0639\u062f \u0645\u062c\u0627\u0646\u064a\u0629', popupTrust: '\u0622\u0645\u0646 & \u062e\u0627\u0635', you: '\u0623\u0646\u062a',
            names: ['\u0645\u062d\u0645\u062f','\u0641\u0627\u0637\u0645\u0629','\u0623\u062d\u0645\u062f','\u062e\u062f\u064a\u062c\u0629','\u0639\u0644\u064a','\u0645\u0631\u064a\u0645','\u062d\u0633\u0646','\u0641\u0631\u064a\u062f','\u0639\u0645\u0631','\u0633\u0627\u0631\u0629'],
            comments: ['\u0645\u0631\u062d\u0628\u0627 \u0628\u0627\u0644\u062c\u0645\u064a\u0639!','\u0631\u0627\u0626\u0639 \u062c\u062f\u0627\u064b!','\u0627\u062d\u0644\u0649 \u0627\u0644\u0634\u064a!','\u0643\u0645\u0651\u0644\u0648\u0627!','\u0623\u062d\u0628 \u0627\u0644\u0645\u062d\u062a\u0648\u0649','\u0645\u062a\u0649 \u0627\u0644\u0628\u062b \u0627\u0644\u0642\u0627\u062f\u0645?','\u0627\u0644\u0646\u0627\u0633 \u0643\u062a\u064a\u0631!','\u0645\u0631\u062d\u0628\u0627 \u0645\u0646 \u0627\u0644\u0631\u064a\u0627\u0636!','\u0645\u0645\u062a\u0627\u0632!'],
        },
        es: {
            hostName: 'Isabella Luna', followers: '24.3K seguidores', joined: 'se uni\u00f3', chat: 'Chat', gift: 'Regalo', more: 'M\u00e1s',
            typing: 'alguien est\u00e1 escribiendo...', placeholder: 'Env\u00eda un comentario...',
            popupTitle: 'Acceso <span class="highlight">Live Gratis</span>',
            popupDesc: 'Eres uno de los pocos afortunados elegidos para ver mi live exclusivo gratis. El acceso es limitado.',
            popupBtn: 'Desbloquear Acceso', liveViewers: 'mirando ahora', spotsLeft: 'Solo quedan', spotsLeft2: 'plazas gratis', popupTrust: 'Seguro & Privado', you: 'T\u00fa',
            names: ['Carlos','Mar\u00eda','Pedro','Ana','Luis','Laura','Miguel','Sof\u00eda','Diego','Valentina'],
            comments: ['\u00a1Hola a todos!','\u00a1Qu\u00e9 genial!','\u00a1Me encanta!','\u00a1Sigue as\u00ed!','Acabo de llegar','Me gusta el contenido','\u00bfCu\u00e1ndo el pr\u00f3ximo live?','\u00a1Hay mucha gente!','\u00a1Hola desde Madrid!','\u00a1Incre\u00edble!'],
        },
        pt: {
            hostName: 'Lorena Silva', followers: '24.3K seguidores', joined: 'entrou', chat: 'Chat', gift: 'Presente', more: 'Mais',
            typing: 'algu\u00e9m est\u00e1 digitando...', placeholder: 'Envie um coment\u00e1rio...',
            popupTitle: 'Acesso <span class="highlight">Live Gr\u00e1tis</span>',
            popupDesc: 'Voc\u00ea \u00e9 um dos poucos sortudos escolhidos para assistir meu live exclusivo gr\u00e1tis.',
            popupBtn: 'Desbloquear Acesso', liveViewers: 'assistindo agora', spotsLeft: 'Restam apenas', spotsLeft2: 'vagas gr\u00e1tis', popupTrust: 'Seguro & Privado', you: 'Voc\u00ea',
            names: ['Jo\u00e3o','Maria','Pedro','Ana','Lucas','Julia','Gabriel','Laura','Matheus','Camila'],
            comments: ['Ol\u00e1 pessoal!','Muito legal!','Adorei!','Continue assim!','Acabei de entrar','Gosto do conte\u00fado','Pr\u00f3ximo live quando?','Muita gente!','Ol\u00e1 do Rio!','Incr\u00edvel!'],
        },
        fr: {
            hostName: 'Chlo\u00e9 Martin', followers: '24.3K abonn\u00e9s', joined: 'a rejoint', chat: 'Chat', gift: 'Cadeau', more: 'Plus',
            typing: 'quelqu\\'un \u00e9crit...', placeholder: 'Envoyez un commentaire...',
            popupTitle: 'Acc\u00e8s <span class="highlight">Live Gratuit</span>',
            popupDesc: 'Vous \u00eates l\\'un des rares chanceux s\u00e9lectionn\u00e9s pour regarder mon live exclusif gratuitement.',
            popupBtn: 'D\u00e9bloquer l\\'Acc\u00e8s', liveViewers: 'en train de regarder', spotsLeft: 'Il ne reste que', spotsLeft2: 'places gratuites', popupTrust: 'S\u00e9curis\u00e9 & Priv\u00e9', you: 'Toi',
            names: ['Pierre','Marie','Paul','Sophie','Louis','Emma','Jean','Chlo\u00e9','Lucas','L\u00e9a'],
            comments: ['Salut tout le monde!','Trop bien!','J\\'adore!','Continuez!','Je viens d\\'arriver','J\\'aime le contenu','Prochain live quand?','Il y a du monde!','Salut de Paris!','G\u00e9nial!'],
        },
        de: {
            hostName: 'Lena Schmidt', followers: '24.3K Follower', joined: 'ist beigetreten', chat: 'Chat', gift: 'Geschenk', more: 'Mehr',
            typing: 'jemand schreibt...', placeholder: 'Kommentar senden...',
            popupTitle: 'Kostenloser <span class="highlight">Live-Zugang</span>',
            popupDesc: 'Du bist einer der wenigen Gl\u00fccklichen, die mein exklusives Live-Stream kostenlos sehen k\u00f6nnen.',
            popupBtn: 'Jetzt Zugang Freischalten', liveViewers: 'schauen gerade zu', spotsLeft: 'Nur noch', spotsLeft2: 'freie Pl\u00e4tze', popupTrust: 'Sicher & Privat', you: 'Du',
            names: ['Hans','Anna','Peter','Maria','Thomas','Sophie','Stefan','Laura','Christian','Lisa'],
            comments: ['Hallo zusammen!','Toll!','Super!','Weiter so!','Bin gerade erst hier','Inhalt gef\u00e4llt mir','N\u00e4chster Live wann?','So viele Leute!','Hallo aus Berlin!','Fantastisch!'],
        },
        ru: {
            hostName: '\u0410\u043b\u0438\u043d\u0430 \u041f\u0435\u0442\u0440\u043e\u0432\u0430', followers: '24.3K \u043f\u043e\u0434\u043f\u0438\u0441\u0447\u0438\u043a\u043e\u0432', joined: '\u043f\u0440\u0438\u0441\u043e\u0435\u0434\u0438\u043d\u0438\u043b\u0441\u044f', chat: '\u0427\u0430\u0442', gift: '\u041f\u043e\u0434\u0430\u0440\u043e\u043a', more: '\u0415\u0449\u0451',
            typing: '\u043a\u0442\u043e-\u0442\u043e \u043f\u0438\u0448\u0435\u0442...', placeholder: '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u043a\u043e\u043c\u043c\u0435\u043d\u0442\u0430\u0440\u0438\u0439...',
            popupTitle: '\u0411\u0435\u0441\u043f\u043b\u0430\u0442\u043d\u044b\u0439 <span class="highlight">\u0434\u043e\u0441\u0442\u0443\u043f \u043a Live</span>',
            popupDesc: '\u0412\u044b \u043e\u0434\u0438\u043d \u0438\u0437 \u043d\u0435\u043c\u043d\u043e\u0433\u0438\u0445 \u0441\u0447\u0430\u0441\u0442\u043b\u0438\u0432\u0447\u0438\u043a\u043e\u0432.',
            popupBtn: '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0414\u043e\u0441\u0442\u0443\u043f', liveViewers: '\u0441\u043c\u043e\u0442\u0440\u044f\u0442 \u0441\u0435\u0439\u0447\u0430\u0441', spotsLeft: '\u041e\u0441\u0442\u0430\u043b\u043e\u0441\u044c', spotsLeft2: '\u0431\u0435\u0441\u043f\u043b\u0430\u0442\u043d\u044b\u0445 \u043c\u0435\u0441\u0442', popupTrust: '\u0411\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e & \u041f\u0440\u0438\u0432\u0430\u0442\u043d\u043e', you: '\u0422\u044b',
            names: ['\u0410\u043b\u0435\u043a\u0441\u0430\u043d\u0434\u0440','\u0415\u043b\u0435\u043d\u0430','\u0414\u043c\u0438\u0442\u0440\u0438\u0439','\u0410\u043d\u043d\u0430','\u0421\u0435\u0440\u0433\u0435\u0439','\u041c\u0430\u0440\u0438\u044f','\u0410\u043d\u0434\u0440\u0435\u0439','\u041e\u043b\u044c\u0433\u0430','\u041c\u0438\u0445\u0430\u0438\u043b','\u041d\u0430\u0442\u0430\u043b\u044c\u044f'],
            comments: ['\u0412\u0441\u0435\u043c \u043f\u0440\u0438\u0432\u0435\u0442!','\u041a\u0440\u0443\u0442\u043e!','\u041d\u0440\u0430\u0432\u0438\u0442\u0441\u044f!','\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0430\u0439\u0442\u0435!','\u0422\u043e\u043b\u044c\u043a\u043e \u0437\u0430\u0448\u0451\u043b','\u041d\u0440\u0430\u0432\u0438\u0442\u0441\u044f \u043a\u043e\u043d\u0442\u0435\u043d\u0442','\u0421\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0441\u0442\u0440\u0438\u043c \u043a\u043e\u0433\u0434\u0430?','\u041d\u0430\u0440\u043e\u0434\u0443 \u043c\u043d\u043e\u0433\u043e!'],
        },
        hi: {
            hostName: '\u092a\u094d\u0930\u093f\u092f\u093e \u0936\u0930\u094d\u092e\u093e', followers: '24.3K \u092b\u093c\u0949\u0932\u094b\u0905\u0930\u094d\u0938', joined: '\u0936\u093e\u092e\u093f\u0932 \u0939\u0941\u0906', chat: '\u091a\u0948\u091f', gift: '\u0909\u092a\u0939\u093e\u0930', more: '\u0914\u0930',
            typing: '\u0915\u094b\u0908 \u091f\u093e\u0907\u092a \u0915\u0930 \u0930\u0939\u093e \u0939\u0948...', placeholder: '\u0915\u092e\u0947\u091f \u092d\u0947\u091c\u0947\u0902...',
            popupTitle: '\u092e\u0941\u092b\u093c\u0924 <span class="highlight">\u0932\u093e\u0907\u0935 \u090f\u0915\u094d\u0938\u0947\u0938</span>',
            popupDesc: '\u0906\u092a \u0909\u0928 \u0915\u0941\u0924\u0941\u0939 \u092d\u093e\u0917\u094d\u092f\u0936\u093e\u0932\u0940 \u0932\u094b\u0917\u094b\u0902 \u092e\u0947\u0902 \u0938\u0947 \u0939\u0948\u0902.',
            popupBtn: '\u0905\u092d\u0940 \u0905\u0928\u0932\u0949\u0915 \u0915\u0930\u0947\u0902', liveViewers: '\u0905\u092d\u0940 \u0926\u0947\u0916 \u0930\u0939\u0947 \u0939\u0948\u0902', spotsLeft: '\u092c\u0938 \u092c\u091a\u0947', spotsLeft2: '\u092e\u0941\u092b\u093c\u0924 \u0938\u094d\u092a\u0949\u091f', popupTrust: '\u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 & \u0928\u093f\u091c\u0940', you: '\u0906\u092a',
            names: ['\u0930\u093e\u0939\u0941\u0932','\u092a\u094d\u0930\u093f\u092f\u093e','\u0905\u092e\u093f\u0924','\u0938\u094b\u0928\u093f\u092f\u093e','\u0935\u093f\u0915\u094d\u0930\u092e','\u0905\u0928\u0940\u0924\u093e','\u0905\u091c\u092f','\u0928\u0940\u0924\u0942','\u0938\u0902\u0926\u0940\u092a','\u0915\u0935\u093f\u0924\u093e'],
            comments: ['\u0938\u092d\u0940 \u0915\u094b \u0928\u092e\u0938\u094d\u0924\u0947!','\u092c\u0939\u0941\u0924 \u092c\u0922\u093c\u093f\u092f\u093e!','\u0905\u091a\u094d\u091b\u093e \u0932\u0917\u093e!','\u0936\u093e\u092c\u093e\u0936!','\u0905\u092d\u0940 \u0906\u092f\u093e \u0939\u0942\u0902','\u0915\u0902\u091f\u0947\u0902\u091f \u0905\u091a\u094d\u091b\u093e \u0939\u0948','\u0905\u0917\u0932\u093e \u0932\u093e\u0907\u0935 \u0915\u092c?','\u092c\u0939\u0941\u0924 \u092d\u0940\u0921\u093c \u0939\u0948!'],
        },
        tr: {
            hostName: 'Elif Y\u0131lmaz', followers: '24.3K takip\u00e7i', joined: 'kat\u0131ld\u0131', chat: 'Sohbet', gift: 'Hediye', more: 'Daha Fazla',
            typing: 'birisi yaz\u0131yor...', placeholder: 'Yorum g\u00f6nder...',
            popupTitle: '\u00dccretsiz <span class="highlight">Canl\u0131 Eri\u015fim</span>',
            popupDesc: '\u00d6zel canl\u0131 yay\u0131n\u0131m\u0131 \u00fccretsiz izleyebilecek \u015fansl\u0131 say\u0131l\u0131 ki\u015filerden birisin.',
            popupBtn: 'Eri\u015fimi A\u00e7', liveViewers: '\u015fimdi izliyor', spotsLeft: 'Sadece', spotsLeft2: '\u00fccretsiz yer kald\u0131', popupTrust: 'G\u00fcvenli & \u00d6zel', you: 'Sen',
            names: ['Ali','Ay\u015fe','Mehmet','Fatma','Hasan','Zeynep','Mustafa','Elif',"\u00d6mer",'Merve'],
            comments: ['Herkese merhaba!','S\u00fcp\u00e7er!','Harika!','Devam et!','Yeni kat\u0131ld\u0131m','\u0130\u00e7erik \u00e7ok iyi','Bir sonraki canl\u0131 ne zaman?','\u00c7ok kalabal\u0131k!','\u0130stanbul\\'dan merhaba!','M\u00fckemmel!'],
        },
        bn: {
            hostName: '\u09b0\u09be\u099a\u09c7\u09b2 \u09b8\u09be\u09a4\u09be\u09b0\u09cd\u09a4\u09c0', followers: '24.3K \u09ab\u09be\u09b2\u09cb\u09af\u09bc\u09b0', joined: '\u09af\u09cb\u0997 \u0995\u09b0\u09c7\u099b\u09c7\u09a8', chat: '\u099a\u09cd\u09af\u09be\u099f', gift: '\u099c\u09bf\u09a8\u09cd\u09a4\u09be', more: '\u0986\u09b0\u09cb',
            typing: '\u0995\u09cc\u0993 \u099f\u09be\u0987\u09aa \u0995\u09b0\u099b\u09c7\u09a8...', placeholder: '\u09ae\u09a8\u09cd\u09a4\u09ac\u09cd\u09af\u09cb\u0997 \u09aa\u09be\u09a0\u09be\u09a8...',
            popupTitle: '<span class="highlight">\u09b2\u09be\u0987\u09ad</span> \u09ac\u09bf\u09a8\u09be \u09aa\u09cd\u09b0\u09ac\u09c7\u09b6',
            popupDesc: '\u0986\u09aa\u09a8\u09be\u09b0 \u0986\u09ae\u09be\u09b0 \u09b8\u09cd\u09ac\u09be\u0997 \u09ad\u09be\u0997\u09cd\u099a\u09a8\u09c0\u09a6\u09a6\u09b0 \u09ae\u09a7\u09cd\u09af\u09c7 \u09a8\u09bf\u09b0\u09cd\u09ac\u09be\u099a\u09bf\u09a4 \u0995\u09b0\u09be \u09b9\u09af\u09bc\u09c7\u099b\u09c7\u09a8\u0964 \u098f\u099f\u09bf \u09b8\u09c0\u09ae\u09be \u09b8\u0995\u09be\u09b2\u09bf\u09a4 \u09a4\u09be \u09ac\u09c7\u09b6\u09bf \u09a8\u09be\u09b9\u09c7\u09a8\u0964',
            popupBtn: '\u098f\u0996\u09a8 \u0995\u09bf\u09a4\u09be \u0986\u09a8\u09b2\u0995 \u0995\u09b0\u09c1\u09a8', liveViewers: '\u098f\u0996\u09a8 \u09a6\u09c7\u0996\u099b\u09c7\u09a8', spotsLeft: '\u09ae\u09be\u09a4\u09cd\u09b0', spotsLeft2: '\u099f\u09bf \u09ac\u09bf\u09a8\u09be \u099c\u09be\u0997\u0999\u09cd\u0997', popupTrust: '\u09a8\u09bf\u09b0\u09be\u09aa\u09a6 \u09a1 \u09ac\u09cd\u09af\u09be\u09b8\u09cd\u09a4\u09ac\u09be\u09a8', you: '\u0986\u09aa\u09a8\u09bf',
            names: ['\u09b0\u09be\u099c\u09be','\u09b8\u09be\u09a8\u09cd\u09a4\u09be','\u0995\u09be\u09b0\u09cd\u09a4\u09bf\u0995','\u09a8\u09be\u09b9\u09bf\u09a6','\u09a8\u09be\u09b8\u09b0\u09bf\u09a8','\u099c\u09be\u09a8\u09a8\u09be\u09a4','\u099a\u09bf\u09a4\u09cd\u09b0','\u09ae\u09be\u09b9\u09bf\u09a8','\u09b6\u09be\u09b9\u09be\u09ac','\u099b\u09c1\u09a6\u09be\u09aa\u09be\u09a4\u09be'],
            comments: ['\u09b8\u09ac\u09be\u09b0\u09be\u0995\u09c7 \u0993\u09ae\u09be\u09a8!','\u0985\u099a\u09cd\u099b\u09be \u09b2\u09be\u0997!','\u09ac\u09b9\u09c1\u09a4 \u09a4\u09be\u099c\u09be!','\u09b6\u09be\u09ac\u09be\u09b6!','\u09a8\u09a4\u09c1\u09a8 \u0995\u09b0\u09c7\u099b\u09bf','\u0995\u09a8\u09cd\u099f\u09c7\u09a8\u09cd\u099f \u09ad\u09be\u09b2\u09cb \u09ad\u09be\u09b2\u09cb','\u09aa\u09b0\u09ac\u09b0\u09cd\u09a4\u09bf \u09b2\u09be\u0987\u09ad \u0995\u09a4\u09c7?','\u0996\u09c1\u09ac \u09ae\u09be\u09a8\u09c1\u09b7!','\u09a2\u09be\u0995\u09be \u099b\u09c7 \u09b8\u09ac\u09be\u09b0\u09be\u0995\u09c7!','\u099a\u09ae\u09a4\u09cd\u09b8\u09b8!'],
        },
        ur: {
            hostName: '\u062c\u063a\u0646\u0648\u0646 \u0639\u0644\u064a', followers: '24.3K \u0641\u0648\u0644\u0648\u0631\u0638', joined: '\u0634\u0627\u0645\u0644 \u06c1\u0648\u0626\u06d2', chat: '\u068c\u06cc\u0679', gift: '\u062a\u0648\u0647\u0641\u06c1', more: '\u0645\u0632\u06cc\u062f',
            typing: '\u06a9\u0648\u0626\u06d2 \u062a\u0627\u0626\u067e \u06a9\u0631 \u0631\u06c1\u0627 \u06c1\u06d2...', placeholder: '\u062a\u0639\u0644\u064a\u0642\u0627\u062a \u0628\u06be\u0626\u062c\u06d2...',
            popupTitle: '\u0645\u0641\u062a\u0624 \u0644\u0627\u0626\u0648 <span class="highlight">\u0644\u0627\u0626\u0648 \u0628\u0631\u0627\u0626\u0639\u064b\u0627</span>',
            popupDesc: '\u0622\u062c \u0628\u06c1\u062a \u0639\u0645\u062e\u062a \u0644\u0648\u06af\u0691\u0648\u0646 \u0645\u0647\u0646 \u0645\u062e\u062a\u0627\u0631 \u0642\u0639\u062f\u06c1 \u0645\u06cc\u06ba \u06c1\u06d2\u060c \u062c\u0648 \u0645\u0631\u062a\u0628\u0637 \u0648 \u0645\u0639\u062f\u0648\u062f \u0647\u06d2\u0602',
            popupBtn: '\u0627\u0628\u06be\u06cc \u0642\u0628\u0636 \u06a9\u0631\u06cc\u06ba', liveViewers: '\u0627\u0628 \u062f\u06cc\u06a9\u06be \u0631\u06c1\u06d2 \u06c1\u06d2\u0646', spotsLeft: '\u0628\u0642\u06cc', spotsLeft2: '\u0645\u0641\u062a\u0624\u0648\u0627\u06ba', popupTrust: '\u0645\u062d\u0641\u0648\u0638 \u0627\u0648\u0631 \u062e\u0648\u0635', you: '\u0622\u062c',
            names: ['\u0645\u062d\u0645\u062f','\u0639\u0644\u06cc','\u0641\u0627\u0637\u0645\u06c1','\u0622\u0646\u0648\u0634','\u0627\u0639\u062a\u0632\u0627\u0645','\u0646\u0639\u0645\u06c1','\u0645\u0631\u06cc\u0645','\u0633\u0627\u0631\u06c1','\u0639\u0645\u0631','\u0632\u0648\u0628\u064a\u062f\u06c1'],
            comments: ['\u0633\u0628 \u06a9\u0648 \u0646\u0645\u0633\u0637\u06d2!','\u06a9\u0645\u0627\u0644!','\u0628\u0647\u062a \u0627\u0686\u0689\u0627!','\u0627\u0633\u06cc \u062c\u0627\u0631\u06cc!','\u0646\u0627 \u0627\u0628\u06cc \u062e\u0631 \u0627\u0633\u06cc','\u0645\u0646\u0638\u0631 \u0627\u0686\u06be\u0627 \u06c1\u06d2','\u0627\u0644\u0642\u0631\u0628 \u0644\u0627\u0626\u0648 \u06a9\u0628?','\u0628\u06c1\u062a \u0628\u06be\u06cc\u062f!','\u0644\u0627\u0647\u0648\u0631 \u0633\u06d2 \u0646\u0645\u0633\u0637\u06d2!','\u0634\u0627\u0646\u062f\u0627\u0631!'],
        },
        fa: {
            hostName: '\u0633\u0627\u0631\u0647 \u0631\u0636\u0627\u06cc\u06cc\u0627\u0646', followers: '24.3K \u062f\u0646\u0628\u0627\u0644\u06a9\u0646', joined: '\u0648\u0636\u0639 \u0634\u062f', chat: '\u0686\u062a', gift: '\u0647\u062f\u06cc\u0647', more: '\u0628\u06cc\u0634\u062a\u0631',
            typing: '\u06a9\u0633\u06cc \u062f\u0631 \u0635\u0641\u062d\u0647 \u0627\u0633\u062a...', placeholder: '\u0646\u0638\u0631\u062a \u0628\u0630\u0627\u0631\u06cc\u062f...',
            popupTitle: '\u062f\u0633\u062a\u0631\u0633\u06cc \u0631\u0627\u06cc\u06af\u0627\u0646 <span class="highlight">\u0632\u0646\u062f\u0647</span>',
            popupDesc: '\u0634\u0645\u0627 \u06cc\u06a9\u06cc \u0627\u0632 \u0627\u0641\u0631\u0627\u062f \u062e\u0648\u0634\u0634\u0646\u0633\u062a \u0647\u0633\u062a\u06cc\u062f \u06a9\u0647 \u0628\u0631\u0627\u06cc \u062a\u0645\u0627\u0634\u0627\u0647\u06cc \u0631\u0627\u06cc\u06af\u0627\u0646 \u0645\u062e\u0635\u0648\u0635 \u0645\u0646 \u062a\u0645\u0627 \u062f\u0631\u0628\u0627\u0631\u0647 \u0634\u0648\u062f.',
            popupBtn: '\u062d\u0630\u0641 \u062f\u0633\u062a\u0631\u0633\u06cc', liveViewers: '\u062f\u0631 \u062d\u0627\u0644 \u062a\u0645\u0627\u0634\u0627\u0647\u06cc', spotsLeft: '\u0641\u0642\u0637', spotsLeft2: '\u062c\u0627\u06cc \u062e\u0627\u0644\u06cc', popupTrust: '\u0627\u0645\u0646 \u0648 \u062e\u0635\u0648\u0635\u06cc', you: '\u0634\u0645\u0627',
            names: ['\u0622\u0631\u06cc\u0627','\u0645\u0647\u0646\u062f\u0633','\u0639\u0644\u06cc','\u0646\u0632\u0631\u06cc\u0646','\u0645\u062d\u0645\u062f','\u0632\u0647\u0631\u0627','\u0639\u0645\u0631','\u0633\u0627\u0631\u0647','\u0647\u0633\u062a\u06cc','\u067e\u0648\u06cc\u0627'],
            comments: ['\u0647\u0645\u0647 \u0633\u0644\u0627\u0645!','\u062e\u06cc\u0644\u06cc \u0628\u0648\u062f!','\u0627\u0639\u0634\u0642\u064b \u0634\u062f!','\u0628\u0647 \u067e\u06cc\u0634\u0631\u0648!','\u062a\u0648 \u062a\u0648 \u0622\u0645\u062f\u0647 \u0627\u0645','\u0645\u062a\u0648\u0646 \u0645\u0642\u062f\u0645\u0627\u062a \u0639\u0639\u0644\u06cc\u0633\u062a','\u0644\u0627\u06cc\u0648 \u0628\u0639\u062f\u06cc \u06a9\u06cc?','\u062e\u06cc\u0644\u06cc \u0634\u0644\u0637!','\u0633\u0644\u0627\u0645 \u062a\u0647\u0631\u0627\u0646!','\u0639\u0627\u0644\u0645!'],
        },
        it: {
            hostName: 'Giulia Rossi', followers: '24.3K follower', joined: 'si \u00e8 unito', chat: 'Chat', gift: 'Regalo', more: 'Altro',
            typing: 'qualcuno sta scrivendo...', placeholder: 'Invia un commento...',
            popupTitle: 'Accesso <span class="highlight">Live Gratis</span>',
            popupDesc: 'Sei uno dei pochi fortunati scelti per guardare il mio live esclusivo gratis. L\\'accesso \u00e8 limitato.',
            popupBtn: 'Sblocca Accesso', liveViewers: 'stanno guardando', spotsLeft: 'Solo', spotsLeft2: 'posti gratis', popupTrust: 'Sicuro & Privato', you: 'Tu',
            names: ['Marco','Laura','Andrea','Sofia','Matteo','Giulia','Lorenzo','Francesca','Alessandro','Elena'],
            comments: ['Ciao a tutti!','Fantastico!','Mi piace!','Continua!','Appena arrivato','Mi piace il contenuto','Prossimo live quando?','Ci sono tante persone!','Ciao da Roma!','Incredibile!'],
        },
        nl: {
            hostName: 'Emma de Vries', followers: '24.3K volgers', joined: 'is toegetreden', chat: 'Chat', gift: 'Cadeau', more: 'Meer',
            typing: 'iemand typt...', placeholder: 'Plaats een reactie...',
            popupTitle: 'Gratis <span class="highlight">Live Toegang</span>',
            popupDesc: 'Je bent een van de weinige gelukkigen die mijn exclusieve live gratis kunnen bekijken. De toegang is beperkt.',
            popupBtn: 'Ontgrendel Toegang', liveViewers: 'kijken nu', spotsLeft: 'Nog maar', spotsLeft2: 'gratis plekken', popupTrust: 'Veilig & Priv\u00e9', you: 'Jij',
            names: ['Jan','Piet','Willem','Thomas','Daan','Sophie','Emma','Lisa','Anna','Julia'],
            comments: ['Hallo iedereen!','Top!','Leuk!','Ga zo door!','Net hier','Leuke content','Wanneer volgende live?','Veel mensen!','Hallo uit Amsterdam!','Geweldig!'],
        },
        pl: {
            hostName: 'Anna Kowalska', followers: '24.3K obserwuj\u0105cych', joined: 'do\u0142\u0105czy\u0142', chat: 'Czat', gift: 'Prezent', more: 'Wi\u0119cej',
            typing: 'kto\u015b pisze...', placeholder: 'Napisz komentarz...',
            popupTitle: 'Darmowy <span class="highlight">Dost\u0119p do Live</span>',
            popupDesc: 'Jeste\u015b jednym z nielicznych szcz\u0119\u015bliwc\u00f3w wybranych do ogl\u0105dania mojego ekskluzywnego live za darmo.',
            popupBtn: 'Odblokuj Dost\u0119p', liveViewers: 'ogl\u0105da teraz', spotsLeft: 'Tylko', spotsLeft2: 'darmowych miejsc', popupTrust: 'Bezpieczne & Prywatne', you: 'Ty',
            names: ['Piotr','Krzysztof','Marek','Katarzyna','Majka','Agnieszka','Ewa','Magda','Tomek','Jacek'],
            comments: ['Cze wszystkim!','Super!','Fajne!','Tak trzymaj!','Nowy tu','Podoba mi si\u0119','Kiedy nast\u0119pny live?','Tutaj t\u0142um!','Pozdrowienia z Warszawy!','Genialne!'],
        },
        uk: {
            hostName: '\u0410\u043b\u0456\u043d\u0430 \u041f\u0435\u0442\u0440\u043e\u0432\u0430', followers: '24.3K \u043f\u0456\u0434\u043f\u0438\u0441\u043d\u0438\u043a\u0456\u0432', joined: '\u043f\u0440\u0438\u0454\u0434\u043d\u0430\u0432\u0441\u044f', chat: '\u0427\u0430\u0442', gift: '\u041f\u043e\u0434\u0430\u0440\u0443\u043d\u043e\u043a', more: '\u0411\u0456\u043b\u044c\u0448\u0435',
            typing: '\u0445\u0442\u043e\u0441\u044c \u043f\u0438\u0448\u0435...', placeholder: '\u041d\u0430\u043f\u0438\u0448\u0456\u0442\u044c \u043a\u043e\u043c\u0435\u043d\u0442\u0430\u0440...',
            popupTitle: '\u0411\u0435\u0437\u043f\u043b\u0430\u0442\u043d\u0438\u0439 \u0434\u043e\u0441\u0442\u0443\u043f \u0434\u043e <span class="highlight">\u041b\u0430\u0439\u0432\u0443</span>',
            popupDesc: '\u0412\u0438 \u043e\u0434\u043d\u0438\u0439 \u0437 \u043d\u0435\u0431\u0430\u0433\u0430\u0442\u0438\u0445 \u0454\u0432 \u0449\u0430\u0441\u043b\u0438\u0432\u0447\u0456\u0432 \u043f\u043e\u0431\u0430\u0447\u0438\u0442\u0438 \u043c\u043e\u0457\u0439 \u0435\u043a\u0441\u043a\u043b\u044e\u0437\u0438\u0432\u043d\u0438\u0439 \u043b\u0430\u0439\u0432 \u0431\u0435\u0437\u043a\u043e\u0448\u0442\u043e\u0432\u043d\u043e.',
            popupBtn: '\u0412\u0456\u0434\u043a\u0440\u0438\u0442\u0438 \u0414\u043e\u0441\u0442\u0443\u043f', liveViewers: '\u0434\u0438\u0432\u043b\u044f\u0442\u044c \u0437\u0430\u0440\u0430\u0437', spotsLeft: '\u041b\u0438\u0448\u0435', spotsLeft2: '\u0431\u0435\u0437\u043f\u043b\u0430\u0442\u043d\u0438\u0445 \u043c\u0456\u0441\u0446\u044c', popupTrust: '\u0411\u0435\u0437\u043f\u0435\u043a\u0430 & \u041f\u0440\u0438\u0432\u0430\u0442\u043d\u043e', you: '\u0422\u0438',
            names: ['\u0410\u043d\u0434\u0440\u0456\u0439','\u041e\u043b\u044c\u0433\u0430','\u041c\u0430\u0440\u043a\u043e','\u041d\u0430\u0442\u0430\u043b\u0456\u044f','\u0414\u043c\u0438\u0442\u0440\u043e','\u0410\u043d\u043d\u0430','\u0421\u0435\u0440\u0433\u0456\u0439','\u041c\u0430\u0440\u0456\u044f','\u041c\u0438\u0445\u0430\u0439\u043b\u043e','\u041d\u0430\u0442\u0430\u043b\u0456\u044f'],
            comments: ['\u0412\u0456\u0442\u0430\u0454\u043c\u043e \u0432\u0441\u0456\u0445!','\u041a\u0440\u0443\u0442\u043e!','\u041d\u0440\u0430\u0432\u0438\u0442\u044c\u0441\u044f!','\u0422\u0440\u0438\u043c\u0430\u0454\u043c\u043e!','\u0422\u0456\u043b\u044c\u043a\u0438 \u0437\u0430\u0439\u0448\u043e\u0432','\u041f\u043e\u0434\u043e\u0431\u0430\u0454\u0442\u044c \u043a\u043e\u043d\u0442\u0435\u043d\u0442','\u041d\u0430\u0441\u0442\u0443\u043f\u043d\u0438\u0439 \u043b\u0430\u0439\u0432 \u043a\u043e\u043b\u0438?','\u0411\u0430\u0433\u0430\u0442\u043e \u043b\u044e\u0434\u0435\u0439!'],
        },
        sw: {
            hostName: 'Amina Juma', followers: '24.3K wafuataji', joined: 'amejiunga', chat: 'Mazungumzo', gift: 'Zawadi', more: 'Zaidi',
            typing: 'mtu anaandika...', placeholder: 'Andika maoni...',
            popupTitle: 'Upatikanaji <span class="highlight">Bure wa Live</span>',
            popupDesc: 'Wewe ni mmoja wa wachache waliochaguliwa kutazama live yangu ya kipekee bure. Upatikanaji ni mdogo.',
            popupBtn: 'Fungua Upatikanaji', liveViewers: 'wanatazama sasa', spotsLeft: 'Bado kuna', spotsLeft2: 'nafasi bure', popupTrust: 'Salama & Faragha', you: 'Wewe',
            names: ['Mohamed','Fatuma','Abdullah','Aisha','Ibrahim','Neema','Hassan','Rehema','Omar','Mwanahamisi'],
            comments: ['Habari wote!','Nzuri sana!','Ninapenda!','Endelea!','Nimejiunga hivi karibuni','Ninapenda maudhui','Live inayofuata lini?','Kuna watu wengi!','Habari kutoka Dar!','Kuwa bora!'],
        }
    };

    function detectLanguage() {
        var l = (navigator.language || navigator.userLanguage || 'en').substring(0, 2).toLowerCase();
        return LANG_DATA[l] ? l : 'en';
    }

    var lang = detectLanguage();
    var T = LANG_DATA[lang];

    document.querySelectorAll('[data-i18n]').forEach(function(el) {
        var key = el.getAttribute('data-i18n');
        if (T[key]) {
            if (key === 'popupTitle') el.innerHTML = T[key];
            else el.textContent = T[key];
        }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function(el) {
        var key = el.getAttribute('data-i18n-placeholder');
        if (T[key]) el.placeholder = T[key];
    });

    var commentsList = document.getElementById('comments-list');
    var commentInput = document.getElementById('comment-input');
    var typingIndicator = document.getElementById('typing-indicator');
    var viewerCountEl = document.getElementById('viewer-count');
    var likeCountEl = document.getElementById('like-count');
    var joinContainer = document.getElementById('join-container');
    var popupOverlay = document.getElementById('popup-overlay');

    var gifts = ['&#127873;','&#127880;','&#128142;','&#127942;','&#127775;','&#128640;'];
    var likeCount = 32100;
    var viewerCount = 1247;
    var maxVisibleComments = 15;

    function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function getColorClass() { return 'color-' + Math.floor(Math.random() * 6); }

    function createComment(name, text, isUser) {
        var div = document.createElement('div');
        div.className = 'comment';
        div.innerHTML =
            '<span class="comment-body">' +
                '<span class="comment-name ' + (isUser ? 'color-3' : getColorClass()) + '">' +
                    (isUser ? T.you : name) +
                '</span>' +
                '<span class="comment-text">' + text + '</span>' +
            '</span>';
        commentsList.appendChild(div);
        while (commentsList.children.length > maxVisibleComments) {
            commentsList.removeChild(commentsList.firstChild);
        }
        commentsList.scrollTop = commentsList.scrollHeight;
    }

    function addRandomComment() {
        createComment(randomFrom(T.names), randomFrom(T.comments), false);
    }

    function showTyping() {
        typingIndicator.classList.add('show');
        setTimeout(function() {
            typingIndicator.classList.remove('show');
            addRandomComment();
        }, 600 + Math.random() * 1000);
    }

    for (var i = 0; i < 5; i++) {
        setTimeout(function() { addRandomComment(); }, i * 250);
    }

    setInterval(function() {
        if (Math.random() < 0.3) { showTyping(); }
        else { addRandomComment(); }
    }, 1800 + Math.random() * 2200);

    setInterval(function() {
        viewerCount += Math.floor(Math.random() * 11) - 3;
        viewerCount = Math.max(800, viewerCount);
        viewerCountEl.textContent = viewerCount.toLocaleString();
    }, 3000);

    setInterval(function() {
        likeCount += Math.floor(Math.random() * 5) + 1;
        likeCountEl.textContent = (likeCount / 1000).toFixed(1) + 'K';
    }, 2000);

    var avatarImgs = [
        'https://i.pravatar.cc/60?img=1','https://i.pravatar.cc/60?img=2',
        'https://i.pravatar.cc/60?img=3','https://i.pravatar.cc/60?img=4',
        'https://i.pravatar.cc/60?img=5','https://i.pravatar.cc/60?img=6',
        'https://i.pravatar.cc/60?img=7','https://i.pravatar.cc/60?img=8',
        'https://i.pravatar.cc/60?img=9','https://i.pravatar.cc/60?img=10'
    ];

    function showJoinNotification() {
        var toast = document.createElement('div');
        toast.className = 'join-toast';
        toast.innerHTML =
            '<div class="join-toast-avatar" style="background-image:url(' + randomFrom(avatarImgs) + ')"></div>' +
            '<div class="join-toast-text"><span class="join-toast-name">' + randomFrom(T.names) + '</span> ' + T.joined + '</div>';
        joinContainer.appendChild(toast);
        while (joinContainer.children.length > 3) {
            joinContainer.removeChild(joinContainer.firstChild);
        }
        setTimeout(function() { if (toast.parentNode) toast.remove(); }, 3600);
    }

    setTimeout(showJoinNotification, 1500);
    setInterval(function() {
        if (Math.random() < 0.5) showJoinNotification();
    }, 5000);

    function spawnHeart() {
        var heart = document.createElement('div');
        heart.className = 'floating-heart';
        heart.innerHTML = randomFrom(['&#10084;','&#129505;','&#128155;','&#128154;','&#128156;']);
        heart.style.fontSize = (18 + Math.random() * 14) + 'px';
        heart.style.right = (10 + Math.random() * 35) + 'px';
        heart.style.bottom = (80 + Math.random() * 80) + 'px';
        document.querySelector('[data-area="video"]').appendChild(heart);
        setTimeout(function() { heart.remove(); }, 2000);
    }

    setInterval(function() {
        if (Math.random() < 0.35) spawnHeart();
    }, 1200);

    window.triggerLike = function() {
        likeCount += 1;
        likeCountEl.textContent = (likeCount / 1000).toFixed(1) + 'K';
        var likeIcon = document.getElementById('like-icon');
        likeIcon.classList.add('active');
        setTimeout(function() { likeIcon.classList.remove('active'); }, 300);
        for (var h = 0; h < 3; h++) {
            setTimeout(function() { spawnHeart(); }, h * 150);
        }
    };

    window.triggerGift = function() {
        for (var g = 0; g < 5; g++) {
            setTimeout(function() {
                var gift = document.createElement('div');
                gift.className = 'floating-heart';
                gift.innerHTML = randomFrom(gifts);
                gift.style.fontSize = (26 + Math.random() * 12) + 'px';
                gift.style.right = (10 + Math.random() * 40) + 'px';
                gift.style.bottom = (60 + Math.random() * 80) + 'px';
                document.querySelector('[data-area="video"]').appendChild(gift);
                setTimeout(function() { gift.remove(); }, 2200);
            }, g * 180);
        }
    };

    commentInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && commentInput.value.trim()) { sendUserComment(); }
    });

    window.sendUserComment = function() {
        var text = commentInput.value.trim();
        if (!text) return;
        createComment(T.you, text, true);
        commentInput.value = '';
        commentInput.blur();
    };

    var popupShown = false;
    var autoDelay = 3000 + Math.random() * 2000;
    var popupViewerEl = document.getElementById('popup-viewer-count');
    var popupSpotsEl = document.getElementById('popup-spots');
    var popupSpotsCount = 3;

    function updatePopupViewer() {
        if (!popupViewerEl) return;
        var v = 2200 + Math.floor(Math.random() * 600);
        popupViewerEl.textContent = (v / 1000).toFixed(1) + 'K';
    }

    function showPopup() {
        if (popupShown) return;
        popupShown = true;
        clearTimeout(autoTimer);
        popupOverlay.style.display = 'flex';
        popupOverlay.style.opacity = '1';
        popupOverlay.style.background = 'rgba(0,0,0,0.65)';
        popupOverlay.style.backdropFilter = 'blur(6px)';
        popupOverlay.style.webkitBackdropFilter = 'blur(6px)';
        popupOverlay.classList.add('show');
        var box = popupOverlay.querySelector('.popup-box');
        if (box) { box.style.opacity = '1'; box.style.transform = 'scale(1) translateY(0)'; }
        updatePopupViewer();
    }

    var autoTimer = setTimeout(showPopup, autoDelay);

    setInterval(function() {
        if (popupShown) updatePopupViewer();
    }, 4000);

    setInterval(function() {
        if (popupShown && popupSpotsCount > 1) {
            popupSpotsCount--;
            if (popupSpotsEl) popupSpotsEl.textContent = popupSpotsCount;
        }
    }, 5000);

    document.addEventListener('click', function() { showPopup(); });
    document.addEventListener('touchstart', function() { showPopup(); });

    window.closePopup = function() {
        popupOverlay.style.opacity = '0';
        popupOverlay.style.background = 'transparent';
        popupOverlay.style.backdropFilter = 'none';
        popupOverlay.style.webkitBackdropFilter = 'none';
        var box = popupOverlay.querySelector('.popup-box');
        if (box) { box.style.opacity = '0'; box.style.transform = 'scale(0.75) translateY(2.5rem)'; }
        setTimeout(function() {
            popupOverlay.style.display = 'none';
            popupOverlay.classList.remove('show');
            popupShown = false;
        }, 500);
    };

    window.handleRedirect = function() {
        window.location.href = DEST_URL + EXTRA_PARAMS;
    };
})();
<\/script>

</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}