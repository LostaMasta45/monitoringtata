"use server";

import { z } from "zod";
import { appOrigin, dbFailure, fail, handleError, limit, member, privilegedClient } from "@/lib/access";
import { progress, projectInput, role, stageInput, uuid, version, type Result } from "@/lib/domain";

const envelope = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("create"), id: uuid, payload: projectInput }),
  z.object({ operation: z.literal("edit"), id: uuid, expected: version, payload: projectInput }),
  z.object({ operation: z.literal("stage"), id: uuid, expected: version, payload: stageInput }),
  z.object({ operation: z.literal("progress"), id: uuid, expected: version, payload: z.object({progress}) }),
  z.object({ operation: z.enum(["archive","restore"]), id: uuid, expected: version, payload: z.object({confirmed:z.literal(true)}) }),
]);

export async function saveProject(slug: string, input: unknown): Promise<Result<{ id: string; version: number }>> {
  try {
    const m = await member(slug,true);
    const parsed = envelope.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string,string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path.at(-1) ?? "form");
        (errors[key] ??= []).push(issue.message);
      }
      return fail("VALIDATION", errors);
    }
    const { id, operation, payload } = parsed.data;
    const res = await m.db.rpc("mutate_project", {
      target:m.workspace.id, project:id, operation, expected:"expected" in parsed.data ? parsed.data.expected : null, payload,
    });
    if (res.error) return dbFailure(res.error);
    const data = z.object({id:uuid,version}).safeParse(res.data);
    return data.success ? {ok:true,data:data.data} : fail("SERVER");
  } catch (error) {
    return handleError(error);
  }
}

const inviteSchema = z.object({ email:z.email().max(254), role });
const memberAction = z.object({ id:uuid, desired:role.nullable() });

export async function inviteMember(slug: string, input: unknown): Promise<Result<null>> {
  try {
    const m = await member(slug,true);
    const parsed = inviteSchema.safeParse(input);
    if (!parsed.success) return fail("VALIDATION");
    if (!await limit("invite",m.user.id,8)) return fail("RATE_LIMIT");
    const service = privilegedClient();
    const {email,role:desired} = parsed.data;
    const existing = await service.rpc("invitation_user",{address:email});
    if (existing.error) return dbFailure(existing.error);
    let userId = existing.data;
    if (!userId) {
      const invited = await service.auth.admin.inviteUserByEmail(email, {redirectTo: appOrigin()+"/auth/callback?flow=invite"});
      if (invited.error) return fail("SERVER");
      userId = invited.data.user.id;
    }
    const result = await service.rpc("attach_invited_member",{target:m.workspace.id,actor:m.user.id,member:userId,desired});
    return result.error ? dbFailure(result.error) : {ok:true,data:null};
  } catch (error) {
    return handleError(error);
  }
}

export async function updateMember(slug: string, input: unknown): Promise<Result<null>> {
  try {
    const m = await member(slug,true);
    const parsed = memberAction.safeParse(input);
    if (!parsed.success) return fail("VALIDATION");
    const res = await m.db.rpc("manage_member",{target:m.workspace.id,member:parsed.data.id,desired:parsed.data.desired});
    return res.error ? dbFailure(res.error) : {ok:true,data:null};
  } catch (error) {
    return handleError(error);
  }
}

const publicSettingsSchema = z.object({
  public_viewer_enabled: z.boolean(),
  public_show_finance: z.boolean(),
  public_show_documents: z.boolean(),
});

export async function updatePublicSettings(
  slug: string,
  input: unknown,
): Promise<Result<z.infer<typeof publicSettingsSchema>>> {
  try {
    const m = await member(slug, true);
    const parsed = publicSettingsSchema.safeParse(input);
    if (!parsed.success) return fail("VALIDATION");
    const res = await m.db.rpc("update_workspace_public_settings", {
      target: m.workspace.id,
      viewer_enabled: parsed.data.public_viewer_enabled,
      show_finance: parsed.data.public_show_finance,
      show_documents: parsed.data.public_show_documents,
    });
    if (res.error) return dbFailure(res.error);
    return { ok: true, data: parsed.data };
  } catch (error) {
    return handleError(error);
  }
}
