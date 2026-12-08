import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PROJECT_REF = "spuqpakabkhektfboxpr";
const MCP_URL =
  `https://mcp.supabase.com/mcp?project_ref=${PROJECT_REF}` +
  "&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks";

function readTokenFromEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return null;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (key === "SUPABASE_ACCESS_TOKEN") {
      return trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  return null;
}

function readTokenFromMcpConfig() {
  const cfgPath = path.join(os.homedir(), ".gemini", "config", "mcp_config.json");
  if (!fs.existsSync(cfgPath)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const auth = data?.mcpServers?.supabase?.headers?.Authorization;
    if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
      return auth.slice(7).trim();
    }
  } catch {
    return null;
  }
  return null;
}

function resolveToken() {
  return (
    process.env.SUPABASE_ACCESS_TOKEN?.trim() ||
    readTokenFromEnvLocal() ||
    readTokenFromMcpConfig()
  );
}

async function parseMcpResponse(res) {
  const ct = res.headers.get("content-type") || "";
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase MCP HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (ct.includes("text/event-stream")) {
    const lines = text
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        return JSON.parse(lines[i]);
      } catch {
        // continue
      }
    }
    throw new Error("Gagal membaca respons SSE dari Supabase MCP.");
  }
  return text ? JSON.parse(text) : null;
}

async function mcpRequest(token, sessionId, payload) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${token}`,
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const nextSession = res.headers.get("mcp-session-id") || sessionId;
  const json = res.status === 202 ? null : await parseMcpResponse(res);
  return { sessionId: nextSession, json };
}

function parseMigrationList(toolResult) {
  const text = toolResult?.result?.content?.map((c) => c.text || "").join("\n") || "";
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[0]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const fileIdx = process.argv.indexOf("--file");
  const explicitFile = fileIdx !== -1 ? process.argv[fileIdx + 1] : null;

  const token = resolveToken();
  if (!token) {
    console.error("SUPABASE_ACCESS_TOKEN belum dikonfigurasi.");
    console.error("Jalankan sekali di terminal Zed: pnpm db:setup");
    process.exit(1);
  }

  const init = await mcpRequest(token, null, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "ajm-db-migrate", version: "1.0.0" },
    },
  });
  const sessionId = init.sessionId;
  await mcpRequest(token, sessionId, { jsonrpc: "2.0", method: "notifications/initialized" });

  const toolsRes = await mcpRequest(token, sessionId, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {},
  });
  const tools = toolsRes.json?.result?.tools || [];
  const applyTool = tools.find((t) => t.name === "apply_migration");
  const listTool = tools.find((t) => t.name === "list_migrations");
  if (!applyTool || !listTool) {
    throw new Error("Tool apply_migration / list_migrations tidak ditemukan pada MCP server.");
  }

  const listArgs = {};
  if ("project_id" in (listTool.inputSchema?.properties || {})) {
    listArgs.project_id = PROJECT_REF;
  }
  const listRes = await mcpRequest(token, sessionId, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "list_migrations", arguments: listArgs },
  });
  const remoteMigrations = parseMigrationList(listRes.json);
  const remoteVersions = new Set(remoteMigrations.map((m) => String(m.version || "")));
  const remoteNames = new Set(remoteMigrations.map((m) => String(m.name || "")));

  const migrationsDir = path.resolve(process.cwd(), "supabase", "migrations");
  const files = explicitFile
    ? [path.basename(explicitFile)]
    : fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith(".sql"))
        .sort();

  const pending = files.filter((file) => {
    const m = file.match(/^(\d+)_(.+)\.sql$/);
    const version = m ? m[1] : "";
    const name = m ? m[2] : file.replace(/\.sql$/, "");
    if (explicitFile) return true;
    return !remoteVersions.has(version) && !remoteNames.has(name);
  });

  console.log(`Remote migrations: ${remoteMigrations.length} | Local files: ${files.length} | Pending: ${pending.length}`);
  if (pending.length === 0) {
    console.log("Database Supabase sudah up-to-date.");
    return;
  }

  if (checkOnly) {
    console.log("Pending migrations:", pending.join(", "));
    return;
  }

  let reqId = 10;
  for (const file of pending) {
    const fullPath = explicitFile ? path.resolve(process.cwd(), explicitFile) : path.join(migrationsDir, file);
    const sql = fs.readFileSync(fullPath, "utf8");
    const m = file.match(/^(\d+)_(.+)\.sql$/);
    const name = m ? m[2] : file.replace(/\.sql$/, "");

    const applyArgs = { name, query: sql };
    if ("project_id" in (applyTool.inputSchema?.properties || {})) {
      applyArgs.project_id = PROJECT_REF;
    }

    console.log(`Menerapkan migrasi: ${file} (name=${name})...`);
    const res = await mcpRequest(token, sessionId, {
      jsonrpc: "2.0",
      id: reqId++,
      method: "tools/call",
      params: { name: "apply_migration", arguments: applyArgs },
    });
    if (res.json?.error || res.json?.result?.isError) {
      throw new Error(`Migrasi ${file} gagal: ${JSON.stringify(res.json)}`);
    }
    console.log(`OK: ${file}`);
  }
  console.log("Semua migrasi pending berhasil diterapkan.");
}

main().catch((err) => {
  console.error("Migrasi gagal:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
