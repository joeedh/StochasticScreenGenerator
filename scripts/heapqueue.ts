interface HeapQueue {
  cmp: (a: number, b: number) => number;
  length: number;
  data: number[];
  peek(): number;
  push(value: number): number;
  pop(): number;
}

var HeapQueue = function HeapQueue(this: HeapQueue, cmp?: (a: number, b: number) => number) {
  this.cmp =
    cmp ||
    function (a: number, b: number) {
      return a - b;
    };
  this.length = 0;
  this.data = [];
};
HeapQueue.prototype.peek = function (this: HeapQueue): number {
  return this.data[0];
};
HeapQueue.prototype.push = function (this: HeapQueue, value: number): number {
  this.data.push(value);

  let pos = this.data.length - 1;
  let parent;
  let x;

  while (pos > 0) {
    parent = (pos - 1) >>> 1;
    if (this.cmp(this.data[pos], this.data[parent]) < 0) {
      x = this.data[parent];
      this.data[parent] = this.data[pos];
      this.data[pos] = x;
      pos = parent;
    } else break;
  }
  return this.length++;
};
HeapQueue.prototype.pop = function (this: HeapQueue): number {
  const last_val = this.data.pop() as number;
  let ret = this.data[0];
  if (this.data.length > 0) {
    this.data[0] = last_val;
    let pos = 0;
    const last = this.data.length - 1;
    let left;
    let right;
    let minIndex;
    let x;
    while (1) {
      left = (pos << 1) + 1;
      right = left + 1;
      minIndex = pos;
      if (left <= last && this.cmp(this.data[left], this.data[minIndex]) < 0) minIndex = left;
      if (right <= last && this.cmp(this.data[right], this.data[minIndex]) < 0) minIndex = right;
      if (minIndex !== pos) {
        x = this.data[minIndex];
        this.data[minIndex] = this.data[pos];
        this.data[pos] = x;
        pos = minIndex;
      } else break;
    }
  } else {
    ret = last_val;
  }
  this.length--;
  return ret;
};

export { HeapQueue };
