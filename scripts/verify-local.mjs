import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { strict as assert } from "node:assert";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { jsPDF } from "jspdf";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").trim().split(/\r?\n/).map((line) => {
  const i = line.indexOf("=");
  return [line.slice(0, i), line.slice(i + 1)];
}));
const { NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable, SUPABASE_SECRET_KEY: secret, APP_URL: app } = env;
for (const value of [api, app]) {
  assert(["localhost", "127.0.0.1"].includes(new URL(value).hostname), "Run only on the isolated local stack.");
}

const service = createClient(api, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const acl = [];
const clients = [];
const workspace = randomUUID();
const plant = randomUUID();
const project = randomUUID();
const slug = "qa-" + randomBytes(6).toString("hex");
const prefix = "/w/" + slug;
const endpoint = "/api" + prefix;
const bucket = service.storage.from("project-documents");
const socket = api + "/mcp";
let mcpSession;
let nextId = 0;

async function mcp(method, params, notification = false) {
  const id = ++nextId;
  const payload = notification ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id, method, params };
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  if (mcpSession) headers["Mcp-Session-Id"] = mcpSession;
  const res = await fetch(socket, { method: "POST", headers, body: JSON.stringify(payload) });
  assert(res.ok, "Local MCP HTTP " + res.status);
  mcpSession = res.headers.get("Mcp-Session-Id") ?? mcpSession;
  if (notification) return;
  const text = await res.text();
  const message = res.headers.get("Content-Type")?.includes("text/event-stream")
    ? text.split(/\r?\n/).filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6))).find((data) => data.id === id)
    : JSON.parse(text);
  assert(message?.result && !message.result.isError, "Local MCP failed at " + method + " " + JSON.stringify(message?.result ?? message?.error).slice(0,400));
  return message.result;
}

async function sql(query) {
  return mcp("tools/call", { name: "execute_sql", arguments: { query } });
}

async function user(role) {
  const email = slug + "-" + role + "@example.com";
  const password = randomBytes(24).toString("base64url");
  const created = await service.auth.admin.createUser({ email, password, email_confirm: true });
  assert(!created.error, "Create local " + role + " fixture: " + created.error?.message);
  acl.push(created.data.user.id);
  const cookies = new Map();
  const db = createServerClient(api, publishable, {
    cookies: {
      getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
      setAll: (changes) => changes.forEach(({ name, value }) => cookies.set(name, value)),
    },
  });
  clients.push(db);
  const auth = await db.auth.signInWithPassword({ email, password });
  assert(!auth.error, "Supabase Auth login: " + auth.error?.message);
  const page = (url, options = {}) => fetch(app + url, {
    ...options,
    headers: { ...options.headers, Cookie: [...cookies].map(([name, value]) => name + "=" + encodeURIComponent(value)).join("; ") },
    redirect: "manual",
  });
  return { id: created.data.user.id, db, page, token: auth.data.session.access_token };
}

function expectOk(result, label) {
  assert(!result.error, label + ": " + result.error?.message);
  return result.data;
}

