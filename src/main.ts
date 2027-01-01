import Phaser from "phaser";
import { signatures, type MatchCharacters } from "./techniques";
import {
  COMBAT_TICKS_PER_SECOND,
  DEFAULT_ROUND_DURATION,
  ROUND_DURATIONS,
  Combat,
  idle,
  moves,
  type RoundDuration,
} from "./combat";
import type { CombatState } from "./combat-state";
import {
  MatchSession,
  type PlayerIndex,
  type PlayerInput,
} from "./application/match-session";
import { createMatchPresentation } from "./adapters/match-presentation";
import { CpuController } from "./cpu-controller";
import { presentation } from "./arena-geometry";
import { makeArena } from "./arena-renderer";
import {
  visualCharacter,
  visualCharacters,
  type CharacterId,
} from "./visual-assets";
import { Inputs, actions, labels, keyLabel } from "./input";
import { TouchControls } from "./touch-controls";
import {
  defaultStage,
  isStageId,
  stageBackgroundCss,
  stageById,
  stages,
  type StageId,
} from "./stages";
import { MenuNavigation } from "./menu-navigation";
import "./game.css";
import "./touch-controls.css";
import { effects } from "./effects/visual-effects-manager";
import type { VisualEffect } from "./effects/visual-effect";
import {
  LANDING_DUST_ANIMATION,
  LANDING_DUST_CONFIG,
  LANDING_DUST_TYPE,
  landingDustDuration,
} from "./effects/landing-dust";
import { SoundEffects, type SoundCue } from "./audio";
import { MusicPlayer } from "./music";
import { createTournament, type Tournament } from "./tournament";
import {
  advanceCpuMatches,
  createTournamentParticipants,
  tournamentPlayerId,
} from "./tournament-setup";
import { renderTournamentBracket } from "./tournament-view";
import { assetUrl } from "./asset-url";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `<div class="game-viewport"><section class="arena arcade-stage"><div id="game"></div><header class="arena-header"><a class="arcade-brand brand" href="#" aria-label="Menú principal"><span class="brand-icon">AR</span> AMIGOS Y <b>RIVALES</b></a><div class="header-actions"><button id="sound" aria-label="Silenciar sonido">SONIDO ON</button><button id="music" aria-label="Silenciar música" aria-pressed="true">MÚSICA ON</button><button id="fullscreen" aria-label="Pantalla completa" aria-pressed="false"><svg viewBox="0 0 20 20"><path d="M7 2H2v5M13 2h5v5M18 13v5h-5M7 18H2v-5"/></svg></button></div></header><div id="hud" hidden></div><div id="overlay"></div><footer class="arena-toolbar game-toolbar"><span id="mode-label">VERSUS LOCAL / EDICIÓN NEÓN</span><div id="fight-tools" hidden><button id="pause-button">Ⅱ PAUSA</button><button id="reset-practice" hidden>↺ REINICIAR PRÁCTICA</button></div><nav><button id="controls-top">GUÍA DE CONTROLES</button><a class="visual-preview-link" href="${assetUrl("/visual-preview.html")}">NUEVO ESTILO VISUAL ↗</a></nav></footer></section></div><p id="asset-status" class="asset-status" role="status">Cargando la arena y las animaciones…</p><p id="fullscreen-status" class="sr-only" role="status"></p><dialog id="controls-dialog" aria-labelledby="controls-title"></dialog>`;
let assetsReady = false;
let portraits = new Map<CharacterId, string>();

function characterCard(id: CharacterId) {
  const fighter = visualCharacter(id);
  return `<img src="${portraits.get(id) ?? assetUrl(fighter.portrait)}" alt=""/><strong>${fighter.name}</strong>`;
}
function specialInfo(id: CharacterId) {
  const special = signatures[id];
  return `<div class="signature" data-move="${special.technique}"><b>${special.name}</b><span>${special.hint}</span></div>`;
}
let menuCharacterIndex = 0;
let menuCharacterTimer: number | undefined;
const stage = document.querySelector<HTMLElement>(".arcade-stage")!;
const viewport = document.querySelector<HTMLElement>(".game-viewport")!;
const overlay = document.querySelector<HTMLDivElement>("#overlay")!;
const header = document.querySelector<HTMLElement>(".arena-header")!;
const hud = document.querySelector<HTMLDivElement>("#hud")!;
const fightTools = document.querySelector<HTMLDivElement>("#fight-tools")!;
const pauseButton = document.getElementById("pause-button")!;
const touchScreen = matchMedia("(pointer: coarse)");
const portraitScreen = matchMedia("(orientation: portrait)");
const touchControls = new TouchControls(() => pause());
viewport.append(touchControls.element);
const inputs = new Inputs();
if (touchScreen.matches) inputs.devices[0] = "touch";
function clearInputs() {
  inputs.clear();
  touchControls.clear();
}
function resizeStage() {
  const reserved = portraitScreen.matches
    ? touchControls.element.offsetHeight
    : 0;
  stage.style.top = `${(viewport.clientHeight - reserved) / 2}px`;
  stage.style.transform = `translate(-50%, -50%) scale(${Math.min(viewport.clientWidth / 1280, (viewport.clientHeight - reserved) / 720)})`;
}
function updateScreenLayout() {
  app.toggleAttribute("data-mobile-layout", touchScreen.matches);
  (touchScreen.matches ? viewport : stage).append(header, overlay, pauseButton);
  touchControls.clear();
  resizeStage();
}
new ResizeObserver(resizeStage).observe(viewport);
touchScreen.addEventListener("change", () => {
  updateScreenLayout();
  refreshPads();
});
portraitScreen.addEventListener("change", () => {
  touchControls.clear();
  resizeStage();
});
updateScreenLayout();
const menuNavigation = new MenuNavigation(() => inputs.menuFrame());
let overlayCancel: (() => void) | null = null;
type FighterControl = "PLAYER" | "CPU";
const playerSlots = [0, 1] as const;
const teamSlots = [0, 1, 2, 3] as const;
const controlSelectIds = ["player-one-control", "opponent-control"] as const;
let fighterControls: [FighterControl, FighterControl] = ["PLAYER", "PLAYER"];
let teamDevices = ["keyboard-1", "cpu", "cpu", "cpu"];
let teamVersus = false;
let combat: CombatState = new Combat(),
  chosen:
    | [CharacterId, CharacterId]
    | [CharacterId, CharacterId, CharacterId, CharacterId] = [
    "sebastian",
    "rata",
  ],
  screen:
    | "menu"
    | "select"
    | "fight"
    | "result"
    | "tournament"
    | "tournament-select" = "menu",
  practice = false,
  tournamentFight = false;
