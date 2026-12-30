import { presentation } from "./arena-geometry";
import Phaser from "phaser";
import { animationFor, attackPhase, type AnimationRegion } from "./animation";
import { sequenceFrame } from "./fighter-sequence";
import { type Hit } from "./combat";
import type { CombatState } from "./combat-state";
import { effects } from "./effects/visual-effects-manager";
import { cameraShakeForHit } from "./effects/camera-shake";
import {
  LANDING_DUST_ANIMATION,
  LANDING_DUST_CONFIG,
} from "./effects/landing-dust";
import {
  visualCharacters,
  visualCharacter,
  type CharacterId,
} from "./visual-assets";
import { stageById, stages, type StageId } from "./stages";
import { drawTechnique } from "./effects/techniques";
import { renderPose, guardPortrait } from "./fighter-render";
import { assetUrl } from "./asset-url";

type FrameArt = Omit<ReturnType<typeof renderPose>, "canvas">;
export interface ArenaState {
  combat: CombatState;
  screen: "menu" | "select" | "fight" | "result";
  paused: boolean;
  characters: readonly CharacterId[];
  stage: StageId;
}
interface ArenaHooks {
  state: () => ArenaState;
  advance: (delta: number) => void;
  ready: (scene: Phaser.Scene, portraits: Map<CharacterId, string>) => void;
  error: () => void;
}

