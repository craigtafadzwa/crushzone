import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { defineSecret } from "firebase-functions/params";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import pg from "pg";

initializeApp();

const firestore = getFirestore();
const pexelsApiKey = defineSecret("PEXELS_API_KEY");
const databaseUrl = defineSecret("DATABASE_URL");
const { Pool } = pg;
let databasePool;

export const deleteConversationForEveryone = onCall(
  { region: "us-central1", maxInstances: 5 },
  async (request) => {
    const userId = request.auth?.uid;
    if (!userId) {
      throw new HttpsError("unauthenticated", "Sign in to delete a conversation.");
    }
    if (request.auth.token.email_verified !== true) {
      throw new HttpsError(
        "permission-denied",
        "Verify your email address before deleting a conversation.",
      );
    }

    const conversationId = request.data?.conversationId;
    if (
      typeof conversationId !== "string" ||
      conversationId.length < 1 ||
      conversationId.includes("/")
    ) {
      throw new HttpsError("invalid-argument", "A valid conversation ID is required.");
    }

    const conversationRef = firestore
      .collection("conversations")
      .doc(conversationId);
    const conversationSnapshot = await conversationRef.get();
    if (!conversationSnapshot.exists) return { deleted: true };

    const members = conversationSnapshot.get("members");
    if (!Array.isArray(members) || !members.includes(userId)) {
      throw new HttpsError(
        "permission-denied",
        "Only conversation members can delete this conversation.",
      );
    }

    try {
      await getStorage().bucket().deleteFiles({
        prefix: `chat-attachments/${conversationId}/`,
      });
      await firestore.recursiveDelete(conversationRef);
      return { deleted: true };
    } catch (error) {
      console.error("Could not delete the conversation and its attachments.", error);
      throw new HttpsError(
        "internal",
        "Could not delete this conversation. Please try again.",
      );
    }
  },
);

export const cleanupExpiredStoriesAndCalls = onSchedule(
  { schedule: "every 60 minutes", region: "us-central1", maxInstances: 1 },
  async () => {
    const now = Timestamp.now();
    const expiredStories = await firestore
      .collection("stories")
      .where("expiresAt", "<=", now)
      .limit(100)
      .get();
    let deletedStories = 0;
    for (const story of expiredStories.docs) {
      const storagePath = story.get("storagePath");
      try {
        if (
          typeof storagePath !== "string" ||
          !storagePath.startsWith(`stories/${story.get("ownerId")}/`)
        ) {
          throw new Error(`Story ${story.id} has an invalid Storage path.`);
        }
        await getStorage()
          .bucket()
          .file(storagePath)
          .delete({ ignoreNotFound: true });
        await story.ref.delete();
        deletedStories += 1;
      } catch (error) {
        console.error(`Could not clean up expired story ${story.id}.`, error);
      }
    }

    const staleCalls = await firestore
      .collection("calls")
      .where("updatedAt", "<=", Timestamp.fromMillis(Date.now() - 48 * 60 * 60 * 1000))
      .limit(100)
      .get();
    let deletedCalls = 0;
    for (const call of staleCalls.docs) {
      try {
        await firestore.recursiveDelete(call.ref);
        deletedCalls += 1;
      } catch (error) {
        console.error(`Could not clean up stale call ${call.id}.`, error);
      }
    }

    console.info("Finished cleaning up expired content.", {
      expiredStories: expiredStories.size,
      deletedStories,
      staleCalls: staleCalls.size,
      deletedCalls,
    });
  },
);

function chooseVideoFile(files) {
  return files
    .filter((file) => file.file_type === "video/mp4" && file.link)
    .sort((left, right) => {
      const leftPortrait = left.height > left.width;
      const rightPortrait = right.height > right.width;
      if (leftPortrait !== rightPortrait) return rightPortrait - leftPortrait;
      return right.height * right.width - left.height * left.width;
    })[0];
}

