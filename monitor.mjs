import { createHash } from "node:crypto";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export function check(value, status = 400) {
  if (!value) throw Object.assign(new Error("request rejected"), { status });
}
const uuid = (v) =>
  typeof v === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
    v,
  );
const str = (v, n = 100) => typeof v === "string" && v.length <= n;
const json = JSON.stringify;
const fields = new Set(
  "day time money xp place energy hunger crystals look owned paints annex items style outfit lamp done daily bag fridge plots business garden recipes unlocked achievements wallpaper floor wallTone mailDay sleeping".split(
    " ",
  ),
);
const sane = (v, d = 0) =>
  d < 6 &&
  (typeof v === "object" && v !== null
    ? Object.entries(v).every(([k, x]) => k.length < 128 && sane(x, d + 1))
    : typeof v !== "string" || v.length < 250);
const safeKeys = (o) =>
  sane(o) &&
  o &&
  typeof o === "object" &&
  !Array.isArray(o) &&
  Object.keys(o).every((k) => fields.has(k));
export const gifts = [
  "Strawberry",
  "Rose",
  "Tulip",
  "Honey",
  "Berry seed",
  "Flour",
  "Milk",
  "Cupcake",
  "Cocoa",
];
const expired = "seen < now()-interval '120 seconds'";
export async function expire(db) {
  await db.query(
    "update mlw.sessions set ended=seen,reason='timeout' where ended is null and " +
      expired,
  );
  await db.query(
    "delete from mlw.admin_sessions where expires<now() or touched<now()-interval '30 minutes'",
  );
}
export async function ingest(db, key, p) {
  check(/^[a-f0-9]{64}$/.test(key), 401);
  check(
    uuid(p.id) &&
      uuid(p.tab) &&
      Number.isSafeInteger(p.seq) &&
      p.seq > 0 &&
      typeof p.hidden === "boolean",
  );
  check(Number.isFinite(p.idle) && p.idle >= 0 && p.idle <= 86400000);
  check(!p.end || ["logout", "pagehide", "reconnect"].includes(p.end));
  check(
    p.device &&
      ["model", "browser", "os", "type"].every((k) => str(p.device[k], 140)) &&
      Object.keys(p.device).length === 4,
  );
  check(safeKeys(p.profile) && json(p.profile).length <= 40000);
  for (const k of ["money", "crystals", "xp", "day"])
    check(Number.isSafeInteger(p.profile[k]) && p.profile[k] >= 0);
  check(
    Array.isArray(p.events) &&
      p.events.length <= 30 &&
      Array.isArray(p.receipts) &&
      p.receipts.length <= 20,
  );
  return db.transaction(async (tx) => {
    const q = async (sql, v = []) => (await tx.query(sql, v)).rows;
    const credential = digest(key);
    await q(
      "insert into mlw.installations(credential) values($1) on conflict do nothing",
      [credential],
    );
    const [player] = await q(
      "select id,paused from mlw.installations where credential=$1 for update",
      [credential],
    );
    if (player.paused) return { paused: true };
    const id = player.id;
    let [row] = await q(
      "select *, " +
        expired +
        " as stale from mlw.sessions where id=$1 for update",
      [p.id],
    );
    if (row) {
      check(row.installation === id && row.tab === p.tab, 409);
      if (Number(row.seq) >= p.seq) return { duplicate: true };
      if (row.ended && row.reason === "pagehide" && p.resume && !row.stale) {
        const revived = await q(
          "update mlw.sessions set ended=null,reason=null,hidden=true where id=$1 and ended>now()-interval '20 seconds' returning id",
          [p.id],
        );
        if (!revived.length) return { restart: true };
      } else if (row.ended || row.stale) {
        if (!row.ended)
          await q(
            "update mlw.sessions set ended=seen,reason='timeout' where id=$1",
            [p.id],
          );
        return { restart: true };
      }
      // Only confirmed foreground time, capped at the inactivity threshold.
      await q(
        `insert into mlw.intervals(session,since,until_time)
 select id,seen,least(now(),activity+interval '2 minutes') from mlw.sessions
 where id=$1 and not hidden and seen<least(now(),activity+interval '2 minutes') on conflict do nothing`,
        [p.id],
      );
      await q(
        `update mlw.sessions set seen=now(),seq=$2,hidden=$3,
 activity=greatest(activity,now()-$4::float8*interval '1 millisecond') where id=$1`,
        [p.id, p.seq, p.hidden, p.idle],
      );
    } else {
      await q(
        "insert into mlw.sessions(id,installation,tab,device,seq,hidden) values($1,$2,$3,$4,$5,$6)",
        [p.id, id, p.tab, json(p.device), p.seq, p.hidden],
      );
    }
    if (p.end)
      await q("update mlw.sessions set ended=now(),reason=$2 where id=$1", [
        p.id,
        p.end,
      ]);
    await q(
      "update mlw.installations set profile=$1,updated=now() where id=$2",
      [json(p.profile), id],
    );
    for (const e of p.events) {
      check(
        uuid(e.id) &&
          uuid(e.session) &&
          str(e.kind, 120) &&
          e.kind &&
          Number.isSafeInteger(e.at) &&
          e.at > 0 &&
          e.at < 8640000000000000 &&
          safeKeys(e.changes) &&
          json(e.changes).length < 44000,
      );
      // An offline launch may never have established a server session.
      await q(
        `insert into mlw.events(installation,id,session,kind,occurred,changes) values
 ($1,$2,coalesce((select id from mlw.sessions where id=$3 and installation=$1),$4),$5,to_timestamp($6::float8/1000),$7) on conflict do nothing`,
        [id, e.id, e.session, p.id, e.kind, e.at, json(e.changes)],
      );
    }
    for (const r of p.receipts) {
      check(
        uuid(r.id) &&
          typeof r.ok === "boolean" &&
          Number.isSafeInteger(r.before) &&
          Number.isSafeInteger(r.after),
      );
      const [c] = await q(
        "select * from mlw.commands where id=$1 and installation=$2 and status='pending'",
        [r.id, id],
      );
      if (!c) continue;
      check(
        r.after >= 0 &&
          r.before >= 0 &&
          r.after === r.before + (r.ok ? c.amount : 0),
      );
      await q(
        "update mlw.commands set confirmed=now(),status=$2,result=$3 where id=$1",
        [
          r.id,
          r.ok ? "applied" : "rejected",
          json({ before: r.before, after: r.after }),
        ],
      );
    }
    const pending = await q(
      `select id,operation,amount,detail from mlw.commands where installation=$1 and status='pending'
 and not exists(select 1 from mlw.sessions where installation=$1 and id<>$2 and ended is null and seen>now()-interval '120 seconds')
 order by created limit 10`,
      [id, p.id],
    );
    return { installation: id, pending };
  });
}
export async function command(db, actor, p) {
  check(
    uuid(p.id) &&
      uuid(p.target) &&
      str(p.note, 180) &&
      p.note.trim() &&
      str(p.detail, 60),
  );
  const op = p.operation;
  check(["money", "crystals", "gift", "rename", "trust", "pause"].includes(op));
  const queued = ["money", "crystals", "gift"].includes(op);
  check(Number.isInteger(p.amount) && Math.abs(p.amount) <= 1000000);
  if (queued) check(p.amount !== 0);
  if (op === "gift")
    check(gifts.includes(p.detail) && p.amount > 0 && p.amount <= 1000);
  if (op === "trust" || op === "pause") check([0, 1].includes(p.amount));
  return db.transaction(async (tx) => {
    const q = async (sql, v) => (await tx.query(sql, v)).rows;
    const [target] = await q(
      "select id,paused from mlw.installations where id=$1 for update",
      [p.target],
    );
    check(target, 404);
    const inserted = await q(
      `insert into mlw.commands(id,installation,operator,operation,amount,detail,note,status)
 values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing returning id`,
      [
        p.id,
        p.target,
        actor,
        op,
        p.amount,
        p.detail,
        p.note,
        queued ? "pending" : "applied",
      ],
    );
    if (!inserted.length) return { duplicate: true };
    if (op === "rename")
      await q("update mlw.installations set nickname=$2 where id=$1", [
        p.target,
        p.detail.trim(),
      ]);
    if (op === "trust")
      await q("update mlw.installations set trusted=$2 where id=$1", [
        p.target,
        !!p.amount,
      ]);
    if (op === "pause") {
      await q("update mlw.installations set paused=$2 where id=$1", [
        p.target,
        !!p.amount,
      ]);
      if (p.amount)
        await q(
          "update mlw.sessions set ended=seen,reason='paused' where installation=$1 and ended is null",
          [p.target],
        );
    }
    await q(
      "insert into mlw.audit(actor,action,target,details) values($1,$2,$3,$4)",
      [
        actor,
        op,
        p.target,
        json({ amount: p.amount, note: p.note, detail: p.detail, id: p.id }),
      ],
    );
    return { queued };
  });
}
const status = `case when ended is not null then 'offline'
 when seen<now()-interval '60 seconds' then 'uncertain'
 when hidden then 'background'
 when activity<now()-interval '120 seconds' then 'idle' else 'online' end`;
