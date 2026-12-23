import { readFile } from "node:fs/promises";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const serviceAccountPath = required("GOOGLE_APPLICATION_CREDENTIALS");
const serviceAccount = JSON.parse(await readFile(serviceAccountPath, "utf8"));
const bucketName = required("FIREBASE_STORAGE_BUCKET");
const supabaseUrl = required("SUPABASE_URL");
const serviceRoleKey = required("SUPABASE_SERVICE_ROLE_KEY");
const legacyShortsDatabaseUrl = process.env.LEGACY_SHORTS_DATABASE_URL;

initializeApp({
  credential: cert(serviceAccount),
  storageBucket: bucketName,
});

const firestore = getFirestore();
const firebaseBucket = getStorage().bucket();
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { Pool } = pg;

function iso(value, fallback = new Date()) {
  if (value?.toDate) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return fallback.toISOString();
}

function extensionFor(contentType, fallbackName = "") {
  const knownTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "application/pdf": "pdf",
    "text/plain": "txt",
    "application/msword": "doc",
    "application/rtf": "rtf",
    "application/vnd.ms-excel": "xls",
    "application/vnd.ms-powerpoint": "ppt",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  };
  const typeExtension = knownTypes[contentType];
  const nameExtension = fallbackName.match(/\.([a-z0-9]{1,8})$/i)?.[1]?.toLowerCase();
  const extension = typeExtension || nameExtension;
  if (!extension) throw new Error(`Unsupported file content type for migration: ${contentType || "unknown"}`);
  return extension;
}

async function copyObject(sourcePath, targetBucket, targetPath, fallbackContentType, fallbackName) {
  const source = firebaseBucket.file(sourcePath);
  const [exists] = await source.exists();
  if (!exists) throw new Error(`Firebase Storage object is missing: ${sourcePath}`);
  const [[contents], [metadata]] = await Promise.all([
    source.download(),
    source.getMetadata(),
  ]);
  const contentType = metadata.contentType || fallbackContentType || "application/octet-stream";
  const extension = extensionFor(contentType, fallbackName || sourcePath);
  const objectPath = `${targetPath}.${extension}`;
  const { error } = await supabase.storage.from(targetBucket).upload(objectPath, contents, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(`Could not copy ${sourcePath} into Supabase Storage: ${error.message}`);
  return { path: objectPath, contentType, size: Number(metadata.size || contents.length) };
}

async function upsertRows(table, rows, onConflict = "id") {
  for (let offset = 0; offset < rows.length; offset += 250) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(offset, offset + 250), { onConflict });
    if (error) throw new Error(`Could not migrate ${table}: ${error.message}`);
  }
}

async function migrateProfilesAndFollows() {
  const users = await firestore.collection("users").get();
  const profiles = [];
  const follows = new Map();
  for (const userDoc of users.docs) {
    const user = userDoc.data();
    const username = String(user.username || `member_${userDoc.id.slice(0, 8)}`)
      .replace(/[^a-zA-Z0-9_]/g, "")
      .slice(0, 20);
    const safeUsername = username.length >= 3 ? username : `member_${userDoc.id.slice(0, 8)}`;
    let photoUrl = user.photoURL || null;
    const oldPhotoPath = `profile-pictures/${userDoc.id}`;
    const [photoExists] = await firebaseBucket.file(oldPhotoPath).exists();
    if (photoExists) {
      const copied = await copyObject(
        oldPhotoPath,
        "profile-pictures",
        `${userDoc.id}/avatar`,
        "image/jpeg",
      );
      photoUrl = supabase.storage.from("profile-pictures").getPublicUrl(copied.path).data.publicUrl;
      await getAuth().updateUser(userDoc.id, { photoURL: photoUrl });
    }
    profiles.push({
      id: userDoc.id,
      username: safeUsername,
      username_normalized: String(user.usernameNormalized || safeUsername).toLowerCase(),
      photo_url: photoUrl,
      updated_at: iso(user.updatedAt),
    });

    const [following, followers] = await Promise.all([
      userDoc.ref.collection("following").get(),
      userDoc.ref.collection("followers").get(),
    ]);
    following.docs.forEach((relationship) => {
      follows.set(`${userDoc.id}:${relationship.id}`, {
        follower_id: userDoc.id,
        followed_id: relationship.id,
        created_at: iso(relationship.get("createdAt")),
      });
    });
    followers.docs.forEach((relationship) => {
      follows.set(`${relationship.id}:${userDoc.id}`, {
        follower_id: relationship.id,
        followed_id: userDoc.id,
        created_at: iso(relationship.get("createdAt")),
      });
    });
  }
  await upsertRows("profiles", profiles);
  await upsertRows("follows", [...follows.values()], "follower_id,followed_id");
  return users;
}

