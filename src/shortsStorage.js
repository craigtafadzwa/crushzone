const likesKey = "crushzone.shorts.likes.v1";
const likeCountsKey = "crushzone.shorts.likeCounts.v1";

export async function fetchCommunityShorts(supabase, ownerId = null) {
  let shortsQuery = supabase
    .from("short_videos")
    .select("id, owner_id, caption, storage_path, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (ownerId) shortsQuery = shortsQuery.eq("owner_id", ownerId);
  const { data: shorts, error: shortsError } = await shortsQuery;
  if (shortsError) throw shortsError;
  if (!shorts?.length) return [];

  const ownerIds = [...new Set(shorts.map((short) => short.owner_id))];
  const [{ data: profiles, error: profilesError }, { data: signedUrls, error: urlsError }] =
    await Promise.all([
      supabase.from("profiles").select("id, username, photo_url").in("id", ownerIds),
      supabase.storage
        .from("short-videos")
        .createSignedUrls(shorts.map((short) => short.storage_path), 21600),
    ]);
  if (profilesError) throw profilesError;
  if (urlsError) throw urlsError;

  const profilesById = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const urlsByPath = new Map((signedUrls || []).map((item) => [item.path, item.signedUrl]));
  return shorts.map((short) => {
    const profile = profilesById.get(short.owner_id);
    const src = urlsByPath.get(short.storage_path);
    if (!src) throw new Error("A Short could not be loaded from storage.");
    return {
      id: short.id,
      ownerId: short.owner_id,
      caption: short.caption,
      src,
      image: profile?.photo_url || "",
      userName: profile?.username || "CrushZone member",
      storagePath: short.storage_path,
      createdAt: short.created_at,
    };
  });
}

export function readShortLikes() {
  try {
    const stored = localStorage.getItem(likesKey);
    if (!stored) return {};

    const likes = JSON.parse(stored);
    if (!likes || typeof likes !== "object" || Array.isArray(likes)) {
      localStorage.removeItem(likesKey);
      return {};
    }

    return Object.fromEntries(
      Object.entries(likes).filter(
        ([id, liked]) => id.length > 0 && typeof liked === "boolean",
      ),
    );
  } catch (error) {
    console.warn("Could not read local Shorts likes.", error);
    return {};
  }
}

export function saveShortLikes(likes) {
  localStorage.setItem(likesKey, JSON.stringify(likes));
}

export function readShortLikeCounts() {
  try {
    const stored = localStorage.getItem(likeCountsKey);
    if (!stored) return {};

    const counts = JSON.parse(stored);
    if (!counts || typeof counts !== "object" || Array.isArray(counts)) return {};

    return Object.fromEntries(
      Object.entries(counts).filter(
        ([id, count]) => id.length > 0 && typeof count === "number" && Number.isFinite(count),
      ),
    );
  } catch (error) {
    console.warn("Could not read short like counts.", error);
    return {};
  }
}

export function saveShortLikeCounts(counts) {
  localStorage.setItem(likeCountsKey, JSON.stringify(counts));
}

const commentsKey = "crushzone.shorts.comments.v1";

export function readShortComments(videoId) {
  try {
    const stored = localStorage.getItem(commentsKey);
    if (!stored) return [];

    const all = JSON.parse(stored);
    if (!all || typeof all !== "object" || Array.isArray(all)) return [];

    return Array.isArray(all[videoId]) ? all[videoId] : [];
  } catch (error) {
    console.warn("Could not read short comments.", error);
    return [];
  }
}

export function saveShortComments(videoId, comments) {
  try {
    const stored = localStorage.getItem(commentsKey);
    let all = {};
    if (stored) {
      try {
        all = JSON.parse(stored);
      } catch {
        all = {};
      }
      if (!all || typeof all !== "object" || Array.isArray(all)) all = {};
    }
    all[videoId] = comments;
    localStorage.setItem(commentsKey, JSON.stringify(all));
  } catch (error) {
    console.warn("Could not save short comments.", error);
  }
}
