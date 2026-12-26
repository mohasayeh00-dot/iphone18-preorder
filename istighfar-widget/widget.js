// سبحة الاستغفار: حبات كهرمان تضوّي مع العدّ، وصيغة تتبدل كل ساعتين.
const ROTATE = "تتبدل كل ساعتين";
const PHRASES = ["أستغفر الله", "أستغفر الله وأتوب إليه", "رب اغفر لي وتب علي"];
const P = (light, dark) => ({ light, dark });
const AMBER = P("#C46A08", "#F0A63A"), BEAD = 33;
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
// Keeps "6 من 100" in Arabic order whatever the direction of the iPhone.
const rtl = s => "\u2067" + s + "\u2069";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };

// from start.js, as they are
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);

const { ground, ink, gray, muted, t, second, root } = system({ accent: AMBER });
const key = ctx => String(dayOf(ctx.now, ctx.timeZone));
const today = ctx => ctx.state.log[key(ctx)] ?? 0;
const goalOf = ctx => settingsOf(ctx).dailyGoal;
const hourOf = (ms, tz) => Number(formatOf("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
const phraseOf = ctx => { const o = settingsOf(ctx).option; return PHRASES.includes(o) ? o : PHRASES[Math.floor(hourOf(ctx.now, ctx.timeZone) / 2) % PHRASES.length]; };
const left = ctx => (today(ctx) >= goalOf(ctx) ? "تمّ الهدف" : today(ctx) ? rtl("من " + goalOf(ctx)) : "هدف اليوم");

// The strand: 33 beads, as many lit as the share of the day's goal.
const circles = (from, to, r, R) => Array.from({ length: to - from }, (_, k) => { const a = Math.PI / 2 + ((from + k + 0.5) * 2 * Math.PI) / BEAD, x = 0.5 + R * Math.cos(a), y = 0.5 + R * Math.sin(a); return [["M", x + r, y], ["A", x, y, r, 0, 360], ["Z"]]; }).flat();
function strand(ctx, d, font) {
  const n = today(ctx), goal = goalOf(ctx), lit = n ? Math.max(1, Math.min(BEAD, Math.floor((n / goal) * BEAD))) : 0, r = 0.037, R = 0.5 - r;
  return ZStack({ width: d, height: d },
    lit < BEAD ? Path({ d: circles(lit, BEAD, r, R), fill: { color: AMBER, opacity: 0.22 }, width: d, height: d }) : null,
    lit ? Path({ d: circles(0, lit, r, R), fill: AMBER, width: d, height: d, accentable: true }) : null,
    VStack({ spacing: 2, width: d * 0.74 }, t(n || goal, font, "bold", { minScale: 0.6, contentTransition: "numericText" }), second(left(ctx), 15)));
}
const bar = ctx => { const n = today(ctx), lit = n ? Math.max(1, Math.min(10, Math.floor((n / goalOf(ctx)) * 10))) : 0;
  return HStack({ spacing: 0 }, Array.from({ length: 10 }, (_, i) => [i ? Spacer({ minLength: 0 }) : null, Circle({ width: 10, height: 10, fill: i < lit ? AMBER : { color: AMBER, opacity: 0.22 } })])); };

const add = word => Button({ action: "add" }, HStack({ spacing: 6, maxWidth: "infinity", height: 40, background: ink, clip: "capsule" },
  Icon("plus", { ...(word ? {} : { label: "سبّح" }), font: 17, weight: "semibold", color: ground }), word ? t("سبّح", 15, "semibold", { color: ground, padding: { trailing: 4 } }) : null));
const undo = n => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "تراجع", font: 17, weight: "semibold", color: ink, width: 40, height: 40, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, clip: "circle" }));
const buttons = (ctx, word, o) => HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 }, ...o }, add(word), undo(today(ctx)));

const NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function week(ctx, h) {
  const now = dayOf(ctx.now, ctx.timeZone), goal = goalOf(ctx);
  return HStack({ spacing: 0 }, daysFrom(now - 6, 7).map((day, i) => {
    const got = ctx.state.log[String(day)] ?? 0, name = NAMES[partsOf(day).weekday];
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 6, width: 30 },
      ZStack({ align: "bottom", width: 10, height: h }, Capsule({ fill: got ? AMBER : { color: AMBER, opacity: day === now ? 0.6 : 0.22 }, width: 10, height: Math.max(10, h * Math.min(1, got / goal)) })),
      t("حنثرخجس"[partsOf(day).weekday], 13, day === now ? "semibold" : "regular", { label: name + "، " + got, color: day === now ? ink : gray }))];
  }));
}
const hadith = VStack({ spacing: 6, maxWidth: "infinity" }, t(rtl("«وإني لأستغفر الله في اليوم مائة مرة»"), 17, "semibold", { lineLimit: 2, textAlign: "center" }), second("رواه مسلم", 15));

widget = {
  layout: 2,
  settings: {
    dailyGoal: { title: "الهدف اليومي", type: "number", min: 10, max: 1000, step: 1, default: 100 },
    option: { title: "الصيغة", type: "list", choices: [ROTATE, ...PHRASES], default: ROTATE },
  },
  initialState: { log: {} }, refreshMinutes: 360,
  // The phrase changes at each even hour, and midnight starts a new count.
  timeline(ctx) { const d = new Date(ctx.now); return Array.from({ length: 24 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i + 1)).filter(at => at.getHours() % 2 === 0).map(at => ({ at: at.getTime() + 1000, state: {} })); },
  actions: {
    add(ctx) { ctx.state.log[key(ctx)] = Math.min(9999, today(ctx) + 1); },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[key(ctx)] = today(ctx) - 1; },
  },
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(today(ctx), goalOf(ctx)), max: goalOf(ctx), valueLabel: String(today(ctx)), label: "استغفار", style: "circularCapacity" }),
    rectangular: ctx => VStack({ spacing: 3, maxWidth: "infinity" },
      Text(phraseOf(ctx), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(rtl(today(ctx) + " من " + goalOf(ctx)), { font: 15, lineLimit: 1 }),
      Progress({ value: Math.min(today(ctx), goalOf(ctx)), total: goalOf(ctx) })),
    inline: ctx => Text(phraseOf(ctx), { lineLimit: 1 }),
  },
  control: ctx => ({ title: "أستغفر الله", value: rtl(today(ctx) + " من " + goalOf(ctx)), icon: "plus", action: "add" }),
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, n = today(ctx), gap = Spacer({ minLength: 8 });
    const say = (font, o = {}) => t(phraseOf(ctx), font, "bold", { maxWidth: "infinity", textAlign: "center", ...o });
    if (f === "small") return VStack({ ...root, spacing: 0 }, say(17, { font: phraseOf(ctx).length > 12 ? 15 : 17, lineLimit: 2, height: 40 }), second(rtl(n ? n + " من " + goalOf(ctx) : "الهدف " + goalOf(ctx)), 15, { contentTransition: "numericText" }), Spacer({ minLength: 4 }), bar(ctx), Spacer({ minLength: 8 }),
      buttons(ctx, false));
    if (f === "medium") return HStack({ ...root, spacing: 16 }, strand(ctx, 122, 34),
      VStack({ spacing: 0, ...FULL }, gap, say(20, { lineLimit: 2, height: 58 }), gap, buttons(ctx, true)));
    const strip = VStack({ spacing: 12 }, week(ctx, 40));
    if (f === "large") return VStack({ ...root, spacing: 0 }, say(20), gap, strand(ctx, 150, 34), gap, buttons(ctx, true, { margin: 0 }), gap, strip);
    if (f === "extraLarge") return VStack({ ...root, spacing: 0 }, say(20), gap, strand(ctx, 216, 48), gap, buttons(ctx, true, { margin: 0 }), gap, strip, gap, hadith);
    return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 0, ...FULL }, say(20), gap, strand(ctx, 216, 48), gap, buttons(ctx, true, { margin: 0 })),
      VStack({ spacing: 0, ...FULL }, t("آخر سبعة أيام", 17, "semibold"), gap, week(ctx, 150), gap, hadith));
  },
};