let tournament: Tournament<CharacterId> | null = null;
let tournamentSolo = false;
let tournamentPlayerSlot = 0;
let tournamentPlayerCharacter: CharacterId = visualCharacters[0].id;
let versusRoundDuration: RoundDuration = DEFAULT_ROUND_DURATION;
let tournamentRoundDuration: RoundDuration = DEFAULT_ROUND_DURATION;
let stageId: StageId = defaultStage.id;
let muted = false;
let musicMuted = false;
try {
  muted = localStorage.getItem("ff-muted") === "true";
  musicMuted = localStorage.getItem("ff-music-muted") === "true";
  const storedStage = localStorage.getItem("ff-stage");
  if (isStageId(storedStage)) stageId = storedStage;
} catch {}
const gameLayer = document.querySelector<HTMLDivElement>("#game")!;
function applyStage() {
  const selectedStage = stageById(stageId);
  gameLayer.style.setProperty(
    "--stage-background",
    stageBackgroundCss({
      ...selectedStage,
      background: assetUrl(selectedStage.background),
    }),
  );
}
applyStage();
function chooseStage(id: StageId) {
  stageId = id;
  try {
    localStorage.setItem("ff-stage", id);
  } catch {}
  applyStage();
}
function stageOptionsMarkup() {
  return `<div class="stage-selection"><h3>ESCENARIO</h3><div class="stage-options">${stages.map((stage) => `<button class="stage-card" data-stage="${stage.id}" aria-label="Elegir escenario ${stage.name}" aria-pressed="${stageId === stage.id}"><img src="${assetUrl(stage.background)}" alt=""/><span><strong>${stage.name}</strong><small>${stage.title}</small></span></button>`).join("")}</div></div>`;
}
function bindStageOptions(rerender: () => void) {
  document.querySelectorAll<HTMLButtonElement>("[data-stage]").forEach(
    (button) =>
      (button.onclick = () => {
        sounds.play("ui-confirm");
        chooseStage(button.dataset.stage as StageId);
        rerender();
      }),
  );
}
function roundDurationMarkup(duration: RoundDuration) {
  return `<label class="round-duration">Duración de la ronda<select id="round-duration">${ROUND_DURATIONS.map((seconds) => `<option value="${seconds ?? "unlimited"}" ${seconds === duration ? "selected" : ""}>${seconds === null ? "Sin tiempo" : `${seconds} segundos`}</option>`).join("")}</select></label>`;
}
function bindRoundDuration(onChange: (duration: RoundDuration) => void) {
  const select = overlay.querySelector<HTMLSelectElement>("#round-duration")!;
  select.onchange = () => {
    sounds.play("ui-confirm");
    onChange(ROUND_DURATIONS[select.selectedIndex]);
  };
}
const sounds = new SoundEffects(muted);
const music = new MusicPlayer(musicMuted);
app.addEventListener("click", () => music.unlock(), { capture: true });
window.addEventListener("keydown", () => music.unlock(), { capture: true });
function btn(id: string, fn: () => void, cue: SoundCue | null = "ui-confirm") {
  document.getElementById(id)!.onclick = () => {
    if (cue) sounds.play(cue);
    fn();
  };
}
function soundLabel() {
  const button = document.getElementById("sound")!;
  button.innerHTML = `SONIDO ${muted ? "OFF" : "ON"} <span>${muted ? "×" : "◖))"}</span>`;
  button.setAttribute(
    "aria-label",
    muted ? "Activar sonido" : "Silenciar sonido",
  );
  button.setAttribute("aria-pressed", String(!muted));
}
soundLabel();
function musicLabel() {
  const button = document.getElementById("music")!;
  button.textContent = `MÚSICA ${musicMuted ? "OFF" : "ON"}`;
  button.setAttribute(
    "aria-label",
    musicMuted ? "Activar música" : "Silenciar música",
  );
  button.setAttribute("aria-pressed", String(!musicMuted));
}
musicLabel();
btn(
  "music",
  () => {
    musicMuted = !musicMuted;
    music.setMuted(musicMuted);
    try {
      localStorage.setItem("ff-music-muted", String(musicMuted));
    } catch {}
    musicLabel();
  },
  null,
);
btn(
  "sound",
  () => {
    muted = !muted;
    sounds.setMuted(muted);
    try {
      localStorage.setItem("ff-muted", String(muted));
    } catch {}
    soundLabel();
    if (!muted) sounds.play("ui-confirm");
  },
  null,
);
const session = new MatchSession(
  createMatchPresentation(
    {
      play: (cue) => sounds.play(cue),
      spawn: (type, position) => {
        effects.spawn(type, position);
      },
      flashForHit: (hit) => effects.flashForHit(hit),
      impact: (hit) =>
        (game.scene.getScenes(true)[0] as InstanceType<typeof Arena>).impact(
          hit,
        ),
      update: (stepMs) => effects.update(stepMs),
    },
    presentation,
  ),
  () => showResult(),
);
const Arena = makeArena({
  state: () => ({
    combat,
    screen:
      screen === "tournament" || screen === "tournament-select"
        ? "menu"
        : screen,
    paused: session.paused,
    characters:
      screen === "menu"
        ? [chosen[0], visualCharacters[menuCharacterIndex].id]
        : chosen,
    stage: stageId,
  }),
  advance: (delta) => {
    if (screen !== "fight" || session.paused) return;
    session.advance(delta);
    if (screen === "fight") updateHud();
  },
  ready: (scene, guardPortraits) => {
    portraits = guardPortraits;
    effects.init(scene);
    assetsReady = true;
    document.getElementById("asset-status")!.hidden = true;
    app.dataset.ready = "true";
    document
      .querySelectorAll<HTMLButtonElement>("[data-requires-assets]")
      .forEach((b) => (b.disabled = false));
    if (!overlay.classList.contains("empty"))
      menuNavigation.setRoot(overlay, overlayCancel);
  },
  error: () => {
    const status = document.getElementById("asset-status")!;
    status.hidden = false;
    status.innerHTML =
      'No se pudieron cargar las ilustraciones. <button id="retry-assets">REINTENTAR</button>';
    document.getElementById("retry-assets")!.onclick = () => location.reload();
  },
});
const game: Phaser.Game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "game",
  width: 1280,
  height: 720,
  pixelArt: true,
  roundPixels: true,
  transparent: true,
  scene: Arena,
  scale: { mode: Phaser.Scale.NONE },
  audio: { noAudio: true },
  banner: false,
});

