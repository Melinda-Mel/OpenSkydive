// Worker only. AX identities are retained locally. No window titles, field
// contents, AXValue attributes or native pointers leave this adapter.
const { randomUUID } = require("node:crypto");
const { cleanName } = require("./map");

const roles = new Map([
  ["AXButton", "button"],
  ["AXLink", "link"],
  ["AXCheckBox", "checkbox"],
  ["AXTab", "tab"],
  ["AXTabButton", "tab"],
  ["AXRadioButton", "radio"],
  ["AXMenuItem", "menuitem"],
  ["AXSwitch", "switch"],
  ["AXPopUpButton", "popupbutton"],
  ["AXMenuButton", "menubutton"],
  ["AXSlider", "slider"],
  ["AXDisclosureTriangle", "disclosure"],
]);
const containers = new Set([
  "AXGroup",
  "AXToolbar",
  "AXWebArea",
  "AXScrollArea",
  "AXSplitGroup",
  "AXTabGroup",
  "AXRadioGroup",
  "AXSheet",
  "AXDrawer",
  "AXPopover",
  "AXList",
  "AXTable",
  "AXOutline",
  "AXRow",
  "AXCell",
  "AXGrid",
  "AXMenu",
]);
const fields = ["id", "role", "name", "x", "y", "width", "height"];
const same = (a, b) => fields.every((key) => a[key] === b?.[key]);
// Every window of the active app is snapped in one pass, so panels and
// secondary windows are reachable without switching focus first.
const maxWindows = 16;
const maxQueue = 256;
const maxItems = 64;

