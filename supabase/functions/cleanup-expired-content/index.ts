import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/auth.ts";

Deno.serve(async (request) => {
  const headers = corsHeaders();
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers });
  }
  const expectedSecret = Deno.env.get("CLEANUP_SECRET");
  const suppliedSecret = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expectedSecret || suppliedSecret !== expectedSecret) {
    return Response.json({ error: "Unauthorized." }, { status: 401, headers });
  }

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!serviceKey || !supabaseUrl) {
    return Response.json({ error: "Cleanup is not configured." }, { status: 503, headers });
  }

  try {
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: stories, error: storyError } = await admin
      .from("stories")
      .select("id, storage_path")
      .lte("expires_at", new Date().toISOString())
      .limit(100);
    if (storyError) throw storyError;
    for (const story of stories || []) {
      const { error: removeError } = await admin.storage.from("stories").remove([story.storage_path]);
      if (removeError) throw removeError;
      const { error: deleteError } = await admin.from("stories").delete().eq("id", story.id);
      if (deleteError) throw deleteError;
    }

    const staleBefore = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const { error: callsError } = await admin
      .from("calls")
      .delete()
      .lt("updated_at", staleBefore);
    if (callsError) throw callsError;
    return Response.json({ expiredStoriesRemoved: stories?.length || 0 }, { headers });
  } catch (error) {
    console.error("Could not clean up expired content.", error);
    return Response.json({ error: "Could not clean up expired content." }, { status: 500, headers });
  }
});
