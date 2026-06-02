import * as util from "./util.js";
const CurveTypes = {
  LINEAR: 0,
  LINEAR_NONUNIFORM: 1,
};
const OffsetsType = {
  FLOAT32: 0,
  UINT16: 1,
};
const OFFX = 0;
const OFFY = 1;
const OFFTOT = 2;
const NX = 0;
const NY = 1;
const NT = 2;
const NTOT = 3;
const fieldLens = {
  [CurveTypes.LINEAR]: OFFTOT,
  [CurveTypes.LINEAR_NONUNIFORM]: NTOT,
};
const VERSION = 0.003;
const eval_rets = new util.cachering(() => [0, 0], 64);

class BinaryEncoder extends Array<number> {
  buffer: ArrayBuffer;
  u8view: Uint8Array;
  u16view: Uint16Array;
  i32view: Int32Array;
  f32view: Float32Array;
  f64view: Float64Array;

  constructor() {
    super();

    this.buffer = new ArrayBuffer(8);

    this.u8view = new Uint8Array(this.buffer);
    this.u16view = new Uint16Array(this.buffer);
    this.i32view = new Int32Array(this.buffer);
    this.f32view = new Float32Array(this.buffer);
    this.f64view = new Float64Array(this.buffer);
  }

  int32(f: number): this {
    this.i32view[0] = f;

    for (let i = 0; i < 4; i++) {
      this.push(this.u8view[i]);
    }

    return this;
  }

  uint16(f: number): this {
    this.u16view[0] = f;

    for (let i = 0; i < 2; i++) {
      this.push(this.u8view[i]);
    }

    return this;
  }

  byte(f: number): void {
    this.push(f);
  }

  float32(f: number): this {
    this.f32view[0] = f;

    for (let i = 0; i < 4; i++) {
      this.push(this.u8view[i]);
    }

    return this;
  }

  float64(f: number): this {
    this.f64view[0] = f;

    for (let i = 0; i < 8; i++) {
      this.push(this.u8view[i]);
    }

    return this;
  }

  toString(): string {
    let buf = "";

    for (let i = 0; i < this.length; i++) {
      buf += String.fromCharCode(this[i]);
    }

    return btoa(buf);
  }
}

class BinaryDecoder {
  view: DataView;
  i: number;
  endian: boolean;
  version: number;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.i = 0;
    this.endian = true; //assum little endian for now
  }

  int32(): number {
    this.i += 4;
    return this.view.getInt32(this.i - 4, this.endian);
  }

  uint16(): number {
    this.i += 2;
    return this.view.getUint16(this.i - 2, this.endian);
  }

  byte(): number {
    this.i += 1;
    return this.view.getInt8(this.i - 1);
  }

  float32(): number {
    this.i += 4;
    return this.view.getFloat32(this.i - 4, this.endian);
  }

  float64(): number {
    this.i += 8;
    return this.view.getFloat64(this.i - 8, this.endian);
  }
}