async function migrateConversations() {
  const conversations = await firestore.collection("conversations").get();
  for (const conversationDoc of conversations.docs) {
    const source = conversationDoc.data();
    if (!Array.isArray(source.members) || source.members.length !== 2) {
      throw new Error(`Conversation ${conversationDoc.id} does not have exactly two members.`);
    }
    await upsertRows("conversations", [{
      id: conversationDoc.id,
      members: source.members,
      usernames: source.usernames || {},
      last_message: source.lastMessage || "",
      last_message_id: source.lastMessageId || null,
      last_message_sender_id: source.lastMessageSenderId || null,
      last_message_at: source.lastMessageAt ? iso(source.lastMessageAt) : null,
      unread_counts: source.unreadCounts || {},
      last_read_at: Object.fromEntries(
        Object.entries(source.lastReadAt || {}).map(([uid, value]) => [uid, iso(value)]),
      ),
      last_delivered_at: Object.fromEntries(
        Object.entries(source.lastDeliveredAt || {}).map(([uid, value]) => [uid, iso(value)]),
      ),
      archived_by: source.archivedBy || {},
      pinned_by: source.pinnedBy || {},
      created_at: iso(source.createdAt),
      updated_at: iso(source.updatedAt),
    }]);

    const messages = await conversationDoc.ref.collection("messages").get();
    const migratedMessages = [];
    for (const messageDoc of messages.docs) {
      const message = messageDoc.data();
      let attachment = message.attachment || null;
      if (attachment?.path) {
        const copied = await copyObject(
          attachment.path,
          "chat-attachments",
          `${conversationDoc.id}/${messageDoc.id}/${message.senderId}/file`,
          attachment.contentType,
          attachment.name,
        );
        attachment = {
          ...attachment,
          path: copied.path,
          contentType: copied.contentType,
          size: copied.size,
        };
        delete attachment.url;
      }
      migratedMessages.push({
        id: messageDoc.id,
        conversation_id: conversationDoc.id,
        sender_id: message.senderId,
        text: message.text || "",
        attachment,
        created_at: iso(message.createdAt),
        edited_at: message.editedAt ? iso(message.editedAt) : null,
      });
    }
    await upsertRows("messages", migratedMessages);
  }
}

async function migrateStories() {
  const stories = await firestore.collection("stories").get();
  for (const storyDoc of stories.docs) {
    const story = storyDoc.data();
    if (!story.ownerId || !story.storagePath) {
      throw new Error(`Story ${storyDoc.id} is missing its owner or storage path.`);
    }
    const copied = await copyObject(
      story.storagePath,
      "stories",
      `${story.ownerId}/${storyDoc.id}`,
      story.mediaType === "video" ? "video/mp4" : "image/jpeg",
    );
    await upsertRows("stories", [{
      id: storyDoc.id,
      owner_id: story.ownerId,
      owner_name: story.ownerName || "CrushZone member",
      owner_photo_url: story.ownerPhotoURL || "",
      caption: story.caption || "",
      media_type: story.mediaType === "video" ? "video" : "image",
      storage_path: copied.path,
      created_at: iso(story.createdAt),
      expires_at: iso(story.expiresAt),
    }]);
  }
}

async function migrateCalls() {
  const calls = await firestore.collection("calls").get();
  for (const callDoc of calls.docs) {
    const call = callDoc.data();
    if (!call.conversationId || !call.callerId || !call.calleeId || !call.offer) {
      throw new Error(`Call ${callDoc.id} is missing required call data.`);
    }
    await upsertRows("calls", [{
      id: callDoc.id,
      conversation_id: call.conversationId,
      caller_id: call.callerId,
      callee_id: call.calleeId,
      caller_name: call.callerName || "CrushZone member",
      caller_photo_url: call.callerPhotoURL || "",
      callee_name: call.calleeName || "CrushZone member",
      callee_photo_url: call.calleePhotoURL || "",
      call_type: call.callType === "video" ? "video" : "audio",
      offer: call.offer,
      answer: call.answer || null,
      status: ["ringing", "accepted", "declined", "cancelled", "ended"].includes(call.status)
        ? call.status
        : "ended",
      created_at: iso(call.createdAt),
      updated_at: iso(call.updatedAt),
    }]);

    for (const side of ["caller", "callee"]) {
      const candidates = await callDoc.ref.collection(`${side}Candidates`).get();
      await upsertRows("call_candidates", candidates.docs.map((candidate) => ({
        id: `${callDoc.id}_${side}_${candidate.id}`,
        call_id: callDoc.id,
        side,
        candidate: candidate.data(),
        created_at: iso(candidate.get("createdAt")),
      })));
    }
  }
}

async function migrateFeaturedShorts() {
  if (!legacyShortsDatabaseUrl) {
    console.info("Skipping legacy featured Shorts database; Supabase seed is retained.");
    return;
  }
  const pool = new Pool({
    connectionString: legacyShortsDatabaseUrl,
    connectionTimeoutMillis: 10000,
  });
  try {
    const result = await pool.query(
      "SELECT pexels_id, sort_order, created_at FROM featured_shorts ORDER BY sort_order, created_at",
    );
    const rows = result.rows.map((row) => ({
      pexels_id: Number(row.pexels_id),
      sort_order: Number(row.sort_order || 0),
      created_at: iso(row.created_at),
    }));
    if (rows.some((row) => !Number.isSafeInteger(row.pexels_id) || row.pexels_id < 1)) {
      throw new Error("The legacy Shorts database returned an invalid Pexels ID.");
    }
    await upsertRows("featured_shorts", rows, "pexels_id");
    console.info(`Migrated ${rows.length} featured Shorts records.`);
  } finally {
    await pool.end();
  }
}

console.info("Starting Firebase to Supabase migration. Existing Firebase data is not deleted.");
const users = await migrateProfilesAndFollows();
console.info(`Migrated ${users.size} profiles and follows.`);
await migrateConversations();
console.info("Migrated conversations and messages.");
await migrateStories();
console.info("Migrated stories and story media.");
await migrateCalls();
console.info("Migrated calls and ICE candidates.");
await migrateFeaturedShorts();
console.info("Migration completed. Firebase Authentication remains the identity provider.");