// --- Registro de tipos de HitSpark (solo configuración, sin assets gráficos) ---
function animateHitSpark(effect: VisualEffect) {
  const progress = Math.min(effect.elapsed / effect.ttl, 1);
  effect.graphics?.setScale(1 + progress * 0.8).setAlpha(1 - progress);
}

effects.registerType("lightHit", {
  ttl: 80,
  create: (effect, scene) => {
    const g = scene.add.graphics();
    g.lineStyle(1, 0xffd700, 1);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(4, 0);
    g.lineTo(2, 2);
    g.lineTo(-2, 2);
    g.lineTo(0, 0);
    g.closePath();
    g.strokePath();
    effect.graphics = g;
  },
  update: animateHitSpark,
});

effects.registerType("mediumHit", {
  ttl: 120,
  create: (effect, scene) => {
    const g = scene.add.graphics();
    g.lineStyle(1, 0xffd700, 1);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(6, 0);
    g.lineTo(3, 3);
    g.lineTo(-3, 3);
    g.lineTo(0, 0);
    g.closePath();
    g.strokePath();
    effect.graphics = g;
  },
  update: animateHitSpark,
});

effects.registerType("heavyHit", {
  ttl: 200,
  create: (effect, scene) => {
    const g = scene.add.graphics();
    g.lineStyle(2, 0xffd700, 1);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(8, 0);
    g.lineTo(4, 4);
    g.lineTo(-4, 4);
    g.lineTo(0, 0);
    g.closePath();
    g.strokePath();
    effect.graphics = g;
  },
  update: animateHitSpark,
});

effects.registerType(LANDING_DUST_TYPE, {
  ttl: landingDustDuration(),
  scale: LANDING_DUST_CONFIG.scale * presentation.scale,
  depth: LANDING_DUST_CONFIG.depth,
  offsetX: LANDING_DUST_CONFIG.offsetX,
  offsetY: LANDING_DUST_CONFIG.offsetY,
  create: (effect, scene) => {
    const sprite =
      effect.sprite ??
      scene.add.sprite(0, 0, "landing-dust", 0).setOrigin(0.5, 1);
    effect.sprite = sprite;
    sprite
      .setTexture("landing-dust", 0)
      .setOrigin(0.5, 1)
      .setActive(true)
      .setVisible(true)
      .play(LANDING_DUST_ANIMATION);
  },
});

