// Música de fundo.
// A música tenta tocar sozinha quando o convite abre. A maioria dos navegadores
// (principalmente no celular) bloqueia som antes de um toque da pessoa; nesse
// caso ela começa no primeiro toque, clique ou tecla em qualquer lugar da página.
// Entra com volume suave, pausa quando o convite sai da tela e volta depois.

import { $, $$ } from "./config.js";

const VOLUME = .55;
const FADE_MS = 2500;

let audio = null;
let wantsPlaying = false; // a pessoa quer música (e não pausou)

function fadeTo(target, ms, done) {
  // No iPhone o volume é só leitura; nesse caso a música toca no volume do aparelho.
  const from = audio.volume;
  const start = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - start) / ms);
    audio.volume = from + (target - from) * t;
    if (t < 1) requestAnimationFrame(step);
    else done?.();
  })(start);
}

function render() {
  const playing = !audio.paused;
  document.body.classList.toggle("music-on", playing);
  $$("[data-music-toggle]").forEach(btn => {
    btn.setAttribute("aria-pressed", String(playing));
    btn.setAttribute("aria-label", playing ? "Pausar música" : "Tocar música");
  });
}

/* ---------- Player: tempo, barra de progresso e avanço ---------- */
const formatTime = s => {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

function initPlayer() {
  const fill = $("[data-music-progress]");
  const bar = $("[data-music-seek]");
  const current = $("[data-music-current]");
  const duration = $("[data-music-duration]");
  if (!bar) return;

  const update = () => {
    const ratio = audio.duration ? audio.currentTime / audio.duration : 0;
    fill.style.transform = `scaleX(${ratio})`;
    current.textContent = formatTime(audio.currentTime);
    bar.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
  };

  audio.addEventListener("timeupdate", update);
  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);
    update();
  });
  if (audio.duration) duration.textContent = formatTime(audio.duration);

  // Toque/arraste na barra para avançar ou voltar.
  const seekTo = clientX => {
    if (!audio.duration) return;
    const r = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    audio.currentTime = ratio * audio.duration;
    update();
  };

  bar.addEventListener("pointerdown", e => {
    bar.setPointerCapture(e.pointerId);
    seekTo(e.clientX);
    const move = ev => seekTo(ev.clientX);
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", () => bar.removeEventListener("pointermove", move), { once: true });
  });

  // Setas do teclado avançam/voltam 5 segundos.
  bar.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    audio.currentTime = Math.max(0, audio.currentTime + (e.key === "ArrowRight" ? 5 : -5));
    update();
  });
}

export function playMusic() {
  if (!audio) return;
  wantsPlaying = true;
  audio.volume = 0;
  audio.play()
    .then(() => {
      disarmUnlock();
      fadeTo(VOLUME, FADE_MS);
    })
    .catch(armUnlock); // bloqueado: espera o primeiro toque
}

export function pauseMusic() {
  if (!audio) return;
  wantsPlaying = false;
  disarmUnlock();
  fadeTo(0, 400, () => audio.pause());
}

/* ---------- Começa no primeiro toque, se o navegador bloqueou ---------- */
// Eventos que os navegadores aceitam como "gesto" para liberar o som.
const UNLOCK_EVENTS = ["pointerdown", "touchend", "click", "keydown"];

function onFirstGesture(event) {
  // Um toque no próprio botão de som é tratado por ele.
  if (event.target.closest?.("[data-music-toggle]")) return;
  if (wantsPlaying && audio.paused) playMusic();
}

function armUnlock() {
  UNLOCK_EVENTS.forEach(evt => document.addEventListener(evt, onFirstGesture, { capture: true, passive: true }));
}

function disarmUnlock() {
  UNLOCK_EVENTS.forEach(evt => document.removeEventListener(evt, onFirstGesture, { capture: true }));
}

export function initMusic() {
  audio = $("#music");
  if (!audio) return;

  ["play", "pause"].forEach(evt => audio.addEventListener(evt, render));

  initPlayer();

  $$("[data-music-toggle]").forEach(btn => {
    btn.addEventListener("click", () => (audio.paused ? playMusic() : pauseMusic()));
  });

  // Pausa ao trocar de aba ou bloquear a tela; volta ao retornar.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
    else if (wantsPlaying) audio.play().catch(() => {});
  });

  render();
}
