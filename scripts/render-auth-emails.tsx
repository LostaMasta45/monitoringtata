import * as React from "react";
import { mkdir, writeFile } from "node:fs/promises";
import { render, pretty, toPlainText } from "react-email";
import InviteEmail from "../emails/invite";
import RecoveryEmail from "../emails/recovery";

async function main() {
  await mkdir("supabase/templates", { recursive: true });
  for (const [name, Email] of [["invite", InviteEmail], ["recovery", RecoveryEmail]] as const) {
    const html = await pretty(await render(<Email />));
    await writeFile(`supabase/templates/${name}.html`, html + "\n", "utf8");
    await writeFile(`supabase/templates/${name}.txt`, toPlainText(html) + "\n", "utf8");
    console.log(JSON.stringify({ template: name, htmlBytes: Buffer.byteLength(html), tokenHashPreserved: html.includes("{{ .TokenHash }}") }));
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