const fullscreenButton = document.getElementById("fullscreen")!;
fullscreenButton.addEventListener("click", async () => {
  sounds.play("ui-confirm");
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    const status = document.getElementById("fullscreen-status")!;
    status.className = "fullscreen-notice";
    status.textContent =
      "No se pudo activar la pantalla completa. Puedes usar F11.";
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreenButton.setAttribute(
    "aria-pressed",
    String(!!document.fullscreenElement),
  );
  fullscreenButton.setAttribute(
    "aria-label",
    document.fullscreenElement
      ? "Salir de pantalla completa"
      : "Pantalla completa",
  );
  resizeStage();
});
function setOverlay(html: string, cancel: (() => void) | null = null) {
  app.dataset.screen = screen;
  app.dataset.paused = String(session.paused);
  const showTouch =
    screen === "fight" &&
    !session.paused &&
    matchDevices().some(
      (device, player) => device === "touch" && usesDevice(player),
    );
  app.toggleAttribute("data-touch-fight", showTouch);
  touchControls.setVisible(showTouch);
  resizeStage();
  overlay.innerHTML = html;
  overlay.classList.toggle("empty", !html);
  overlayCancel = cancel;
  menuNavigation.setRoot(html ? overlay : null, cancel);
}
function menu() {
  window.clearInterval(menuCharacterTimer);
  session.finish();
  screen = "menu";
  music.setPaused(false);
  music.setTheme("menu");
  inputs.suspended = true;
  clearInputs();
  combat = new Combat();
  chosen = ["sebastian", "rata"];
  teamVersus = false;
  teamDevices = [
    touchScreen.matches ? "touch" : "keyboard-1",
    "cpu",
    "cpu",
    "cpu",
  ];
  tournamentFight = false;
  versusRoundDuration = DEFAULT_ROUND_DURATION;
  tournamentRoundDuration = DEFAULT_ROUND_DURATION;
  fighterControls = ["PLAYER", touchScreen.matches ? "CPU" : "PLAYER"];
  hud.hidden = true;
  fightTools.hidden = true;
  document.getElementById("mode-label")!.innerHTML = "VERSUS LOCAL / V2";
  setOverlay(
    `<div class="menu-panel"><h1>AMIGOS<br><em>Y RIVALES</em></h1><button class="primary" id="versus" data-requires-assets ${assetsReady ? "" : "disabled"}>JUGAR VERSUS <span>↗</span></button><button class="secondary" id="practice" data-requires-assets ${assetsReady ? "" : "disabled"}>ENTRAR A PRÁCTICA <span>→</span></button><button class="secondary" id="tournament">VER TORNEO <span>→</span></button><button class="secondary" id="team-versus" data-requires-assets ${assetsReady ? "" : "disabled"}>JUGAR 2 CONTRA 2 <span>→</span></button></div>`,
  );
  btn("versus", () => select(false));
  btn("team-versus", () => select(false, true));
  btn("practice", () => select(true));
  btn("tournament", openTournamentSelection);
  menuCharacterTimer = window.setInterval(() => {
    if (screen !== "menu") {
      window.clearInterval(menuCharacterTimer);
      menuCharacterTimer = undefined;
      return;
    }
    menuCharacterIndex = (menuCharacterIndex + 1) % visualCharacters.length;
  }, 5000);
}
function openTournamentSelection() {
  screen = "tournament-select";
  tournamentFight = false;
  music.setPaused(false);
  music.setTheme("menu");
  inputs.suspended = true;
  clearInputs();
  hud.hidden = true;
  fightTools.hidden = true;
  document.getElementById("mode-label")!.textContent = "SELECCIÓN DE TORNEO";
  setOverlay(
    `<div class="selection-panel tournament-selection-panel"><p class="eyebrow">CUATRO PLAZAS · ELIMINACIÓN DIRECTA</p><h2>ELIGE TU PERSONAJE</h2><p class="selection-hint">Tu elección será PLAYER. Los CPUs completarán el cuadro.</p><div class="tournament-character-options">${visualCharacters.map((character) => `<button class="character-card" data-tournament-character="${character.id}" aria-label="Elegir ${character.name} para PLAYER" aria-pressed="${tournamentPlayerCharacter === character.id}">${characterCard(character.id)}</button>`).join("")}</div>${specialInfo(tournamentPlayerCharacter)}${stageOptionsMarkup()}${roundDurationMarkup(tournamentRoundDuration)}<div class="selection-actions"><button class="secondary" id="tournament-selection-back">VOLVER</button><button class="primary" id="tournament-confirm">CREAR TORNEO →</button></div></div>`,
    menu,
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-tournament-character]")
    .forEach(
      (button) =>
        (button.onclick = () => {
          sounds.play("ui-confirm");
          tournamentPlayerCharacter = button.dataset
            .tournamentCharacter as CharacterId;
          openTournamentSelection();
          overlay
            .querySelector<HTMLButtonElement>(
              '[data-tournament-character][aria-pressed="true"]',
            )
            ?.focus({ preventScroll: true });
        }),
    );
  bindStageOptions(openTournamentSelection);
  bindRoundDuration((duration) => {
    tournamentRoundDuration = duration;
  });
  btn("tournament-selection-back", menu);
  btn("tournament-confirm", () => {
    const characterCatalog = visualCharacters.map(({ id }) => id);
    tournamentSolo = touchScreen.matches;
    tournament = createTournament(
      createTournamentParticipants(tournamentPlayerCharacter, characterCatalog),
    );
    showTournament();
  });
}
function showTournament() {
  const activeTournament = tournament;
  if (!activeTournament) return;
  if (tournamentSolo)
    advanceCpuMatches(activeTournament, tournamentRoundDuration);
  tournamentFight = false;
  screen = "tournament";
  music.setPaused(false);
  music.setTheme("menu");
  inputs.suspended = true;
  clearInputs();
  hud.hidden = true;
  fightTools.hidden = true;
  document.getElementById("mode-label")!.textContent =
    `TORNEO / ${activeTournament.rounds[0].length * 2} PARTICIPANTES`;
  setOverlay(renderTournamentBracket(activeTournament), menu);
  btn("tournament-back", menu);
  if (activeTournament.getCurrentMatch()) {
    const startButton = document.getElementById(
      "tournament-start",
    ) as HTMLButtonElement;
    startButton.disabled = !assetsReady;
    btn("tournament-start", startTournamentMatch);
  }
}
function startTournamentMatch() {
  if (!assetsReady) return;
  const activeTournament = tournament;
  if (!activeTournament) return;
  const match = activeTournament.getCurrentMatch();
  if (!match) return;
  tournamentPlayerSlot = match.participants.findIndex(
    ({ id }) => id === tournamentPlayerId,
  );
  chosen = [match.participants[0].character, match.participants[1].character];
  practice = false;
  teamVersus = false;
  tournamentFight = true;
  start(tournamentRoundDuration);
}
function select(mode: boolean, teams = false) {
  if (teams && chosen.length === 2)
    chosen = [chosen[0], "mariana", chosen[1], "melody"];
  teamVersus = teams;
  tournamentFight = false;
  practice = mode;
  screen = "select";
  music.setPaused(false);
  music.setTheme("menu");
  inputs.suspended = true;
  hud.hidden = true;
  fightTools.hidden = true;
  if (teamVersus) renderTeamSelection();
  else renderSelection();
}
function usesCpu(player: number) {
  if (teamVersus) return teamDevices[player] === "cpu";
  if (tournamentFight) return tournamentSolo && player !== tournamentPlayerSlot;
  return !practice && fighterControls[player] === "CPU";
}

function usesDevice(player: number) {
  return !usesCpu(player) && !(practice && player === 1);
}

function matchDevices() {
  if (tournamentFight && tournamentSolo) return ["touch", "touch"];
  return teamVersus ? teamDevices : inputs.devices;
}

function assignedPads() {
  return matchDevices().filter(
    (device, i) => usesDevice(i) && /^\d+$/.test(device),
  );
}

function controlMarkup(player: (typeof playerSlots)[number]) {
  const control = fighterControls[player];
  return `<label>CONTROL<select id="${controlSelectIds[player]}" aria-label="Control del jugador ${player + 1}"><option value="PLAYER" ${control === "PLAYER" ? "selected" : ""}>PLAYER</option><option value="CPU" ${control === "CPU" ? "selected" : ""}>CPU</option></select></label>`;
}

