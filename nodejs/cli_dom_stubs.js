// Headless DOM/global stubs for the CLI. This module MUST be imported before any
// scripts/* module, because ESM hoists imports and the shared code reads
// window/document/HEADLESS_APP at module-evaluation time (e.g. const.js writes
// config values onto window, app.js branches on window.HEADLESS_APP).

global.redraw_all = () => {};

global.window = global;
global.self = global;

global.ImageData = class ImageData {
  constructor(width, height) {
    this.data = new Uint8Array(width * height * 4);
    this.width = width;
    this.height = height;
  }
};

// minimal document stub for the dat.gui / curve code that loads at import time
global.document = {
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
  getElementsByTagName: (tag) => {
    if (tag === "script") return [];
    return [document._makeNullDOMNode()];
  },
};

// an appstate stub (report() logging)
global._appstate = {
  _no_reports: false,
  report() {
    if (this._no_reports) return;
    let s = "";
    for (let i = 0; i < arguments.length; i++) s += arguments[i] + " ";
    console.log(s);
  },
};

window.HEADLESS_APP = true;
