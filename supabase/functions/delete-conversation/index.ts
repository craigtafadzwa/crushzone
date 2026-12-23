import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, verifyFirebaseRequest } from "../_shared/auth.ts";

Deno.serve(async (request) => {
  const headers = corsHeaders();
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers });
  }

  let userId: string;
  try {
    userId = await verifyFirebaseRequest(request);
  } catch (error) {
    return Response.json({ error: error.message || "Sign in to delete a conversation." }, { status: 401, headers });
  }

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!serviceKey || !supabaseUrl) {
    return Response.json({ error: "Conversation deletion is not configured." }, { status: 503, headers });
  }

  try {
    const body = await request.json();
    const conversationId = body?.conversationId;
    if (typeof conversationId !== "string" || !conversationId || conversationId.length > 200) {
      return Response.json({ error: "A valid conversation ID is required." }, { status: 400, headers });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: conversation, error: lookupError } = await admin
      .from("conversations")
      .select("id, members")
      .eq("id", conversationId)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!conversation) return Response.json({ deleted: true }, { headers });
    if (!conversation.members?.includes(userId)) {
      return Response.json({ error: "Only conversation members can delete it." }, { status: 403, headers });
    }

    const messages: Array<{
      id: string;
      attachment?: { path?: unknown } | null;
    }> = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin
        .from("messages")
        .select("id, attachment")
        .eq("conversation_id", conversationId)
        .range(offset, offset + 999);
      if (error) throw error;
      messages.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    const paths = messages.flatMap((message) => {
      const path = message.attachment?.path;
      if (typeof path !== "string") return [];
      const parts = path.split("/");
      if (
        parts.length !== 4
        || parts[0] !== conversationId
        || parts[1] !== message.id
        || !conversation.members.includes(parts[2])
        || !parts[3].startsWith("file.")
      ) {
        throw new Error("A conversation message contains an invalid attachment path.");
      }
      return [path];
    });
    for (let index = 0; index < paths.length; index += 100) {
      const { error } = await admin.storage.from("chat-attachments").remove(paths.slice(index, index + 100));
      if (error) throw error;
    }

    const { error: deleteError } = await admin
      .from("conversations")
      .delete()
      .eq("id", conversationId);
    if (deleteError) throw deleteError;
    return Response.json({ deleted: true }, { headers });
  } catch (error) {
    console.error("Could not delete the conversation and attachments.", error);
    return Response.json({ error: "Could not delete this conversation. Please try again." }, { status: 500, headers });
  }
});