export async function recentVisits(db) {
  const result = await db.query(`select started, seen, ended, reason,
    device->>'type' as type, device->>'model' as model, device->>'os' as os,
    device->>'browser' as browser, ${status} as status
    from mlw.sessions order by started desc,id limit 50`);
  return { now: new Date(), visits: result.rows };
}
export async function report(db, params) {
  const id = params.get("id") || null;
  check(!id || uuid(id));
  const offset = Number(params.get("offset") || 0);
  check(Number.isSafeInteger(offset) && offset >= 0);
  const days = Number(params.get("days") || 7);
  check([1, 7, 30].includes(days));
  const kind = params.get("kind") || "";
  check(str(kind, 100));
  const view = params.get("view") || "overview";
  const q = async (sql, v = []) => (await db.query(sql, v)).rows;
  const players = await q(
    `select i.id,i.nickname,i.trusted,i.paused,i.created,i.updated,
 case when i.id=$1 then profile else jsonb_build_object('money',profile->'money','crystals',profile->'crystals','place',profile->'place','day',profile->'day') end as profile,
 coalesce(s.live,0) as live,s.activity,s.seen,s.count,s.status,s.device
 from mlw.installations i left join (
 select installation,count(*)::int as count,count(*) filter(where ended is null)::int as live,
 max(activity) activity,max(seen) seen,
 (array_agg(${status} order by (ended is null) desc, (seen>=now()-interval '60 seconds') desc,hidden,activity desc))[1] status,
 (array_agg(device order by started desc))[1] device
 from mlw.sessions group by installation) s on i.id=s.installation order by i.updated desc`,
    [id],
  );
  const page = view === "sessions" ? offset : 0;
  const sessions = await q(
    `select *,${status} as status from mlw.sessions
 where ($1::uuid is null or installation=$1) order by started desc,id limit 51 offset $2`,
    [id, page],
  );
  const events = await q(
    `select * from mlw.events where ($1::uuid is null or installation=$1) and (strpos(lower(kind),lower($3))>0 or ($3='purchases' and kind ~ '^(buy:|wear:|apply:furn|unlock:|cook:learn|biz:upgrade|biz:oven|biz:rose|garden:)' and
 case when jsonb_typeof(changes->'money'->1)='number' and jsonb_typeof(changes->'money'->0)='number' then (changes->'money'->>1)::numeric < (changes->'money'->>0)::numeric else false end)) order by received desc,id limit 51 offset $2`,
    [id, view === "events" ? offset : 0, kind],
  );
  const commands = await q(
    `select * from mlw.commands where ($1::uuid is null or installation=$1) order by created desc,id limit 51 offset $2`,
    [id, view === "tools" ? offset : 0],
  );
  const audit =
    view === "audit"
      ? await q("select * from mlw.audit order by id desc limit 51 offset $1", [
          offset,
        ])
      : [];
  // Merge overlapping active intervals for each installation before summing.
  const stats = await q(
    `with bounds as (select now()-make_interval(days=>$1::int) cutoff),
 merged as (select installation,range_agg(tstzrange(greatest(since,cutoff),until_time,'[)')) spans
 from mlw.intervals join mlw.sessions on id=session cross join bounds where until_time>cutoff group by installation),
 totals as (select installation,sum(extract(epoch from upper(span)-lower(span)))::float8 seconds from merged cross join lateral unnest(spans) as span group by installation)
 select s.installation,count(*)::int sessions,coalesce(max(seconds),0) active,
 sum(extract(epoch from seen-greatest(started,cutoff)))::float8 duration
 from mlw.sessions s cross join bounds left join totals using(installation) where seen>=cutoff group by s.installation order by active desc`,
    [days],
  );
  const [lifetime] = id
    ? await q(
        `select coalesce(sum(extract(epoch from upper(r)-lower(r))),0)::float8 as seconds from
 (select unnest(range_agg(tstzrange(since,until_time))) r from mlw.intervals join mlw.sessions on id=session where installation=$1) t`,
        [id],
      )
    : [];
  return {
    now: new Date(),
    players,
    sessions,
    events,
    commands,
    audit,
    stats,
    lifetime,
  };
}
