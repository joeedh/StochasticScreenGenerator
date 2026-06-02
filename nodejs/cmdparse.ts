// Tiny command-line / config parser for the CLI. Converted from the original
// CommonJS `exports.X = class` form to ES modules.

type ArgType = "STRING" | "PATH" | "BOOL" | "INT" | "FLOAT" | "ENUM" | "CMD";

const CommandTypes = new Set<ArgType>(["STRING", "PATH", "BOOL", "INT", "FLOAT", "ENUM", "CMD"]);

// Config values are intentionally dynamic (CLI flags + loaded JSON), so the bag
// is keyed loosely.
type ConfigBag = Record<string, any>;
type ArgCallback = (val: any) => void;

function isNumber(s: unknown): boolean {
  if (typeof s == "number" || typeof s == "boolean") return true;

  s = (s as string).toLowerCase();
  if ((s as string).startsWith("0x") || (s as string).startsWith("-0x")) {
    return true;
  }

  return !isNaN(parseFloat(s as string));
}

class CommandArg {
  help: string;
  key: string;
  type: ArgType;
  cb: ArgCallback | undefined;
  user_set: boolean;
  defaultval: any;
  _trigger: number | boolean;
  not_in_json: boolean;
  not_in_config_list: boolean;
  short: string | undefined;

  constructor(
    key: string,
    type: ArgType,
    help: string,
    defaultval?: any,
    cb?: ArgCallback,
    short?: string
  ) {
    this.help = help;
    this.key = key;
    this.type = type;
    this.cb = cb;
    this.user_set = false;
    this.defaultval = defaultval;
    this._trigger = false; //used by parse function to defer firing events
    this.not_in_json = false;
    this.not_in_config_list = false;
    this.short = short;
  }

  callback(cb: ArgCallback): this {
    this.cb = cb;
    return this;
  }

  process(val: any, parser: CommandParse): any {
    if (this.type == "STRING" || this.type == "PATH") {
      val = parser.templateReplace(val);
    }

    return val;
  }

  shortkey(key: string): this {
    this.short = key;
    return this;
  }

  notInJSON(): this {
    this.not_in_json = true;
    return this;
  }

  notInCfgList(): this {
    this.not_in_config_list = true;
    return this;
  }
}

class CommandEnum extends CommandArg {
  enumdef: Record<string, number>;

  constructor(
    enumdef: Record<string, number>,
    key: string,
    help: string,
    defaultval?: any,
    cb?: ArgCallback,
    short?: string
  ) {
    super(key, "ENUM", help, defaultval, cb, short);

    this.enumdef = enumdef;

    //if (defaultval !== undefined) {
    //this.defaultval = enumdef[defaultval];
    //}
  }

  process(val: any, parser: CommandParse): any {
    if (!(val in this.enumdef)) {
      const keys = [];
      for (const k in this.enumdef) {
        keys.push(k);
      }

      parser.error(`Invalid value ${val}, expected one of ${keys}`);
    }

    return this.enumdef[val];
  }
}

class CommandParse {
  config: ConfigBag;
  binname: string;
  commands: CommandArg[];
  shortmap: Record<string, CommandArg>;
  keymap: Record<string, CommandArg>;

  constructor(binname: string) {
    this.config = {};
    this.binname = binname;
    this.commands = [];
    this.shortmap = {};
    this.keymap = {};
  }

  error(msg: string): void {
    console.log(this.printHelp());
    console.log(msg);
    process.exit(-1);
  }

  loadJSON(obj: string | ConfigBag, override_user = false): this {
    if (typeof obj == "string") {
      obj = JSON.parse(obj);
    }

    for (const key in obj as ConfigBag) {
      if (!override_user && this.keymap[key] !== undefined && this.keymap[key].user_set) {
        continue;
      }

      this.config[key] = (obj as ConfigBag)[key];
    }

    for (const key in obj as ConfigBag) {
      const cmd = this.keymap[key];

      if (cmd === undefined) {
        this.error("Unknown configuration key " + key);
        continue;
      }

      if (cmd.type == "CMD" || this.config[key] === undefined) {
        continue;
      }

      if (!override_user && cmd.user_set) {
        continue;
      }

      this.config[key] = cmd.process(this.config[key], this);
    }
    return this;
  }

