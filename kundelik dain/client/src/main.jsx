import { FileField } from "./Accounts";
import { Gate, Bar, Library } from "./Accounts";
import React, { useState as S, useEffect as E, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookHeart,
  Stethoscope,
  Users,
  Moon,
  BookOpen,
  ClipboardList,
  MessageCircle,
  Plus,
  Bell,
  Clock,
  ChevronDown,
  Check,
  CheckCircle,
  Send,
  X,
  Mic,
  Heart,
  Bot,
  FileText,
  Play,
  Sun,
  Search,
  CalendarDays,
} from "lucide-react";
import { Hero, Avatar, Tile } from "./Art";
import { Calm, Voice } from "./Sound";
import "./style.css";
const roles = ["Остеопат кабинеті", "Ата-ана кабинеті", "Тыныштық аймағы"],
  tabs = ["Массаж", "Есептер", "Хабарламалар", "Сенімді дауыс"];
const time = (t) =>
  new Date(t).toLocaleString("kk-KZ", {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const active = (f, now) => (f?.lessons || []).filter((l) => l.due && l.due <= now);

const parseInline = (text) => {
  if (!text) return "";
  // Handle bold **text** and __text__
  const parts = text.split(/(\*\*.*?\*\*|__.*?__)/);
  return parts.map((part, i) => {
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const Markdown = ({ text }) => {
  if (!text) return null;
  // Remove ACTION: strings from display
  const cleanText = text.replace(/ACTION:\s+[A-Z_]+\(.*\)/g, "").trim();
  const lines = cleanText.split("\n");
  const result = [];
  let list = null;

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (!trimmed && !list) {
      result.push(<div key={i} className="md-spacer" />);
      return;
    }

    // Header (allow 1-6 hashes, optional space)
    const hMatch = line.match(/^(#{1,6})\s*(.*)/);
    if (hMatch) {
      if (list) {
        result.push(<ul key={list.key}>{list.items}</ul>);
        list = null;
      }
      const level = hMatch[1].length;
      const content = parseInline(hMatch[2]);
      const Tag = `h${level}`;
      result.push(<Tag key={i}>{content}</Tag>);
      return;
    }

    // List item (allow -, *, + or 1.)
    const lMatch = line.match(/^([-*+])\s+(.*)/);
    if (lMatch) {
      if (!list) list = { items: [], key: i };
      list.items.push(<li key={i}>{parseInline(lMatch[2])}</li>);
      return;
    }

    // Handle end of list
    if (list && !lMatch) {
      result.push(<ul key={list.key}>{list.items}</ul>);
      list = null;
    }

    // Regular line
    if (trimmed) {
      result.push(
        <p key={i} className="md-p">
          {parseInline(line)}
        </p>
      );
    }
  });

  if (list) result.push(<ul key={list.key}>{list.items}</ul>);

  return <div className="markdown-body">{result}</div>;
};

const ActionConfirmation = ({ body, onConfirm }) => {
  const [done, setDone] = S(false);
  const match = body.match(/ACTION:\s+([A-Z_]+)\(([\s\S]*?)\)/);
  if (!match || done) return null;
  const action = match[1];
  const content = match[2].trim();
  let params = {};
  
  try {
    if (content.startsWith('{')) {
      params = JSON.parse(content);
    } else {
      const parts = content.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
      parts.forEach(p => {
        const idx = p.indexOf(':');
        if (idx === -1) return;
        const k = p.slice(0, idx).trim();
        const v = p.slice(idx + 1).trim().replace(/^"|"$/g, '');
        params[k] = v;
      });
    }
  } catch (e) { return null; }

  const label = action === "ASSIGN_EXERCISE" ? "Жаттығуды тағайындау" : "Отбасыны қосу";
  const desc = action === "ASSIGN_EXERCISE" ? params.title : params.child;

  return (
    <div className="action-confirm">
      <p><CheckCircle size={16} /> <b>{label}:</b> {desc}</p>
      <button className="primary mini" onClick={() => {
        onConfirm(action, params);
        setDone(true);
      }}>
        Растау және Орындау
      </button>
    </div>
  );
};

const AIWidget = ({ aiOpen, setAiOpen, f, s, aiLoading, send }) => {
  const aiChatRef = useRef();
  const isDoc = s?.user?.role === "doctor";
  const aiMessages = f?.messages?.filter(m => 
    m.from === "ai" || 
    m.from === "doctor_ai" || 
    (m.body && m.body.toLowerCase().startsWith("ai:")) ||
    (m.toAI === "true")
  ) || [];

  E(() => {
    if (aiOpen && aiChatRef.current) {
      aiChatRef.current.scrollTop = aiChatRef.current.scrollHeight;
    }
  }, [aiMessages.length, aiLoading, aiOpen]);

  if (!aiOpen) return null;

  if (!f)
    return (
      <div className="ai-widget">
        <div className="ai-header">
          <h3>
            <Bot className="gold-glow" /> AI Агент Көмекші
          </h3>
          <button onClick={() => setAiOpen(false)}>
            <X />
          </button>
        </div>
        <div className="ai-content" ref={aiChatRef}>
          <p className="ai-intro">
            {isDoc
              ? "AI көмекшіні пайдалану үшін алдымен бала (отбасы) қосыңыз: «Отбасын қосу» батырмасын басып, баланың атын және жасын енгізіңіз."
              : "AI көмекшіні пайдалану үшін алдымен баланы байланыстырыңыз: остеопаттан шақыру кодын алып, «Баланы байланыстыру» батырмасын басыңыз."}
          </p>
        </div>
      </div>
    );

  const actions = isDoc
    ? [
        { t: "Жаттығу ұсыну", q: "Осы балаға жарамды 3 жаттығу ұсыншы." },
        {
          t: "Тапсырма жазу",
          q: "Мойынға арналған жаттығуға тапсырма мәтінін дайындап бер.",
        },
        {
          t: "Даму есебі",
          q: "Баланың соңғы есептерін талдап, даму динамикасы туралы қорытынды жасашы.",
        },
        {
          t: "Кеңес беру",
          q: "Ата-анаға үй жағдайындағы күтім бойынша қандай кәсіби кеңес бере аламыз?",
        },
        {
          t: "Жаңа бала",
          q: "Жаңа бала қосуға көмектес (Аты: ..., Жасы: ...)",
        },
      ]
    : [
        {
          t: "Түсіндірме",
          q: "Берілген жаттығудың техникасын түсіндірші.",
        },
        { t: "Пайдасы", q: "Бұл жаттығудың балаға қандай пайдасы бар?" },
        { t: "Қауіпсіздік", q: "Жаттығу кезінде неге назар аудару керек?" },
      ];

  return (
    <div className="ai-widget">
      <div className="ai-header">
        <h3>
          <Bot className="gold-glow" /> AI Агент Көмекші
        </h3>
        <button onClick={() => setAiOpen(false)}>
          <X />
        </button>
      </div>
      <div className="ai-content" ref={aiChatRef}>
        {aiMessages.length === 0 ? (
          <p className="ai-intro">
            {isDoc
              ? "Остеопат көмекшісі. Мен сізге жаттығу таңдауға, жаңа бала қосуға және тапсырма жазуға көмектесемін."
              : "Ата-ана көмекшісі. Жаттығулар мен олардың орындалу техникасы туралы сұраңыз."}
          </p>
        ) : (
          <div className="ai-chat-history">
            {aiMessages.map((m, idx) => (
              <div key={idx} className={"bubble " + (m.from === "ai" || m.from === "doctor_ai" ? "ai-bubble" : "mine")}>
                <div className="bubble-content">
                  <small>{m.from === "ai" || m.from === "doctor_ai" ? "✨ AI Көмекші" : s.user.first} · {time(m.at)}</small>
                  <Markdown text={(m.body || "").startsWith("ai: ") ? m.body.slice(4) : m.body} />
                  {isDoc && (m.from === "ai" || m.from === "doctor_ai") && (m.body || "").includes("ACTION:") && (
                    <ActionConfirmation body={m.body} onConfirm={(action, params) => {
                      send("action", { action, params }, "Сәтті орындалды!");
                    }} />
                  )}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="bubble ai-bubble typing">
                <div className="bubble-content">
                  <small>✨ AI Көмекші жазуда...</small>
                  <div className="dots"><span></span><span></span><span></span></div>
                </div>
              </div>
            )}
          </div>
        )}
        
        <div className="ai-actions">
          <small style={{display:'block', marginBottom:'5px', color:'#718096'}}>Жылдам әрекеттер:</small>
          {actions.map((a) => (
            <button
              key={a.t}
              onClick={() => {
                send("message", {
                  body: "ai: " + a.q,
                  from: isDoc ? "doctor" : "parent",
                  toAI: "true"
                });
              }}
            >
              {a.t}
            </button>
          ))}
        </div>
      </div>
      <div className="ai-input-zone">
        <textarea
          placeholder="Сұрағыңызды жазыңыз..."
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              const val = e.target.value.trim();
              if (val) {
                send("message", {
                  body: "ai: " + val,
                  from: isDoc ? "doctor" : "parent",
                  toAI: "true"
                });
                e.target.value = "";
              }
            }
          }}
        />
        <button className="primary" onClick={(e) => {
          const area = e.currentTarget.previousSibling;
          const val = area.value.trim();
          if (val) {
            send("message", {
              body: "ai: " + val,
              from: isDoc ? "doctor" : "parent",
              toAI: "true"
            });
            area.value = "";
          }
        }}>Жіберу</button>
        <small>AI Көмекшімен сөйлесу</small>
      </div>
    </div>
  );
};

function App() {
  const [s, set] = S(null),
    [i, I] = S(0),
    [role, R] = S(0),
    [tab, T] = S(0),
    [open, O] = S(""),
    [modal, M] = S(false),
    [aiOpen, setAiOpen] = S(false),
    [aiMode, setAiMode] = S(false),
    [q, Q] = S(""),
    [msg, H] = S(""),
    [err, F] = S(""),
    [busy, B] = S(false),
    [aiLoading, setAiLoading] = S(false);
  const identity = useRef(),
    dialog = useRef(),
    timer = useRef(),
    seq = useRef(0),
    applied = useRef(0),
    prev = useRef(0);
  function tell(m) {
    H(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => H(""), 3400);
  }
  async function request(url = "/api", body) {
    const n = ++seq.current;
    try {
      const r = await fetch(url, body ? { method: "POST", body } : {}),
        v = await r.json();
      if (r.status === 401) set({ user: null, data: [] });
      if (!r.ok) throw Error(v.error || "Сұрау орындалмады.");
      if (n > applied.current && identity.current !== v.user?.id) {
        I(0);
        R(0);
        T(0);
        M(false);
        O("");
        Q("");
      }
      if (n > applied.current) {
        identity.current = v.user?.id;
        applied.current = n;
        set(v);
        F((old) => (body || old === "Сервермен байланыс үзілді." ? "" : old));
      }
      return v;
    } catch (e) {
      F(e.message.includes("fetch") ? "Сервермен байланыс үзілді." : e.message);
      if (body) setAiLoading(false);
      return null;
    }
  }
  E(() => {
    request();
    const t = setInterval(() => request(), 2000);
    return () => clearInterval(t);
  }, []);
  E(() => {
    if (modal) dialog.current?.showModal();
  }, [modal]);
  const chatRef = useRef();
  E(() => {
    if (tab === 2 && chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [tab, s?.data]);

  E(() => {
    const f = s?.data?.[i] || s?.data?.[0];
    const last = f?.messages?.slice(-1)[0];
    if (last && (last.from === "ai" || last.from === "doctor_ai")) {
      setAiLoading(false);
    }
  }, [s?.data, i]);

  if (!s) return <main>{err || "Жүктелуде…"}</main>;
  if (!s.user) return <Gate request={request} err={err} />;
  const actual = s.user.role === "parent" ? 1 : 0;
  const aiButton = (
    <button
      className="ai-btn-header-new"
      onClick={() => setAiOpen(!aiOpen)}
      title="AI Көмекшіні ашу"
    >
      <Bot className="gold-glow" /> <span>AI Көмекші</span>
    </button>
  );
  const bar = (
    <Bar
      key={s.user.id}
      s={s}
      f={s.data[i] || s.data[0]}
      request={request}
      select={select}
      err={err}
      aiButton={aiButton}
      reset={() => {
        reset();
        M(false);
        R(0);
      }}
      calm={() => T(2)}
    />
  );
  if (!s.data.length)
    return (
      <>
        {bar}
        <main>
          <section className="hero">
            <Hero />
            <div>
              <h1>Қош келдіңіз, {s.user.first}!</h1>
              <p>
                {actual
                  ? "Остеопаттан шақыру кодын алып, «Баланы байланыстыру» батырмасын басыңыз."
                  : "«Отбасын қосу» арқылы балаға жоспар жасаңыз немесе үлгі отбасыларды таңдаңыз."}
              </p>
            </div>
          </section>
        </main>
        <AIWidget
          aiOpen={aiOpen}
          setAiOpen={setAiOpen}
          f={null}
          s={s}
          aiLoading={aiLoading}
          send={send}
        />
      </>
    );
  const f = s.data[i] || s.data[0],
    parent = actual === 1,
    rem = active(f, s.now),
    unread = (g) => g.reports.filter((r) => !r.seen).length,
    done = (l) =>
      f.reports.some(
        (r) =>
          r.lesson === l.id &&
          r.done &&
          new Date(Date.parse(r.at) + 18000000)
            .toISOString()
            .startsWith(s.today),
      ),
    count = f.lessons.filter(done).length;

  async function send(a, o = {}, m = "Сақталды", family = f?.id) {
    const b = o instanceof FormData ? o : new FormData();
    if (b !== o) {
      for (const [k, v] of Object.entries(o)) {
        b.set(k, typeof v === 'object' && v !== null ? JSON.stringify(v) : v);
      }
    }
    B(true);
    if (b.get("body")?.toLowerCase().startsWith("ai:")) setAiLoading(true);
    const url = family ? "/api/" + family + "/" + a : "/api/account/action"; // Fallback for no family
    const v = await request(url, b);
    B(false);
    if (v && m) tell(m);
    return v;
  }
  function reset() {
    T(0);
    O("");
    Q("");
    F("");
    H("");
  }
  function form(a, extra = {}, m, after) {
    return async (e) => {
      e.preventDefault();
      const el = e.currentTarget,
        b = new FormData(el);
      if (!b.get("file")?.size) b.delete("file");
      for (const [k, v] of Object.entries(extra)) b.set(k, v);
      if (await send(a, b, m)) {
        el.reset();
        after?.();
      }
    };
  }
  function select(j) {
    I(j);
    reset();
  }
  function go(l) {
    send("open", { lesson: l.id }, "");
    T(0);
    O(l.id);
    setTimeout(
      () => document.getElementById(l.id)?.scrollIntoView({ block: "start" }),
      50,
    );
  }
  const picker = (
    <select
      aria-label="Отбасын таңдау"
      value={i}
      onChange={(e) => select(+e.target.value)}
    >
      {s.data.map((g, j) => (
        <option key={g.id} value={j}>
          {g.parent} · {g.child}
        </option>
      ))}
    </select>
  );
  if (role === 2)
    return (
      <Calm
        key={f.id}
        f={f}
        picker={picker}
        back={() => R(0)}
        library={parent && <Library f={f} send={send} err={err} />}
      />
    );
  return (
    <>
      {bar}
      <main>
        <section className="hero">
          <Hero />
          <div>
            <b className="eyebrow">
              <Sun /> {parent ? "БІРГЕ ӨСЕМІЗ" : "МАМАН КАБИНЕТІ"}
            </b>
            <h1>Сәлеметсіз бе, {s.user.first}!</h1>
            <p>
              {parent
                ? "Массаж жоспарын қарап, балаңыздың көңіл күйін белгілеңіз."
                : "Үй массажын жоспарлап, баланың өзін қалай сезінгенін бақылаңыз."}
            </p>
          </div>
        </section>
        {err && <p role="alert">{err}</p>}
        {msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
        <div className="layout">
          <aside>
            <div className="panel families">
              <h2>
                <Users /> Отбасылар{" "}
                <small className="badge">{s.data.length}</small>
              </h2>
              <label className="search">
                <Search />
                <input
                  placeholder="Іздеу"
                  aria-label="Отбасын іздеу"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              {s.data.map(
                (g, j) =>
                  (g.child + " " + g.parent)
                    .toLowerCase()
                    .includes(q.toLowerCase()) && (
                    <button
                      className="family"
                      aria-pressed={i === j}
                      key={j}
                      onClick={() => select(j)}
                    >
                      <Avatar n={j % 4} />
                      <span>
                        <strong>
                          {g.child}, {g.age} жас
                        </strong>
                        <small>
                          {g.parent} · {g.role}
                        </small>
                      </span>
                      {active(g, s.now).length > 0 && (
                        <Bell
                          className="gold"
                          aria-label="Белсенді еске салу"
                        />
                      )}
                      {!parent && !!unread(g) && (
                        <b className="dot" title="Жаңа есептер">
                          {unread(g)}
                        </b>
                      )}
                    </button>
                  ),
              )}
            </div>
            <p className="fine">
              <Heart /> Күнделік дәрігерді алмастырмайды және диагноз қоймайды.
            </p>
          </aside>
          <div key={role + "-" + i} className="min-w-0">
            {parent && (
              <section className="rem" aria-live="polite">
                <h2>
                  <Bell /> Еске салу
                </h2>
                {!f.lessons.some((l) => l.due) && (
                  <p>Қазір белсенді еске салу жоқ.</p>
                )}
                {f.lessons
                  .filter((l) => l.due)
                  .map((l) => (
                    <div key={l.id}>
                      <strong>{l.title}</strong>
                      {l.due <= s.now && (
                        <small>{time(l.due)} · Алматы уақыты</small>
                      )}
                      {rem.includes(l) ? (
                        <div className="row">
                          <button className="primary" onClick={() => go(l)}>
                            Қазір орындау
                          </button>
                          <button
                            onClick={() =>
                              send(
                                "later",
                                { lesson: l.id },
                                "10 минутқа кейінге қалдырылды",
                              )
                            }
                          >
                            10 минуттан кейін еске салу
                          </button>
                          <button
                            onClick={() =>
                              send("done", { lesson: l.id }, "Массаж аяқталды!")
                            }
                          >
                            Орындалды деп белгілеу
                          </button>
                        </div>
                      ) : (
                        <p>Кейінге қалдырылды · {time(l.due)}</p>
                      )}
                    </div>
                  ))}
              </section>
            )}
            <section className="panel detail">
              <div className="profile">
                <Avatar n={i % 4} />
                <div>
                  <h2>
                    {f.child}, {f.age} жас
                  </h2>
                  <p>
                    {f.parent} · {f.role}
                  </p>
                </div>
                <div className="progress">
                  <small>
                    Бүгін орындалды{" "}
                    <b>
                      {count}/{(f.lessons || []).length}
                    </b>
                  </small>
                  <progress
                    value={count}
                    aria-label="Бүгінгі нәтиже"
                    max={(f.lessons || []).length || 1}
                  />
                </div>
              </div>
              <div className="tabs">
                {tabs.slice(0, parent ? 4 : 3).map((t, j) => {
                  const Icon = [BookOpen, ClipboardList, MessageCircle, Mic][j];
                  return (
                    <button
                      key={j}
                      aria-pressed={tab === j}
                      onClick={() => {
                        T(j);
                        if (j === 1 && !parent) send("seen", {}, "");
                      }}
                    >
                      <Icon />
                      {t}
                      {j === 1 && !parent && !!unread(f) && (
                        <b className="dot">{unread(f)}</b>
                      )}
                    </button>
                  );
                })}
              </div>
              {tab === 0 && (
                <>
                  <div className="heading">
                    <h2>Үй массажының жоспары</h2>
                    {!parent && (
                      <button className="primary" onClick={() => M(true)}>
                        <Plus /> Массаж қосу
                      </button>
                    )}
                  </div>
                  {!f.lessons.length && <p>Әзірге массаж жоспары жоқ.</p>}
                  {f.lessons.map((l) => (
                    <article
                      key={l.id}
                      id={l.id}
                      className={open === l.id ? "expanded" : ""}
                    >
                      <button
                        className="lesson"
                        aria-expanded={open === l.id}
                        onClick={() => O(open === l.id ? "" : l.id)}
                      >
                        <Tile art={l.art} />
                        <span>
                          <strong>{l.title}</strong>
                          {(l.zone || l.minutes) && (
                            <small className="zone">
                              {[l.zone, l.minutes && l.minutes + " мин"]
                                .filter(Boolean)
                                .join(" · ")}
                            </small>
                          )}
                          <small>
                            <Clock /> Күн сайын · {l.times.join(" және ")}
                          </small>
                        </span>
                        <em className={rem.includes(l) ? "pending" : ""}>
                          {rem.includes(l) ? (
                            <>
                              <Bell /> Еске салу
                            </>
                          ) : done(l) ? (
                            <>
                              <Check /> Орындалды
                            </>
                          ) : l.due ? (
                            "Кейінге қалды"
                          ) : (
                            "Жоспарда"
                          )}
                        </em>
                        <ChevronDown
                          className={open === l.id ? "rotate-180" : ""}
                        />
                      </button>
                      {open === l.id && (
                        <div className="inside">
                          <h3>Остеопат көрсеткен тәсіл</h3>
                          <p>{l.body}</p>
                          <small>
                            Тек балаға жеке көрсетілген тәсілді қолданыңыз.
                            Балаға жайсыз болса, тоқтатыңыз.
                          </small>
                          <small>Алматы уақыты · {l.times.join(", ")}</small>
                          {l.note && <Note text={l.note} />}
                          {l.video === "/massage.mp4" && (
                            <strong>Ойыншықпен көрсетілген жалпы мысал</strong>
                          )}
                          {l.video.startsWith("/") ? (
                            <video
                              controls
                              playsInline
                              preload="metadata"
                              src={l.video}
                            />
                          ) : (
                            <a href={l.video} target="_blank" rel="noreferrer">
                              <Play /> Бейнемысалды ашу
                            </a>
                          )}
                          {parent ? (
                            <>
                              <button
                                className="primary"
                                onClick={() =>
                                  send(
                                    "done",
                                    { lesson: l.id },
                                    "Массаж аяқталды!",
                                  )
                                }
                              >
                                <Check /> Орындалды деп белгілеу
                              </button>
                              <form
                                onSubmit={form(
                                  "report",
                                  { lesson: l.id },
                                  "Есеп остеопатқа жіберілді",
                                  () => T(1),
                                )}
                              >
                                <h3>Массаж туралы есеп</h3>
                                <label>
                                  Бала өзін қалай сезінді?
                                  <select name="comfort">
                                    <option value="">Таңдаңыз</option>
                                    <option>Жайлы болды</option>
                                    <option>Үзіліс сұрады</option>
                                    <option>Жайсыз болды, тоқтаттық</option>
                                  </select>
                                </label>
                                <label>
                                  Пікір немесе файл қосыңыз
                                  <textarea
                                    name="body"
                                    placeholder="Массаж кезінде бала өзін қалай сезінді?"
                                  />
                                </label>
                                <label>
                                  Фото немесе бейне · 100 МБ дейін
                                  <FileField
                                    type="file"
                                    name="file"
                                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                                  />
                                </label>
                                <button disabled={busy}>
                                  <Send /> Есеп жіберу
                                </button>
                              </form>
                            </>
                          ) : (
                            <button
                              onClick={() =>
                                send(
                                  "ping",
                                  { lesson: l.id },
                                  "Еске салу іске қосылды",
                                )
                              }
                            >
                              <Bell /> Қазір еске салу
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </>
              )}
              {tab === 1 && (
                <>
                  <h2>Массаж есептері</h2>
                  {!f.reports.length && "Әзірге есеп жоқ."}
                  {f.reports.map((r) => (
                    <article className="inside" key={r.id}>
                      <h3>{f.lessons.find((l) => l.id === r.lesson)?.title || "Жойылған жаттығу"}</h3>
                      <small>
                        {time(r.at)} ·{" "}
                        {r.done ? "Орындалды" : "Ата-ананың есебі"}
                      </small>
                      {r.comfort && <strong>Баланың күйі · {r.comfort}</strong>}
                      <p>{r.body}</p>
                      {r.file &&
                        (r.mime.startsWith("image") ? (
                          <img src={r.file} alt="Массаж фотосы" />
                        ) : (
                          <video controls src={r.file} />
                        ))}
                      {r.file && (
                        <a href={r.file} download>
                          Файлды жүктеу
                        </a>
                      )}
                      {r.note && <Note text={r.note} />}
                      {!parent && (
                        <form
                          onSubmit={form(
                            "note",
                            { report: r.id },
                            "Ескертпе сақталды",
                          )}
                        >
                          <label>
                            Остеопат ескертпесі
                            <input
                              required
                              name="body"
                              placeholder={
                                r.note
                                  ? "Ескертпені жаңарту"
                                  : "Ата-анаға ұсыныс жазыңыз"
                              }
                            />
                          </label>
                          <button disabled={busy}>Сақтау</button>
                        </form>
                      )}
                    </article>
                  ))}
                </>
              )}
              {tab === 2 && (
                <div className="chat-container">
                  <div className="heading">
                    <h2>{parent ? "Остеопат " + f.doctor : f.parent}</h2>
                    <div className="chat-status">
                      <span className="dot online"></span> Онлайн
                    </div>
                  </div>
                  <div className="chat" ref={chatRef}>
                    {f.messages.filter(m => m.from === "parent" || m.from === "doctor").length === 0 && (
                      <div className="chat-empty">
                        <MessageCircle />
                        <p>Әзірге хабарламалар жоқ</p>
                      </div>
                    )}
                    {f.messages.filter(m => m.from === "parent" || m.from === "doctor").map((m, j) => (
                      <div
                        key={j}
                        className={
                          "bubble " +
                          ((m.from === "parent" && parent) ||
                          (m.from === "doctor" && !parent)
                            ? "mine"
                            : "")
                        }
                      >
                        <div className="bubble-content">
                          <small>
                            {m.from === "parent"
                              ? f.parent
                              : f.doctor}{" "}
                            · {time(m.at)}
                          </small>
                          <Markdown text={m.body} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <form
                    className="chat-form"
                    onSubmit={form(
                      "message",
                      { from: parent ? "parent" : "doctor" },
                      "Жіберілді",
                    )}
                  >
                    <input
                      name="body"
                      required
                      autoComplete="off"
                      aria-label="Хабарлама"
                      placeholder="Хабарлама жазыңыз..."
                    />
                    <button className="primary send-btn" disabled={busy}>
                      <Send />
                    </button>
                  </form>
                </div>
              )}
              {tab === 3 && <Voice f={f} send={send} />}
            </section>
          </div>
        </div>
      </main>
      {modal && (
        <dialog ref={dialog} onCancel={() => M(false)}>
          <div className="heading">
            <h2>Жаңа массаж · {f.child}</h2>
            <button aria-label="Жабу" onClick={() => M(false)}>
              <X />
            </button>
          </div>
          <form onSubmit={form("lesson", {}, "Массаж қосылды", () => M(false))}>
            <label>
              Массаж атауы
              <input name="title" required autoFocus />
            </label>
            <div className="fields">
              <label>
                Дене бөлігі
                <input name="zone" placeholder="Мысалы, алақан" required />
              </label>
              <label>
                Ұзақтығы (мин)
                <input
                  name="minutes"
                  type="number"
                  min="1"
                  max="180"
                  required
                />
              </label>
            </div>
            <label>
              Қабылдауда көрсетілген тәсіл
              <textarea name="body" required />
            </label>
            <label>
              Остеопаттың жеке бейнесі · 100 МБ дейін
              <FileField
                type="file"
                name="file"
                accept="video/mp4,video/webm,video/quicktime"
              />
            </label>
            <label>
              Немесе бейне сілтемесі
              <input type="url" name="video" placeholder="https://" />
              <small>
                Файлға басымдық беріледі. Екеуі де бос болса, ойыншықпен
                түсірілген жалпы мысал көрсетіледі.
              </small>
            </label>
            <label>
              Күн сайын · Алматы уақыты
              <input name="times" required defaultValue="10:00, 18:00" />
              <small>Уақытты үтірмен бөліңіз.</small>
            </label>
            <label>
              Остеопат ескертпесі
              <textarea name="note" />
            </label>
            <label className="row">
              <input type="checkbox" name="instant" /> Қазір де еске салу
            </label>
            {err && <p role="alert">{err}</p>}
            <button disabled={busy} className="primary">
              Массажды сақтау
            </button>
          </form>
        </dialog>
      )}
      <AIWidget aiOpen={aiOpen} setAiOpen={setAiOpen} f={f} s={s} aiLoading={aiLoading} send={send} />
    </>
  );
}
function Note({ text }) {
  return (
    <div className="note">
      <strong>Остеопат ескертпесі</strong>
      <p>{text}</p>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
