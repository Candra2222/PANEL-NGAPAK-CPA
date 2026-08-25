export const LEAD_SOUND_URL = "/notifikasi.mp3";

let audio = null;

export function playLeadSound() {
  try {
    if (!audio) audio = new Audio(LEAD_SOUND_URL);
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {
    // sound unavailable
  }
}
