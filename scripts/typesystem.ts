function ClassGetter(func: Function) {
  this.func = func;
}
function ClassSetter(func: Function) {
  this.func = func;
}

var prototype_idgen = 1;
var defined_classes: Function[] = [];

var StaticMethod = function StaticMethod(func: Function) {
  this.func = func;
};

var handle_statics = function (cls: Function, parent: Function) {
  for (var k in cls.prototype) {
    if (cls.prototype[k] instanceof StaticMethod) {
      var func = cls.prototype[k];

      delete cls.prototype[k];
      cls[k] = func.func;
    }
  }

  if (parent != undefined) {
    for (var k in parent) {
      var v = parent[k];

      //only inherit static methods added to parent with this module
      if ((v == undefined || "_is_static_method" in v) && !(k in cls)) {
        cls[k] = v;
      }
    }
  }
};

var init_prototype = function init_prototype(cls: Function, proto: object) {
  for (var k in proto) {
    cls.prototype[k] = proto[k];
  }

  cls.prototype.__prototypeid__ = prototype_idgen++;
  cls[Symbol.keystr] = function () {
    return this.prototype.__prototypeid__;
  };

  cls.__parent__ = undefined;
  cls.__statics__ = [];

  handle_statics(cls, undefined);

  return cls.prototype;
};

var inherit = function inherit(cls: Function, parent: Function, proto: object) {
  cls.prototype = Object.create(parent.prototype);
  init_prototype(cls, proto);

  return cls.prototype;
};

var Class = function Class(methods) {
  var construct = undefined;
  var parent = undefined;

  if (arguments.length > 1) {
    //a parent was passed in

    parent = methods;
    methods = arguments[1];
  }

  for (var i = 0; i < methods.length; i++) {
    var f = methods[i];

    if (f.name == "constructor") {
      construct = f;
      break;
    }
  }

  if (construct == undefined) {
    console.trace("Warning, constructor was not defined", methods);

    if (parent != undefined) {
      construct = function () {
        parent.apply(this, arguments);
      };
    } else {
      construct = function () {};
    }
  }

  if (parent != undefined) {
    construct.prototype = Object.create(parent.prototype);
  }

  construct.prototype.__prototypeid__ = prototype_idgen++;
  construct[Symbol.keystr] = function () {
    return this.prototype.__prototypeid__;
  };

  construct.__parent__ = parent;
  construct.__statics__ = [];

  var getters = {};
  var setters = {};
  var getset = {};

  var statics = {};

  //handle getters/setters
  for (var i = 0; i < methods.length; i++) {
    var f = methods[i];

    if (f instanceof ClassSetter) {
      setters[f.func.name] = f.func;
      getset[f.func.name] = 1;
    } else if (f instanceof ClassGetter) {
      getters[f.func.name] = f.func;
      getset[f.func.name] = 1;
    } else if (f instanceof StaticMethod) {
      statics[f.func.name] = f.func;
    }
  }

  for (var k in statics) {
    construct[k] = statics[k];
  }

  for (var k in getset) {
    var def = {
      enumerable: false,
      configurable: true,
      get: getters[k],
      set: setters[k],
    };

    Object.defineProperty(construct.prototype, k, def);
  }

  handle_statics(construct, parent);

  if (parent != undefined) construct.__parent__ = parent;

  for (var i = 0; i < methods.length; i++) {
    var f = methods[i];

    if (f instanceof ClassGetter || f instanceof ClassSetter) continue;

    construct.prototype[f.name] = f;
  }

  return construct;
};

Class.getter = Class.get = function (func: Function) {
  return new ClassGetter(func);
};
Class.setter = Class.set = function (func: Function) {
  return new ClassSetter(func);
};

var static_method = function static_method(func: Function) {
  func._is_static_method = true;
  return new StaticMethod(func);
};

Class.static = Class.static_method = function (func: Function) {
  func._is_static_method = true;
  return new StaticMethod(func);
};

var mixin = function mixin(cls: Function, parent: Function) {
  for (var k in parent.prototype) {
    if (!(k in cls.prototype)) {
      cls.prototype[k] = parent.prototype[k];
    }
  }
};

// Stamp a native ES6 class with the same identity Class() used to assign, so
// converted classes keep working with the Symbol.keystr-keyed set/hashtable
// collections (idempotent — safe to call once per converted class).
function registerClass(cls: Function) {
  cls.prototype.__prototypeid__ = prototype_idgen++;
  cls[Symbol.keystr] = function () {
    return this.prototype.__prototypeid__;
  };
  return cls;
}

export { defined_classes, init_prototype, inherit, Class, static_method, mixin, registerClass };
