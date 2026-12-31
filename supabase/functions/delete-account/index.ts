import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function listAllFiles(admin: ReturnType<typeof createClient>, bucket: string, folder: string) {
  const paths: string[] = [];
  let offset = 0;
  const limit = 1000;
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(folder, {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error || !data || data.length === 0) break;
    for (const file of data) {
      paths.push(`${folder}/${file.name}`);
    }
    if (data.length < limit) break;
    offset += limit;
  }
  return paths;
}

async function removeFiles(admin: ReturnType<typeof createClient>, bucket: string, paths: string[]) {
  for (let index = 0; index < paths.length; index += 100) {
    const { error } = await admin.storage.from(bucket).remove(paths.slice(index, index + 100));
    if (error) throw error;
  }
}

Deno.serve(async (request) => {
  const headers = { ...corsHeaders };
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers });
  }

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!serviceKey || !supabaseUrl) {
    return Response.json({ error: "Account deletion is not configured." }, { status: 503, headers });
  }

  // Identify the requester from their Supabase access token.
  const userClient = createClient(supabaseUrl, serviceKey, {
    global: { headers: { Authorization: request.headers.get("authorization") || "" } },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) {
    return Response.json({ error: "Sign in to delete your account." }, { status: 401, headers });
  }
  const userId = user.id;

  const admin = createClient(supabaseUrl, serviceKey);

  try {
    // Remove stored media owned by the member.
    for (const bucket of ["profile-pictures", "stories", "short-videos"]) {
      try {
        const paths = await listAllFiles(admin, bucket, userId);
        if (paths.length) await removeFiles(admin, bucket, paths);
      } catch (error) {
        console.error(`Could not clean up ${bucket} storage for ${userId}.`, error);
      }
    }

    // Remove chat attachments, then delete conversations the member belongs to.
    const { data: conversations, error: conversationsError } = await admin
      .from("conversations")
      .select("id, members")
      .filter("members", "cs", `{${userId}}`);
    if (conversationsError) throw conversationsError;

    const attachmentPaths: string[] = [];
    for (const conversation of conversations || []) {
      const { data: messages, error: messagesError } = await admin
        .from("messages")
        .select("id, attachment")
        .eq("conversation_id", conversation.id);
      if (messagesError) throw messagesError;
      for (const message of messages || []) {
        const path = (message.attachment as { path?: string } | null)?.path;
        if (typeof path === "string") attachmentPaths.push(path);
      }
    }
    if (attachmentPaths.length) await removeFiles(admin, "chat-attachments", attachmentPaths);

    const { error: deleteConversationsError } = await admin
      .from("conversations")
      .delete()
      .filter("members", "cs", `{${userId}}`);
    if (deleteConversationsError) throw deleteConversationsError;

    // Remove calls and candidates (foreign keys to profiles are not cascading).
    const callerCalls: Array<{ id: string }> = [];
    const { data: callerCallsData, error: callerCallsError } = await admin
      .from("calls")
      .select("id")
      .eq("caller_id", userId);
    if (callerCallsError) throw callerCallsError;
    const calleeCalls: Array<{ id: string }> = [];
    const { data: calleeCallsData, error: calleeCallsError } = await admin
      .from("calls")
      .select("id")
      .eq("callee_id", userId);
    if (calleeCallsError) throw calleeCallsError;
    const callIds = [...(callerCallsData || []), ...(calleeCallsData || [])].map(
      (call) => call.id,
    );
    if (callIds.length) {
      await admin.from("call_candidates").delete().in("call_id", callIds);
      await admin.from("calls").delete().in("id", callIds);
    }

    // Remove the member's social graph and content rows.
    await admin.from("member_likes").delete().filter("liker_id", "eq", userId);
    await admin.from("member_likes").delete().filter("liked_id", "eq", userId);
    await admin.from("follows").delete().filter("follower_id", "eq", userId);
    await admin.from("follows").delete().filter("followed_id", "eq", userId);
    await admin.from("stories").delete().filter("owner_id", "eq", userId);
    await admin.from("short_videos").delete().filter("owner_id", "eq", userId);
    await admin.from("profiles").delete().filter("id", "eq", userId);

    // Finally remove the Supabase Auth account itself.
    const { error: deleteAuthError } = await admin.auth.admin.deleteUser(userId);
    if (deleteAuthError) throw deleteAuthError;

    return Response.json({ deleted: true }, { headers });
  } catch (error) {
    console.error(`Could not delete account ${userId}.`, error);
    return Response.json(
      { error: "Could not delete your account. Please try again." },
      { status: 500, headers },
    );
  }
});
