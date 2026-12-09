import React, { useEffect as E, useRef as Ref, useState as S } from "react";
import { Mic, Phone, Volume2, X, Maximize, Heart } from "lucide-react";
import { Animal, Face } from "./Art";
export function Voice({ f, send }) {
  const rec = Ref(),
    alive = Ref(true),
    [on, O] = S(false),
    [err, F] = S(""),
    [pending, P] = S(false);
  E(
    () => () => {
      alive.current = false;
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function start() {
    F("");
    P(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = (rec.current = new MediaRecorder(stream)),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        O(false);
        if (!alive.current) return;
        const b = new FormData();
        b.set("file", new Blob(chunks, { type: r.mimeType }), "dauys");
        P(true);
        await send("voice", b, "Дауыс сақталды");
        P(false);
      };
      r.start();
      O(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      F("Микрофонға рұқсат беріп, браузерді тексеріңіз.");
    } finally {
      P(false);
    }
  }
  return (
    <div className="inside">
      <h2>Сенімді дауыс</h2>
      <p>Балаңызға жылы сөз айтыңыз. Жаңа жазба бұрынғысын ауыстырады.</p>
      {f.voice && <audio controls src={f.voice} />}
      <button
        className="primary"
        disabled={pending}
        onClick={on ? () => rec.current.stop() : start}
      >
        <Mic />
        {on ? "Тоқтату және сақтау" : "Дауыс жазу"}
      </button>
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
const names = ["Теңіз толқыны", "Жұлдызды түн", "Тыныс алу шеңбері"];
export function Calm({ f, picker, back, library }) {
  const [n, N] = S(0),
    [sound, Snd] = S(false),
    [call, C] = S(0),
    [err, F] = S(""),
    [volume, V] = S(40),
    gain = Ref(),
    ctx = Ref(),
    audio = Ref();
  function stop() {
    ctx.current?.close();
    ctx.current = null;
    Snd(false);
  }
  E(
    () => () => {
      ctx.current?.close();
    },
    [],
  );
  async function music() {
    if (ctx.current) return stop();
    try {
      const c = (ctx.current = new AudioContext()),
        g = (gain.current = c.createGain());
      g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.0006 * volume, c.currentTime + 2);
      g.connect(c.destination);
      if (n === 0) {
        const b = c.createBuffer(1, c.sampleRate * 5, c.sampleRate),
          d = b.getChannelData(0);
        let v = 0;
        for (let i = 0; i < d.length; i++) {
          v = 0.96 * v + 0.18 * (Math.random() - 0.5);
          d[i] = v * 4 * (1 - Math.cos((2 * Math.PI * i) / d.length));
        }
        const src = c.createBufferSource();
        src.buffer = b;
        src.loop = true;
        src.connect(g);
        src.start();
      } else
        for (const hz of n === 1 ? [196, 293.66, 392] : [174.61, 261.63]) {
          const o = c.createOscillator();
          o.frequency.value = hz;
          o.connect(g);
          o.start();
        }
      await c.resume();
      Snd(true);
    } catch {
      stop();
      F("Дыбысты қосу мүмкін болмады.");
    }
  }
  function play() {
    audio.current.currentTime = 0;
    audio.current.play().catch(() => F("Жазбаны ойнату мүмкін болмады."));
  }
  function end() {
    audio.current?.pause();
    C(0);
  }
  return (
    <div className={"calm scene" + n}>
      <div className="row">
        <button
          onClick={() => {
            document.fullscreenElement && document.exitFullscreen();
            back();
          }}
        >
          <X /> Шығу
        </button>
        {picker}
        <button
          aria-label="Толық экран"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement
                  .requestFullscreen?.()
                  .catch(() => F("Толық экран қолжетімсіз."))
          }
        >
          <Maximize />
        </button>
      </div>
      <h1>Тыныштық аймағы</h1>
      <div className="row">
        {names.map((x, j) => (
          <button
            key={j}
            aria-pressed={n === j}
            onClick={() => {
              stop();
              N(j);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {sound && (
        <label>
          Фондық дыбыс деңгейі
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              V(v);
              const g = gain.current.gain,
                t = ctx.current.currentTime;
              g.cancelScheduledValues(t);
              g.setTargetAtTime(v * 0.0006, t, 0.1);
            }}
          />
        </label>
      )}
      {library}
      <div className="stage">
        {call ? (
          <>
            <svg viewBox="0 0 100 100">
              <Animal n={1} />
            </svg>
            <h2>
              {f.parent} ·{" "}
              {call === 1 ? "Қоңырау шалып жатыр" : "Сенімен біргемін!"}
            </h2>
            <p>Ойын қоңырауы</p>
            <div className="row">
              {call === 1 && (
                <button
                  onClick={() => {
                    C(2);
                    if (f.voice) play();
                  }}
                >
                  Қабылдау
                </button>
              )}
              <button onClick={end}>Аяқтау</button>
            </div>
          </>
        ) : (
          <>
            {n === 1 && <div className="stars">✦　　 ·　　 ✧　　 ·　　 ✦</div>}
            <svg
              className={n === 2 ? "breathe" : "float"}
              viewBox="0 0 110 110"
            >
              <circle
                cx="55"
                cy="55"
                r="46"
                fill={["#ffda8e", "#fff0b7", "#a0d6bd"][n]}
              />
              <Face x={55} y={55} />
            </svg>
            {n === 0 && (
              <svg className="waves" viewBox="0 0 800 120">
                <path
                  fill="#91cdd6"
                  d="M0 40Q100 0 200 40T400 40T600 40T800 40V120H0"
                />
                <path
                  fill="#68b3c2"
                  d="M0 70Q100 110 200 70T400 70T600 70T800 70V120H0"
                />
              </svg>
            )}
            {n === 2 && <p>Өзіңе ыңғайлы ырғақпен тыныста.</p>}
          </>
        )}
      </div>
      <div className="row">
        <button aria-pressed={sound} onClick={music}>
          <Volume2 />
          {sound ? "Дыбысты өшіру" : "Жұмсақ дыбыс"}
        </button>
        <button disabled={!f.voice} onClick={play}>
          <Heart />
          {f.role === "анасы"
            ? "Анашымның дауысы"
            : f.role === "әкесі"
              ? "Әкемнің дауысы"
              : "Ата-анамның дауысы"}
        </button>
        <button onClick={() => C(1)}>
          <Phone /> Жақын адамнан қоңырау
        </button>
      </div>
      {f.voice ? (
        <audio controls src={f.voice} ref={audio} />
      ) : (
        <p>
          Дауыс жазу үшін ата-ана кабинетіндегі «Сенімді дауыс» бөлімін ашыңыз.
        </p>
      )}
      {err}
    </div>
  );
}
