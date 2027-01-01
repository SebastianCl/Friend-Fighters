import { idle, type Action, type InputFrame } from "./combat";

const directions: readonly [string, string, ...Action[]][] = [
  ["↖", "Saltar a la izquierda", "up", "left"],
  ["↑", "Saltar", "up"],
  ["↗", "Saltar a la derecha", "up", "right"],
  ["←", "Izquierda", "left"],
  ["→", "Derecha", "right"],
  ["↙", "Agacharse hacia la izquierda", "down", "left"],
  ["↓", "Agacharse", "down"],
  ["↘", "Agacharse hacia la derecha", "down", "right"],
];
const attacks: readonly [string, Action][] = [
  ["Bloqueo", "block"],
  ["Agarre", "grab"],
  ["Especial", "special"],
  ["Puño", "punch"],
  ["Patada", "kick"],
];

function button(label: string, name: string, ...actions: Action[]) {
  return `<button type="button" tabindex="-1" aria-label="${name}" data-touch-action="${actions.join(" ")}">${label}</button>`;
}

export class TouchControls {
  readonly element = document.createElement("div");
  private readonly held = new Map<number, HTMLButtonElement | null>();
  private readonly pressed = new Map<number, Set<Action>>();
  private readonly buttons: Map<HTMLButtonElement, Action[]>;
  private readonly directions: HTMLElement;

  constructor(onPause: () => void) {
    this.element.className = "touch-controls";
    this.element.hidden = true;
    this.element.innerHTML = `
      <button type="button" class="touch-pause" aria-label="Pausar combate">Ⅱ</button>
      <div class="touch-directions" role="group" aria-label="Cruceta">${directions.map((entry) => button(...entry)).join("")}</div>
      <div class="touch-attacks" role="group" aria-label="Acciones">${attacks.map(([label, action]) => button(label, label, action)).join("")}</div>`;
    this.directions = this.element.querySelector(".touch-directions")!;
    this.buttons = new Map(
      Array.from(
        this.element.querySelectorAll<HTMLButtonElement>("[data-touch-action]"),
        (control) => [
          control,
          control.dataset.touchAction!.split(" ") as Action[],
        ],
      ),
    );
    this.element
      .querySelector(".touch-pause")!
      .addEventListener("click", onPause);
    this.element.addEventListener("contextmenu", (event) =>
      event.preventDefault(),
    );
    for (const group of this.element.querySelectorAll<HTMLElement>(
      "[role=group]",
    )) {
      group.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const control = this.buttonAt(event);
        this.update(event.pointerId, control);
        group.setPointerCapture(event.pointerId);
      });
      group.addEventListener("pointerup", (event) =>
        this.release(event.pointerId),
      );
      for (const type of ["pointercancel", "lostpointercapture"]) {
        group.addEventListener(type, (event) => {
          const { pointerId } = event as PointerEvent;
          if (this.held.has(pointerId)) {
            this.pressed.delete(pointerId);
            this.release(pointerId);
          }
        });
      }
    }
    this.directions.addEventListener("pointermove", (event) => {
      if (!this.held.has(event.pointerId)) return;
      const control = this.buttonAt(event);
      this.update(
        event.pointerId,
        this.directions.contains(control) ? control : null,
      );
    });
  }

  setVisible(visible: boolean) {
    if (!visible) this.clear();
    this.element.hidden = !visible;
  }

  clear() {
    this.held.clear();
    this.pressed.clear();
    this.render();
  }

  frame(): InputFrame {
    const frame = idle();
    for (const control of this.held.values()) {
      if (control)
        for (const action of this.buttons.get(control)!) frame[action] = true;
    }
    for (const actions of this.pressed.values()) {
      for (const action of actions) frame[action] = true;
    }
    this.pressed.clear();
    return frame;
  }

  private buttonAt(event: PointerEvent) {
    const control = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLButtonElement>("[data-touch-action]");
    return control && this.buttons.has(control) ? control : null;
  }

  private update(pointer: number, control: HTMLButtonElement | null) {
    const previous = this.held.get(pointer);
    if (previous === control) return;
    this.held.set(pointer, control);
    if (control) {
      const pressed = this.pressed.get(pointer) ?? new Set<Action>();
      const priorActions = previous ? this.buttons.get(previous)! : [];
      for (const action of this.buttons.get(control)!) {
        if (action !== "block" && !priorActions.includes(action))
          pressed.add(action);
      }
      this.pressed.set(pointer, pressed);
    }
    this.render();
  }

  private release(pointer: number) {
    this.held.delete(pointer);
    this.render();
  }

  private render() {
    const heldButtons = new Set(this.held.values());
    for (const control of this.buttons.keys()) {
      control.toggleAttribute("data-held", heldButtons.has(control));
    }
  }
}
