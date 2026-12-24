import { describe, expect, it, vi } from "vitest";
import { VisualEffectsManager } from "../src/effects/visual-effects-manager";

describe("VisualEffectsManager", () => {
  it("coloca el efecto y ejecuta su actualización antes de destruirlo", () => {
    const manager = new VisualEffectsManager();
    manager.init({} as Phaser.Scene);

    const graphics = {
      setPosition: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
      destroy: vi.fn(),
    } as unknown as Phaser.GameObjects.Graphics;
    const update = vi.fn();
    manager.registerType("test", {
      ttl: 40,
      create: (effect) => {
        effect.graphics = graphics;
      },
      update,
    });

    const effect = manager.spawn("test", { x: 240, y: 315 });
    expect(effect).not.toBeNull();
    expect(graphics.setPosition).toHaveBeenCalledWith(240, 315);
    expect(graphics.setDepth).toHaveBeenCalledWith(7);

    manager.update(20);
    expect(effect?.elapsed).toBe(20);
    expect(update).toHaveBeenCalledWith(effect, 20);
    expect(graphics.destroy).not.toHaveBeenCalled();

    manager.update(20);
    expect(graphics.destroy).toHaveBeenCalledOnce();
  });

  it("descarta los efectos de la pelea anterior antes de reutilizar el grupo", () => {
    const manager = new VisualEffectsManager();
    manager.init({} as Phaser.Scene);
    const graphic = {
      setPosition: vi.fn().mockReturnThis(),
      setDepth: vi.fn().mockReturnThis(),
      destroy: vi.fn(),
    };
    const update = vi.fn();
    manager.registerType("spark", {
      create: (effect) => {
        effect.graphics = graphic as unknown as Phaser.GameObjects.Graphics;
      },
      update,
    });
    manager.spawn("spark", { x: 10, y: 15 });
    manager.clear();
    manager.update(40);
    expect(graphic.destroy).toHaveBeenCalledOnce();
    expect(update).not.toHaveBeenCalled();
  });

  it("reinicia Screen Flash con la intensidad más reciente y omite bloqueos", () => {
    const manager = new VisualEffectsManager();
    const flash = vi.fn();
    const flashEffect = { alpha: 1 };
    manager.init({
      cameras: { main: { flash, flashEffect } },
    } as unknown as Phaser.Scene);

    manager.flashForHit({ attackKind: "punch", blocked: false });
    expect(flashEffect.alpha).toBe(0.035);
    expect(flash).toHaveBeenLastCalledWith(45, 255, 255, 255, true);

    manager.flashForHit({ attackKind: "special", blocked: false });
    expect(flashEffect.alpha).toBe(0.12);
    expect(flash).toHaveBeenLastCalledWith(80, 255, 255, 255, true);

    manager.flashForHit({ attackKind: "kick", blocked: true });
    expect(flash).toHaveBeenCalledTimes(2);
  });
});