  templateReplace(s: string): string {
    function escape(key: string): RegExp {
      let ret = "";

      for (let i = 0; i < key.length; i++) {
        let c = key[i];

        if (
          c == "." ||
          c == "[" ||
          c == "]" ||
          c == "(" ||
          c == ")" ||
          c == "{" ||
          c == "}" ||
          c == "$" ||
          c == "*" ||
          c == "+" ||
          c == "-" ||
          c == "?" ||
          c == "<" ||
          c == ">" ||
          c == "/"
        ) {
          c = "\\" + c;
        }

        ret += c;
      }

      return new RegExp(ret, "g");
    }

    for (const k in this.config) {
      const v = this.config[k];
      const key = escape("${" + k + "}");

      s = s.replace(key, "" + v);
    }

    return s;
  }

  makeJSON(): string {
    const obj: ConfigBag = {};

    for (const cmd of this.commands) {
      if (cmd.not_in_json) continue;
      if (cmd.type == "CMD" || cmd.defaultval === undefined) continue;

      obj[cmd.key] = cmd.defaultval;
    }

    return JSON.stringify(obj, undefined, 2);
  }

  parseCmdLine(args: string[]): boolean {
    const args2 = [];

    //fix things like splitting apart --arg=bleh (as opposed to --arg = bleh)
    //etc
    for (let a of args) {
      a = a.trim();

      if (a.startsWith("=")) {
        a = a.slice(1, a.length);
      }

      if (a.match("=")) {
        const parts = a.split("=");
        args2.push(parts[0]);
        args2.push(parts[1]);
      } else {
        args2.push(a);
      }
    }

    args = args2;
    let error = false;

    for (let i = 0; i < args.length; i++) {
      let key;
      let cmd;

      if (args[i].startsWith("--")) {
        key = args[i].slice(2, args[i].length);
        cmd = this.keymap[key];

        if (cmd === undefined) {
          this.error("Unknown argument " + args[i]);
          error = true;
          continue;
        }
      } else if (args[i].startsWith("-")) {
        key = args[i].slice(1, args[i].length);
        cmd = this.shortmap[key];

        if (cmd === undefined) {
          this.error("Unknown argument " + args[i]);
          error = true;
          continue;
        }
      } else {
        this.error("Unknown argument " + args[i]);
        error = true;
        continue;
      }

      let have_next = i < args.length - 1;
      have_next = have_next && !(args[i + 1].startsWith("-") && !isNumber(args[i + 1]));

      if (have_next && cmd.type != "CMD") {
        this.config[cmd.key] = args[++i];
        cmd._trigger = 2;
        cmd.user_set = true;
      } else {
        cmd._trigger = 1;
      }
    }

    for (const cmd of this.commands) {
      if (cmd.type != "CMD" && this.config[cmd.key] !== undefined) {
        this.config[cmd.key] = cmd.process(this.config[cmd.key], this);
      }
    }

    for (const cmd of this.commands) {
      if (cmd._trigger && cmd.cb) {
        cmd.cb(this.config[cmd.key]);
      }
    }

    return error;
  }

  add(cmd: CommandArg): this {
    this.calcShort(cmd);
    this.commands.push(cmd);

    this.shortmap[cmd.short!] = cmd;
    this.keymap[cmd.key] = cmd;

    if (cmd.defaultval !== undefined) {
      this.config[cmd.key] = cmd.defaultval;
    }

    return this;
  }

