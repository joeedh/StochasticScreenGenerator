// Headless DOM/global stubs for the CLI. This module MUST be imported before any
// scripts/* module, because ESM hoists imports and the shared code reads
// window/document/HEADLESS_APP at module-evaluation time (e.g. const.js writes
// config values onto window, app.js branches on window.HEADLESS_APP).
//
// The stubs intentionally do not satisfy the real DOM lib types, so we install
// them through a single loosely-typed view of the global object.
const g = globalThis as unknown as Record<string, any>;

g.redraw_all = () => {};

g.window = globalThis;
g.self = globalThis;

g.ImageData = class ImageData {
  data: Uint8Array;
  width: number;
  height: number;

  constructor(width: number, height: number) {
    this.data = new Uint8Array(width * height * 4);
    this.width = width;
    this.height = height;
  }
};

// minimal document stub for the dat.gui / curve code that loads at import time
g.document = {
  _makeNullDOMNode: () => {
    return {
      appendChild: () => {},
      childNodes: [],
      style: {},
      getAttribute: () => null,
    };
  },
  createElement: () => {
    return {};
  },
  getElementsByTagName: (tag: string) => {
    if (tag === "script") return [];
    return [g.document._makeNullDOMNode()];
  },
};

// an appstate stub (report() logging)
g._appstate = {
  _no_reports: false,
  report(...args: unknown[]) {
    if (this._no_reports) return;
    let s = "";
    for (let i = 0; i < args.length; i++) s += args[i] + " ";
    console.log(s);
  },
};

g.HEADLESS_APP = true;

export {};