const MaskPoint = class MaskPoint {
  startx: number;
  starty: number;
  id: number;
  gen: number;
  r: number;
  curvetype: number;
  offsets: number[];
  fieldlen: number;
  min: number;
  max: number;

  constructor(
    startx?: number,
    starty?: number,
    id?: number,
    gen?: number,
    r?: number,
    curvetype?: number
  ) {
    // Fields are populated either here or later by loadJSON(); the `!` keeps the
    // legacy "undefined until set" runtime behavior while satisfying the types.
    this.startx = startx!;
    this.starty = starty!;
    this.id = id!;
    this.gen = gen!;
    this.r = r!;

    this.curvetype = curvetype === undefined ? CurveTypes.LINEAR : curvetype;
    this.offsets = [];
    this.fieldlen = fieldLens[this.curvetype];
  }

  fromBinary(decoder: BinaryDecoder): this {
    if (decoder.version >= 0.003) {
      this.startx = decoder.float32();
      this.starty = decoder.float32();
    }

    this.curvetype = decoder.int32();
    this.id = decoder.int32();
    this.gen = decoder.float64();
    this.r = decoder.float64();

    this.fieldlen = fieldLens[this.curvetype];

    this.decode16(decoder);

    /*
      let len = decoder.int32();
      decoder.int32(); //drop padding bytes
      
      this.offsets.length = 0;
            
      for (let i=0; i<len; i++) {
        this.offsets.push(decoder.float32());
      }
      //*/

    if (decoder.version < 0.003) {
      this.startx = this.starty = 0.0;
      const ftot = this.fieldlen;
      const totpoint = this.offsets.length / ftot;

      for (let i = 0; i < this.offsets.length; i += ftot) {
        (this.startx += this.offsets[i]), (this.starty += this.offsets[i + 1]);
      }

      if (totpoint > 0) {
        this.startx /= totpoint;
        this.starty /= totpoint;
      }
    }

    return this;
  }

  encode16(encoder: BinaryEncoder): this {
    let min = 1e17;
    let max = -1e17;
    for (let i = 0; i < this.offsets.length; i++) {
      min = Math.min(min, this.offsets[i]);
      max = Math.max(max, this.offsets[i]);
    }

    this.min = min;
    this.max = max;

    encoder.int32(this.offsets.length);
    encoder.int32(OffsetsType.UINT16);

    encoder.float32(min);
    encoder.float32(max);

    for (let i = 0; i < this.offsets.length; i++) {
      let f = this.offsets[i];

      f = (f - min) / (max - min);
      f = ~~(f * 65535);

      encoder.uint16(f);
    }

    return this;
  }

  encode32(encoder: BinaryEncoder): void {
    encoder.int32(this.offsets.length);
    encoder.int32(OffsetsType.FLOAT32);

    for (const f of this.offsets) {
      encoder.float32(f);
    }
  }

  decode16(decoder: BinaryDecoder) {
    const len = decoder.int32();
    const datatype = decoder.int32();

    //legacy float32 data
    if (datatype == OffsetsType.FLOAT32) {
      this.offsets.length = 0;
      for (let i = 0; i < len; i++) {
        this.offsets.push(decoder.float32());
      }

      return;
    }

    const min = (this.min = decoder.float32());
    const max = (this.max = decoder.float32());

    this.offsets.length = 0;

    for (let i = 0; i < len; i++) {
      let f = decoder.uint16() / 65535;

      f = f * (max - min) + min;

      this.offsets.push(f);
    }

    return this;
  }

  toBinary(encoder: BinaryEncoder): void {
    encoder.float32(this.startx);
    encoder.float32(this.starty);

    encoder.int32(this.curvetype); //maintain 8-byte alignment for floats
    encoder.int32(this.id);

    encoder.float64(this.gen);
    encoder.float64(this.r);

    this.encode16(encoder);
    /*
      encoder.int32(this.offsets.length);
      encoder.int32(0); //padding
      
      for (let f of this.offsets) {
        encoder.float32(f);
      }
      //*/
  }

  toJSON() {
    return {
      startx: this.startx,
      starty: this.starty,
      curvetype: this.curvetype,
      id: this.id,
      gen: this.gen,
      r: this.r,
      offsets: this.offsets,
    };
  }

  loadJSON(obj: Record<string, unknown>): this {
    for (const k in obj) {
      (this as Record<string, unknown>)[k] = obj[k];
    }

    this.fieldlen = fieldLens[this.curvetype];

    return this;
  }

  compress(): void {
    const offs = this.offsets;
    const offs2 = [];
    const fieldlen = this.fieldlen;

    //do simple downsample for uniform linear
    if (this.curvetype == CurveTypes.LINEAR) {
      for (let j = 0; j < fieldlen; j++) {
        offs2.push(offs[j]);
      }

      for (let i = fieldlen; i < offs.length - fieldlen; i += fieldlen * 2) {
        for (let j = 0; j < fieldlen; j++) {
          offs2.push(offs[i + j] * 0.5 + offs[i + fieldlen + j] * 0.5);
        }
      }

      for (let j = 0; j < fieldlen; j++) {
        offs2.push(offs[offs.length - fieldlen + j]);
      }

      this.offsets = offs2;
    }

    //collapse points for nonuniform linear
    if (this.curvetype != CurveTypes.LINEAR_NONUNIFORM) {
      return;
    }

    //*
    for (let j = 0; j < fieldlen; j++) {
      offs2.push(offs[j]);
    }

    for (let i = fieldlen; i < offs.length - fieldlen; i += fieldlen) {
      const ax = offs2[offs2.length - fieldlen];
      const ay = offs2[offs2.length - fieldlen + 1];
      const bx = offs[i];
      const by = offs[i + 1];
      const cx = offs[i + fieldlen];
      const cy = offs[i + fieldlen + 1];

      //let t1 = offs2[offs2.length-fieldlen+NT];
      //let t2 = offs[i+NT];
      //let t3 = offs[i+fieldlen+NT];
      //t2 = t3 != t1 ? (t2 - t1) / (t3 - t1) : 0.5;

      let dx1 = cx - ax;
      let dy1 = cy - ay;
      const dx2 = bx - ax;
      const dy2 = by - ay;

      let d1 = dx1 * dx1 + dy1 * dy1;
      const d2 = dx2 * dx2 + dy2 * dy2;

      if (d1 > 0.000001) {
        d1 = Math.sqrt(d1);
        dx1 /= d1;
        dy1 /= d1;
      }

      if (d2 > 0.000001) {
        //d2 = Math.sqrt(d2);
        //dx2 /= d2;
        //dy2 /= d2;
      }

      const err = Math.abs(dx1 * dy2 - dy1 * dx2);

      if (err < 0.00005 && d1 > 0.001) {
        continue;
      }

      for (let j = 0; j < fieldlen; j++) {
        offs2.push(offs[i + j]);
      }
    }

    for (let j = 0; j < fieldlen; j++) {
      offs2.push(offs[offs.length - fieldlen + j]);
    }

    this.offsets = offs2;
    //*/
  }

  evaluate(t: number): number[] {
    switch (this.curvetype) {
      case CurveTypes.LINEAR:
        return this.evaluate_linear_uniform(t);
      case CurveTypes.LINEAR_NONUNIFORM:
        return this.evaluate_linear_nonuniform(t);
      default:
        console.log(this);
        throw new Error("Bad curvetype " + this.curvetype);
    }
  }

  linear_nonuniform_search(t: number): number {
    const offs = this.offsets;

    let start = 0;
    let end = 0.9999999;
    let mid = 0;

    for (let i = 0; i < 16; i++) {
      mid = (start + end) * 0.5;

      const a = ~~((start * offs.length) / PTOT) * PTOT;
      const b = ~~((mid * offs.length) / PTOT) * PTOT;
      const c = ~~((end * offs.length) / PTOT) * PTOT;

      if (offs[b + NT] > t) {
        end = mid;
      } else {
        start = mid;
      }
    }

    const ni = ~~((mid * offs.length) / PTOT) * PTOT;
    return ni;
  }

  evaluate_linear_nonuniform(t: number): number[] {
    const offs = this.offsets;
    const ret = eval_rets.next();

    if (offs.length == 0) {
      ret[0] = ret[1] = 0.0;
      return ret;
    }

    let a = this.linear_nonuniform_search(t);

    if (a > 0 && offs[a + NT] > t) {
      //paranoia check for off-by-one errors
      a -= NTOT;
    }

    if (a == offs.length - NTOT || offs.length == NTOT) {
      ret[0] = offs[a];
      ret[1] = offs[a + 1];

      return ret;
    }

    const b = a + NTOT;
    const s = (t - offs[a + NT]) / (offs[b + NT] - offs[a + NT]);

    ret[0] = offs[a] + (offs[b] - offs[a]) * s;
    ret[1] = offs[a + 1] + (offs[b + 1] - offs[a + 1]) * s;

    return ret;
  }

  evaluate_linear_uniform(t: number): number[] {
    t = Math.min(Math.max(t, 0.0), 0.999999999);
    const totpoint = this.offsets.length / OFFTOT;
    const a = ~~(t * totpoint) * OFFTOT;
    const ret = eval_rets.next();

    if (a == 0 || a == this.offsets.length - OFFTOT) {
      ret[0] = this.offsets[a];
      ret[1] = this.offsets[a + 1];

      return ret;
    }

    const b = a + OFFTOT;
    const ta = a / this.offsets.length;
    const s = (t - ta) * totpoint;

    ret[0] = this.offsets[a] + (this.offsets[b] - this.offsets[a]) * s;
    ret[1] = this.offsets[a + 1] + (this.offsets[b + 1] - this.offsets[a + 1]) * s;

    return ret;
  }
};
const PointSet = class PointSet {
  blocksize: number;
  points: InstanceType<typeof MaskPoint>[];
  inverse_tone_curve: number[];

  constructor(blocksize?: number) {
    this.blocksize = blocksize!;
    this.points = [];

    //evenly spaced piecewise-linear curve to get linear toning
    this.inverse_tone_curve = [0.0, 1.0];
  }

  setInverseToneCurve(curve: number[]): void {
    this.inverse_tone_curve = curve.slice(0, curve.length);
  }

  evalInverseTone(s: number): number {
    s = Math.min(Math.max(s, 0.0), 0.9999999);
    const si = Math.floor(s * this.inverse_tone_curve.length);
    const curve = this.inverse_tone_curve;
    if (si < curve.length - 1) {
      let t = si / this.inverse_tone_curve.length;

      t = (s - t) * this.inverse_tone_curve.length;

      return curve[si] + (curve[si + 1] - curve[si]) * t;
    } else {
      return curve[si];
    }
  }

  fromBinary(buf: string): this {
    buf = atob(buf);
    const bytes = new Uint8Array(buf.length);

    for (let i = 0; i < buf.length; i++) {
      bytes[i] = buf.charCodeAt(i);
    }

    const decoder = new BinaryDecoder(bytes.buffer);
    const version = (decoder.version = decoder.float64());
    const len = decoder.int32();
    this.blocksize = decoder.int32();

    this.points.length = 0;
    for (let i = 0; i < len; i++) {
      const p = new MaskPoint();

      p.fromBinary(decoder);
      this.points.push(p);
    }

    if (version > 0.001) {
      const totcurve = decoder.int32();
      decoder.int32(); //drop padding bytes

      if (totcurve <= 0) {
        console.warn("Warning: corrupted inverse toning curve data");
        return this;
      }

      const curve: number[] = [];
      this.inverse_tone_curve = curve;

      for (let i = 0; i < totcurve; i++) {
        const f = decoder.uint16() / 65535;

        curve.push(f);
      }
    }

    return this;
  }

  toBinary(): BinaryEncoder {
    const encoder = new BinaryEncoder();

    encoder.float64(VERSION);

    encoder.int32(this.points.length);
    encoder.int32(this.blocksize);

    for (const p of this.points) {
      p.toBinary(encoder);
    }

    const curve = this.inverse_tone_curve;

    encoder.int32(curve.length);
    encoder.int32(0.0); //padding

    for (let i = 0; i < curve.length; i++) {
      const f = ~~(Math.min(Math.max(curve[i], 0.0), 1.0) * 65535);

      encoder.uint16(f);
    }

    return encoder;
  }

  loadJSON(obj: any): void {
    this.points = obj.points;
    this.blocksize = obj.blocksize;

    // NOTE: legacy bug preserved — `this.points` is an array here, so this `<`
    // is NaN and the loop never runs. Kept verbatim to avoid behavior changes.
    for (let i = 0; i < (this.points as unknown as number); i++) {
      const p = new MaskPoint();
      p.loadJSON(obj);

      this.points[i] = p;
    }
  }

  toJSON() {
    return {
      version: VERSION,
      points: this.points,
      blocksize: this.blocksize,
      offsets_fields: {
        LINEAR: {
          OFFX: OFFX,
          OFFY: OFFY,
        },

        LINEAR_NONUNIFORM: {
          NX: NX,
          NY: NY,
          NT: NT,
        },
      },
    };
  }
};

export { CurveTypes, OffsetsType, fieldLens, MaskPoint, PointSet };
