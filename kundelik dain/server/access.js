import fs from "node:fs";
import path from "node:path";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
const token = () => randomBytes(32).toString("hex"),
  hash = (x) => createHash("sha256").update(x).digest("hex"),
  str = (x) => (typeof x === "string" ? x.trim() : "");
function need(ok, msg = "Мәліметтерді тексеріңіз.", status = 400) {
  if (!ok) throw Object.assign(Error(msg), { public: true, status });
}
const deny = (ok) => need(ok, "Бұл дерекке рұқсат жоқ.", 403);
const name = (u) => u.first + " " + u.last;
const contact = (x) =>
  x.includes("@") ? x.toLowerCase() : x.replace(/[ ()-]/g, "");
function inspect(file) {
  if (!file) return "";
  const fd = fs.openSync(file.path, "r"),
    b = Buffer.alloc(64);
  try {
    fs.readSync(fd, b, 0, 64, 0);
  } finally {
    fs.closeSync(fd);
  }
  const t = file.mimetype.split(";")[0],
    s = b.toString("latin1"),
    hex = b.toString("hex");
  const valid = {
    "image/png": hex.startsWith("89504e470d0a1a0a"),
    "image/jpeg": hex.startsWith("ffd8ff"),
    "image/webp": s.startsWith("RIFF") && s.slice(8, 12) === "WEBP",
    "audio/wav": s.slice(8, 12) === "WAVE",
    "audio/mpeg": s.startsWith("ID3") || (b[0] === 255 && (b[1] & 224) === 224),
    "audio/ogg": s.startsWith("OggS"),
  };
  need(
    file.size > 0 &&
      (valid[t] ||
        (["video/webm", "audio/webm"].includes(t) &&
          hex.startsWith("1a45dfa3")) ||
        (["audio/mp4", "video/mp4", "video/quicktime"].includes(t) &&
          s.slice(4, 8) === "ftyp")),
    "Файл пішімі сәйкес келмейді.",
  );
  return "/uploads/" + file.filename;
}
export function access({
  app,
  store,
  root,
  save,
  seed,
  upload,
  schedule,
  day,
}) {
  const sessions = new Map(),
    attempts = new Map(),
    users = store.users,
    data = store.families;
  const legacy = path.join(root, "transfer.key");
  if (data.some((f) => !f.doctorId) && !fs.existsSync(legacy))
    fs.writeFileSync(legacy, token(), { mode: 0o600, flag: "wx" });
  const secure = process.env.SECURE_COOKIE === "1",
    cookie = { httpOnly: true, sameSite: "strict", secure, path: "/" };
  function visible(u, f) {
    return (
      !!u && (u.role === "doctor" ? f.doctorId === u.id : f.parentId === u.id)
    );
  }
  app.use((req, res, next) => {
    res.set({
      "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    const origin = req.get("origin");
    if (
      req.method === "POST" &&
      ((origin &&
        origin !== process.env.APP_ORIGIN &&
        origin !== req.protocol + "://" + req.get("host") &&
        !["http://localhost:5173", "http://127.0.0.1:5173"].includes(origin)) ||
        req.get("sec-fetch-site") === "cross-site")
    )
      return res.sendStatus(403);
    req.sid = hash(
      req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/)?.[1] ||
        "",
    );
    const session = sessions.get(req.sid);
    if (session?.until > Date.now())
      req.user = users.find((u) => u.id === session.uid);
    next();
  });
  setInterval(() => {
    for (const [k, v] of sessions) if (v.until < Date.now()) sessions.delete(k);
    for (const [k, v] of attempts) if (v.until < Date.now()) attempts.delete(k);
  }, 60000).unref();
  function view(req, res, extra = {}) {
    const u = req.user;
    if (!u) return res.json({ user: null, data: [] });
    schedule();
    const now = Date.now();
    const { id, first, last, role, avatar } = u;
    const families = data
      .filter((f) => visible(u, f))
      .map((f) => {
        const { invite, doctorId, parentId, ...rest } = f,
          d = users.find((x) => x.id === doctorId),
          p = users.find((x) => x.id === parentId);
        return {
          ...rest,
          parent: p ? name(p) : f.parent,
          doctor: name(d),
          linked: !!p,
          voice: role === "parent" ? f.voice : "",
          materials: role === "parent" ? f.materials || [] : [],
        };
      });
    res.json({
      user: { id, first, last, role, avatar },
      data: families,
      now,
      today: day(now),
      legacy: role === "doctor" && data.some((f) => !f.doctorId),
      ...extra,
    });
  }
  app.get("/api", (q, r) => view(q, r));
  app.use("/uploads", (req, res, next) => {
    const u = req.user,
      url = "/uploads" + req.path;
    deny(
      u &&
        "/" + path.basename(req.path) === req.path &&
        (u.avatar === url ||
          data.some(
            (f) =>
              visible(u, f) &&
              (f.lessons.some((l) => l.video === url) ||
                f.reports.some((r) => r.file === url) ||
                (u.role === "parent" &&
                  (f.voice === url ||
                    f.materials?.some((m) => m.file === url)))),
          )),
    );
    res.set(
      "Content-Security-Policy",
      "default-src 'none'; media-src 'self'; img-src 'self'",
    );
    res.sendFile(path.join(root, "uploads", path.basename(req.path)), {
      cacheControl: false,
    });
  });
  const auth = (q, r, next) => {
    need(q.user, "Қайта кіріңіз.", 401);
    next();
  };
  app.post(
    "/api/account/:action",
    (q, r, next) => {
      if (["login", "register"].includes(q.params.action)) {
        let a = attempts.get(q.ip);
        if (!a || a.until < Date.now())
          attempts.set(q.ip, (a = { until: Date.now() + 300000, n: 0 }));
        need(++a.n <= 60, "Бес минуттан соң қайталаңыз.", 429);
        next();
      } else auth(q, r, next);
    },
    upload.single("file"),
    (q, r) => {
      const b = q.body || {},
        a = q.params.action,
        u = q.user,
        avatar = inspect(q.file),
        first = str(b.first),
        last = str(b.last),
        login = contact(str(b.contact)),
        role = b.role;
      if (avatar)
        need(
          ["register", "profile"].includes(a) &&
            q.file.mimetype.startsWith("image/") &&
            q.file.size <= 5 * 1024 * 1024,
          "Сурет 5 МБ-тан аспауы керек.",
        );
      if (["register", "profile"].includes(a))
        need(
          first && last && first.length <= 60 && last.length <= 60,
          "Атыңыз бен тегіңізді енгізіңіз.",
        );
      let extra = {};
      if (["register", "login"].includes(a)) {
        need(
          ["doctor", "parent"].includes(role) &&
            (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login) ||
              /^\+?\d{7,15}$/.test(login)) &&
            typeof b.password === "string" &&
            b.password.length >= 8 &&
            b.password.length <= 256,
          "Поштаңызды немесе нөміріңізді тексеріңіз. Құпиясөз кемінде 8 таңбадан тұрсын.",
        );
        let user = users.find((x) => x.login === login && x.role === role);
        const salt = user?.salt || token(),
          key = scryptSync(b.password, salt, 64);
        if (a === "register") {
          need(!user, "Бұл рөлде мұндай тіркелгі бар.");
          user = {
            id: randomUUID(),
            first,
            last,
            avatar,
            login,
            role,
            salt,
            digest: key.toString("hex"),
          };
          users.push(user);
        } else
          need(
            user && timingSafeEqual(key, Buffer.from(user.digest, "hex")),
            "Кіру деректері қате.",
          );
        sessions.delete(q.sid);
        const raw = token(),
          maxAge = 12 * 3600000;
        sessions.set(hash(raw), { uid: user.id, until: Date.now() + maxAge });
        r.cookie("sid", raw, { ...cookie, maxAge });
        q.user = user;
      } else if (a === "logout") {
        sessions.delete(q.sid);
        r.clearCookie("sid", cookie);
        q.user = null;
      } else if (a === "profile") {
        Object.assign(u, { first, last, avatar: avatar || u.avatar });
      } else if (a === "join") {
        deny(u.role === "parent");
        const f = data.find(
          (x) =>
            !x.parentId &&
            x.invite?.until > Date.now() &&
            x.invite.digest === hash(str(b.code).toUpperCase()),
        );
        need(f, "Код қате, мерзімі өткен немесе қолданылған.");
        f.parentId = u.id;
        delete f.invite;
        extra.selected = f.id;
      } else {
        deny(u.role === "doctor");
        if (a === "transfer") {
          need(
            fs.existsSync(legacy) &&
              str(b.code) === fs.readFileSync(legacy, "utf8").trim(),
            "Көшіру кілті қате.",
          );
          for (const f of data) if (!f.doctorId) f.doctorId = u.id;
        } else if (a === "demo") {
          need(
            !data.some((f) => f.doctorId === u.id && f.sample),
            "Үлгі отбасылар қосылған.",
          );
          seed().forEach((f, i) =>
            data.push({
              ...f,
              parent:
                f.parent +
                " " +
                ["Серікқызы", "Омаров", "Әлімова", "Сағынов"][i],
              doctorId: u.id,
              sample: true,
            }),
          );
        } else if (a === "invite") {
          let f = data.find((x) => x.id === b.family);
          if (b.family) deny(f && visible(u, f) && !f.parentId);
          else {
            const child = str(b.child),
              age = Number(b.age);
            need(
              child && child.length <= 60,
              "Баланың атын енгізіңіз (60 таңбадан аспауы керек)."
            );
            need(
              str(b.age) && Number.isInteger(age) && age >= 0 && age <= 18,
              "Баланың жасы 0 мен 18 аралығында болуы керек."
            );
            f = {
              id: randomUUID(),
              doctorId: u.id,
              child,
              age,
              parent: "Шақыру жіберіңіз",
              role: "ата-ана",
              lessons: [],
              reports: [],
              messages: [],
              voice: "",
            };
            data.push(f);
          }
          const code = randomBytes(9).toString("hex").toUpperCase();
          f.invite = { digest: hash(code), until: Date.now() + 86400000 };
          extra = { code, selected: f.id };
        } else deny(false);
      }
      save();
      view(q, r, extra);
    },
  );
  app.use("/api/:family/:action", auth, (q, r, next) => {
    const f = data.find((x) => x.id === q.params.family),
      a = q.params.action;
    deny(
      visible(q.user, f) &&
        [
          "message",
          "summarize",
          ...(q.user.role === "doctor"
            ? ["lesson", "ping", "seen", "note", "action"]
            : [
                "voice",
                "open",
                "later",
                "done",
                "report",
                "add",
                "rename",
                "remove",
              ]),
        ].includes(a),
    );
    next();
  });
  return { view, inspect };
}
export function material(f, a, b, file, mime) {
  const list = (f.materials ??= []),
    title = str(b.title),
    url = str(b.url),
    body = str(b.body);
  if (a === "add") {
    need(
      title &&
        title.length <= 100 &&
        (file || url || body) &&
        !(file && url) &&
        (!url || (/^https?:\/\//i.test(url) && URL.canParse(url))),
      "Атауын және файлды, сілтемені немесе мәтінді енгізіңіз.",
    );
    list.push({ id: randomUUID(), title, url, body, file, mime });
  } else {
    const i = list.findIndex((x) => x.id === b.item);
    need(i >= 0, "Материал табылмады.");
    if (a === "rename") {
      need(title && title.length <= 100, "Атауын енгізіңіз (100 таңбадан аспауы керек).");
      list[i].title = title;
    } else return list.splice(i, 1)[0].file;
  }
}
