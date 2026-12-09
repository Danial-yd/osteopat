import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
test("Алматы уақыты және кейінге қалдыру", async () => {
  const { tick } = await import("./schedule.js");
  const t = Date.parse("2026-12-08T05:00Z"),
    l = { times: ["10:00", "18:00"], cursor: t - 5000, due: null };
  assert.equal(tick(l, t - 1), false);
  assert.equal(tick(l, t), true);
  assert.equal(l.due, t);
  l.due = t + 600000;
  tick(l, t + 5000);
  assert.equal(l.due, t + 600000);
  l.due = null;
  tick(l, t + 8 * 3600000);
  assert.equal(l.due, t + 8 * 3600000);
});
test("Сабақ, еске салу, есеп, чат, дауыс және қайта іске қосу", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kundelik-"));
  let child, url;
  async function start() {
    child = spawn(
      process.execPath,
      [fileURLToPath(new URL("./index.js", import.meta.url))],
      { env: { ...process.env, DATA_DIR: dir, PORT: "0" } },
    );
    const [line] = await once(child.stdout, "data");
    url = "http://127.0.0.1:" + String(line).trim().split(" ").at(-1) + "/api";
  }
  async function stop() {
    const end = once(child, "exit");
    child.kill();
    await end;
  }
  t.after(async () => {
    if (child?.exitCode === null && !child.signalCode) await stop();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await start();
  const cookies = {},
    creds = (k) => ({
      role: k === "d" ? "doctor" : "parent",
      first: "Асыл",
      last: "Омарова",
      contact: k + "@example.org",
      password: "тексеру123",
    });
  const read = (k, path = url) =>
    fetch(new URL(path, url), { headers: { cookie: cookies[k] || "" } });
  async function call(k, path, o = {}, status = 200) {
    const body = new FormData();
    for (const [key, v] of Object.entries(o)) body.set(key, v);
    const r = await fetch(url + "/" + path, {
      method: "POST",
      body,
      headers: { cookie: cookies[k] || "" },
    });
    const v = await r.json();
    assert.equal(r.status, status, JSON.stringify(v.error));
    if (r.headers.has("set-cookie"))
      cookies[k] = r.headers.get("set-cookie").split(";")[0];
    return v;
  }
  const pic = new Blob(
    [
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAwMCAO+jRZkAAAAASUVORK5CYII=",
        "base64",
      ),
    ],
    { type: "image/png" },
  );
  for (const k of ["d", "p", "x"]) {
    const v = await call(k, "account/register", { ...creds(k), file: pic });
    assert.equal((await read(k, v.user.avatar)).status, 200);
    await call(k, "account/logout");
    assert.equal((await read(k, v.user.avatar)).status, 403);
    await call(k, "account/login", creds(k));
  }
  const [f, g] = (await call("d", "account/demo")).data;
  const { code } = await call("d", "account/invite", { family: f.id });
  assert.equal((await call("p", "account/join", { code })).data.length, 1);
  await call("x", "account/join", { code }, 400);
  await call("x", f.id + "/message", { body: "Сәлем" }, 403);
  await call("p", g.id + "/message", { body: "Сәлем" }, 403);
  await call("p", f.id + "/lesson", {}, 403);
  const post = (a, o, status) =>
    call(
      ["lesson", "ping", "note"].includes(a) || o.from === "doctor" ? "d" : "p",
      f.id + "/" + a,
      o,
      status,
    );
  const wav = Buffer.from(
    "524946462600000057415645666d74201000000001000100401f0000803e00000200100064617461020000000000",
    "hex",
  );
  for (const file of [
    new Blob([wav], { type: "audio/wav" }),
    new Blob([fs.readFileSync(new URL("./massage.mp4", import.meta.url))], {
      type: "video/mp4",
    }),
    pic,
  ]) {
    const item = (await post("add", { title: "Таңдаулы", file })).data[0]
      .materials[0];
    assert.equal((await read("x", item.file)).status, 403);
    assert.equal((await read("d", item.file)).status, 403);
    assert.equal(
      (
        await fetch(new URL(item.file, url), {
          headers: { cookie: cookies.p, Range: "bytes=0-7" },
        })
      ).status,
      206,
    );
    assert.equal(
      (await post("rename", { item: item.id, title: "Жаңа" })).data[0]
        .materials[0].title,
      "Жаңа",
    );
    await post("remove", { item: item.id });
    assert.equal((await read("p", item.file)).status, 403);
  }
  await post(
    "add",
    { title: "Қате", file: new Blob(["oops"], { type: "image/jpeg" }) },
    400,
  );
  await post("lesson", { times: "26:00", title: "Сабақ", body: "Бірге" }, 400);
  let s = await post("lesson", {
    zone: "Алақан",
    minutes: "3",
    file: new Blob(
      [fs.readFileSync(new URL("./massage.mp4", import.meta.url))],
      { type: "video/mp4" },
    ),
    times: "10:00, 18:00",
    title: "Сабақ",
    body: "Бірге",
    instant: "on",
    note: "Асықпаңыз",
  });
  const { id: lesson, due } = s.data[0].lessons[0];
  assert.ok(due <= s.now);
  assert.equal(s.data[0].lessons[0].zone, "Алақан");
  assert.equal(s.data[0].lessons[0].minutes, 3);
  assert.match(s.data[0].lessons[0].video, /^\/uploads\//);
  s = await post("later", { lesson });
  assert.ok(Math.abs(s.data[0].lessons[0].due - s.now - 600000) < 2000);
  await post("ping", { lesson });
  await post("open", { lesson });
  s = await post("done", { lesson });
  assert.equal(s.data[0].lessons[0].due, null);
  assert.ok(s.data[0].reports[0].done);
  const video = fs.readFileSync(new URL("./demo.mp4", import.meta.url));
  s = await post("report", {
    lesson,
    body: "Жақсы",
    comfort: "Жайлы болды",
    file: new Blob([video], { type: "video/mp4" }),
  });
  const report = s.data[0].reports[0];
  assert.deepEqual(
    Buffer.from(await (await read("d", report.file)).arrayBuffer()),
    video,
  );
  await post("note", { report: report.id, body: "Жарайсыз!" });
  await post("message", { from: "doctor", body: "Сәлем!" });
  await post("message", { from: "parent", body: "Рақмет!" });
  await post("voice", { file: new Blob([wav], { type: "audio/wav" }) });
  await post(
    "report",
    { lesson, file: new Blob(["x"], { type: "text/html" }) },
    400,
  );
  await stop();
  await start();
  s = await call("p", "account/login", creds("p"));
  assert.equal(s.data[0].reports[0].comfort, "Жайлы болды");
  assert.equal(s.data[0].reports[0].note, "Жарайсыз!");
  assert.equal(s.data[0].messages.at(-1).body, "Рақмет!");
  assert.deepEqual(
    Buffer.from(await (await read("p", s.data[0].voice)).arrayBuffer()),
    wav,
  );
  s = await call("d", "account/login", creds("d"));
  assert.equal(s.data[1].messages.length, g.messages.length);
});