try {
  await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ajm-local-acceptance", version: "1.0" } });
  await mcp("notifications/initialized", {}, true);
  const [admin, viewer] = await Promise.all([user("admin"), user("viewer")]);
  await sql(`
    insert into public.workspaces(id,slug,name) values('${workspace}','${slug}','AJM QA');
    insert into public.plants(id,workspace_id,name) values('${plant}','${workspace}','QA Plant');
    insert into public.workspace_members(workspace_id,user_id,role) values
      ('${workspace}','${admin.id}','admin'),('${workspace}','${viewer.id}','viewer');
  `);
  const base = {
    target: workspace, project, operation: "create", expected: null,
    payload: {
      poNumber: "QA-PO", plantId: plant, description: "Fixture AJM", poValue: "123456789",
      status: "berjalan", progress: 95, poDate: "2026-01-05", deadlineDate: "2026-01-25",
    },
  };
  expectOk(await admin.db.rpc("mutate_project", base), "Create local project");
  const forbidden = await viewer.db.rpc("mutate_project", { ...base, operation: "progress", expected: 1, payload: { progress: 100 } });
  assert.equal(forbidden.error?.code, "PT403");
  const progress = expectOk(await admin.db.rpc("mutate_project", { ...base, operation: "progress", expected: 1, payload: { progress: 100 } }), "Progress");
  assert.equal(progress.status, "berjalan");

  await viewer.db.realtime.setAuth(viewer.token);
  let realtimeOk = false;
  const changes = new Promise((resolve, reject) => {
    const channel = viewer.db.channel("qa-" + slug)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "projects", filter: "workspace_id=eq." + workspace }, () => {
        realtimeOk = true;
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(new Error("Realtime " + status));
        if (status === "SUBSCRIBED") resolve(channel);
      });
    setTimeout(15000, null, { ref: false }).then(() => reject(new Error("Realtime subscription not ready")));
  });
  const channel = await changes;
  expectOk(await admin.db.rpc("mutate_project", { ...base, operation: "stage", expected: 2, payload: {status: "bap", progress: 100, bapDate: "2026-01-25", confirmed: true} }), "Record BAP");

  const form = new FormData();
  form.set("id", project);
  form.set("kind", "po");
  form.set("expectedVersion", "3");
  const pdf = new jsPDF();
  pdf.text("AJM fixture", 10, 10);
  const file = new File([pdf.output("arraybuffer")], "po.pdf", { type: "application/pdf" });
  form.set("file", file);
  const upload = await admin.page(endpoint + "/documents/upload", { method: "POST", headers: { Origin: app }, body: form });
  assert.equal(upload.status, 200, "Admin upload " + (upload.ok ? "" : await upload.clone().text()));
  const deniedUpload = await viewer.page(endpoint + "/documents/upload", { method: "POST", headers: { Origin: app }, body: form });
  assert.equal(deniedUpload.status, 403);
  const preview = await viewer.page(endpoint + "/documents/preview?id=" + project + "&kind=po");
  assert.equal(preview.status, 200);
  const signed = (await preview.json()).data.url;
  const fetched = await fetch(signed);
  assert.equal(fetched.status, 200);
  assert.equal(Buffer.from(await fetched.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");

  const overview = await viewer.page(prefix + "/overview?year=all");
  assert.equal(overview.status, 200);
  const html = await overview.text();
  for (const item of ["Ringkasan Eksekutif", "123.456.789", "Komposisi nilai PO"]) assert(html.includes(item), "Overview missing " + item);
  assert(!html.includes("Tambah PO"), "Viewer must not see the primary write action");
  const table = await viewer.page(prefix + "/projects?year=all");
  assert.equal(table.status, 200);
  assert((await table.text()).includes("QA-PO"), "Table did not render PO");
  const board = await viewer.page(prefix + "/projects?year=all&view=board");
  assert.equal(board.status, 200);
  const boardBody = await board.text();
  assert(boardBody.includes("QA-PO") && boardBody.includes("Berjalan") && boardBody.includes("Terbayar"), "Board did not render the same PO across its four status columns");
  const settings = await viewer.page(prefix + "/settings");
  const settingsBody = await settings.text();
  const redirectTarget = settings.headers.get("location") ?? settingsBody;
  assert(
    [200, 307, 403].includes(settings.status) && redirectTarget.includes("/access-denied") && !settingsBody.includes("Undang anggota"),
    "Settings must deny Viewer. HTTP " + settings.status,
  );
  const csv = await viewer.page(endpoint + "/exports/csv?year=all");
  assert.equal(csv.status, 200, "CSV");
  assert(Buffer.from(await csv.arrayBuffer()).includes(Buffer.from("123456789")));
  const generated = await viewer.page(endpoint + "/exports/pdf?year=all");
  assert.equal(generated.status, 200, "PDF");
  assert(Buffer.from(await generated.arrayBuffer()).subarray(0, 5).equals(Buffer.from("%PDF-")));
  const remove = new FormData();
  remove.set("id", project);
  remove.set("kind", "po");
  remove.set("expectedVersion", "4");
  const removed = await admin.page(endpoint + "/documents/upload", { method: "DELETE", headers: { Origin: app }, body: remove });
  assert.equal(removed.status, 200);
  const missing = await viewer.page(endpoint + "/documents/preview?id=" + project + "&kind=po");
  assert.equal(missing.status, 404);

  const legacy = randomUUID();
  const importArgs = {target: workspace, actor: admin.id, project: legacy, source_id: "fixture-legacy",
    payload: {...base.payload, poNumber: "QA-IMPORT"}};
  assert.equal(expectOk(await service.rpc("import_legacy_po", importArgs), "Legacy first import").created, true);
  assert.equal(expectOk(await service.rpc("import_legacy_po", importArgs), "Legacy retry").created, false);
  const path = workspace + "/" + legacy + "/" + randomUUID() + ".pdf";
  const legacyUpload = await bucket.upload(path, file);
  assert(!legacyUpload.error);
  const importDocument = {target:workspace,actor:admin.id,project:legacy,expected:1,doc_kind:"po",path,
    filename:"legacy.pdf",mime:"application/pdf",bytes:file.size,source_uploaded_at:"2026-01-01T00:00:00Z"};
  expectOk(await service.rpc("import_legacy_document", importDocument), "Legacy attachment");
  const documented = expectOk(await viewer.db.from("project_documents").select("uploaded_at").eq("project_id",legacy).single(), "Legacy attachment timestamp");
  assert.equal(new Date(documented.uploaded_at).toISOString(), "2026-01-01T00:00:00.000Z");
  const removeLegacy = new FormData();
  removeLegacy.set("id", legacy);
  removeLegacy.set("kind", "po");
  removeLegacy.set("expectedVersion", "2");
  assert.equal((await admin.page(endpoint + "/documents/upload", {method:"DELETE",headers:{Origin:app},body:removeLegacy})).status,200);
  const newer = await service.rpc("import_legacy_document", {...importDocument,expected:3});
  assert.equal(newer.error?.code,"PT409","Legacy retry must preserve a newer attachment removal");
  console.log("Legacy import was idempotent and preserved both attachment timestamps and later removals.");
  console.log("Local Auth, permissions, PO and stage writes, documents, dashboard SSR, table SSR, and CSV/PDF passed.");
  for (let retry = 0; retry < 20 && !realtimeOk; retry++) await setTimeout(250);
  await viewer.db.removeChannel(channel);
  assert(realtimeOk, "Viewer did not receive a scoped Realtime update");
  console.log("Viewer received a scoped Realtime update.");
} finally {
  for (const db of clients) {
    await db.removeAllChannels();
    db.realtime.disconnect();
    await db.auth.stopAutoRefresh();
  }
  const docs = await service.from("project_documents").select("object_path").eq("workspace_id", workspace);
  if (docs.data?.length) await bucket.remove(docs.data.map((doc) => doc.object_path));
  await sql(`
    delete from public.activity_logs where workspace_id='${workspace}';
    delete from public.project_documents where workspace_id='${workspace}';
    delete from public.projects where workspace_id='${workspace}';
    delete from public.plants where workspace_id='${workspace}';
    delete from public.workspace_members where workspace_id='${workspace}';
    delete from public.workspaces where id='${workspace}';
    delete from private.document_cleanup where starts_with(object_path,'${workspace}/');
  `);
  for (const id of acl) await service.auth.admin.deleteUser(id);
}
