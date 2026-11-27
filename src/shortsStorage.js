const feedKey = "crushzone.shorts.feed.v1";
const likesKey = "crushzone.shorts.likes.v1";
const feedCacheLifetime = 24 * 60 * 60 * 1000;

function isHttpsUrl(value) {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isShortVideo(video) {
  return (
    video &&
    (typeof video.id === "string" || typeof video.id === "number") &&
    isHttpsUrl(video.src) &&
    isHttpsUrl(video.image) &&
    typeof video.userName === "string" &&
    isHttpsUrl(video.userUrl) &&
    isHttpsUrl(video.pexelsUrl)
  );
}

export function readShortsFeed() {
  try {
    const stored = localStorage.getItem(feedKey);
    if (!stored) return [];

    const cache = JSON.parse(stored);
    if (
      !cache ||
      typeof cache.savedAt !== "number" ||
      Date.now() - cache.savedAt > feedCacheLifetime ||
      !Array.isArray(cache.videos)
    ) {
      localStorage.removeItem(feedKey);
      return [];
    }

    return cache.videos.filter(isShortVideo);
  } catch (error) {
    console.warn("Could not read the local Shorts cache.", error);
    return [];
  }
}

export function saveShortsFeed(videos) {
  if (!Array.isArray(videos) || !videos.every(isShortVideo)) {
    throw new Error("Cannot save invalid Shorts feed data.");
  }
  localStorage.setItem(
    feedKey,
    JSON.stringify({ savedAt: Date.now(), videos }),
  );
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
