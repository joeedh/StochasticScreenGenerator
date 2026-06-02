if (Array.prototype.fill == undefined) {
  Array.prototype.fill = function <T>(this: T[], val: T, a = 0, b = this.length): T[] {
    for (let i = a; i < b; i++) {
      this[i] = val;
    }
    return this;
  };
}

const five_to_eight = function five_to_eight(fives: number[]): number[] {
  const ret = [];
  const last = fives[0];
  const sum = 0;
  const rem = undefined;
  const _i = 0;
  const i = 0;
  const bits = fives.length * 5;
  const bytes = Math.ceil(bits / 8);

  for (let i = 0; i < bytes; i++) {
    let sum = 0;

    for (let j = 0; j < 8; j++) {
      let bit = i * 8 + j;
      const five = ~~(bit / 5);
      const subbit = bit % 5;

      if (five >= fives.length) {
        break;
      }

      bit = !!(fives[five] & (1 << subbit)) ? 1 : 0;
      sum = sum | (bit << j);
    }

    ret.push(sum);
  }

  return ret;
};
const eight_to_five = function eight_to_five(chars: number[]): number[] {
  const ret = [];
  const last = chars[0];
  const sum = 0;
  const rem = undefined;
  const _i = 0;
  const i = 0;
  const bits = chars.length * 8;
  const bytes = Math.floor(bits / 5);

  for (let i = 0; i < bytes; i++) {
    let sum = 0;

    for (let j = 0; j < 5; j++) {
      let bit = i * 5 + j;
      const eight = ~~(bit / 8);
      const subbit = bit % 8;

      if (eight >= chars.length) {
        break;
      }

      bit = !!(chars[eight] & (1 << subbit)) ? 1 : 0;
      sum = sum | (bit << j);
    }

    ret.push(sum);
  }

  return ret;
};
const compress = function compress(chars: string | number[]): number[] {
  if (typeof chars == "string") {
    const c2 = [];

    //encode into utf-8, if necassary
    for (let i = 0; i < chars.length; i++) {
      const c = chars.charCodeAt(i); //IIRC, js strings are 16-bit unicode, but without continuation bits
      //but, for now just ignore

      c2.push(c);
    }
    chars = c2;
  }

  const d = new Array(255);
  d.fill(0, 0, d.length);

  for (let i = 0; i < chars.length; i++) {
    d[chars[i]]++;
  }

  const d2 = new Array(255);
  for (let i = 0; i < 255; i++) {
    d2[i] = i;
  }
  d2.sort(function (a, b) {
    return d[b] - d[a];
  });

  const dictsize = 15;
  const dict = new Array(255);
  dict.fill(-1, 0, dict.length);

  for (let i = 0; i < dictsize; i++) {
    dict[d2[i]] = i + 1;
  }

  const chars2 = [dictsize];
  for (let i = 0; i < dictsize; i++) {
    chars2.push(d2[i]);
  }

  const fives = [];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const key = dict[c];

    if (key > 0) {
      fives.push(key);
      //console.log("KEY", key);
    } else {
      fives.push(0);
      fives.push(c & 31);
      fives.push((c >> 5) & 31);
    }
  }

  const ret = five_to_eight(fives);
  for (let i = 0; i < ret.length; i++) {
    chars2.push(ret[i]);
  }

  return chars2;
};
const decompress = function decompress(chars: number[]): number[] {
  const dictsize = chars[0];
  const dict = chars.slice(1, dictsize + 1);
  const fives = eight_to_five(chars.slice(dictsize + 1, chars.length));
  const ret = [];
  let i = 0;
  while (i < fives.length) {
    if (fives[i] == 0) {
      i++;

      const c = fives[i++] | ((fives[i++] << 5) & 7);
      //console.log("B", c);

      ret.push(c);
    } else {
      const c = fives[i];
      //console.log("C", c);
      ret.push(dict[c - 1]);

      i++;
    }
  }

  return ret;
};
const test = function () {
  //var test = [31, 30, 31, 30, 29, 0, 31, 18, 7];
  const testList = [30, 24, 22, 8, 7, 5, 16, 15, 7, 9, 27, 30];
  const r = five_to_eight(testList);
  console.log(testList);
  console.log(r);
  //console.log(test.length, r.length);
  console.log(eight_to_five(r));

  decompress(compress(testList));

  const u = new Int32Array(2048 * 4);

  for (let i = 0; i < u.length / 9; i++) {
    const ri = ~~(Math.random() * u.length * 0.99999);
    u[i] = ~~(Math.random() * ((1 << 8) - 1));
  }

  const test2 = compress(compress(testList));

  console.log(testList.length, test2.length);
};

export { five_to_eight, eight_to_five, compress, decompress, test };
