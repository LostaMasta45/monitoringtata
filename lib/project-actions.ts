"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { adminPages } from "@/lib/admin-paths";
import { siteOrigin, dbFailure, fail, handleError, limit, member, privilegedClient } from "@/lib/access";
import { progress, projectInput, role, stageInput, uuid, version, type Result } from "@/lib/domain";

function revalidatePrimaryWorkspace(slug: string) {
  if (slug === "ajm") adminPages.forEach(page => revalidatePath(page.path));
}

const envelope = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("create"), id: uuid, payload: projectInput }),
  z.object({ operation: z.literal("edit"), id: uuid, expected: version, payload: projectInput }),
  z.object({ operation: z.literal("stage"), id: uuid, expected: version, payload: stageInput }),
  z.object({ operation: z.literal("progress"), id: uuid, expected: version, payload: z.object({progress}) }),
  z.object({ operation: z.enum(["archive","restore"]), id: uuid, expected: version, payload: z.object({confirmed:z.literal(true)}) }),
]);

export async function saveProject(slug: string, input: unknown): Promise<Result<{ id: string; version: number }>> {
  function report(failure: ReturnType<typeof fail>, dbCode?: string) {
    const { code, requestId, fieldErrors } = failure.error;
    console.error("po_save_failed", { code, requestId, dbCode, fields: Object.keys(fieldErrors ?? {}) });
    return failure;
  }
  try {
    const m = await member(slug,true);
    const parsed = envelope.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string,string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path.at(-1) ?? "form");
        (errors[key] ??= []).push(issue.message);
      }
      return report(fail("VALIDATION", errors));
    }
    const { id, operation, payload } = parsed.data;
    const res = await m.db.rpc("mutate_project", {
      target:m.workspace.id, project:id, operation, expected:"expected" in parsed.data ? parsed.data.expected : null, payload,
    });
    if (res.error) return report(dbFailure(res.error), res.error.code);
    const data = z.object({id:uuid,version}).safeParse(res.data);
    if (!data.success) return report(fail("SERVER"));
    revalidatePath("/w/" + slug, "layout");
    revalidatePrimaryWorkspace(slug);
    revalidatePath("/cobaadmin2/" + slug, "layout");
    revalidatePath("/cobaadmin3/" + slug, "layout");
    return {ok:true,data:data.data};
  } catch (error) {
    return report(handleError(error));
  }
}

const inviteSchema = z.object({ email:z.string().trim().toLowerCase().pipe(z.email().max(254)), role });
const memberAction = z.object({ id:uuid, desired:role.nullable() });

export async function inviteMember(slug: string, input: unknown): Promise<Result<{ email: string; status: "invited" | "resent" | "added" }>> {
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
    let confirmed = false;
    if (userId) {
      const account = await service.auth.admin.getUserById(userId);
      if (account.error || !account.data.user) return fail("SERVER");
      confirmed = Boolean(account.data.user.email_confirmed_at);
      const membership = await service.from("workspace_members").select("role").eq("workspace_id", m.workspace.id).eq("user_id", userId).maybeSingle();
      if (membership.error) return dbFailure(membership.error);
      if (membership.data && membership.data.role !== desired) return fail("MEMBER_EXISTS");
      if (membership.data && confirmed) return fail("MEMBER_EXISTS");
    }
    const wasExisting = Boolean(userId);
    if (!confirmed) {
      const callback = new URL("/auth/callback", siteOrigin());
      callback.searchParams.set("flow", "invite");
      callback.searchParams.set("next", "/w/" + slug + (desired === "admin" ? "/overview" : "/viewer"));
      const invited = await service.auth.admin.inviteUserByEmail(email, { redirectTo: callback.toString() });
      if (invited.error) {
        console.error("invite_email_failed", { code: invited.error.code, status: invited.error.status });
        if (invited.error.code === "email_address_not_authorized") return fail("EMAIL_NOT_AUTHORIZED");
        if (invited.error.status === 429) return fail("EMAIL_RATE_LIMIT");
        return fail("EMAIL_DELIVERY");
      }
      userId = invited.data.user.id;
    }
    if (!userId) return fail("SERVER");
    const result = await service.rpc("attach_invited_member",{target:m.workspace.id,actor:m.user.id,member:userId,desired});
    if (result.error) return dbFailure(result.error);
    revalidatePath("/w/" + slug + "/settings");
    revalidatePrimaryWorkspace(slug);
    revalidatePath("/cobaadmin/" + slug + "/settings");
    revalidatePath("/cobaadmin2/" + slug + "/settings");
    revalidatePath("/cobaadmin3/" + slug + "/settings");
    return {ok:true,data:{email,status:confirmed ? "added" : wasExisting ? "resent" : "invited"}};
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
    if (res.error) return dbFailure(res.error);
    revalidatePath("/w/" + slug + "/settings");
    revalidatePrimaryWorkspace(slug);
    revalidatePath("/cobaadmin2/" + slug + "/settings");
    revalidatePath("/cobaadmin3/" + slug + "/settings");
    return {ok:true,data:null};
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
    revalidatePath("/w/" + slug, "layout");
    revalidatePrimaryWorkspace(slug);
    revalidatePath("/cobaadmin2/" + slug, "layout");
    revalidatePath("/cobaadmin3/" + slug, "layout");
    return { ok: true, data: parsed.data };
  } catch (error) {
    return handleError(error);
  }
}