function renderTeamSelection() {
  const roster = chosen;
  if (roster.length !== 4) return;
  document.getElementById("mode-label")!.textContent =
    "VERSUS LOCAL / 2 CONTRA 2";
  const slotMarkup = (i: PlayerIndex) => `
    <div class="team-slot">
      <img src="${portraits.get(roster[i]) ?? assetUrl(visualCharacter(roster[i]).portrait)}" alt="">
      <div>
        <label>JUGADOR ${i + 1}<select data-team-character="${i}" aria-label="Luchador del jugador ${i + 1}">
          ${visualCharacters.map(({ id, name }) => `<option value="${id}" ${roster[i] === id ? "selected" : ""}>${name}</option>`).join("")}
        </select></label>
        <label>CONTROL<select id="device-${i}" aria-label="Control del jugador ${i + 1}"></select></label>
      </div>
    </div>`;
  setOverlay(
    `<div class="selection-panel team-selection-panel"><h2>VERSUS 2 CONTRA 2</h2>
      <div class="selections">
        <fieldset class="team-group player-one"><legend>EQUIPO 1</legend>${slotMarkup(0)}${slotMarkup(1)}</fieldset>
        <fieldset class="team-group player-two"><legend>EQUIPO 2</legend>${slotMarkup(2)}${slotMarkup(3)}</fieldset>
      </div>
      ${stageOptionsMarkup()}${roundDurationMarkup(versusRoundDuration)}
      <p id="device-hint" class="selection-hint" role="status">Asigna un mando o perfil de teclado distinto a cada jugador. La CPU puede completar los equipos.</p>
      <div class="selection-actions"><button class="secondary" id="back">VOLVER</button><button class="secondary" id="configure">CONTROLES</button><button class="primary" id="start">¡A PELEAR! ↗</button></div>
    </div>`,
    menu,
  );
  overlay
    .querySelectorAll<HTMLSelectElement>("[data-team-character]")
    .forEach((select) => {
      select.onchange = () => {
        sounds.play("ui-confirm");
        const slot = Number(select.dataset.teamCharacter);
        chosen[slot] = select.value as CharacterId;
        const fighter = visualCharacter(chosen[slot]);
        select.closest(".team-slot")!.querySelector("img")!.src =
          portraits.get(fighter.id) ?? assetUrl(fighter.portrait);
      };
    });
  refreshPads();
  bindStageOptions(renderTeamSelection);
  bindRoundDuration((duration) => (versusRoundDuration = duration));
  btn("back", menu);
  btn("configure", showControls, null);
  btn("start", () => start(), null);
}

function renderSelection() {
  setOverlay(
    `<div class="selection-panel"><p class="eyebrow">${practice ? "LABORATORIO DE COMBATE" : "ANTES DEL PRIMER GOLPE"}</p><h2>ELIGE TU ESQUINA</h2><div class="selections">${playerSlots.map((i) => `<div class="player-selection"><h3>${i === 1 && practice ? "RIVAL DE PRÁCTICA" : `JUGADOR ${i + 1}`}</h3><div class="character-options">${visualCharacters.map((character) => `<button class="character-card" data-player="${i}" data-character="${character.id}" aria-label="Elegir ${character.name} para ${i === 1 && practice ? "rival de práctica" : `jugador ${i + 1}`}" aria-pressed="${chosen[i] === character.id}">${characterCard(character.id)}</button>`).join("")}</div>${specialInfo(chosen[i])}<div class="devices">${practice ? "" : controlMarkup(i)}<label>DISPOSITIVO<select id="device-${i}" ${usesDevice(i) ? "" : "disabled"}></select></label></div></div>`).join("")}</div>${stageOptionsMarkup()}${practice ? "" : roundDurationMarkup(versusRoundDuration)}<p id="device-hint" class="selection-hint" role="status"></p><div class="selection-actions"><button class="secondary" id="back">VOLVER</button><button class="secondary" id="configure">CONTROLES</button><button class="primary" id="start">${practice ? "PRACTICAR" : "¡A PELEAR!"} ↗</button></div></div>`,
    menu,
  );
  refreshPads();
  for (const player of playerSlots) {
    const selector = `#${controlSelectIds[player]}`;
    const control = overlay.querySelector<HTMLSelectElement>(selector);
    if (control) {
      control.onchange = () => {
        fighterControls[player] = control.value === "CPU" ? "CPU" : "PLAYER";
        renderSelection();
        overlay.querySelector<HTMLSelectElement>(selector)?.focus({
          preventScroll: true,
        });
      };
    }
  }
  document.querySelectorAll<HTMLButtonElement>("[data-character]").forEach(
    (button) =>
      (button.onclick = () => {
        sounds.play("ui-confirm");
        const player = Number(button.dataset.player) as 0 | 1;
        chosen[player] = button.dataset.character as CharacterId;
        renderSelection();
        overlay
          .querySelector<HTMLButtonElement>(
            `[data-player="${player}"][aria-pressed="true"]`,
          )
          ?.focus({ preventScroll: true });
      }),
  );
  bindStageOptions(renderSelection);
  if (!practice)
    bindRoundDuration((duration) => {
      versusRoundDuration = duration;
    });
  btn("back", menu);
  btn("configure", showControls, null);
  btn(
    "start",
    () => {
      if (
        !practice &&
        fighterControls.every((control) => control === "PLAYER") &&
        inputs.devices[0] !== "keyboard" &&
        inputs.devices[0] === inputs.devices[1]
      ) {
        document.getElementById("device-hint")!.textContent =
          "Cada jugador necesita un mando distinto.";
        sounds.play("ui-confirm");
        return;
      }
      start();
    },
    null,
  );
}
function refreshPads() {
  if (screen !== "select") return;
  const pads = Array.from(navigator.getGamepads?.() ?? []).filter(
    (p): p is Gamepad => !!p,
  );
  const devices = matchDevices();
  for (let i = 0; i < devices.length; i++) {
    const s = document.getElementById(`device-${i}`) as HTMLSelectElement;
    s.innerHTML = teamVersus
      ? '<option value="cpu">CPU</option><option value="keyboard-1">Teclado · perfil 1</option><option value="keyboard-2">Teclado · perfil 2</option>'
      : '<option value="keyboard">Teclado</option>';
    if (touchScreen.matches || devices[i] === "touch")
      s.add(new Option("Mando táctil", "touch"));
    for (const p of pads) {
      s.add(
        new Option(
          `Mando ${p.index + 1} · ${p.id.slice(0, 32)}`,
          String(p.index),
        ),
      );
    }
    const device = devices[i];
    if (/^\d+$/.test(device) && !pads.some((p) => String(p.index) === device)) {
      if (teamVersus) {
        const missing = new Option(
          `Mando ${Number(device) + 1} · desconectado`,
          device,
        );
        missing.disabled = true;
        s.add(missing);
      } else devices[i] = "keyboard";
    }
    s.value = devices[i];
    s.onchange = () => {
      sounds.play("ui-confirm");
      devices[i] = s.value;
      if (teamVersus) updateTeamDeviceHint();
    };
  }
  if (teamVersus) updateTeamDeviceHint();
}

