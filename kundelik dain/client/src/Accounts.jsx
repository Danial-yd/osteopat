import React, { useState as S, useRef, useEffect } from "react";
import {
  Stethoscope,
  Users,
  Heart,
  Music,
  BookOpen,
  Link,
  Plus,
  X,
  Moon,
  Info,
} from "lucide-react";
import { Hero, Avatar } from "./Art";
export function Box({ title, close, children }) {
  const d = useRef();
  useEffect(() => {
    d.current.showModal();
  }, []);
  return (
    <dialog aria-label={title} ref={d} onCancel={close}>
      <div className="heading">
        <h2>{title}</h2>
        <button aria-label="Жабу" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function fields(u) {
  return (
    <>
      <div className="fields">
        <label>
          Аты
          <input
            required
            maxLength={60}
            name="first"
            autoComplete="given-name"
            defaultValue={u?.first}
          />
        </label>
        <label>
          Тегі
          <input
            required
            maxLength={60}
            name="last"
            autoComplete="family-name"
            defaultValue={u?.last}
          />
        </label>
      </div>
      <label>
        Профиль суреті · міндетті емес
        <FileField
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp"
        />
        <small>JPG, PNG немесе WebP · 5 МБ дейін</small>
      </label>
    </>
  );
}
function portrait(u) {
  if (!u) return null;
  const first = u.first || "";
  const last = u.last || "";
  const initials = (first[0] || "") + (last[0] || "");
  return u.avatar ? (
    <img className="portrait" alt="" src={u.avatar} />
  ) : (
    <span className="portrait">{initials.toUpperCase() || "?"}</span>
  );
}
function About() {
  return (
    <div className="story">
      <Hero />
      <h3>«Остеопат пен Ата-ана» күнделігі</h3>
      <p>
        Қабылдаудан кейін үйде сұрақ туындауы қалыпты. Күнделік ерекше
        қажеттіліктері бар балалардың отбасыларына маманмен байланыста болуға
        көмектеседі.
      </p>
      <h3>Үйде жоспарға қайта оралыңыз</h3>
      <p>
        Остеопат әр балаға жеке жоспар құрып, бейне мен ескертпе қосады. Ата-ана
        массаж уақытын көріп, қажет болса еске салуды кейінге қалдырады.
      </p>
      <h3>Баланың көңіл күйін ескеріңіз</h3>
      <p>
        Үзіліс керек болды ма? Есепке пікір, фото немесе бейне қосып, маманға
        сұрақ қойыңыз. Жауабын күнделіктен оқи аласыз.
      </p>
      <h3>Бала өзіне таныс дүниені таңдайды</h3>
      <p>
        «Тыныштық аймағында» сүйікті әуенді, ойын суретін немесе жақын адамның
        дауысын бірге ашуға болады.
      </p>
      <p className="note">
        Күнделік диагноз қоймайды, ем тағайындамайды және маман кеңесін
        алмастырмайды.
      </p>
    </div>
  );
}
function submit(fn) {
  return (e) => {
    e.preventDefault();
    const b = new FormData(e.currentTarget);
    if (!b.get("file")?.size) b.delete("file");
    fn(b, e.currentTarget);
  };
}
export function Gate({ request, err }) {
  const [r, R] = S(""),
    [reg, G] = S(true),
    [about, A] = S(false),
    [busy, B] = S(false);
  return (
    <main className="gate">
      <section className="panel">
        <div className="story">
          <Hero />
        </div>
        <small>«Остеопат пен Ата-ана» күнделігі</small>
        <h1>{!r ? "Сіз кімсіз?" : r === "doctor" ? "Остеопат" : "Ата-ана"}</h1>
        {!r ? (
          <>
            <p>Күнделікті ашу үшін өз рөліңізді таңдаңыз.</p>
            <div className="choices">
              <button onClick={() => R("doctor")}>
                <Avatar n={0} />
                <Stethoscope />
                Остеопат
              </button>
              <button onClick={() => R("parent")}>
                <Avatar n={1} />
                <Users />
                Ата-ана
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="row">
              <button aria-pressed={reg} onClick={() => G(true)}>
                Тіркелу
              </button>
              <button aria-pressed={!reg} onClick={() => G(false)}>
                Кіру
              </button>
            </div>
            <form
              key={r + reg}
              onSubmit={submit(async (b) => {
                B(true);
                b.set("role", r);
                await request(
                  "/api/account/" + (reg ? "register" : "login"),
                  b,
                );
                B(false);
              })}
            >
              {reg && fields()}
              <label>
                Электрондық пошта немесе телефон
                <input required name="contact" autoComplete="username" />
              </label>
              <label>
                Құпиясөз · кемінде 8 таңба
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={256}
                  autoComplete={reg ? "new-password" : "current-password"}
                />
              </label>
              {err && <p role="alert">{err}</p>}
              <button disabled={busy} className="primary">
                {reg ? "Тіркелу" : "Жүйеге кіру"}
              </button>
            </form>
            <button onClick={() => R("")}>Рөлді өзгерту</button>
          </>
        )}
        <button onClick={() => A(true)}>
          <Info />
          Біз жайлы
        </button>
      </section>
      {about && (
        <Box title="Біз жайлы" close={() => A(false)}>
          <About />
        </Box>
      )}
    </main>
  );
}
export function Bar({ s, f, request, select, calm, err, reset, aiButton }) {
  const u = s.user,
    p = u.role === "parent",
    [page, P] = S(""),
    [code, C] = S(""),
    [busy, B] = S(false);
  function show(x) {
    P(x);
    C("");
    reset();
  }
  async function act(a, b = new FormData()) {
    B(true);
    const v = await request("/api/account/" + a, b);
    B(false);
    if (!v) return;
    if (v.selected) select(v.data.findIndex((g) => g.id === v.selected));
    if (v.code) C(v.code);
    else show("");
  }
  const title = p ? "Баланы байланыстыру" : "Отбасын қосу";
  return (
    <>
      <header>
        <div className="bar">
          <nav>
            <strong>{p ? "Ата-ана кабинеті" : "Остеопат кабинеті"}</strong>
            <button disabled={!f} onClick={calm}>
              <Moon />
              Тыныштық аймағы
            </button>
            <button onClick={() => show("Біз жайлы")}>
              <Info />
              Біз жайлы
            </button>
          </nav>
          <div className="bar-right">
            {aiButton}
            <button className="identity" onClick={() => show("Жеке профиль")}>
              {u.first} {u.last}
              {portrait(u)}
            </button>
          </div>
        </div>
      </header>
      <div className="connect">
        <button onClick={() => show(title)}>
          <Plus />
          {title}
        </button>
        {!p && f && !f.linked && (
          <button onClick={() => show("Ата-ананы шақыру")}>
            Ата-ананы шақыру
          </button>
        )}
      </div>
      {page && (
        <Box title={page} close={() => show("")}>
          {page === "Біз жайлы" ? (
            <About />
          ) : page === "Жеке профиль" ? (
            <>
              <form onSubmit={submit((b) => act("profile", b))}>
                {portrait(u)}
                {fields(u)}
                <button disabled={busy} className="primary">
                  Сақтау
                </button>
              </form>
              <button onClick={() => act("logout")}>Жүйеден шығу</button>
            </>
          ) : code ? (
            <div aria-live="polite">
              <p>
                Осы кодты баланың ата-анасына жеке жіберіңіз. Код бір рет
                қолданылады және 24 сағат жарамды.
              </p>
              <output>{code}</output>
              <p>
                Ата-ана өз кабинетінде «Баланы байланыстыру» батырмасын басып,
                кодты енгізеді.
              </p>
            </div>
          ) : p ? (
            <form onSubmit={submit((b) => act("join", b))}>
              <label>
                Остеопат берген шақыру коды
                <input required name="code" autoComplete="off" />
              </label>
              <button disabled={busy} className="primary">
                Байланыстыру
              </button>
            </form>
          ) : page !== title ? (
            <form onSubmit={submit((b) => act("invite", b))}>
              <p>
                {f.child}, {f.age} жас. Жаңа код бұрынғы кодты жарамсыз етеді.
              </p>
              <input type="hidden" name="family" value={f.id} />
              <button disabled={busy}>Код жасау</button>
            </form>
          ) : (
            <>
              <form onSubmit={submit((b) => act("invite", b))}>
                <label>
                  Баланың аты
                  <input name="child" required />
                </label>
                <label>
                  Жасы
                  <input name="age" type="number" min="0" max="18" required />
                </label>
                <button disabled={busy} className="primary">
                  Қосу және шақыру кодын алу
                </button>
              </form>
              <button disabled={busy} onClick={() => act("demo")}>
                Үлгі отбасыларды қосу
              </button>
              {s.legacy && (
                <details>
                  <summary>Бұрынғы күнделікті көшіру</summary>
                  <form onSubmit={submit((b) => act("transfer", b))}>
                    <label>
                      Осы компьютердегі көшіру кілті
                      <input name="code" type="password" required />
                    </label>
                    <button>Бұрынғы отбасыларды кабинетіме қосу</button>
                  </form>
                </details>
              )}
            </>
          )}
          {err && <p role="alert">{err}</p>}
        </Box>
      )}
    </>
  );
}
export function Library({ f, send, err }) {
  const [edit, E] = S(false),
    [open, O] = S(""),
    [busy, B] = S(false),
    m = f.materials.find((x) => x.id === open);
  async function save(a, b, el) {
    B(true);
    const ok = await send(a, b, "");
    B(false);
    if (ok) {
      el?.reset();
      E(false);
      O(
        a === "rename"
          ? open
          : a === "remove"
            ? ""
            : ok.data.find((x) => x.id === f.id)?.materials.at(-1)?.id || "",
      );
    }
  }
  return (
    <section className="library panel">
      <div className="heading">
        <h2>
          <Heart />
          Балаға ұнайтындар
        </h2>
        <button aria-expanded={edit} onClick={() => E(!edit)}>
          {edit ? "Жабу" : "Басқару"}
        </button>
      </div>
      {edit && (
        <form onSubmit={submit((b, el) => save("add", b, el))}>
          <label>
            Атауы
            <input name="title" required maxLength={100} />
          </label>
          <label>
            Музыка, бейне немесе ойын суреті
            <FileField
              name="file"
              type="file"
              accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
            />
            <small>
              MP3, M4A, OGG, WAV, MP4, MOV, WebM, JPG, PNG, WebP · 100 МБ дейін
            </small>
          </label>
          <label>
            Немесе сілтеме
            <input name="url" type="url" placeholder="https://" />
          </label>
          <label>
            Ойын шарты немесе күн тәртібі
            <textarea name="body" />
          </label>
          <button className="primary" disabled={busy}>
            Материал қосу
          </button>
        </form>
      )}
      {!f.materials.length && (
        <p>
          Сүйікті әнді, бейнені немесе ойынды қосу үшін «Басқару» батырмасын
          басыңыз.
        </p>
      )}
      <div className="shelf">
        {f.materials.map((x) => (
          <button
            key={x.id}
            aria-pressed={open === x.id}
            onClick={() => O(open === x.id ? "" : x.id)}
          >
            {x.mime.startsWith("image") ? (
              <img alt="" src={x.file} />
            ) : x.mime.startsWith("video") ? (
              <video
                muted
                preload="metadata"
                aria-hidden="true"
                src={x.file + "#t=0.1"}
              />
            ) : x.file ? (
              <Music />
            ) : x.url ? (
              <Link />
            ) : (
              <BookOpen />
            )}
            {x.title}
          </button>
        ))}
      </div>
      {m && (
        <div key={m.id} className="inside">
          <h3>{m.title}</h3>
          {m.file &&
            (m.mime.startsWith("image") ? (
              <img src={m.file} alt={m.title} />
            ) : m.mime.startsWith("audio") ? (
              <audio aria-label={m.title} controls src={m.file} />
            ) : (
              <video aria-label={m.title} controls playsInline src={m.file} />
            ))}
          {m.url && (
            <a href={m.url} target="_blank" rel="noreferrer">
              Сілтемені ашу ↗
            </a>
          )}
          <p>{m.body}</p>
          {edit && (
            <>
              <form onSubmit={submit((b) => save("rename", b))}>
                <input type="hidden" name="item" value={m.id} />
                <label>
                  Жаңа атау
                  <input
                    name="title"
                    defaultValue={m.title}
                    required
                    maxLength={100}
                  />
                </label>
                <button disabled={busy}>Атауын сақтау</button>
              </form>
              <button
                disabled={busy}
                onClick={() =>
                  confirm("Осы материалды өшіресіз бе?") &&
                  save("remove", { item: m.id })
                }
              >
                Өшіру
              </button>
            </>
          )}
        </div>
      )}
      {err && <p role="alert">{err}</p>}
    </section>
  );
}

export function FileField(props) {
  const [name, N] = S(""),
    ref = useRef();
  useEffect(() => {
    const form = ref.current.form,
      clear = () => N("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);
  return (
    <span className="filePick">
      <input
        {...props}
        ref={ref}
        onChange={(e) => N(e.target.files[0]?.name || "")}
      />
      <span>Файл таңдау</span>
      <small aria-live="polite">{name || "Файл таңдалмады"}</small>
    </span>
  );
}
