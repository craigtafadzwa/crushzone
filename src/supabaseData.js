export function subscribeToTable(supabase, table, onChange, filter, onError) {
  const channel = supabase
    .channel(`${table}-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table, ...(filter ? { filter } : {}) },
      onChange,
    )
    .subscribe((status, error) => {
      if (["CHANNEL_ERROR", "TIMED_OUT"].includes(status)) {
        onError?.(error || new Error(`Realtime subscription ${status.toLowerCase()}.`));
      }
    });
  return () => {
    supabase.removeChannel(channel);
  };
}

export function toProfile(row) {
  return {
    id: row.id,
    username: row.username || "CrushZone member",
    usernameNormalized: row.username_normalized || "",
    photoURL: row.photo_url || "",
    latitude: typeof row.latitude === "number" ? row.latitude : null,
    longitude: typeof row.longitude === "number" ? row.longitude : null,
    locationUpdatedAt: row.location_updated_at || null,
  };
}

export function toConversation(row) {
  return {
    id: row.id,
    members: row.members || [],
    usernames: row.usernames || {},
    lastMessage: row.last_message || "",
    lastMessageId: row.last_message_id || null,
    lastMessageSenderId: row.last_message_sender_id || null,
    lastMessageAt: row.last_message_at || null,
    unreadCounts: row.unread_counts || {},
    lastReadAt: row.last_read_at || {},
    lastDeliveredAt: row.last_delivered_at || {},
    archivedBy: row.archived_by || {},
    pinnedBy: row.pinned_by || {},
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export function toMessage(row) {
  return {
    id: row.id,
    senderId: row.sender_id,
    text: row.text || "",
    replyToMessageId: row.reply_to_message_id || null,
    attachment: row.attachment || null,
    createdAt: row.created_at || null,
    editedAt: row.edited_at || null,
  };
}

export function toStory(row, mediaUrl) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerPhotoURL: row.owner_photo_url || "",
    caption: row.caption || "",
    mediaType: row.media_type,
    mediaUrl,
    storagePath: row.storage_path,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

export function toCall(row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    callerId: row.caller_id,
    calleeId: row.callee_id,
    callerName: row.caller_name,
    callerPhotoURL: row.caller_photo_url || "",
    calleeName: row.callee_name,
    calleePhotoURL: row.callee_photo_url || "",
    callType: row.call_type,
    offer: row.offer,
    answer: row.answer,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