function getDatabasePool() {
  if (!databasePool) {
    databasePool = new Pool({
      connectionString: databaseUrl.value(),
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
    });
    databasePool.on("error", (error) => {
      console.error("Unexpected PostgreSQL pool error.", error);
    });
  }
  return databasePool;
}

async function fetchPexelsVideo(videoId) {
  const response = await fetch(
    `https://api.pexels.com/videos/videos/${videoId}`,
    {
      headers: { Authorization: pexelsApiKey.value() },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) {
    throw new Error(`Pexels returned HTTP ${response.status} for video ${videoId}.`);
  }

  const video = await response.json();
  if (
    video?.id !== videoId ||
    !chooseVideoFile(Array.isArray(video.video_files) ? video.video_files : [])
  ) {
    throw new Error(`Pexels returned invalid data for video ${videoId}.`);
  }
  return video;
}

export const getPexelsShorts = onRequest(
  {
    cors: true,
    region: "us-central1",
    secrets: [pexelsApiKey, databaseUrl],
    maxInstances: 5,
  },
  async (req, res) => {
    if (req.method !== "GET") {
      res.set("Allow", "GET").status(405).json({ error: "Method not allowed." });
      return;
    }

    const token = req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      res.status(401).json({ error: "Sign in to load Shorts." });
      return;
    }

    try {
      await getAuth().verifyIdToken(token);
    } catch (error) {
      console.warn("Shorts request rejected: invalid Firebase token.", error?.code);
      res.status(401).json({ error: "Your session expired. Please sign in again." });
      return;
    }

    let featuredShortIds;
    try {
      const result = await getDatabasePool().query(
        "SELECT pexels_id FROM featured_shorts ORDER BY sort_order, created_at",
      );
      featuredShortIds = result.rows.map((row) => Number(row.pexels_id));
      if (featuredShortIds.some((id) => !Number.isSafeInteger(id) || id < 1)) {
        throw new Error("PostgreSQL returned an invalid Pexels video ID.");
      }
    } catch (error) {
      console.error("Could not load featured Shorts from PostgreSQL.", error);
      res.status(503).json({ error: "The Shorts database is unavailable." });
      return;
    }

    let pexelsResponse;
    try {
      pexelsResponse = await fetch(
        "https://api.pexels.com/videos/popular?per_page=10",
        {
          headers: { Authorization: pexelsApiKey.value() },
          signal: AbortSignal.timeout(15000),
        },
      );
    } catch (error) {
      console.error("Pexels request failed.", error);
      res.status(502).json({ error: "Pexels is temporarily unavailable." });
      return;
    }

    if (!pexelsResponse.ok) {
      console.error("Pexels returned an unsuccessful status.", pexelsResponse.status);
      res.status(502).json({ error: "Pexels could not load Shorts right now." });
      return;
    }

    let featuredVideos;
    try {
      featuredVideos = await Promise.all(
        featuredShortIds.map(fetchPexelsVideo),
      );
    } catch (error) {
      console.error("Could not load a featured Pexels Short.", error);
      res.status(502).json({ error: "Pexels could not load a featured Short." });
      return;
    }

    let pexelsData;
    try {
      pexelsData = await pexelsResponse.json();
    } catch (error) {
      console.error("Pexels returned invalid JSON.", error);
      res.status(502).json({ error: "Pexels returned an invalid response." });
      return;
    }

    const popularVideos = Array.isArray(pexelsData.videos) ? pexelsData.videos : [];
    const featuredIdSet = new Set(featuredShortIds);
    const videos = [...featuredVideos, ...popularVideos.filter((video) => !featuredIdSet.has(video?.id))]
      .map((video) => {
        const file = chooseVideoFile(
          Array.isArray(video.video_files) ? video.video_files : [],
        );
        if (!file) return null;
        return {
          id: video.id,
          src: file.link,
          image: video.image,
          duration: video.duration,
          userName: video.user?.name || "Pexels creator",
          userUrl: video.user?.url || video.url,
          pexelsUrl: video.url,
        };
      })
      .filter(Boolean);

    res.status(200).json({ videos });
  },
);
