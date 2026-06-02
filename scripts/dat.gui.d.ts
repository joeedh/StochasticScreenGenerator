// Minimal ambient declaration for the bundled (untyped) dat.gui.js library.
// Only the surface actually consumed by ui.ts is declared. dat.gui.js itself is
// excluded from the TS program (see tsconfig "exclude"); this sibling .d.ts gives
// `import * as dat from "./dat.gui.js"` a concrete type instead of implicit any.

/** A single dat.gui controller row (returned by GUI.add / addFolder etc). */
export interface DatController {
  domElement: HTMLElement;
  name(name: string): DatController;
  min(v: number): DatController;
  max(v: number): DatController;
  step(v: number): DatController;
  listen(): DatController;
  onChange(cb: (value: unknown) => void): DatController;
  updateDisplay(): void;
  remove(): void;
}

export interface GUIInstance {
  domElement: HTMLElement;
  closed: boolean;
  add(target: object, prop: string, list?: object): DatController;
  addFolder(name: string): GUIInstance;
  open(): void;
  close(): void;
  destroy(): void;
  remove(controller: DatController): void;
}

export const GUI: {
  new (): GUIInstance;
};
