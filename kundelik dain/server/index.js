import { access, material } from "./access.js";
import express from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { randomUUID as id } from "node:crypto";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)),
  root = process.env.DATA_DIR || here,
  dir = path.join(root, "uploads"),
  db = path.join(root, "data.json"),
  dist = path.resolve(here, "..", "client", "dist");
fs.mkdirSync(dir, { recursive: true });
const stamp = () => new Date().toISOString();
function parseAIAction(text) {
  const match = text.match(/ACTION:\s*([A-Z_]+)\s*\(([\s\S]*?)\)/);
  if (!match) return null;
  const action = match[1];
  const paramsRaw = match[2].trim();
  let params = {};
  if (paramsRaw.startsWith("{")) {
    try {
      params = JSON.parse(paramsRaw);
    } catch (e) {
      try {
        params = JSON.parse(paramsRaw.replace(/'/g, '"'));
      } catch (e2) {}
    }
  } else {
    const pairs = paramsRaw.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
    for (const pair of pairs) {
      const sepIndex = pair.indexOf(":");
      if (sepIndex !== -1) {
        const k = pair.slice(0, sepIndex).trim();
        let v = pair.slice(sepIndex + 1).trim();
        if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
        if (v.startsWith("'") && v.endsWith("'")) v = v.slice(1, -1);
        params[k] = v;
      }
    }
  }
  return { action, params };
}
function applyAction(f, action, params, doctorId) {
  if (action === "ASSIGN_EXERCISE") {
    if (params.title && params.body) {
      const times = (Array.isArray(params.times) ? params.times : (params.times || "09:00, 21:00").split(/,\s*/))
        .filter(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
      f.lessons.unshift({
        ...lesson(params.title, params.body, times.length ? times : ["09:00", "21:00"], "palm"),
        zone: params.zone || "",
        minutes: Number(params.minutes) || 5,
        note: params.note || "Қозғалысты асықпай жасаңыз.",
        at: stamp()
      });
      console.log("Action: ASSIGN_EXERCISE for", f.child, ":", params.title);
      return true;
    }
  } else if (action === "ADD_FAMILY") {
    if (params.child) {
      const newFam = {
        id: id(),
        child: params.child,
        age: Number(params.age) || 0,
        parent: "Жаңа отбасы",
        role: "ата-ана",
        doctorId: doctorId,
        lessons: [],
        messages: [{ from: "doctor", body: "Қош келдіңіз!", at: stamp() }],
        reports: [],
        voice: ""
      };
      data.push(newFam);
      console.log("Action: ADD_FAMILY:", params.child);
      return true;
    }
  }
  return false;
}
import { day, tick } from "./schedule.js";
import { askAI, summarize } from "./ai.js";
const lesson = (title, body, times, art = "book") => ({
  id: id(),
  title,
  body,
  times,
  art,
  note: "Қозғалысты асықпай, күш түсірмей жасаңыз.",
  video: "/massage.mp4",
  cursor: Date.now(),
  due: null,
});
function seed() {
  return [
    ["Әли", "Айдана", "анасы", 6],
    ["Амина", "Марат", "әкесі", 5],
    ["Нұрай", "Дана", "анасы", 7],
    ["Данияр", "Ерлан", "әкесі", 4],
  ].map(([child, parent, role, age], i) => {
    const lessons = [
      {
        ...lesson(
          "Алақанға жеңіл массаж",
          "Балаға не істейтініңізді түсіндіріп, келісімін сұраңыз. Қабылдауда бірге үйренген алақанды жай сипау тәсілін ғана қолданыңыз. Соңында баланың әсерін белгілеңіз.",
          ["10:00", "18:00"],
          "palm",
        ),
        zone: "Алақан",
        minutes: 2,
        note: "Балаға ыңғайлы қалыпты таңдаңыз. Қолын тартып алса немесе ауырсынса, бірден тоқтатыңыз.",
      },
      {
        ...lesson(
          "Білекке жұмсақ массаж",
          "Қабылдауда көрсетілген білекке арналған жеңіл сипау тәсілін қайталаңыз. Балаға жайлы ма екенін сұрап отырыңыз.",
          ["15:00"],
          "arm",
        ),
        zone: "Білек",
        minutes: 3,
        note: "Бала қаламаса, жалғастырмаңыз. Сұрақтарыңызды хабарламаға жазыңыз.",
      },
    ];
    if (!i) lessons[0].due = Date.now();
    return {
      id: id(),
      child,
      parent,
      role,
      age,
      lessons,
      voice: "",
      messages: [
        {
          from: "doctor",
          body: "Сәлеметсіз бе! Массаж кезінде бала өзін қалай сезінді?",
          at: stamp(),
        },
      ],
      reports:
        i < 2
          ? [
              {
                id: id(),
                lesson: lessons[1].id,
                at: stamp(),
                done: true,
                body: "Білекке массаж жасадық. Балам тыныш отырды.",
                seen: false,
              },
            ]
          : [],
    };
  });
}
const raw = fs.existsSync(db)
  ? JSON.parse(fs.readFileSync(db))
  : { users: [], families: [] };
if (Array.isArray(raw) && !fs.existsSync(db + ".backup"))
  fs.copyFileSync(db, db + ".backup");
const store = Array.isArray(raw) ? { users: [], families: raw } : raw,
  data = store.families;
function save() {
  fs.writeFileSync(db + ".tmp", JSON.stringify(store), { mode: 0o600 });
  fs.renameSync(db + ".tmp", db);
}
save();
function schedule() {
  let changed = false;
  for (const f of data)
    for (const l of f.lessons) if (tick(l, Date.now())) changed = true;
  if (changed) save();
}
const app = express();
app.set("trust proxy", true);

app.get("/demo.mp4", (_, r) => r.sendFile(path.join(here, "demo.mp4")));
app.get("/massage.mp4", (_, r) => r.sendFile(path.join(here, "massage.mp4")));
const types = {
  "audio/mpeg": "mp3",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
};
const upload = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (_, f, cb) =>
      cb(null, id() + "." + types[f.mimetype.split(";")[0]]),
  }),
  fileFilter: (_, f, cb) =>
    Object.hasOwn(types, f.mimetype.split(";")[0])
      ? cb(null, true)
      : cb(Error("Файл пішімі жарамсыз.")),
  limits: { fileSize: 100 * 1024 * 1024, fields: 12, files: 1 },
});
const { view, inspect } = access({
  app,
  store,
  root,
  save,
  seed,
  upload,
  schedule,
  day,
});
function check(ok, msg = "Мәліметтерді тексеріңіз.") {
  if (!ok) throw Object.assign(Error(msg), { public: true });
}
const str = (x) => (typeof x === "string" ? x.trim() : "");
app.post("/api/:family/:action", upload.single("file"), (req, res, next) => {
  try {
    schedule();
    const f = data.find((x) => x.id === req.params.family);
    check(f, "Отбасы табылмады.");
    const b = req.body,
      a = req.params.action,
      l = f.lessons.find((x) => x.id === b.lesson),
      body = str(b.body),
      at = stamp(),
      file = inspect(req.file),
      mime = req.file?.mimetype || "",
      isDoctor = req.user?.role === "doctor";
    if (["add", "rename", "remove"].includes(a)) {
      check(!file || a === "add", "Файл тек қосу кезінде рұқсат етілген.");
      const old = material(f, a, b, file, mime);
      save();
      if (old) fs.rmSync(path.join(dir, path.basename(old)), { force: true });
      return view(req, res);
    }
    check(
      !file ||
        (a === "voice"
          ? mime.startsWith("audio/")
          : a === "lesson"
            ? mime.startsWith("video/")
            : a === "report" && /^(image|video)\//.test(mime)),
      "Файл түрі сәйкес келмейді."
    );
    if (a === "lesson") {
      const title = str(b.title),
        video = file || str(b.video) || "/massage.mp4",
        times = [...new Set(str(b.times).split(/[,\s]+/))].sort();
      check(
        title && body,
        "Атауы мен сипаттамасын толтырыңыз."
      );
      check(
        times.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)),
        "Уақыт пішімі қате (мысалы, 09:00)."
      );
      check(
        !b.minutes ||
          (Number.isInteger(+b.minutes) &&
            +b.minutes > 0 &&
            +b.minutes <= 180),
        "Ұзақтығы 1 мен 180 минут аралығында болуы керек."
      );
      check(
        file ||
          video === "/massage.mp4" ||
          (/^https?:\/\//i.test(video) && URL.canParse(video)),
        "Бейне сілтемесі қате."
      );
      f.lessons.unshift({
        ...lesson(title, body, times, "palm"),
        zone: str(b.zone),
        minutes: Number(b.minutes) || null,
        video,
        note: str(b.note),
        due: b.instant ? Date.now() : null,
      });
    } else if (a === "summarize") {
      const reports = f.reports.slice(0, 20).map(r => ({
        at: r.at,
        comfort: r.comfort,
        body: r.body,
        done: r.done,
        lesson: f.lessons.find(l => l.id === r.lesson)?.title
      }));
      const lang = b.lang || "kk";
      const context = { child: f.child, age: f.age, reports };
      summarize(context, lang).then(summary => {
        f.messages.push({ id: Date.now(), body: "📋 AI Summary for " + f.child + ":\n" + summary, from: req.user.role === "doctor" ? "doctor_ai" : "ai", at: stamp() });
        save();
      }).catch(err => {
        console.error("Summarize error", err);
        f.messages.push({ id: Date.now(), body: "❌ AI Summary қатесі: " + err.message, from: req.user.role === "doctor" ? "doctor_ai" : "ai", at: stamp() });
        save();
      });
      return view(req, res);
    } else if (a === "action") {
      check(isDoctor, "Бұл әрекетке тек остеопаттың рұқсаты бар.");
      const action = str(b.action);
      let params = b.params || {};
      if (typeof params === "string") {
        try { params = JSON.parse(params); } catch (e) { params = {}; }
      }
      applyAction(f, action, params, req.user.id);
      save();
      return view(req, res);
    } else if (a === "message") {
      check(body, "Хабарлама мәтінін енгізіңіз.");
      f.messages.push({ id: Date.now(), body, from: req.user.role, at, toAI: b.toAI });
      if (body.toLowerCase().startsWith("ai:") || b.toAI === "true") {
        const query = body.toLowerCase().startsWith("ai:") ? body.slice(3).trim() : body;
        const history = f.messages.slice(-15);
        const context = { child: f.child, age: f.age, now: stamp() };
        
        console.log(`AI Query from ${req.user.role}: ${query}`);
        askAI(query, history, isDoctor, context).then((res) => {
          const { reasoning_details } = res;
          const answer = (typeof res.content === "string" && res.content.trim()) || "AI жауап бере алмады. Қайталап көріңіз.";
          console.log(`AI Response for ${f.child}: ${answer.slice(0, 100)}...`);
          
          f.messages.push({ 
            id: Date.now() + 1, 
            body: answer, 
            reasoning_details, 
            from: isDoctor ? "doctor_ai" : "ai", 
            at: stamp() 
          });
          if (isDoctor) {
            const aiAction = parseAIAction(answer);
            if (aiAction) {
              applyAction(f, aiAction.action, aiAction.params, req.user.id);
            }
          }
          save();
        }).catch(err => {
          console.error("askAI error", err);
          f.messages.push({ id: Date.now() + 1, body: "AI қатесі: " + err.message, from: isDoctor ? "doctor_ai" : "ai", at: stamp() });
          save();
        });
      }
    } else if (a === "voice") {
      check(file, "Дауыстық файлды жүктеңіз.");
      f.voice = file;
    } else if (a === "seen") {
      for (const r of f.reports) r.seen = true;
    } else if (a === "note") {
      const r = f.reports.find((x) => x.id === b.report);
      check(r, "Есеп табылмады.");
      check(body, "Ескертпе мәтінін енгізіңіз.");
      r.note = body;
      r.seen = true;
    } else {
      check(l, "Сабақ табылмады.");
      const now = Date.now();
      if (a === "ping") l.due = now;
      else if (a === "later") {
        check(l.due && l.due <= now, "Сабақты кейінге қалдыру мүмкін емес.");
        l.due = now + 600000;
      } else if (a === "open") l.opened = at;
      else if (a === "done" || a === "report") {
        const done = a === "done";
        const comfort = str(b.comfort);
        check(
          [
            "",
            "Жайлы болды",
            "Үзіліс сұрады",
            "Жайсыз болды, тоқтаттық",
          ].includes(comfort),
          "Ыңғайлылық деңгейі қате."
        );
        check(done || body || file || comfort, "Есеп беру үшін мәлімет енгізіңіз.");
        if (done) {
          l.due = null;
          l.cursor = now;
        }
        f.reports.unshift({
          id: id(),
          lesson: l.id,
          comfort,
          body,
          file,
          mime,
          done,
          at,
          seen: false,
        });
      } else check(false, "Белгісіз әрекет.");
    }
    save();
    view(req, res);
  } catch (e) {
    if (req.file) fs.rmSync(req.file.path, { force: true });
    next(e);
  }
});

// Serve static files
app.use(express.static(dist));

// SPA catch-all route
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.includes(".")) return next();
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
  res.sendFile(path.join(dist, "index.html"));
});

app.use((e, q, r, next) => {
  if (q.file) fs.rmSync(q.file.path, { force: true });
  r.status(e.status || 400).json({
    error: e.public
      ? e.message
      : e.code === "LIMIT_FILE_SIZE"
        ? "Файл 100 МБ-тан аспауы керек."
        : e.message.startsWith("Файл")
          ? e.message
          : "Мәліметтерді тексеріңіз.",
  });
});
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  setInterval(schedule, 2000).unref();
  const server = app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () => {
    const address = server.address();
    console.log("Күнделік іске қосылды " + (address ? address.port : 3000));
  });
}