export function makeArena(hooks: ArenaHooks) {
  return class NeonArena extends Phaser.Scene {
    art = new Map<CharacterId, Map<AnimationRegion["key"], FrameArt>>();
    sprites: Phaser.GameObjects.Image[] = [];
    shadows: Phaser.GameObjects.Ellipse[] = [];
    rings: Phaser.GameObjects.Ellipse[] = [];
    markers: Phaser.GameObjects.Text[] = [];
    energy: Phaser.GameObjects.Graphics[] = [];
    private impacts!: Phaser.GameObjects.Group;
    private lastFighters?: CombatState["fighters"];
    clock = 0;
    lastPose = ["", ""];
    poseSince = [0, 0];
    sequenceSince = [0, 0];
    loadFailed = false;
    appliedStage: StageId | null = null;
    preload() {
      for (const character of visualCharacters) {
        this.load.image(character.id + "-base", assetUrl(character.sprite));
        if (!character.sequenced)
          this.load.image(
            character.id + "-grab",
            assetUrl(character.sheets.grab),
          );
      }
      this.load.image(
        "landing-dust-source",
        assetUrl("/art/combat-v2/landing-dust.png"),
      );
      // Backgrounds are CSS layers; loading them here warms the cache and
      // surfaces missing files through the same error path as the sprites.
      for (const stage of stages)
        this.load.image(`stage-${stage.id}`, assetUrl(stage.background));
      this.load.on("loaderror", () => {
        this.loadFailed = true;
        hooks.error();
      });
    }
    create() {
      if (this.loadFailed) return;
      try {
        const dustImage = this.textures
          .get("landing-dust-source")
          .getSourceImage() as HTMLImageElement;
        const dustFrameWidth = Math.floor(
          dustImage.width / LANDING_DUST_CONFIG.columns,
        );
        const dustFrameHeight = Math.floor(
          dustImage.height / LANDING_DUST_CONFIG.rows,
        );
        this.textures.addSpriteSheet("landing-dust", dustImage, {
          frameWidth: dustFrameWidth,
          frameHeight: dustFrameHeight,
          endFrame: LANDING_DUST_CONFIG.columns * LANDING_DUST_CONFIG.rows - 1,
        });
        this.anims.create({
          key: LANDING_DUST_ANIMATION,
          frames: this.anims.generateFrameNumbers("landing-dust", {
            start: 0,
            end: LANDING_DUST_CONFIG.columns * LANDING_DUST_CONFIG.rows - 1,
          }),
          frameRate: LANDING_DUST_CONFIG.frameRate,
          repeat: 0,
        });
        const portraits = new Map<CharacterId, string>();
        for (const character of visualCharacters) {
          const characterArt = new Map<AnimationRegion["key"], FrameArt>();
          for (const region of character.regions) {
            const sheet = region.sheet === "grab" ? "grab" : "base";
            const source = this.textures
              .get(character.id + "-" + sheet)
              .getSourceImage() as HTMLImageElement;
            const pose = renderPose(source, region);
            if (region.key === "guard" || region.key === "guard-1")
              portraits.set(character.id, guardPortrait(pose));
            const { canvas, ...art } = pose;
            this.textures.addCanvas(
              character.id + "-pose-" + region.key,
              canvas,
            );
            characterArt.set(region.key, art);
          }
          this.art.set(character.id, characterArt);
        }
        // Keep the background fixed while the camera shakes on impact.
        const shade = this.add.graphics();
        shade.fillStyle(0x09041f, 0.16);
        shade.fillRect(-400, -400, 2080, 1520);
        [0, 1, 2, 3].forEach((i) => {
          this.rings.push(
            this.add.ellipse(
              0,
              612,
              230,
              22,
              i === 0 ? 0x55deff : 0xff60d5,
              0.2,
            ),
          );
          this.shadows.push(this.add.ellipse(0, 612, 190, 18, 0x08021a, 0.56));
          this.sprites.push(
            this.add.image(0, 0, "sebastian-pose-guard").setDepth(2),
          );
          this.markers.push(
            this.add
              .text(0, 632, `P${i + 1}`, {
                fontFamily: "monospace",
                fontSize: "12px",
                fontStyle: "bold",
                color: i === 0 ? "#78edff" : "#ff85e1",
                stroke: "#0c0425",
                strokeThickness: 3,
              })
              .setOrigin(0.5)
              .setDepth(5),
          );
        });
        this.impacts = this.add.group();
        this.energy = this.sprites.map(() =>
          this.add.graphics().setDepth(4).setScale(presentation.scale),
        );
        this.cameras.main.setZoom(1).centerOn(640, 360);
        this.applyStage(hooks.state().stage);
        this.game.canvas.dataset.cameraZoom = "1.000";
        this.game.canvas.dataset.ready = "true";
        hooks.ready(this, portraits);
      } catch (error) {
        console.error(error);
        this.loadFailed = true;
        hooks.error();
      }
    }
    applyStage(stageId: StageId) {
      if (this.appliedStage === stageId) return;
      this.appliedStage = stageId;
      const stage = stageById(stageId);
      this.game.canvas.dataset.stage = stage.id;
      this.game.canvas.setAttribute(
        "aria-label",
        `Arena de combate en ${stage.name}`,
      );
    }
    impact(hit: Hit) {
      if (!this.energy.length) return;
      const x = hit.x * presentation.unit + presentation.offsetX,
        y = presentation.groundY - hit.y * presentation.unit;
      const specialColor = {
        sebastian: 0x59fff5,
        rata: 0xffc535,
        mariana: 0xff70e3,
        melody: 0xffacaa,
        vanessa: 0xff792e,
      }[hooks.state().characters[hit.attacker]];
      const color = hit.blocked
        ? 0x76eaff
        : hit.special
          ? specialColor
          : 0xfff396;
      const flash = this.add
        .star(x, y, 7, 8, hit.special ? 46 : 28, color, 1)
        .setDepth(6);
      const ring = this.add
        .circle(x, y, hit.special ? 30 : 18)
        .setStrokeStyle(3, color)
        .setDepth(6);
      this.impacts.addMultiple([flash, ring]);
      this.tweens.add({
        targets: [flash, ring],
        scale: 1.8,
        alpha: 0,
        duration: 160,
        onComplete: () => {
          flash.destroy();
          ring.destroy();
        },
      });
      const shake = cameraShakeForHit(hit);
      if (shake) this.cameras.main.shake(shake.duration, shake.intensity, true);
    }
    update(_time: number, delta: number) {
      if (this.loadFailed || !this.energy.length) return;
      hooks.advance(Math.min(delta, 100));
      const state = hooks.state();
      // A new roster array marks a fresh match, round or practice reset.
      const fighters = state.combat.fighters;
      if (fighters !== this.lastFighters) {
        this.lastFighters = fighters;
        this.tweens.killTweensOf(this.impacts.getChildren());
        this.impacts.clear(true, true);
        this.cameras.main.resetFX();
        effects.clear();
        this.lastPose = [];
      }
      this.applyStage(state.stage);
      this.game.canvas.dataset.cameraShakeActive = String(
        this.cameras.main.shakeEffect.isRunning,
      );
      this.game.canvas.dataset.screenFlashActive = String(
        this.cameras.main.flashEffect.isRunning,
      );
      if (!state.paused) this.clock += Math.min(delta, 100) * 0.06;
      this.tweens.timeScale = state.paused ? 0 : 1;
      this.energy.forEach((graphics) => graphics.clear());
      const previewScreen =
        state.screen === "menu" || state.screen === "select";
      const visibleCount = previewScreen ? 2 : fighters.length;
      for (let i = visibleCount; i < this.sprites.length; i++) {
        [
          this.sprites[i],
          this.shadows[i],
          this.rings[i],
          this.markers[i],
        ].forEach((object) => object.setVisible(false));
      }
      fighters.slice(0, visibleCount).forEach((original, i) => {
        const f =
          state.screen === "menu" || state.screen === "select"
            ? {
                ...original,
                pose: "idle" as const,
                attack: null,
                x: i === 0 ? 180 : 460,
                y: 0,
                hp: 100,
              }
            : original;
        const pose = f.hp === 0 ? "fall" : f.pose;
        if (pose !== this.lastPose[i]) {
          this.lastPose[i] = pose;
          this.poseSince[i] = this.clock;
          this.sequenceSince[i] = state.combat.elapsedTicks;
        }
        const key =
          state.combat.phase !== "fight" && f.hp > 0
            ? "guard"
            : animationFor(f, this.clock, this.clock - this.poseSince[i]);
        const characterId = state.characters[i];

        // The last knockout finishes animating even after MatchSession stops stepping.
        const age =
          f.hp === 0
            ? this.clock - this.poseSince[i]
            : state.combat.elapsedTicks - this.sequenceSince[i];
        const preview =
          state.screen === "menu" ||
          state.screen === "select" ||
          (state.combat.phase !== "fight" && f.hp > 0);
        const frame = !visualCharacter(characterId).sequenced
          ? key
          : preview
            ? "guard-1"
            : sequenceFrame(
                f,
                f.attack?.kind === "grab"
                  ? fighters.find(
                      (other) =>
                        other.grabbedBy === i ||
                        other.throwFlight?.attackId === f.attack?.id,
                    )
                  : undefined,
                age,
              );
        const art = this.art.get(characterId)!.get(frame)!;
        const isPreview = state.screen === "menu" || state.screen === "select";
        const unit = isPreview ? 2 : presentation.unit;
        const groundY = isPreview ? 612 : presentation.groundY;
        const scale =
          (isPreview ? 420 : presentation.fighterHeight) / art.referenceHeight;
        let x = f.x * unit + (isPreview ? 0 : presentation.offsetX);
        const airborneOffset =
          f.hp === 0
            ? Math.max(
                0,
                f.y * unit -
                  0.6 *
                    presentation.scale *
                    (this.clock - this.poseSince[i]) ** 2,
              )
            : f.y * unit;
        const y = groundY - airborneOffset;
        if (key === "fall") {
          const offsets = [
            (art.bounds.left - art.anchorX) * scale * f.facing,
            (art.bounds.right - art.anchorX) * scale * f.facing,
          ];
          x = Phaser.Math.Clamp(
            x,
            12 - Math.min(...offsets),
            1268 - Math.max(...offsets),
          );
        }
        const image = this.sprites[i];
        image
          .setTexture(characterId + "-pose-" + frame)
          .setOrigin(art.anchorX / art.width, art.footY / art.height)
          .setScale(scale * f.facing, scale)
          .setPosition(Math.round(x), Math.round(y));
        this.shadows[i]
          .setPosition(x, groundY + 2)
          .setScale(
            (isPreview ? 1 : presentation.scale) * Math.max(0.5, 1 - f.y / 250),
          );
        this.rings[i]
          .setPosition(x, groundY + 2)
          .setFillStyle(
            (previewScreen ? i : state.combat.teams[i]) === 0
              ? 0x55deff
              : 0xff60d5,
            0.2,
          )
          .setScale(isPreview ? 1 : presentation.scale);
        this.markers[i]
          .setPosition(x, groundY + 25)
          .setColor(
            (previewScreen ? i : state.combat.teams[i]) === 0
              ? "#78edff"
              : "#ff85e1",
          );
        const show = state.screen !== "menu" || i === 1;
        [image, this.shadows[i], this.rings[i], this.markers[i]].forEach((o) =>
          o.setVisible(show),
        );
        this.game.canvas.dataset[`p${i + 1}Stance`] = f.stance;
        this.game.canvas.dataset[`p${i + 1}HitStun`] = String(f.hitStun);
        this.game.canvas.dataset[`p${i + 1}AttackPhase`] =
          attackPhase(f) ?? "none";
        this.game.canvas.dataset[`p${i + 1}GuardStun`] = String(f.guardStun);
        this.game.canvas.dataset[`p${i + 1}Y`] = String(f.y);
        this.game.canvas.dataset[`p${i + 1}Animation`] = key;
        this.game.canvas.dataset[`p${i + 1}Frame`] = frame;
        this.game.canvas.dataset[`p${i + 1}Character`] = characterId;
        this.game.canvas.dataset[`p${i + 1}X`] = String(Math.round(x));
        this.game.canvas.dataset[`p${i + 1}RenderedHeight`] = (
          art.referenceHeight *
          Math.abs(image.scaleY) *
          this.cameras.main.zoom
        ).toFixed(3);
        this.game.canvas.dataset[`p${i + 1}Technique`] =
          f.attack?.move.technique ?? (f.escapeFrames ? "escape" : "none");
        if (show && state.combat.phase === "fight" && state.screen === "fight")
          drawTechnique(
            this.energy[i],
            f,
            x / presentation.scale,
            y / presentation.scale,
            groundY / presentation.scale,
            frame,
          );
      });
    }
  };
}
