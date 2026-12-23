import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeToTable, toCall } from "./supabaseData.js";

function getCallErrorMessage(error) {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
    return "Allow microphone and camera access in your browser to start this call.";
  }
  if (error?.name === "NotFoundError") {
    return "No compatible microphone or camera was found.";
  }
  if (error?.code === "42501" || error?.code === "PGRST301") {
    return "Supabase denied the call. Check Firebase token integration and database policies.";
  }
  return error?.message || "The call could not connect. Check your connection and try again.";
}

export default function useWebRtcCall({ supabase, authUser }) {
  const [callState, setCallState] = useState("idle");
  const [activeCall, setActiveCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callError, setCallError] = useState("");
  const [microphoneMuted, setMicrophoneMuted] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const callStateRef = useRef("idle");
  const activeCallRef = useRef(null);
  const callDocumentRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteDescriptionReadyRef = useRef(false);
  const pendingRemoteCandidatesRef = useRef([]);
  const localCandidateSideRef = useRef(null);
  const pendingLocalCandidatesRef = useRef([]);
  const subscriptionsRef = useRef([]);
  const ringTimeoutRef = useRef(null);
  const requestGenerationRef = useRef(0);

  const transitionTo = useCallback((nextState) => {
    callStateRef.current = nextState;
    setCallState(nextState);
  }, []);

  const stopCallResources = useCallback(() => {
    requestGenerationRef.current += 1;
    if (ringTimeoutRef.current) {
      window.clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
    subscriptionsRef.current.forEach((unsubscribe) => unsubscribe());
    subscriptionsRef.current = [];
    peerConnectionRef.current?.close();
    peerConnectionRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setIncomingCall(null);
    setActiveCall(null);
    activeCallRef.current = null;
    callDocumentRef.current = null;
    localCandidateSideRef.current = null;
    pendingLocalCandidatesRef.current = [];
    pendingRemoteCandidatesRef.current = [];
    remoteDescriptionReadyRef.current = false;
    setMicrophoneMuted(false);
    setCameraEnabled(true);
    transitionTo("idle");
  }, [transitionTo]);

  const saveLocalCandidate = useCallback((candidate) => {
    const side = localCandidateSideRef.current;
    const callId = callDocumentRef.current;
    const candidateData = candidate.toJSON();
    if (!side || !callId) {
      pendingLocalCandidatesRef.current.push(candidateData);
      return;
    }
    supabase
      .from("call_candidates")
      .insert({
        id: crypto.randomUUID(),
        call_id: callId,
        side,
        candidate: candidateData,
      })
      .then(({ error }) => {
        if (error) setCallError(getCallErrorMessage(error));
      });
  }, [supabase]);

  const createPeerConnection = useCallback(() => {
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    connection.onicecandidate = (event) => {
      if (event.candidate) saveLocalCandidate(event.candidate);
    };
    connection.ontrack = (event) => {
      if (event.streams[0]) setRemoteStream(event.streams[0]);
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "connected") {
        transitionTo("active");
      } else if (connection.connectionState === "failed") {
        setCallError("The call connection failed. Check your network and try again.");
        if (callDocumentRef.current) {
          const currentCall = activeCallRef.current;
          const status = currentCall?.status === "ringing"
            ? currentCall.callerId === authUser?.uid
              ? "cancelled"
              : "declined"
            : "ended";
          supabase
            .from("calls")
            .update({ status, updated_at: new Date().toISOString() })
            .eq("id", callDocumentRef.current)
            .then(({ error }) => {
              if (error) setCallError(getCallErrorMessage(error));
            });
        }
        stopCallResources();
      }
    };
    peerConnectionRef.current = connection;
    return connection;
  }, [authUser?.uid, saveLocalCandidate, stopCallResources, supabase, transitionTo]);

  const setRemoteDescription = useCallback(async (connection, description) => {
    await connection.setRemoteDescription(new RTCSessionDescription(description));
    remoteDescriptionReadyRef.current = true;
    const queuedCandidates = pendingRemoteCandidatesRef.current.splice(0);
    for (const candidate of queuedCandidates) {
      await connection.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }, []);

  const listenForRemoteCandidates = useCallback((callId, side, connection) => {
    const remoteSide = side === "caller" ? "callee" : "caller";
    let active = true;
    const seenCandidates = new Set();
    const addCandidate = async (candidateId, candidate) => {
      if (!active || !candidate || seenCandidates.has(candidateId)) return;
      seenCandidates.add(candidateId);
      if (!remoteDescriptionReadyRef.current) {
        pendingRemoteCandidatesRef.current.push(candidate);
        return;
      }
      try {
        await connection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        setCallError(getCallErrorMessage(error));
      }
    };
    const loadCandidates = async () => {
      const { data, error } = await supabase
        .from("call_candidates")
        .select("id, candidate")
        .eq("call_id", callId)
        .eq("side", remoteSide)
        .order("created_at");
      if (error) throw error;
      for (const row of data || []) await addCandidate(row.id, row.candidate);
    };
    const unsubscribe = subscribeToTable(
      supabase,
      "call_candidates",
      (payload) => {
        if (payload.new?.call_id === callId && payload.new?.side === remoteSide) {
          addCandidate(payload.new.id, payload.new.candidate);
        }
      },
      `call_id=eq.${callId}`,
      (error) => setCallError(getCallErrorMessage(error)),
    );
    const close = () => {
      active = false;
      unsubscribe();
    };
    subscriptionsRef.current.push(close);
    loadCandidates().catch((error) => setCallError(getCallErrorMessage(error)));
  }, [supabase]);

  const activateLocalCandidates = useCallback((callId, side) => {
    callDocumentRef.current = callId;
    localCandidateSideRef.current = side;
    const candidates = pendingLocalCandidatesRef.current.splice(0);
    candidates.forEach((candidate) => {
      supabase
        .from("call_candidates")
        .insert({ id: crypto.randomUUID(), call_id: callId, side, candidate })
        .then(({ error }) => {
          if (error) setCallError(getCallErrorMessage(error));
        });
    });
  }, [supabase]);

  const listenForCallEnd = useCallback((callId, role, connection) => {
    const processCall = (row) => {
      if (!row) {
        setCallError("This call is no longer available.");
        stopCallResources();
        return;
      }
      const updatedCall = toCall(row);
      activeCallRef.current = updatedCall;
      setActiveCall(updatedCall);
      if (
        role === "caller" &&
        updatedCall.status === "accepted" &&
        updatedCall.answer &&
        !connection.remoteDescription
      ) {
        setRemoteDescription(connection, updatedCall.answer)
          .then(() => transitionTo("connecting"))
          .catch((error) => setCallError(getCallErrorMessage(error)));
      }
      if (["declined", "cancelled", "ended"].includes(updatedCall.status)) {
        if (updatedCall.status === "declined" && role === "caller") {
          setCallError("The other person declined the call.");
        }
        stopCallResources();
      }
    };
    let active = true;
    const loadCall = async () => {
      const { data, error } = await supabase
        .from("calls")
        .select("*")
        .eq("id", callId)
        .maybeSingle();
      if (error) throw error;
      if (active) processCall(data);
    };
    const unsubscribe = subscribeToTable(
      supabase,
      "calls",
      (payload) => {
        if (payload.new?.id === callId) processCall(payload.new);
        if (payload.eventType === "DELETE" && payload.old?.id === callId) {
          processCall(null);
        }
      },
      `id=eq.${callId}`,
      (error) => setCallError(getCallErrorMessage(error)),
    );
    const close = () => {
      active = false;
      unsubscribe();
    };
    subscriptionsRef.current.push(close);
    loadCall().catch((error) => setCallError(getCallErrorMessage(error)));
  }, [setRemoteDescription, stopCallResources, supabase, transitionTo]);

  const hangUp = useCallback(async () => {
    const call = activeCallRef.current;
    const callId = callDocumentRef.current;
    const userId = authUser?.uid;
    const status =
      call?.status === "ringing"
        ? call.callerId === userId
          ? "cancelled"
          : "declined"
        : "ended";
    stopCallResources();
    if (callId && call && userId) {
      const { error } = await supabase
        .from("calls")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", callId);
      if (error) setCallError(getCallErrorMessage(error));
    }
  }, [authUser?.uid, stopCallResources, supabase]);

  useEffect(() => {
    if (!supabase || !authUser?.uid || authUser.emailVerified !== true) {
      return undefined;
    }
    let active = true;
    const loadIncoming = async () => {
      const { data, error } = await supabase
        .from("calls")
        .select("*")
        .eq("callee_id", authUser.uid)
        .eq("status", "ringing")
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      if (!active) return;
      const call = data?.[0] ? toCall(data[0]) : null;
      if (call && callStateRef.current === "idle") {
        activeCallRef.current = call;
        callDocumentRef.current = call.id;
        setActiveCall(call);
        setIncomingCall(call);
        setCallError("");
        transitionTo("incoming");
      } else if (!call && callStateRef.current === "incoming") {
        stopCallResources();
      }
    };
    const unsubscribe = subscribeToTable(
      supabase,
      "calls",
      () => loadIncoming().catch((error) => setCallError(getCallErrorMessage(error))),
      `callee_id=eq.${authUser.uid}`,
      (error) => setCallError(getCallErrorMessage(error)),
    );
    loadIncoming().catch((error) => setCallError(getCallErrorMessage(error)));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.emailVerified, authUser?.uid, stopCallResources, supabase, transitionTo]);

  useEffect(() => {
    if (!authUser?.uid) stopCallResources();
  }, [authUser?.uid, stopCallResources]);

  const startCall = async (conversation, callType, callerName, callerPhotoURL, calleeName, calleePhotoURL) => {
    const calleeId = conversation?.members?.find(
      (memberId) => memberId !== authUser?.uid,
    );
    if (!supabase || !authUser?.uid || !calleeId || !authUser.emailVerified) {
      setCallError("Sign in with a verified account to start a call.");
      return;
    }
    if (typeof navigator.mediaDevices?.getUserMedia !== "function") {
      setCallError("Calls require a secure connection and browser media support.");
      return;
    }
    if (callStateRef.current !== "idle") return;

    setCallError("");
    const requestGeneration = requestGenerationRef.current + 1;
    requestGenerationRef.current = requestGeneration;
    transitionTo("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      if (requestGenerationRef.current !== requestGeneration) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      setLocalStream(stream);

      const callId = crypto.randomUUID();
      const call = {
        id: callId,
        conversationId: conversation.id,
        callerId: authUser.uid,
        calleeId,
        callerName,
        callerPhotoURL: callerPhotoURL || "",
        calleeName,
        calleePhotoURL: calleePhotoURL || "",
        callType,
        status: "ringing",
      };
      activeCallRef.current = call;
      setActiveCall(call);

      const connection = createPeerConnection();
      stream.getTracks().forEach((track) => connection.addTrack(track, stream));
      const offer = await connection.createOffer();
      if (requestGenerationRef.current !== requestGeneration) return;
      await connection.setLocalDescription(offer);
      if (requestGenerationRef.current !== requestGeneration) return;
      const { error } = await supabase.from("calls").insert({
        id: callId,
        conversation_id: conversation.id,
        caller_id: authUser.uid,
        callee_id: calleeId,
        caller_name: callerName,
        caller_photo_url: callerPhotoURL || "",
        callee_name: calleeName,
        callee_photo_url: calleePhotoURL || "",
        call_type: callType,
        offer: connection.localDescription.toJSON(),
        status: "ringing",
      });
      if (error) throw error;
      if (requestGenerationRef.current !== requestGeneration) {
        await supabase.from("calls").update({ status: "cancelled" }).eq("id", callId);
        return;
      }
      activateLocalCandidates(callId, "caller");
      listenForRemoteCandidates(callId, "caller", connection);
      listenForCallEnd(callId, "caller", connection);
      transitionTo("ringing");
      ringTimeoutRef.current = window.setTimeout(() => {
        if (
          activeCallRef.current?.id === callId &&
          callStateRef.current === "ringing"
        ) {
          hangUp();
          setCallError("No answer. You can try calling again.");
        }
      }, 60000);
    } catch (error) {
      if (requestGenerationRef.current === requestGeneration) {
        setCallError(getCallErrorMessage(error));
      }
      stopCallResources();
    }
  };

  const acceptIncomingCall = async () => {
    const call = incomingCall;
    if (!supabase || !call || !authUser?.uid) return;
    setIncomingCall(null);
    const requestGeneration = requestGenerationRef.current + 1;
    requestGenerationRef.current = requestGeneration;
    transitionTo("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: call.callType === "video",
      });
      if (requestGenerationRef.current !== requestGeneration) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      setLocalStream(stream);
      const connection = createPeerConnection();
      stream.getTracks().forEach((track) => connection.addTrack(track, stream));
      await setRemoteDescription(connection, call.offer);
      if (requestGenerationRef.current !== requestGeneration) return;
      activateLocalCandidates(call.id, "callee");
      listenForRemoteCandidates(call.id, "callee", connection);
      const answer = await connection.createAnswer();
      if (requestGenerationRef.current !== requestGeneration) return;
      await connection.setLocalDescription(answer);
      if (requestGenerationRef.current !== requestGeneration) return;
      callDocumentRef.current = call.id;
      const { error } = await supabase
        .from("calls")
        .update({
          answer: connection.localDescription.toJSON(),
          status: "accepted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", call.id);
      if (error) throw error;
      const acceptedCall = { ...call, status: "accepted" };
      activeCallRef.current = acceptedCall;
      setActiveCall(acceptedCall);
      if (requestGenerationRef.current !== requestGeneration) {
        await supabase.from("calls").update({ status: "ended" }).eq("id", call.id);
        return;
      }
      listenForCallEnd(call.id, "callee", connection);
    } catch (error) {
      if (requestGenerationRef.current === requestGeneration) {
        setCallError(getCallErrorMessage(error));
        const { error: updateError } = await supabase
          .from("calls")
          .update({ status: "declined", updated_at: new Date().toISOString() })
          .eq("id", call.id);
        if (updateError) setCallError(getCallErrorMessage(updateError));
      }
      stopCallResources();
    }
  };

  const toggleMicrophone = () => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    if (tracks.length === 0) return;
    const nextMuted = !microphoneMuted;
    tracks.forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMicrophoneMuted(nextMuted);
  };

  const toggleCamera = () => {
    const tracks = localStreamRef.current?.getVideoTracks() || [];
    if (tracks.length === 0) return;
    const nextEnabled = !cameraEnabled;
    tracks.forEach((track) => {
      track.enabled = nextEnabled;
    });
    setCameraEnabled(nextEnabled);
  };

  const clearCallError = () => setCallError("");

  return {
    activeCall,
    acceptIncomingCall,
    clearCallError,
    callError,
    callState,
    cameraEnabled,
    hangUp,
    incomingCall,
    localStream,
    microphoneMuted,
    remoteStream,
    startCall,
    toggleCamera,
    toggleMicrophone,
  };
}