  printHelp(): string {
    let s = "\nusage: " + this.binname + " [options]\n\n";

    const args = [];
    const lines = [];
    let maxarg = 0;

    for (const cmd of this.commands) {
      let help = cmd.help;
      let arg = `--${cmd.key}, -${cmd.short}`;

      if (cmd.type == "ENUM") {
        help = help.trim();
        if (!help.endsWith(".")) {
          help += ".";
        }

        help += " Must be one of [";
        let i = 0;
        for (const k in (cmd as CommandEnum).enumdef) {
          if (i > 0) help += ", ";
          help += k;
          i++;
        }
        help += "]";
      } else {
        arg += ` [${cmd.type.toLowerCase()}]`;
      }

      maxarg = Math.max(maxarg, arg.length);
      args.push(arg);
      lines.push(help);
    }

    const indent = maxarg;

    for (let i = 0; i < lines.length; i++) {
      const tab = indent - args[i].length;
      let line = "";

      line += args[i];
      for (let j = 0; j < tab; j++) {
        line += " ";
      }
      line += " : ";

      const words = lines[i].split(/[ \t]/g);
      let totline = 1;

      for (const w of words) {
        if (line.length + w.length + 1 > 79) {
          s += line + "\n";
          line = "";

          for (let j = 0; j < indent + 3; j++) {
            line += " ";
          }
          totline++;
        }

        line += w + " ";
      }
      s += line + "\n";
      if (totline > 1) {
        s += "\n";
      }
    }

    return s;
  }

  int(key: string, defaultval: number, help: string): CommandArg {
    const ret = new CommandArg(key, "INT", help, defaultval);
    this.add(ret);
    return ret;
  }

  float(key: string, defaultval: number, help: string): CommandArg {
    const ret = new CommandArg(key, "FLOAT", help, defaultval);
    this.add(ret);
    return ret;
  }

  bool(key: string, defaultval: boolean, help: string): CommandArg {
    const ret = new CommandArg(key, "BOOL", help, defaultval);
    this.add(ret);
    return ret;
  }

  command(key: string, defaultval: any, help: string): CommandArg {
    const ret = new CommandArg(key, "CMD", help, defaultval);
    this.add(ret);
    return ret;
  }

  path(key: string, defaultval: string | undefined, help: string): CommandArg {
    const ret = new CommandArg(key, "PATH", help, defaultval);
    this.add(ret);
    return ret;
  }

  enum(key: string, enumdef: Record<string, number>, defaultval: any, help: string): CommandArg {
    const ret = new CommandEnum(enumdef, key, help, defaultval);
    this.add(ret);

    return ret;
  }

  calcShort(cmd: CommandArg): boolean {
    let short = "";

    if (cmd.key.length == 1) {
      short = cmd.key;
    } else if (!(cmd.key[0] in this.shortmap)) {
      short = cmd.key[0];
    } else {
      let ls = cmd.key.split("_");
      if (ls.length < 2) {
        ls = cmd.key.split("-");
      }

      if (ls.length < 2) {
        ls = [cmd.key[0], cmd.key[1]];
      } else {
        ls = [ls[0][0], ls[1][0]];
      }

      short = ls[0] + ls[1];
    }

    for (const c of this.commands) {
      if (c.short == short) {
        return false;
      }
    }

    cmd.short = short;
    return true;
  }

  printConfig(): string {
    let s = "Configuration:\n";
    const keys = [];
    const vals = [];
    let maxkey = 0;

    for (const k in this.config) {
      let v = this.config[k];
      const cmd = this.keymap[k];

      if (cmd === undefined) {
        console.log("ERROR in printConfig(): bad key", k);
        continue;
      }

      if (cmd.not_in_config_list) continue;

      // (was `if (1)`) always list
      keys.push(k);
      maxkey = Math.max(maxkey, k.length);

      if (cmd.type == "PATH" || cmd.type == "STRING") {
        v = '"' + v + '"';
      } else if (cmd.type == "ENUM") {
        const v2 = v;
        v = "(invalid value)";

        for (const k2 in (cmd as CommandEnum).enumdef) {
          if ((cmd as CommandEnum).enumdef[k2] == v2) {
            v = k2;
          }
        }
      } else {
        v = "" + v;
      }
      vals.push(v);
    }

    const indent = maxkey;
    for (let i = 0; i < keys.length; i++) {
      const tab = indent - keys[i].length;

      s += "  " + keys[i];

      for (let j = 0; j < tab; j++) {
        s += " ";
      }

      s += " : " + vals[i] + "\n";
    }

    return s;
  }
}

export { CommandTypes, CommandArg, CommandEnum, CommandParse };
