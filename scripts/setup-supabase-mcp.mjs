import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const PROJECT_REF = "spuqpakabkhektfboxpr";
const MCP_URL =
  `https://mcp.supabase.com/mcp?project_ref=${PROJECT_REF}` +
  "&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks";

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
        // continue scanning SSE frames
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

async function verifyToken(token) {
  const init = await mcpRequest(token, null, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "ajm-setup", version: "1.0.0" },
    },
  });
  const sessionId = init.sessionId;
  await mcpRequest(token, sessionId, {
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  const toolsRes = await mcpRequest(token, sessionId, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {},
  });
  const tools = toolsRes.json?.result?.tools || [];
  if (!tools.some((t) => t.name === "apply_migration")) {
    throw new Error("Token valid, tetapi tool apply_migration tidak tersedia (pastikan scope database:write aktif).");
  }
  return tools.length;
}

function upsertEnvLocal(envPath, token) {
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const lines = existing.split(/\r?\n/);
  let replaced = false;
  const updated = lines.map((line) => {
    if (/^\s*SUPABASE_ACCESS_TOKEN\s*=/.test(line)) {
      replaced = true;
      return `SUPABASE_ACCESS_TOKEN=${token}`;
    }
    return line;
  });
  if (!replaced) {
    if (updated.length > 0 && updated[updated.length - 1] !== "") {
      updated.push("");
    }
    updated.push(`SUPABASE_ACCESS_TOKEN=${token}`);
  }
  fs.writeFileSync(envPath, `${updated.join("\n").replace(/\n+$/, "")}\n`, "utf8");
}

function updateAntigravityConfig(token) {
  const cfgPath = path.join(os.homedir(), ".gemini", "config", "mcp_config.json");
  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  const data = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {};
  data.mcpServers = data.mcpServers || {};
  data.mcpServers.supabase = {
    url: MCP_URL,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
  fs.writeFileSync(cfgPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return cfgPath;
}

async function resolveToken() {
  const idx = process.argv.indexOf("--token");
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1].trim();
  }
  if (process.env.SUPABASE_ACCESS_TOKEN) {
    return process.env.SUPABASE_ACCESS_TOKEN.trim();
  }
  if (input.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      const answer = await rl.question(
        "Tempel Supabase Access Token (sbp_... / sbp_fc... dari https://supabase.com/dashboard/account/tokens): ",
      );
      return answer.trim();
    } finally {
      rl.close();
    }
  }
  throw new Error(
    "Token belum diberikan. Jalankan: pnpm db:setup -- --token <TOKEN_ANDA> atau jalankan di terminal interaktif Zed.",
  );
}

async function main() {
  const token = await resolveToken();
  if (!token || !token.startsWith("sbp_")) {
    throw new Error("Format token tidak valid. Token Supabase harus diawali 'sbp_' atau 'sbp_fc'.");
  }

  console.log(`Memverifikasi koneksi Supabase MCP ke proyek ${PROJECT_REF}...`);
  const toolCount = await verifyToken(token);

  const envPath = path.resolve(process.cwd(), ".env.local");
  upsertEnvLocal(envPath, token);
  const cfgPath = updateAntigravityConfig(token);

  console.log(`Berhasil! ${toolCount} tool Supabase MCP aktif.`);
  console.log(`- .env.local diperbarui (SUPABASE_ACCESS_TOKEN untuk auto-migrasi terminal).`);
  console.log(`- ${cfgPath} diperbarui (format url + Bearer untuk Antigravity-ACP di Zed).`);
  console.log("Sekarang `pnpm db:migrate` dapat langsung mengeksekusi migrasi otomatis.");
}

main().catch((err) => {
  console.error("Setup gagal:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