function teamDeviceError() {
  const players = teamDevices.filter((device) => device !== "cpu");
  if (new Set(players).size !== players.length)
    return touchScreen.matches
      ? "Cada jugador necesita un dispositivo distinto."
      : "Cada jugador necesita un mando o perfil de teclado distinto.";
  const connected = Array.from(navigator.getGamepads?.() ?? []);
  if (
    assignedPads().some(
      (device) => !connected.some((pad) => pad?.index === Number(device)),
    )
  )
    return "Reconecta los mandos asignados o elige otro control.";
  return "";
}

function updateTeamDeviceHint() {
  document.getElementById("device-hint")!.textContent =
    teamDeviceError() ||
    (touchScreen.matches
      ? "Asigna un dispositivo distinto a cada jugador. La CPU puede completar los equipos."
      : "Asigna un mando o perfil de teclado distinto a cada jugador. La CPU puede completar los equipos.");
}
function fighterInput(player: PlayerIndex): PlayerInput {
  if (practice && player === 1) return idle;
  if (!usesCpu(player)) {
    const device = matchDevices()[player];
    if (device === "touch") return () => touchControls.frame();
    return () => inputs.frame(player, device);
  }
  const cpu = new CpuController();
  return (state) => cpu.frame(state, player);
}

function start(roundDuration = versusRoundDuration) {
  if (!assetsReady) return;
  if (teamVersus) {
    const error = teamDeviceError();
    if (error) {
      const hint = document.getElementById("device-hint");
      if (hint) hint.textContent = error;
      sounds.play("ui-confirm");
      return;
    }
  }
  const characters: MatchCharacters = [...chosen];
  session.start({
    practice,
    roundDuration,
    characters,
    inputs: (teamVersus ? teamSlots : playerSlots).map(fighterInput),
  });
  combat = session.combat;
  screen = "fight";
  music.setPaused(false);
  music.setTheme("fight");
  clearInputs();
  inputs.suspended = false;
  setOverlay("");
  hud.hidden = false;
  fightTools.hidden = false;
  document.getElementById("reset-practice")!.hidden = !practice;
  document.getElementById("mode-label")!.textContent = tournamentFight
    ? "TORNEO / AL MEJOR DE 3"
    : practice
      ? "PRÁCTICA / SIN LÍMITES"
      : teamVersus
        ? "VERSUS 2 CONTRA 2 / AL MEJOR DE 3"
        : fighterControls.includes("CPU")
          ? `${fighterControls.join(" VS ")} / AL MEJOR DE 3`
          : "VERSUS LOCAL / AL MEJOR DE 3";
  updateHud();
  sounds.play("round-start");
}
let lastHud = "";
function updateHud() {
  const clock =
    combat.practice || combat.ticks === null
      ? "∞"
      : Math.ceil(combat.ticks / COMBAT_TICKS_PER_SECOND);
  const timer = `<div class="timer round-clock"><span>${practice ? "PRÁCTICA" : `ROUND ${combat.round}`}</span><strong>${clock}</strong><b>VS</b></div>`;
  const pips = (team: number) =>
    `<span class="round-pips" aria-label="${combat.wins[team]} rounds ganados">${"◆".repeat(combat.wins[team])}${"◇".repeat(2 - combat.wins[team])}</span>`;
  const fighterHud = (i: number) => {
    const { hp, cooldown } = combat.fighters[i];
    const { displayHits } = combat.combos[i];
    const team = combat.teams[i];
    const tag = usesCpu(i)
      ? teamVersus
        ? `P${i + 1} CPU`
        : "CPU"
      : `P${i + 1}`;
    return `<div class="health player-${i} ${team === 0 ? "player-one" : "player-two"}">
      <div class="name-row"><span class="player-number">${tag}</span><h2>${visualCharacter(chosen[i]).name}</h2>${teamVersus ? "" : pips(team)}</div>
      <div class="health-track life-frame" role="progressbar" aria-label="Vida jugador ${i + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hp}"><i class="life-fill" style="width:${hp}%"></i></div>
      <div class="meter-row"><div class="special-track energy-frame"><i style="width:${100 - (cooldown / moves.special.cooldown) * 100}%"></i></div><span class="meter-name">${signatures[chosen[i]].name.toUpperCase()} · ${cooldown === 0 ? "LISTO" : (Math.ceil(cooldown / 6) / 10).toFixed(1) + " s"}</span></div>
      <div class="combo-counter" aria-label="Combo jugador ${i + 1}" ${displayHits < 2 ? "hidden" : ""}>${displayHits} HITS</div>
    </div>`;
  };
  const teamHud = (
    team: 0 | 1,
  ) => `<div class="team-health" role="group" aria-label="Equipo ${team + 1}">
    <div class="team-score">EQUIPO ${team + 1} ${pips(team)}</div>
    <div class="team-health-bars">${teamSlots
      .filter((i) => combat.teams[i] === team)
      .map(fighterHud)
      .join("")}</div>
  </div>`;
  const markup = `<div class="health-row${teamVersus ? " team-health-row" : ""}">${teamVersus ? teamHud(0) + timer + teamHud(1) : fighterHud(0) + timer + fighterHud(1)}</div>${combat.phase === "round" ? `<div class="round-message">${combat.message}<small>SIGUIENTE ROUND</small></div>` : ""}`;
  if (markup !== lastHud) {
    hud.innerHTML = markup;
    lastHud = markup;
  }
}
function pause(reason = "RESPIRA. LA RIVALIDAD ESPERA.") {
  if (screen !== "fight" || session.paused) return;
  sounds.play("pause");
  session.pause();
  music.setPaused(true);
  inputs.suspended = true;
  clearInputs();
  setOverlay(
    `<div class="pause-panel"><p class="eyebrow">${reason}</p><h2>PAUSA</h2><button class="primary" id="resume">VOLVER AL COMBATE →</button><div class="pause-options"><button class="secondary" id="pause-controls">CONTROLES</button><button class="secondary" id="pause-sound"></button><button class="secondary" id="pause-music"></button><button class="secondary" id="pause-fullscreen">PANTALLA COMPLETA</button>${practice ? '<button class="secondary" id="pause-reset">REINICIAR PRÁCTICA</button>' : ""}<button class="secondary" id="pause-visual">NUEVO ESTILO VISUAL ↗</button></div><p class="pause-mode">${document.getElementById("mode-label")!.textContent}</p><button class="text-button" id="exit">SALIR AL MENÚ</button><p id="pause-hint"></p></div>`,
    () => document.getElementById("resume")?.click(),
  );
  btn(
    "resume",
    () => {
      const pads = navigator.getGamepads?.() ?? [];
      const absent = assignedPads().some((device) => !pads[Number(device)]);
      if (absent) {
        document.getElementById("pause-hint")!.textContent =
          "Reconecta el mando o vuelve al menú para elegir teclado.";
        return;
      }
      music.setPaused(false);
      clearInputs();
      session.resume();
      inputs.suspended = false;
      setOverlay("");
      sounds.play("resume");
    },
    null,
  );
  btn("exit", menu);
  btn("pause-controls", showControls, null);
  const updatePauseOptions = () => {
    document.getElementById("pause-sound")!.textContent =
      `SONIDO ${muted ? "OFF" : "ON"}`;
    document.getElementById("pause-music")!.textContent =
      `MÚSICA ${musicMuted ? "OFF" : "ON"}`;
    document
      .getElementById("pause-sound")!
      .setAttribute("aria-pressed", String(!muted));
    document
      .getElementById("pause-music")!
      .setAttribute("aria-pressed", String(!musicMuted));
  };
  updatePauseOptions();
  btn(
    "pause-sound",
    () => {
      document.getElementById("sound")!.click();
      updatePauseOptions();
    },
    null,
  );
  btn(
    "pause-music",
    () => {
      document.getElementById("music")!.click();
      updatePauseOptions();
    },
    null,
  );
  btn("pause-fullscreen", () => fullscreenButton.click(), null);
  btn("pause-visual", () => { location.href = assetUrl("/visual-preview.html"); });
  if (practice)
    btn("pause-reset", () => {
      session.resetPractice();
      clearInputs();
      updateHud();
    });
}
function showResult() {
  updateHud();
  screen = "result";
  music.setPaused(false);
  music.setTheme("result");
  inputs.suspended = true;
  clearInputs();
  fightTools.hidden = true;
  const winner = combat.wins[0] === 2 ? 0 : 1;
  if (tournamentFight) {
    const activeTournament = tournament;
    if (!activeTournament) throw new Error("No active tournament.");
    const match = activeTournament.getCurrentMatch();
    if (!match) throw new Error("No active tournament match.");
    activeTournament.recordWinner(match.participants[winner].id);
    const champion = activeTournament.getChampion();
    if (champion) {
      showTournament();
      return;
    }
    setOverlay(
      `<div class="pause-panel result-panel"><p class="eyebrow">COMBATE DE TORNEO TERMINADO</p><h2>${visualCharacter(chosen[winner]).name} GANA</h2><p>${match.participants[winner].id} <span class="score">${combat.wins[0]} — ${combat.wins[1]}</span></p><button class="primary" id="tournament-result-bracket">VER CUADRO ACTUALIZADO →</button></div>`,
      menu,
    );
    btn("tournament-result-bracket", showTournament);
    return;
  }
  const winnerName = teamVersus
    ? `EQUIPO ${winner + 1}`
    : visualCharacter(chosen[winner]).name;
  const winnerDescription = teamVersus
    ? chosen
        .filter((_, i) => combat.teams[i] === winner)
        .map((id) => visualCharacter(id).name)
        .join(" + ")
    : usesCpu(winner)
      ? "CPU"
      : `JUGADOR ${winner + 1}`;
  setOverlay(
    `<div class="pause-panel result-panel"><p class="eyebrow">LA AMISTAD SIGUE. EL MARCADOR TAMBIÉN.</p><h2>${winnerName} GANA</h2><p>${winnerDescription} <span class="score">${combat.wins[0]} — ${combat.wins[1]}</span></p><button class="primary" id="rematch">OTRA RONDA ENTRE AMIGOS ↗</button><button class="secondary" id="reselect">CAMBIAR LUCHADORES</button><button class="text-button" id="result-menu">VOLVER AL MENÚ</button>${teamVersus ? '<p id="device-hint" role="status"></p>' : ""}</div>`,
    menu,
  );
  btn("rematch", start, null);
  btn("reselect", () => select(false, teamVersus));
  btn("result-menu", menu);
}
const dialog = document.querySelector<HTMLDialogElement>("#controls-dialog")!;
function showControls() {
  if (screen === "fight" && !session.paused) pause();
  else sounds.play("ui-confirm");
  clearInputs();
  dialog.innerHTML = `<div class="dialog-top"><p class="eyebrow">APRENDE. PRACTICA. REPITE.</p><button id="close-controls" aria-label="Cerrar controles">×</button></div><h2 id="controls-title">TUS REGLAS.<br>TUS CONTROLES.</h2><p class="control-help">Haz clic en una tecla para cambiarla. Mantén Bloqueo de pie contra golpes altos y aéreos, o agáchate con Bloqueo contra golpes bajos. Ambas guardias detienen los golpes medios. Al bloquear puedes cambiar de postura. El agarre vence ambas guardias.</p>
  <div class="technique-guide">
    <div><b>Atrás + Puño</b>Intercepta saltos. Falla contra rivales agachados.</div>
    <div><b>Adelante + Patada</b>Patada de hacha. Se bloquea de pie.</div>
    <div><b>Agarre al ser atrapado</b>Pulsa justo al inicio de la sujeción para soltarte.</div>
    <div><b>Especial · 18 de daño</b>Recarga en 3 s. Al bloquear, 2 de daño sin KO.</div>
  </div>
  <p class="control-help">Adelante es hacia el rival. Usa las técnicas direccionales de pie. Prueba también Puño → Patada → Especial a corta distancia.</p>
  <div class="bindings">${[0, 1].map((i) => `<div><h3>JUGADOR ${i + 1}</h3>${actions.map((a) => `<div class="binding"><span>${labels[a]}</span><button data-bind="${a}" data-player="${i}">${keyLabel(inputs.bindings[i][a])}</button></div>`).join("")}</div>`).join("")}</div><p id="binding-status" role="status">Los cambios se guardan en este navegador.</p><div class="pad-help"><strong>NINTENDO SWITCH PRO</strong><p>Cruceta / stick: moverse · B: puño · A: patada · L: agarre · R: bloqueo · ZL: especial<br>Y, X y ZR: reservados · Start: pausa · Esc: pausa · R: reiniciar práctica</p><p>MENÚS EN SWITCH PRO: B confirma · X vuelve o cancela.</p><p>Pulsa un botón del mando para que el navegador lo detecte. Algunos teclados limitan pulsaciones simultáneas.</p></div>`;
  dialog.showModal();
  menuNavigation.setRoot(dialog, () => dialog.close());
  btn("close-controls", () => dialog.close());
  document.querySelectorAll<HTMLButtonElement>("[data-bind]").forEach(
    (b) =>
      (b.onclick = () => {
        sounds.play("ui-confirm");
        document.querySelectorAll("[data-bind]").forEach((el) => {
          const button = el as HTMLButtonElement;
          button.textContent = keyLabel(
            inputs.bindings[Number(button.dataset.player)][
              button.dataset.bind as keyof (typeof inputs.bindings)[0]
            ],
          );
        });
        pendingBinding = b;
        b.textContent = "…";
        document.getElementById("binding-status")!.textContent =
          "Pulsa la nueva tecla. Escape cancela.";
      }),
  );
}
let pendingBinding: HTMLButtonElement | null = null;
dialog.addEventListener("close", () => {
  pendingBinding = null;
  menuNavigation.setRoot(
    overlay.classList.contains("empty") ? null : overlay,
    overlayCancel,
  );
});
window.addEventListener("keydown", (e) => {
  if (pendingBinding) {
    e.preventDefault();
    const b = pendingBinding;
    const player = Number(b.dataset.player),
      action = b.dataset.bind as (typeof actions)[number];
    const reserved = ["Escape", "KeyR", "Tab", "Enter", "Space"];
    const duplicate = inputs.bindings.some((mapping, i) =>
      actions.some(
        (a) => !(i === player && a === action) && mapping[a] === e.code,
      ),
    );
    if (e.code === "Escape") {
      b.textContent = keyLabel(inputs.bindings[player][action]);
      pendingBinding = null;
      return;
    }
    if (reserved.includes(e.code) || duplicate) {
      document.getElementById("binding-status")!.textContent =
        "Tecla reservada o ya asignada. Elige otra.";
      return;
    }
    inputs.bindings[player][action] = e.code;
    inputs.save();
    b.textContent = keyLabel(e.code);
    pendingBinding = null;
    document.getElementById("binding-status")!.textContent = "Tecla guardada.";
    return;
  }
  if (dialog.open) return;
  if (e.code === "Escape" && !e.repeat && screen === "fight") {
    if (session.paused) document.getElementById("resume")?.click();
    else pause();
  }
  if (
    e.code === "KeyR" &&
    !e.repeat &&
    screen === "fight" &&
    practice &&
    !session.paused
  ) {
    session.resetPractice();
    clearInputs();
  }
});
window.addEventListener("blur", () => {
  clearInputs();
  pause("SE PAUSÓ AL CAMBIAR DE VENTANA");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInputs();
    pause("SE PAUSÓ AL CAMBIAR DE PESTAÑA");
  }
});
window.addEventListener("gamepadconnected", refreshPads);
window.addEventListener("gamepaddisconnected", (e) => {
  if (assignedPads().includes(String(e.gamepad.index)))
    pause("MANDO DESCONECTADO");
  refreshPads();
});
let previousStart = false;
function pollStart() {
  menuNavigation.update();
  const startPressed = Array.from(navigator.getGamepads?.() ?? []).some(
    (p) =>
      p && assignedPads().includes(String(p.index)) && p.buttons[9]?.pressed,
  );
  if (startPressed && !previousStart && screen === "fight" && !dialog.open) {
    if (session.paused) document.getElementById("resume")?.click();
    else pause();
  }
  previousStart = startPressed;
  requestAnimationFrame(pollStart);
}
pollStart();
btn("controls-top", showControls, null);
btn("pause-button", () => pause(), null);
btn("reset-practice", () => {
  session.resetPractice();
  clearInputs();
});
document.querySelector<HTMLAnchorElement>(".brand")!.onclick = (e) => {
  e.preventDefault();
  if (screen === "fight") pause();
  else {
    sounds.play("ui-confirm");
    menu();
  }
};
menu();