function createAdapter(lib) {
  const bind = (prototype) => lib.func(prototype);
  const trusted = bind("bool AXIsProcessTrusted(void)");
  const system = bind("void *AXUIElementCreateSystemWide(void)");
  const getPid = bind("int AXUIElementGetPid(void *, _Out_ int *)");
  const timeout = bind("int AXUIElementSetMessagingTimeout(void *, float)");
  const attribute = bind(
    "int AXUIElementCopyAttributeValue(void *, void *, _Out_ void **)",
  );
  const multiple = bind(
    "int AXUIElementCopyMultipleAttributeValues(void *, void *, uint32_t, _Out_ void **)",
  );
  const children = bind(
    "int AXUIElementCopyAttributeValues(void *, void *, long, long, _Out_ void **)",
  );
  const hit = bind(
    "int AXUIElementCopyElementAtPosition(void *, float, float, _Out_ void **)",
  );
  const actions = bind("int AXUIElementCopyActionNames(void *, _Out_ void **)");
  const perform = bind("int AXUIElementPerformAction(void *, void *)");
  const unbox = bind("bool AXValueGetValue(void *, uint32_t, void *)");
  const retain = bind("void *CFRetain(void *)");
  const release = bind("void CFRelease(void *)");
  const equal = bind("bool CFEqual(void *, void *)");
  const type = bind("unsigned long CFGetTypeID(void *)");
  const bool = bind("bool CFBooleanGetValue(void *)");
  const length = bind("long CFStringGetLength(void *)");
  const makeString = bind(
    "void *CFStringCreateWithCString(void *, const char *, uint32_t)",
  );
  const getString = bind(
    "bool CFStringGetCString(void *, void *, long, uint32_t)",
  );
  const makeArray = bind("void *CFArrayCreate(void *, void **, long, void *)");
  const count = bind("long CFArrayGetCount(void *)");
  const at = bind("void *CFArrayGetValueAtIndex(void *, long)");
  const elementType = bind("unsigned long AXUIElementGetTypeID(void)")();
  const arrayType = bind("unsigned long CFArrayGetTypeID(void)")();
  const stringType = bind("unsigned long CFStringGetTypeID(void)")();
  const booleanType = bind("unsigned long CFBooleanGetTypeID(void)")();
  const valueType = bind("unsigned long AXValueGetTypeID(void)")();
  const utf8 = 0x08000100;

  function string(ref) {
    if (!ref || type(ref) !== stringType || length(ref) > 96) return "";
    const buf = Buffer.alloc(384);
    if (!getString(ref, buf, buf.length, utf8)) return "";
    const text = buf.toString("utf8", 0, buf.indexOf(0));
    return text.length === length(ref) ? text : "";
  }
  function flag(ref) {
    return ref != null && type(ref) === booleanType ? bool(ref) : null;
  }
  function pid(el) {
    const out = [0];
    return el && type(el) === elementType && !getPid(el, out) ? out[0] : 0;
  }
  function bounds(position, size) {
    // kAXValueTypeCGPoint and kAXValueTypeCGSize both store two CGFloats.
    const point = new Float64Array(2),
      extent = new Float64Array(2);
    if (
      !position ||
      !size ||
      type(position) !== valueType ||
      type(size) !== valueType ||
      !unbox(position, 1, point) ||
      !unbox(size, 2, extent)
    )
      return null;
    const [x, y] = point,
      [width, height] = extent;
    return [x, y, width, height].every(Number.isFinite) &&
      width > 0 &&
      height > 0
      ? { x, y, width, height }
      : null;
  }

  let saved;
  function dispose() {
    if (!saved) return;
    for (const w of saved.windows) {
      for (const { el } of w.items) release(el);
      release(w.el);
    }
    saved = undefined;
  }

  function run(target, press, signal) {
    const reading = target === null;
    const fail = reading ? null : false;
    const previousSnapshot = saved;
    const deadline = performance.now() + (reading ? 200 : 280);
    const owned = [],
      keys = new Map();
    function check() {
      if (signal?.aborted || performance.now() >= deadline)
        throw Error("AX cancelled");
    }
    function own(ref) {
      if (!ref) throw Error("Missing AX result");
      owned.push(ref);
      return ref;
    }
    function key(name) {
      if (!keys.has(name)) keys.set(name, own(makeString(null, name, utf8)));
      return keys.get(name);
    }
    function copy(fn, el, ...args) {
      check();
      const out = [null];
      if (fn(el, ...args, out)) return null;
      return own(out[0]);
    }
    function read(el, ...names) {
      const id = names.join();
      if (!keys.has(id)) {
        keys.set(id, own(makeArray(null, names.map(key), names.length, null)));
      }
      const values = copy(multiple, el, keys.get(id), 0);
      if (
        !values ||
        type(values) !== arrayType ||
        count(values) !== names.length
      )
        return [];
      return names.map((_, i) => at(values, i));
    }

    try {
      check();
      if (!trusted()) return fail;
      const desktop = own(system());
      function activeApp() {
        const app = copy(attribute, desktop, key("AXFocusedApplication"));
        const owner = pid(app);
        // Setting a timeout on the system-wide object changes the entire
        // process. Limit individual application/element calls instead.
        if (owner <= 0 || owner === process.pid || timeout(app, 0.04))
          return null;
        const [front, hidden] = read(app, "AXFrontmost", "AXHidden");
        if (flag(front) !== true || flag(hidden) !== false) return null;
        return { app, owner };
      }
      function windowRect(win) {
        const [role, minimized, pos, size] = read(
          win,
          "AXRole",
          "AXMinimized",
          "AXPosition",
          "AXSize",
        );
        const rect = bounds(pos, size);
        if (!rect || string(role) !== "AXWindow" || flag(minimized))
          return null;
        return rect;
      }
      function windowsOf({ app, owner }, focusedFirst) {
        const list = [];
        const array = copy(attribute, app, key("AXWindows"));
        if (array && type(array) === arrayType) {
          for (let i = 0; i < Math.min(maxWindows, count(array)); i++) {
            const win = at(array, i);
            if (pid(win) !== owner || timeout(win, 0.04)) continue;
            const rect = windowRect(win);
            if (rect) list.push({ el: win, rect });
          }
        }
        if (!list.length) {
          // Apps or harnesses without AXWindows still expose AXFocusedWindow.
          const win = copy(attribute, app, key("AXFocusedWindow"));
          if (win && pid(win) === owner && !timeout(win, 0.04)) {
            const rect = windowRect(win);
            if (rect) list.push({ el: win, rect });
          }
        }
        if (focusedFirst && list.length > 1) {
          const focused = copy(attribute, app, key("AXFocusedWindow"));
          if (focused)
            list.sort(
              (a, b) =>
                Number(equal(b.el, focused)) - Number(equal(a.el, focused)),
            );
        }
        return list;
      }
      // The app must stay frontmost and every snapped window must keep the
      // same element identity, count and rectangle between check and action.
      function unchanged(live, expected) {
        if (!live) return false;
        const fresh = windowsOf(live, false);
        const [front, hidden] = read(live.app, "AXFrontmost", "AXHidden");
        if (flag(front) !== true || flag(hidden) !== false) return false;
        if (fresh.length !== expected.length) return false;
        return expected.every((w) => {
          const now = fresh.find((f) => equal(f.el, w.el));
          return (
            now &&
            ["x", "y", "width", "height"].every(
              (k) => now.rect[k] === w.rect[k],
            )
          );
        });
      }

      const queue = [],
        items = [];
      function enqueue(entry) {
        const room = maxQueue - queue.length;
        if (!room) return;
        const list =
          copy(children, entry.el, key("AXVisibleChildren"), 0, room) ||
          copy(children, entry.el, key("AXChildren"), 0, room);
        if (!list || type(list) !== arrayType) return;
        for (let i = 0; i < Math.min(room, count(list)); i++)
          queue.push({ ...entry, el: at(list, i) });
      }

      function inspect(entry, owner) {
        const { el, rect, winEl } = entry;
        if (pid(el) !== owner || timeout(el, 0.04)) return null;
        const [kind, sub, hidden, enabled] = read(
          el,
          "AXRole",
          "AXSubrole",
          "AXHidden",
          "AXEnabled",
        );
        const role = string(kind),
          subrole = string(sub);
        if (
          flag(hidden) ||
          flag(enabled) === false ||
          subrole === "AXSecureTextField"
        )
          return null;
        if (containers.has(role)) {
          enqueue(entry);
          return null;
        }
        if (!roles.has(role) || flag(enabled) !== true) return null;
        // Only request labels on known controls. Never visit a field's children.
        const [parent, pos, size, title, description] = read(
          el,
          "AXWindow",
          "AXPosition",
          "AXSize",
          "AXTitle",
          "AXDescription",
        );
        if (pid(parent) !== owner || !equal(winEl, parent)) return null;
        const box = bounds(pos, size);
        if (!box) return null;
        if (
          box.x < rect.x ||
          box.x + box.width > rect.x + rect.width ||
          box.y < rect.y ||
          box.y + box.height > rect.y + rect.height
        )
          return null;
        const name = cleanName(string(title) || string(description));
        if (!name) return null;
        // System-wide AX hit testing respects z order, including other apps
        // and the desktop. A control covered by another window is omitted.
        const top = copy(
          hit,
          desktop,
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        if (!top) return null;
        let onTop = equal(el, top);
        if (!onTop) {
          if (pid(top) !== owner || timeout(top, 0.04)) return null;
          const [topKind, topParent] = read(top, "AXRole", "AXParent");
          onTop =
            ["AXStaticText", "AXImage"].includes(string(topKind)) &&
            pid(topParent) === owner &&
            equal(el, topParent);
        }
        if (!onTop) return null;
        const canonical =
          subrole === "AXSwitch"
            ? "switch"
            : subrole === "AXTabButton"
              ? "tab"
              : roles.get(role);
        return { role: canonical, name, ...box };
      }

      if (!reading) {
        const live = activeApp();
        if (!live || !saved || saved.used || live.owner !== saved.owner)
          return false;
        const entry = saved.windows.find((w) => w.id === target?.window);
        if (!entry) return false;
        const item = entry.items.find(({ control }) =>
          same(control, target.control),
        );
        if (!item || (press && item.control.role !== "button")) return false;
        const { el, control } = item;
        const action = key("AXPress");
        if (control.role === "button") {
          const list = copy(actions, el);
          if (!list || type(list) !== arrayType || count(list) > 64)
            return false;
          let supported = false;
          for (let i = 0; i < count(list); i++)
            if (equal(at(list, i), action)) supported = true;
          if (!supported) return false;
        }
        const liveControl = inspect(
          { el, rect: entry.rect, winEl: entry.el },
          live.owner,
        );
        if (
          !liveControl ||
          !same({ id: control.id, ...liveControl }, control) ||
          !unchanged(live, saved.windows)
        )
          return false;
        // Preserve identity across a fresh snapshot, but never replay an
        // activation, including when the application fails to acknowledge it.
        if (press) saved.used = true;
        check();
        return !press || perform(el, action) === 0;
      }

      const active = activeApp();
      if (!active) return fail;
      const { owner } = active;
      const windows = windowsOf(active, true);
      if (!windows.length) return fail;
      for (const w of windows) {
        const prior = saved?.windows.find((p) => equal(p.el, w.el));
        w.id = prior?.id ?? randomUUID();
        w.items = [];
        w.entry = { winEl: w.el, rect: w.rect, bucket: w };
        enqueue({ ...w.entry, el: w.el });
      }
      for (const entry of queue) {
        if (items.length >= maxItems || performance.now() > deadline - 30)
          break;
        const data = inspect(entry, owner);
        if (!data) continue;
        if (items.some((item) => equal(item.el, entry.el))) continue;
        const prior = saved?.windows
          .flatMap((w) => w.items)
          .find((item) => equal(item.el, entry.el));
        const item = {
          el: entry.el,
          control: { id: prior?.control.id ?? randomUUID(), ...data },
        };
        entry.bucket.items.push(item);
        items.push(item);
      }
      if (!unchanged(active, windows)) return null;
      check();
      const focused = copy(attribute, active.app, key("AXFocusedWindow"));
      const focusedId =
        (focused && windows.find((w) => equal(w.el, focused))?.id) ??
        windows[0].id;
      dispose();
      saved = {
        owner,
        used: false,
        windows: windows.map((w) => ({
          el: retain(w.el),
          id: w.id,
          rect: w.rect,
          items: w.items.map((item) => ({
            el: retain(item.el),
            control: item.control,
          })),
        })),
      };
      const groups = windows.map((w) => ({
        id: w.id,
        controls: w.items.map(({ control }) => ({ ...control })),
      }));
      const flat = groups.flatMap((g) => g.controls);
      return { window: focusedId, controls: flat, windows: groups };
    } catch {
      return fail;
    } finally {
      if (reading && saved === previousSnapshot) dispose();
      while (owned.length) release(owned.pop());
    }
  }
  return {
    snapshot: ({ signal } = {}) => run(null, false, signal),
    matches: (target) => run(target ?? {}, false, target?.signal),
    press: (target) => run(target ?? {}, true, target?.signal),
    dispose,
  };
}

module.exports = { createAdapter };
if (process.platform === "darwin") {
  const lib = require("koffi").load(
    "/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices",
  );
  const adapter = createAdapter(lib);
  process.once("exit", adapter.dispose);
  Object.assign(module.exports, adapter);
}
