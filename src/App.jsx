import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Apple,
  Bell,
  Clapperboard,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Eye,
  EyeOff,
  Heart,
  ImagePlus,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot as onFirestoreSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getAdditionalUserInfo,
  getIdToken,
  onAuthStateChanged,
  OAuthProvider,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from "firebase/storage";
import { auth, db, firebaseConfigured, storage } from "./firebase.js";
import { fetchPexelsShorts } from "./pexels.js";
import {
  readShortLikes,
  readShortsFeed,
  saveShortLikes,
  saveShortsFeed,
} from "./shortsStorage.js";

const photos = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1526510747491-58f928ec870f?auto=format&fit=crop&w=1100&q=85",
];

const profiles = [
  {
    name: "Sofia",
    age: 25,
    distance: "2 miles away",
    photo: photos[0],
    bio: "Making playlists for every mood. Looking for my concert buddy.",
    interests: ["Coffee", "Travel", "Live music", "Foodie"],
  },
  {
    name: "Jules",
    age: 27,
    distance: "4 miles away",
    photo: photos[1],
    bio: "Here for good coffee, spontaneous plans, and the little things.",
    interests: ["Art", "Coffee", "Books", "Hiking"],
  },
  {
    name: "Avery",
    age: 24,
    distance: "3 miles away",
    photo: photos[2],
    bio: "Weekend explorer, amateur baker, and professional dog spotter.",
    interests: ["Travel", "Foodie", "Pets", "Movies"],
  },
  {
    name: "Maya",
    age: 26,
    distance: "5 miles away",
    photo: photos[3],
    bio: "Collecting tiny adventures and recommendations for great ramen.",
    interests: ["Live music", "Foodie", "Art", "Fitness"],
  },
];

const interestOptions = [
  "Coffee",
  "Travel",
  "Live music",
  "Foodie",
  "Art",
  "Fitness",
  "Movies",
  "Books",
  "Hiking",
  "Pets",
];

function getAuthErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "That email already has an account. Sign in instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Choose a password with at least 8 characters.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/user-not-found": "No account was found for that email.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/operation-not-allowed": "This sign-in method is disabled. Enable it under Firebase Console → Authentication → Sign-in method.",
    "auth/configuration-not-found": "Firebase Authentication is not configured for this project. Set it up in Firebase Console → Authentication, then enable Email/Password.",
    "auth/unauthorized-domain": "This site domain is not authorized in Firebase Authentication settings.",
    "auth/api-key-not-valid": "The Firebase web API key is invalid. Check your Firebase app config.",
    "auth/invalid-api-key": "The Firebase web API key is invalid. Check your Firebase app config and API key restrictions.",
    "auth/app-not-authorized": "This app is not authorized for the Firebase API key. Check its API restrictions.",
    "auth/account-exists-with-different-credential": "An account already uses this email with a different sign-in method.",
    "auth/requires-recent-login": "Please sign in again before deleting your account.",
  };
  if (messages[error?.code]) return messages[error.code];
  if (error?.code) {
    return `Authentication failed (${error.code}). Check Firebase Authentication settings and try again.`;
  }
  return "Authentication failed unexpectedly. Please try again.";
}

function isValidUsername(value) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

function getFirestoreErrorMessage(error) {
  const messages = {
    "permission-denied": "Firestore denied access. Check that the signed-in email is verified and firestore.rules are deployed.",
    "failed-precondition": "Cloud Firestore needs setup. Create the database in Firebase Console and try again.",
    unavailable: "Chat service is temporarily unavailable. Check your connection and try again.",
    unauthenticated: "Sign in with a verified account to use chat.",
  };
  if (messages[error?.code]) return messages[error.code];
  if (error?.code) return `Chat service error (${error.code}). Check Firestore setup and try again.`;
  return "Could not connect to chat. Check your Firestore setup and try again.";
}

async function ensureUserProfile(user) {
  if (!db) throw new Error("Firestore is not configured.");
  const sanitizedUsername = (user.displayName || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 20);
  const username =
    sanitizedUsername.length >= 3
      ? sanitizedUsername
      : `member_${user.uid.slice(0, 8)}`;
  await setDoc(
    doc(db, "users", user.uid),
    {
      username,
      usernameNormalized: username.toLowerCase(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  return username;
}

function formatChatTime(timestamp) {
  const date = timestamp?.toDate ? timestamp.toDate() : new Date();
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function BottomNavigation({ page, navigate }) {
  const items = [
    { id: "discovery", label: "Discover", icon: Compass },
    { id: "shorts", label: "SHORTS", icon: Clapperboard },
    { id: "likes", label: "Likes", icon: Heart },
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "messages", label: "Chats", icon: MessageCircle },
  ];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ id, label, icon: Icon }) => (
        <button
          className={`nav-item ${page === id ? "active" : ""}`}
          key={id}
          onClick={() => navigate(id)}
          aria-current={page === id ? "page" : undefined}
        >
          <Icon size={21} strokeWidth={page === id ? 2.5 : 2} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export default function App() {
  const [page, setPage] = useState("landing");
  const [feedIndex, setFeedIndex] = useState(0);
  const [discoverySearch, setDiscoverySearch] = useState("");
  const [showCreateComposer, setShowCreateComposer] = useState(false);
  const [createType, setCreateType] = useState("post");
  const [createCaption, setCreateCaption] = useState("");
  const [createMediaName, setCreateMediaName] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [birthday, setBirthday] = useState("");
  const [gender, setGender] = useState("Woman");
  const [selectedInterests, setSelectedInterests] = useState([
    "Coffee",
    "Travel",
    "Live music",
  ]);
  const [bio, setBio] = useState(
    "Coffee enthusiast, weekend explorer, and always up for a laugh.",
  );
  const [ageRange, setAgeRange] = useState([22, 35]);
  const [distance, setDistance] = useState(25);
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [onlineStatus, setOnlineStatus] = useState(true);
  const [messageDraft, setMessageDraft] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [chatConversations, setChatConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);
  const [chatError, setChatError] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [shortVideos, setShortVideos] = useState(readShortsFeed);
  const [shortLikes, setShortLikes] = useState(readShortLikes);
  const [shortsLoading, setShortsLoading] = useState(false);
  const [shortsError, setShortsError] = useState("");
  const [shortsReload, setShortsReload] = useState(0);
  const [shortMuted, setShortMuted] = useState(true);
  const [shortPaused, setShortPaused] = useState(false);
  const [activeShortIndex, setActiveShortIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [profilePhotoBusy, setProfilePhotoBusy] = useState(false);
  const oauthPending = useRef(false);
  const pageRef = useRef(page);
  const verificationNextPage = useRef("discovery");
  const shortFeedRef = useRef(null);
  const shortVideoRefs = useRef([]);
  const chatScrollRef = useRef(null);
  const profilePhotoInput = useRef(null);
  pageRef.current = page;

  const searchTerm = discoverySearch.trim().toLowerCase();
  const matchingProfiles = profiles.filter((profile) =>
    [profile.name, profile.bio, ...profile.interests]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm),
  );
  const currentProfile = matchingProfiles.length
    ? matchingProfiles[feedIndex % matchingProfiles.length]
    : profiles[0];
  const otherMemberId = selectedConversation?.members?.find(
    (memberId) => memberId !== authUser?.uid,
  );
  const currentChatName =
    selectedConversation?.usernames?.[otherMemberId] || "Private chat";

  useEffect(() => {
    if (page !== "shorts") return undefined;

    const controller = new AbortController();
    let isCurrentRequest = true;
    const cachedVideos = readShortsFeed();
    if (cachedVideos.length > 0) {
      setShortVideos(cachedVideos);
      setActiveShortIndex(0);
    }
    setShortsLoading(cachedVideos.length === 0);
    setShortsError("");

    fetchPexelsShorts(controller.signal)
      .then((videos) => {
        if (!isCurrentRequest) return;
        try {
          saveShortsFeed(videos);
        } catch (error) {
          console.warn("Could not save the local Shorts cache.", error);
          setNotice("Shorts loaded, but couldn’t be saved on this device.");
        }
        setShortVideos(videos);
        setActiveShortIndex(0);
      })
      .catch((error) => {
        if (!isCurrentRequest || error.name === "AbortError") return;
        if (cachedVideos.length === 0) {
          setShortVideos([]);
          setShortsError(error.message);
        } else {
          setNotice("Couldn’t refresh Shorts. Showing the saved feed.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) setShortsLoading(false);
      });

    return () => {
      isCurrentRequest = false;
      controller.abort();
    };
  }, [page, authUser, shortsReload]);

  useEffect(() => {
    try {
      saveShortLikes(shortLikes);
    } catch (error) {
      console.warn("Could not save local Shorts likes.", error);
      setNotice("Your Shorts likes couldn’t be saved on this device.");
    }
  }, [shortLikes]);

  useEffect(() => {
    const feed = shortFeedRef.current;
    if (page !== "shorts" || !feed || shortVideos.length === 0) {
      return undefined;
    }

    let playingIndex = -1;
    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        if (!mostVisible) return;

        const index = Number(mostVisible.target.dataset.shortIndex);
        if (index === playingIndex) return;
        playingIndex = index;
        setActiveShortIndex(index);

        shortVideoRefs.current.forEach((video, videoIndex) => {
          if (!video) return;
          if (videoIndex === index) {
            video.play().then(
              () => setShortPaused(false),
              () => setShortPaused(true),
            );
          } else {
            video.pause();
          }
        });
      },
      { root: feed, threshold: 0.6 },
    );

    feed.querySelectorAll(".shorts-reel").forEach((reel) => observer.observe(reel));
    return () => observer.disconnect();
  }, [page, shortVideos]);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (!user) {
        setChatConversations([]);
        setSelectedConversation(null);
        setLiveMessages([]);
        setChatError("");
      }
      if (oauthPending.current) return;
      if (user && !user.emailVerified) {
        setPage("verify");
      } else if (user && ["landing", "auth", "verify"].includes(pageRef.current)) {
        setPage("discovery");
      } else if (!user && !["landing", "auth"].includes(pageRef.current)) {
        setPage("landing");
      }
    });
  }, []);

  useEffect(() => {
    if (!db || !authUser?.emailVerified) return;
    ensureUserProfile(authUser).catch((error) => {
      setChatError(getFirestoreErrorMessage(error));
    });
  }, [authUser?.uid, authUser?.displayName, authUser?.emailVerified]);

  useEffect(() => {
    if (!db || !authUser?.uid || page !== "messages") return undefined;
    setChatError("");
    const conversationsQuery = query(
      collection(db, "conversations"),
      where("members", "array-contains", authUser.uid),
    );
    return onFirestoreSnapshot(
      conversationsQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .sort(
            (left, right) =>
              (right.updatedAt?.toMillis?.() || 0) -
              (left.updatedAt?.toMillis?.() || 0),
          );
        setChatConversations(items);
      },
      (error) => setChatError(getFirestoreErrorMessage(error)),
    );
  }, [authUser?.uid, page]);

  useEffect(() => {
    if (!db || !authUser?.uid || page !== "chat" || !selectedConversation?.id) {
      setLiveMessages([]);
      return undefined;
    }
    setLiveMessages([]);
    setChatError("");
    const messagesQuery = query(
      collection(db, "conversations", selectedConversation.id, "messages"),
      orderBy("createdAt", "asc"),
      limit(100),
    );
    return onFirestoreSnapshot(
      messagesQuery,
      (snapshot) => {
        setLiveMessages(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
      },
      (error) => setChatError(getFirestoreErrorMessage(error)),
    );
  }, [authUser?.uid, page, selectedConversation?.id]);

  useEffect(() => {
    if (page !== "chat" || !chatScrollRef.current) return;
    chatScrollRef.current.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [liveMessages.length, page]);

  const navigate = (nextPage) => {
    setNotice("");
    setPage(nextPage);
  };
  const openAuth = (mode) => {
    setAuthMode(mode);
    setAuthError("");
    setVerificationMessage("");
    navigate("auth");
  };
  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };
  const uploadProfilePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showNotice("Choose an image file for your profile picture.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showNotice("Profile pictures must be 5 MB or smaller.");
      return;
    }
    if (!auth.currentUser || !storage) {
      showNotice(
        "Sign in and set VITE_FIREBASE_STORAGE_BUCKET to upload a picture.",
      );
      return;
    }

    setProfilePhotoBusy(true);
    try {
      const photoRef = storageRef(
        storage,
        `profile-pictures/${auth.currentUser.uid}`,
      );
      await uploadBytes(photoRef, file, { contentType: file.type });
      const photoURL = await getDownloadURL(photoRef);
      await updateProfile(auth.currentUser, { photoURL });
      setAuthUser({ ...auth.currentUser });
      showNotice("Your profile picture has been updated.");
    } catch (error) {
      console.error("Could not upload the profile picture.", error);
      showNotice(
        error?.code === "storage/bucket-not-found"
          ? "Firebase Storage bucket not found. Set VITE_FIREBASE_STORAGE_BUCKET to the bucket name shown in Firebase Console."
          : error?.code === "storage/unauthorized"
            ? "Firebase Storage denied the upload. Verify your email and deploy storage.rules."
            : "Couldn’t upload your picture. Check your connection and Firebase Storage setup, then try again.",
      );
    } finally {
      setProfilePhotoBusy(false);
    }
  };
  const removeProfilePhoto = async () => {
    if (!auth.currentUser) {
      showNotice("Sign in to remove your profile picture.");
      return;
    }

    setProfilePhotoBusy(true);
    try {
      await updateProfile(auth.currentUser, { photoURL: null });
      setAuthUser({ ...auth.currentUser });
      if (storage) {
        try {
          await deleteObject(
            storageRef(storage, `profile-pictures/${auth.currentUser.uid}`),
          );
        } catch (error) {
          if (error?.code !== "storage/object-not-found") throw error;
        }
        showNotice("Your profile picture has been removed.");
      } else {
        showNotice(
          "Your profile picture was removed, but Firebase Storage isn’t configured to delete its stored file.",
        );
      }
    } catch (error) {
      console.error("Could not remove the profile picture.", error);
      showNotice(
        "Couldn’t fully remove your picture. Check your connection and try again.",
      );
    } finally {
      setProfilePhotoBusy(false);
    }
  };
  const advanceProfile = () => {
    if (matchingProfiles.length) {
      setFeedIndex((index) => (index + 1) % matchingProfiles.length);
    }
  };
  const publishCreation = (event) => {
    event.preventDefault();
    if (!createCaption.trim() && !createMediaName) {
      showNotice("Add a caption or choose a file first.");
      return;
    }
    showNotice(`Your ${createType} is ready to share.`);
    setCreateCaption("");
    setCreateMediaName("");
    setShowCreateComposer(false);
  };
  const toggleInterest = (interest) => {
    setSelectedInterests((current) => {
      if (current.includes(interest)) {
        return current.filter((item) => item !== interest);
      }
      if (current.length < 5) return [...current, interest];
      return current;
    });
  };
  const openChat = (conversation) => {
    setSelectedConversation(conversation);
    setLiveMessages([]);
    setMessageDraft("");
    setChatError("");
    navigate("chat");
  };
  const startPrivateChat = async (event) => {
    event.preventDefault();
    const normalizedUsername = chatSearch.trim().toLowerCase();
    if (!authUser?.uid || !authUser.emailVerified) {
      setChatError("Sign in with a verified account to start a chat.");
      return;
    }
    if (!db) {
      setChatError("Cloud Firestore is not configured for this app.");
      return;
    }
    if (!normalizedUsername) {
      setChatError("Enter the other person’s username.");
      return;
    }
    setChatError("");
    setChatBusy(true);
    try {
      await ensureUserProfile(authUser);
      const usersQuery = query(
        collection(db, "users"),
        where("usernameNormalized", "==", normalizedUsername),
        limit(10),
      );
      const usersSnapshot = await getDocs(usersQuery);
      const otherUser = usersSnapshot.docs.find((item) => item.id !== authUser.uid);
      if (!otherUser) {
        setChatError("No other CrushZone member has that username yet.");
        return;
      }

      const otherProfile = otherUser.data();
      const members = [authUser.uid, otherUser.id].sort();
      const conversationId = members.join("_");
      const conversationRef = doc(db, "conversations", conversationId);
      let conversation;
      await runTransaction(db, async (transaction) => {
        const existing = await transaction.get(conversationRef);
        if (existing.exists()) {
          conversation = { id: existing.id, ...existing.data() };
          return;
        }
        const usernames = {
          [authUser.uid]: authUser.displayName || "You",
          [otherUser.id]: otherProfile.username,
        };
        const newConversation = {
          members,
          usernames,
          lastMessage: "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        transaction.set(conversationRef, newConversation);
        conversation = { id: conversationId, ...newConversation };
      });
      setChatSearch("");
      openChat(conversation);
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    } finally {
      setChatBusy(false);
    }
  };
  const sendMessage = async (event) => {
    event.preventDefault();
    const text = messageDraft.trim();
    if (!text) return;
    if (!authUser?.uid || !selectedConversation?.id || !db) {
      setChatError("Open a private conversation before sending a message.");
      return;
    }
    if (text.length > 2000) {
      setChatError("Messages must be 2,000 characters or fewer.");
      return;
    }
    setChatError("");
    setChatSending(true);
    try {
      const batch = writeBatch(db);
      const messageRef = doc(
        collection(db, "conversations", selectedConversation.id, "messages"),
      );
      batch.set(messageRef, {
        senderId: authUser.uid,
        text,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, "conversations", selectedConversation.id), {
        lastMessage: text,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setMessageDraft("");
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    } finally {
      setChatSending(false);
    }
  };
  const handleSignUp = async (event) => {
    event.preventDefault();
    setAuthError("");
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    if (!firebaseConfigured) {
      setAuthError("Firebase is not configured. Add the web app values to .env.local and restart Vite.");
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setAuthError("Username must be 3–20 characters using letters, numbers, or underscores.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setAuthError("Enter a valid email address. We’ll send a verification link before you can continue.");
      return;
    }
    if (password.length < 8) {
      setAuthError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Your passwords don’t match.");
      return;
    }
    setAuthBusy(true);
    verificationNextPage.current = "onboarding";
    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(credential.user, { displayName: cleanUsername });
      await sendEmailVerification(credential.user);
      setAuthUser(credential.user);
      setName(cleanUsername);
      verificationNextPage.current = "onboarding";
      setVerificationMessage(`We sent a verification link to ${cleanEmail}.`);
      navigate("verify");
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handleSignIn = async (event) => {
    event.preventDefault();
    setAuthError("");
    const cleanEmail = email.trim();
    if (!firebaseConfigured) {
      setAuthError("Firebase is not configured. Add the web app values to .env.local and restart Vite.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setAuthError("Enter a valid email address.");
      return;
    }
    setAuthBusy(true);
    verificationNextPage.current = "discovery";
    try {
      const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      setAuthUser(credential.user);
      if (!credential.user.emailVerified) {
        await sendEmailVerification(credential.user);
        verificationNextPage.current = "discovery";
        setVerificationMessage(`Verify your email address to continue. We sent a new link to ${cleanEmail}.`);
        navigate("verify");
      } else {
        setName(credential.user.displayName || "");
        navigate("discovery");
      }
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handleSocialSignIn = async (providerName) => {
    setAuthError("");
    if (!firebaseConfigured) {
      setAuthError("Firebase is not configured. Add the web app values to .env.local and restart Vite.");
      setAuthMode("signin");
      navigate("auth");
      return;
    }
    const provider =
      providerName === "google"
        ? new GoogleAuthProvider()
        : new OAuthProvider("apple.com");
    if (providerName === "apple") {
      provider.addScope("email");
      provider.addScope("name");
    }
    verificationNextPage.current = "username";
    oauthPending.current = true;
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      setAuthUser(user);
      if (!user.emailVerified) {
        await sendEmailVerification(user);
        verificationNextPage.current = "username";
        setVerificationMessage(`Verify your email address to continue. We sent a link to ${user.email}.`);
        navigate("verify");
      } else if (getAdditionalUserInfo(result)?.isNewUser) {
        setUsername("");
        navigate("username");
      } else {
        setName(user.displayName || "");
        navigate("discovery");
      }
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
      setAuthMode("signin");
      navigate("auth");
    } finally {
      oauthPending.current = false;
      setAuthBusy(false);
    }
  };
  const handleSetUsername = async (event) => {
    event.preventDefault();
    setAuthError("");
    const cleanUsername = username.trim();
    if (!isValidUsername(cleanUsername)) {
      setAuthError("Username must be 3–20 characters using letters, numbers, or underscores.");
      return;
    }
    if (!auth?.currentUser) {
      setAuthError("Your sign-in session expired. Please sign in again.");
      navigate("auth");
      return;
    }
    setAuthBusy(true);
    try {
      await updateProfile(auth.currentUser, { displayName: cleanUsername });
      setAuthUser({
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        emailVerified: auth.currentUser.emailVerified,
        displayName: auth.currentUser.displayName,
      });
      setName(cleanUsername);
      navigate("onboarding");
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handleCheckVerification = async () => {
    setAuthError("");
    if (!auth?.currentUser) {
      setAuthError("Your sign-in session expired. Please sign in again.");
      navigate("auth");
      return;
    }
    setAuthBusy(true);
    try {
      await reload(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        await getIdToken(auth.currentUser, true);
        setAuthUser({
          uid: auth.currentUser.uid,
          email: auth.currentUser.email,
          emailVerified: auth.currentUser.emailVerified,
          displayName: auth.currentUser.displayName,
        });
        navigate(verificationNextPage.current);
      } else {
        setAuthError("Email not verified yet. Open the link in your inbox, then try again.");
      }
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handleResendVerification = async () => {
    setAuthError("");
    if (!auth?.currentUser) {
      setAuthError("Your sign-in session expired. Please sign in again.");
      navigate("auth");
      return;
    }
    setAuthBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setVerificationMessage(`A new verification link was sent to ${auth.currentUser.email}.`);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handlePasswordReset = async () => {
    if (!firebaseConfigured || !auth) {
      setAuthError("Firebase is not configured. Add the web app values to .env.local and restart Vite.");
      return;
    }
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setAuthError("Enter your email address above first.");
      return;
    }
    setAuthError("");
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setVerificationMessage(`Password reset link sent to ${cleanEmail}.`);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handleSignOut = async () => {
    if (!auth) {
      navigate("landing");
      return;
    }
    try {
      await signOut(auth);
      setAuthUser(null);
      navigate("landing");
    } catch (error) {
      showNotice(getAuthErrorMessage(error));
    }
  };
  const handleDeleteAccount = async () => {
    if (!auth?.currentUser) {
      navigate("landing");
      return;
    }
    if (!window.confirm("Delete your account? This action cannot be undone.")) return;
    try {
      await deleteUser(auth.currentUser);
      setAuthUser(null);
      navigate("landing");
    } catch (error) {
      showNotice(getAuthErrorMessage(error));
    }
  };
  const toggleShortPlayback = () => {
    const video = shortVideoRefs.current[activeShortIndex];
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setShortPaused(false)).catch(() => {
        showNotice("This short couldn’t play. Check your connection and try again.");
      });
    } else {
      video.pause();
      setShortPaused(true);
    }
  };
  const shareShort = async () => {
    if (!navigator.share) {
      showNotice("Sharing isn’t available in this browser yet.");
      return;
    }
    try {
      await navigator.share({
        title: "CrushZone SHORTS",
        text: "Check out this short on CrushZone.",
        url: window.location.href,
      });
    } catch (error) {
      if (error?.name !== "AbortError") {
        showNotice("This short couldn’t be shared.");
      }
    }
  };

  const appClass = `app-shell ${darkMode ? "dark" : ""}`;
  const activeTab = page === "detail" ? "discovery" : page;

  let content;

  if (page === "auth") {
    const signingUp = authMode === "signup";
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content auth-content">
            <button className="icon-button back-button" onClick={() => navigate("landing")} aria-label="Back">
              <ArrowLeft size={21} />
            </button>
            <p className="eyebrow">{signingUp ? "YOUR NEXT CHAPTER" : "WELCOME BACK"}</p>
            <h1 className="page-title">{signingUp ? "Create your account" : "Sign in"}</h1>
            <p className="page-subtitle">
              {signingUp
                ? "Add a username and a real email address. We’ll verify your email before you get started."
                : "Sign in with the email address linked to your account."}
            </p>
            {!firebaseConfigured && (
              <div className="auth-info" role="status">
                Firebase web app config is missing. Copy <code>.env.example</code> to{" "}
                <code>.env.local</code>, add your Firebase Web App API key and App ID,
                then restart Vite.
              </div>
            )}
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            {verificationMessage && <p className="auth-success" role="status">{verificationMessage}</p>}
            <form
              onSubmit={signingUp ? handleSignUp : handleSignIn}
              className="auth-form"
            >
              {signingUp && (
                <>
                  <label className="field-label" htmlFor="auth-username">Username</label>
                  <input
                    id="auth-username"
                    className="text-field"
                    autoComplete="username"
                    minLength={3}
                    maxLength={20}
                    pattern="[A-Za-z0-9_]{3,20}"
                    placeholder="Choose a username"
                    required
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </>
              )}
              <label className="field-label" htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                className="text-field"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <label className="field-label" htmlFor="auth-password">Password</label>
              <div className="password-field">
                <input
                  id="auth-password"
                  className="text-field"
                  type={showPassword ? "text" : "password"}
                  autoComplete={signingUp ? "new-password" : "current-password"}
                  minLength={signingUp ? 8 : undefined}
                  placeholder={signingUp ? "At least 8 characters" : "Your password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  className="password-visibility"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {signingUp && (
                <>
                  <label className="field-label" htmlFor="auth-confirm-password">Confirm password</label>
                  <div className="password-field">
                    <input
                      id="auth-confirm-password"
                      className="text-field"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="Enter your password again"
                      required
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                    <button
                      className="password-visibility"
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </>
              )}
              {!signingUp && (
                <button
                  type="button"
                  className="text-button forgot-password"
                  onClick={handlePasswordReset}
                  disabled={authBusy}
                >
                  Forgot password?
                </button>
              )}
              <button
                className="button button-primary auth-submit"
                type="submit"
                disabled={authBusy || !firebaseConfigured}
              >
                {authBusy ? "Please wait…" : signingUp ? "Create Account" : "Sign In"}
              </button>
            </form>
            <div className="auth-divider"><span />or continue with<span /></div>
            <div className="social-buttons">
              <button
                className="social-button"
                onClick={() => handleSocialSignIn("google")}
                disabled={authBusy || !firebaseConfigured}
              >
                <span className="google-g">G</span> Google
              </button>
              <button
                className="social-button"
                onClick={() => handleSocialSignIn("apple")}
                disabled={authBusy || !firebaseConfigured}
              >
                <Apple size={19} fill="currentColor" /> Apple
              </button>
            </div>
            <p className="auth-switch">
              {signingUp ? "Already have an account?" : "New to CrushZone?"}{" "}
              <button
                className="text-button"
                onClick={() => openAuth(signingUp ? "signin" : "signup")}
              >
                {signingUp ? "Sign In" : "Create Account"}
              </button>
            </p>
          </section>
        </main>
      </>
    );
  } else if (page === "username") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content auth-content username-content">
            <p className="eyebrow">ONE LAST THING</p>
            <h1 className="page-title">Choose your username</h1>
            <p className="page-subtitle">
              Your email is verified with your sign-in provider. Pick a username
              to finish creating your account.
            </p>
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            <form className="auth-form" onSubmit={handleSetUsername}>
              <label className="field-label" htmlFor="provider-username">Username</label>
              <input
                id="provider-username"
                className="text-field"
                autoComplete="username"
                minLength={3}
                maxLength={20}
                pattern="[A-Za-z0-9_]{3,20}"
                placeholder="Choose a username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <p className="field-hint">3–20 letters, numbers, or underscores.</p>
              <button className="button button-primary auth-submit" disabled={authBusy}>
                {authBusy ? "Please wait…" : "Continue"}
              </button>
            </form>
          </section>
        </main>
      </>
    );
  } else if (page === "verify") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content auth-content verify-content">
            <span className="verify-icon"><Check size={31} /></span>
            <p className="eyebrow">ONE QUICK CHECK</p>
            <h1 className="page-title">Verify your email</h1>
            <p className="page-subtitle">
              We sent a verification link to{" "}
              <strong>{authUser?.email || email}</strong>. Open it to prove you
              can receive mail at this address.
            </p>
            {verificationMessage && <p className="auth-success" role="status">{verificationMessage}</p>}
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            <button
              className="button button-primary auth-submit"
              onClick={handleCheckVerification}
              disabled={authBusy}
            >
              {authBusy ? "Checking…" : "I’ve verified my email"}
            </button>
            <button
              className="button button-quiet resend-button"
              onClick={handleResendVerification}
              disabled={authBusy}
            >
              Resend verification email
            </button>
            <p className="verify-hint">Check your spam folder if it’s not in your inbox.</p>
            <button className="text-button auth-back" onClick={handleSignOut}>
              Use a different account
            </button>
          </section>
        </main>
      </>
    );
  } else if (page === "landing") {
    content = (
      <>
        <main className="page-scroll landing-scroll">
          <section className="page-content landing-content">
            <header className="brand">
              <span className="brand-mark">
                <Heart size={20} fill="currentColor" />
              </span>
              <span>CrushZone</span>
            </header>
            <div className="landing-photo">
              <img src={photos[1]} alt="A smiling CrushZone member" />
              <div className="photo-caption">
                <Heart size={15} fill="currentColor" />
                <span>Your next great story starts here</span>
              </div>
              <span className="photo-sparkle sparkle-one">✦</span>
              <span className="photo-sparkle sparkle-two">✦</span>
            </div>
            <p className="eyebrow">GOOD PEOPLE. REAL SPARKS.</p>
            <h1>
              Meet someone who
              <br />
              <span>just gets you.</span>
            </h1>
            <p className="landing-copy">
              Real sparks, good conversations, and your kind of people. Start
              with a little crush.
            </p>
            <div className="social-buttons">
              <button className="social-button" onClick={() => handleSocialSignIn("google")} disabled={authBusy}>
                <span className="google-g">G</span> Continue with Google
              </button>
              <button className="social-button" onClick={() => handleSocialSignIn("apple")} disabled={authBusy}>
                <Apple size={19} fill="currentColor" /> Continue with Apple
              </button>
            </div>
            <p className="legal-copy">
              By continuing, you agree to our <a href="#terms">Terms</a> and{" "}
              <a href="#privacy">Privacy Policy</a>.
            </p>
          </section>
        </main>
        <div className="landing-actions">
          <button className="button button-primary" onClick={() => openAuth("signup")}>
            Create Account
          </button>
          <p>
            Already have an account?{" "}
            <button className="text-button" onClick={() => openAuth("signin")}>
              Sign In
            </button>
          </p>
        </div>
      </>
    );
  } else if (page === "onboarding") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content onboarding-content">
            <button className="icon-button back-button" onClick={() => navigate("landing")} aria-label="Back">
              <ArrowLeft size={21} />
            </button>
            <div className="step-count">A LITTLE ABOUT YOU <span>01 / 03</span></div>
            <h1 className="page-title">Let’s get to know you</h1>
            <p className="page-subtitle">A few little things help us find your people.</p>

            <label className="field-label" htmlFor="your-name">Your name</label>
            <input
              id="your-name"
              className="text-field"
              placeholder="What should we call you?"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <label className="field-label" htmlFor="birthday">Birthday</label>
            <div className="input-with-icon">
              <input
                id="birthday"
                className="text-field"
                type="date"
                value={birthday}
                onChange={(event) => setBirthday(event.target.value)}
              />
              <CalendarDays size={18} />
            </div>
            <label className="field-label">I identify as</label>
            <div className="choice-row">
              {["Woman", "Man", "Non-binary"].map((choice) => (
                <button
                  className={`choice-chip ${gender === choice ? "selected" : ""}`}
                  key={choice}
                  onClick={() => setGender(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>

            <div className="label-with-count">
              <label className="field-label">Your interests</label>
              <span>{selectedInterests.length}/5</span>
            </div>
            <p className="field-hint">Pick 3 to 5 things you love</p>
            <div className="interest-list">
              {interestOptions.map((interest) => (
                <button
                  className={`interest-chip ${selectedInterests.includes(interest) ? "selected" : ""}`}
                  key={interest}
                  onClick={() => toggleInterest(interest)}
                >
                  {selectedInterests.includes(interest) && <Check size={14} />}
                  {interest}
                </button>
              ))}
            </div>
          </section>
        </main>
        <div className="sticky-actions">
          <button
            className="button button-primary"
            onClick={() => {
              if (!name.trim()) {
                showNotice("Add your name to continue.");
              } else if (selectedInterests.length < 3) {
                showNotice("Choose at least 3 interests to continue.");
              } else {
                navigate("discovery");
              }
            }}
          >
            Continue <ArrowRight size={18} />
          </button>
        </div>
      </>
    );
  } else if (page === "discovery") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content discovery-content">
            <header className="discovery-toolbar">
              <div className="discovery-heading">
                <h1 className="page-title">Discover</h1>
                <p className="location-line"><MapPin size={14} /> Brooklyn, NY <span>·</span> 25 miles</p>
              </div>
              <label className="discovery-search">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search profiles"
                  placeholder="Search people"
                  value={discoverySearch}
                  onChange={(event) => {
                    setDiscoverySearch(event.target.value);
                    setFeedIndex(0);
                  }}
                />
              </label>
              <button
                className="icon-button create-post-button"
                onClick={() => setShowCreateComposer(true)}
                aria-label="Create a post or video"
              >
                <Plus size={23} />
              </button>
            </header>
            {matchingProfiles.length ? (
              <>
                <button className="discovery-photo" onClick={() => navigate("detail")} aria-label={`View ${currentProfile.name}'s profile`}>
                  <img src={currentProfile.photo} alt={`${currentProfile.name}'s profile`} />
                  <span className="verified-badge"><Check size={13} /></span>
                </button>
                <div className="profile-summary">
                  <div className="profile-heading">
                    <div>
                      <h2>{currentProfile.name}, {currentProfile.age}</h2>
                      <p>{currentProfile.bio}</p>
                    </div>
                    <button className="icon-button mini-arrow" onClick={() => navigate("detail")} aria-label="View profile">
                      <ArrowRight size={19} />
                    </button>
                  </div>
                  <div className="profile-meta">
                    <span><span className="online-dot" /> {currentProfile.distance}</span>
                    <span className="tag-mini">♫ &nbsp;{currentProfile.interests[2]}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="discovery-empty">
                <Search size={25} />
                <strong>No profiles found</strong>
                <span>Try another name or interest.</span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          {matchingProfiles.length > 0 && (
            <div className="discovery-actions">
              <button className="round-action pass-action" aria-label="Pass" onClick={advanceProfile}>
                <X size={25} />
              </button>
              <button className="round-action like-action" aria-label="Like" onClick={() => navigate("match")}>
                <Heart size={26} fill="currentColor" />
              </button>
              <button className="round-action star-action" aria-label="Super like" onClick={() => navigate("detail")}>
                <Star size={23} fill="currentColor" />
              </button>
            </div>
          )}
          <BottomNavigation page={activeTab} navigate={navigate} />
        </div>
      </>
    );
  } else if (page === "detail") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content detail-content">
            <header className="detail-toolbar">
              <button className="icon-button" onClick={() => navigate("discovery")} aria-label="Back">
                <ArrowLeft size={21} />
              </button>
              <span>Profile</span>
              <button className="icon-button" aria-label="More options">
                <MoreHorizontal size={22} />
              </button>
            </header>
            <div className="detail-hero"><img src={currentProfile.photo} alt={`${currentProfile.name}`} /></div>
            <div className="detail-name">
              <h1>{currentProfile.name}, {currentProfile.age}</h1>
              <span className="verified-check"><Check size={13} /></span>
            </div>
            <p className="detail-location"><MapPin size={14} /> Brooklyn · {currentProfile.distance}</p>
            <h2 className="section-title">A little about me</h2>
            <p className="body-copy">
              Big fan of slow Sunday mornings, trying every little café in the
              city, and saying yes to a last-minute adventure. Tell me your
              go-to karaoke song!
            </p>
            <h2 className="section-title">Things I’m into</h2>
            <div className="detail-tags">
              {currentProfile.interests.map((interest) => (
                <span className="detail-tag" key={interest}>{interest}</span>
              ))}
            </div>
            <h2 className="section-title gallery-title">A few more moments</h2>
            <div className="detail-gallery">
              {[photos[(feedIndex + 1) % photos.length], photos[(feedIndex + 2) % photos.length]].map((photo) => (
                <img src={photo} key={photo} alt="More profile moments" />
              ))}
            </div>
          </section>
        </main>
        <div className="app-bottom">
          <div className="detail-actions">
            <button className="button button-outline" onClick={() => navigate("messages")}>
              <MessageCircle size={17} /> Message
            </button>
            <button className="button button-pink" onClick={() => navigate("match")}>
              <Heart size={17} fill="currentColor" /> Like
            </button>
          </div>
          <BottomNavigation page="discovery" navigate={navigate} />
        </div>
      </>
    );
  } else if (page === "match") {
    content = (
      <>
        <main className="page-scroll match-scroll">
          <section className="page-content match-content">
            <button className="icon-button match-close" onClick={() => navigate("discovery")} aria-label="Close">
              <X size={21} />
            </button>
            <div className="match-art">
              <div className="match-orbit orbit-outer">
                <div className="match-orbit orbit-inner">
                  <Heart size={73} fill="currentColor" strokeWidth={1.5} />
                </div>
              </div>
              <Sparkles className="match-sparkle spark-a" size={27} />
              <Sparkles className="match-sparkle spark-b" size={19} />
              <span className="match-confetti confetti-a">✦</span>
              <span className="match-confetti confetti-b">✧</span>
            </div>
            <p className="eyebrow">LOOK AT YOU TWO</p>
            <h1 className="match-title">It’s a Crush!</h1>
            <p className="match-subtitle">You and {currentProfile.name} liked each other.</p>
            <div className="match-avatars">
              <img src={photos[1]} alt="Your profile" />
              <span><Heart size={20} fill="currentColor" /></span>
              <img src={currentProfile.photo} alt={currentProfile.name} />
            </div>
            <div className="match-note">That’s the start of something cute.</div>
          </section>
        </main>
        <div className="sticky-actions match-actions">
          <button className="button button-primary" onClick={() => navigate("messages")}>
            <MessageCircle size={18} fill="currentColor" /> Send a Message
          </button>
          <button className="button button-quiet" onClick={() => navigate("discovery")}>
            Keep Browsing
          </button>
        </div>
      </>
    );
  } else if (page === "shorts") {
    content = (
      <>
        <main className="page-scroll shorts-scroll" ref={shortFeedRef}>
          {shortsLoading && (
            <div className="shorts-status" role="status">Loading Shorts…</div>
          )}
          {!shortsLoading && shortsError && (
            <div className="shorts-status" role="alert">
              <p>{shortsError}</p>
              {!authUser ? (
                <button className="shorts-retry" onClick={() => navigate("auth")}>
                  Sign in
                </button>
              ) : (
                <button
                  className="shorts-retry"
                  onClick={() => setShortsReload((attempt) => attempt + 1)}
                >
                  Try again
                </button>
              )}
            </div>
          )}
          {!shortsLoading && !shortsError && shortVideos.length === 0 && (
            <div className="shorts-status" role="status">No Shorts are available right now.</div>
          )}
          {shortVideos.map((video, index) => {
            const liked = Boolean(shortLikes[video.id]);
            return (
              <article
                className="shorts-reel"
                key={video.id}
                data-short-index={index}
              >
                <video
                  ref={(element) => {
                    shortVideoRefs.current[index] = element;
                  }}
                  className="shorts-video"
                  src={video.src}
                  poster={video.image}
                  loop
                  muted={shortMuted}
                  playsInline
                  preload={index === 0 ? "auto" : "metadata"}
                  onPlay={(event) => {
                    if (shortVideoRefs.current[activeShortIndex] === event.currentTarget) {
                      setShortPaused(false);
                    }
                  }}
                  onPause={(event) => {
                    if (shortVideoRefs.current[activeShortIndex] === event.currentTarget) {
                      setShortPaused(true);
                    }
                  }}
                />
                <div className="shorts-overlay">
                  <header className="shorts-topbar">
                    <span>SHORTS</span>
                    <button
                      className="shorts-icon-button"
                      onClick={() => setShortMuted((muted) => !muted)}
                      aria-label={shortMuted ? "Unmute video" : "Mute video"}
                    >
                      {shortMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    </button>
                  </header>
                  {index === activeShortIndex && (
                    <button
                      className={`shorts-play-button ${shortPaused ? "is-paused" : ""}`}
                      onClick={toggleShortPlayback}
                      aria-label={shortPaused ? "Play video" : "Pause video"}
                    >
                      {shortPaused ? <Play size={28} fill="currentColor" /> : <Pause size={28} fill="currentColor" />}
                    </button>
                  )}
                  <div className="shorts-bottom">
                    <div className="shorts-description">
                      <div className="shorts-creator">
                        <img src={video.image} alt="" />
                        <a
                          className="shorts-creator-name"
                          href={video.userUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {video.userName}
                        </a>
                        <span className="creator-follow">Follow</span>
                      </div>
                      <p>Video by {video.userName}.</p>
                      <a
                        className="shorts-audio"
                        href={video.pexelsUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View on Pexels
                      </a>
                    </div>
                    <div className="shorts-actions">
                      <button
                        className={`shorts-action ${liked ? "liked" : ""}`}
                        onClick={() =>
                          setShortLikes((current) => ({
                            ...current,
                            [video.id]: !current[video.id],
                          }))
                        }
                        aria-label={liked ? "Unlike video" : "Like video"}
                      >
                        <Heart size={27} fill={liked ? "currentColor" : "none"} />
                        <span>{liked ? "1.3k" : "1.2k"}</span>
                      </button>
                      <button
                        className="shorts-action"
                        onClick={() => showNotice("Comments are coming soon.")}
                        aria-label="View comments"
                      >
                        <MessageCircle size={26} />
                        <span>84</span>
                      </button>
                      <button className="shorts-action" onClick={shareShort} aria-label="Share video">
                        <Share2 size={25} />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </main>
        <div className="app-bottom">
          <BottomNavigation page="shorts" navigate={navigate} />
        </div>
      </>
    );
  } else if (page === "messages") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content messages-content">
            <header className="screen-header">
              <h1 className="page-title">Messages</h1>
            </header>
            <form className="new-chat-form" onSubmit={startPrivateChat}>
              <label htmlFor="chat-username">Start a private chat</label>
              <p>Find a member by their exact username.</p>
              <div className="new-chat-input">
                <input
                  id="chat-username"
                  value={chatSearch}
                  onChange={(event) => setChatSearch(event.target.value)}
                  placeholder="Enter username"
                  autoComplete="off"
                />
                <button type="submit" disabled={chatBusy} aria-label="Find member">
                  <Search size={18} />
                </button>
              </div>
            </form>
            {chatError && <p className="chat-error" role="alert">{chatError}</p>}
            <div className="section-row">
              <h2 className="section-title">Your conversations</h2>
            </div>
            <div className="conversation-list">
              {chatConversations.map((conversation) => {
                const partnerId = conversation.members.find(
                  (memberId) => memberId !== authUser?.uid,
                );
                const partnerName =
                  conversation.usernames?.[partnerId] || "CrushZone member";
                return (
                  <button
                    className="conversation-row"
                    key={conversation.id}
                    onClick={() => openChat(conversation)}
                  >
                    <span className="conversation-avatar fallback-avatar">
                      {partnerName.charAt(0).toUpperCase()}
                    </span>
                    <span className="conversation-text">
                      <strong>{partnerName}</strong>
                      <span>{conversation.lastMessage || "Start the conversation"}</span>
                    </span>
                    <span className="conversation-time">
                      {formatChatTime(conversation.updatedAt)}
                    </span>
                  </button>
                );
              })}
            </div>
            {!chatBusy && chatConversations.length === 0 && !chatError && (
              <div className="empty-conversations">
                <span className="empty-chat-icon"><MessageCircle size={23} /></span>
                <strong>No conversations yet</strong>
                <span>Search for a username above to start a private chat.</span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="messages" navigate={navigate} />
        </div>
      </>
    );
  } else if (page === "chat") {
    content = (
      <>
        <main className="page-scroll chat-scroll" ref={chatScrollRef}>
          <section className="page-content chat-content">
            <header className="chat-header">
              <button className="icon-button" onClick={() => navigate("messages")} aria-label="Back to messages">
                <ArrowLeft size={21} />
              </button>
              <span className="chat-avatar-fallback">
                {currentChatName.charAt(0).toUpperCase()}
              </span>
              <div className="chat-header-copy">
                <strong>{currentChatName}</strong>
                <span><i /> Private conversation</span>
              </div>
              <button className="icon-button chat-more" aria-label="More options">
                <MoreHorizontal size={22} />
              </button>
            </header>
            <div className="chat-date">LIVE CHAT</div>
            {chatError && <p className="chat-error" role="alert">{chatError}</p>}
            {liveMessages.length === 0 && !chatError && (
              <div className="empty-chat">
                <strong>Say hello to {currentChatName}</strong>
                <span>Your messages will appear here in real time.</span>
              </div>
            )}
            {liveMessages.map((message) => {
              const isMine = message.senderId === authUser?.uid;
              return (
                <div className={`sent-message-group ${isMine ? "mine" : "theirs"}`} key={message.id}>
                  <div className={`message-bubble ${isMine ? "sent" : "received"}`}>
                    {message.text}
                  </div>
                  <span className={`message-time ${isMine ? "sent-time" : "received-time"}`}>
                    {formatChatTime(message.createdAt)}
                  </span>
                </div>
              );
            })}
          </section>
        </main>
        <form className="chat-composer" onSubmit={sendMessage}>
          <input
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            placeholder="Write a message..."
            aria-label="Write a message"
            maxLength={2000}
            disabled={!selectedConversation}
          />
          <button
            className="composer-send"
            type="submit"
            aria-label="Send message"
            disabled={chatSending || !selectedConversation}
          >
            <Send size={18} />
          </button>
        </form>
      </>
    );
  } else if (page === "likes") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content likes-content">
            <h1 className="page-title">Likes You</h1>
            <p className="page-subtitle">Your next crush might be right here.</p>
            <div className="likes-grid">
              {[
                { name: "Nina", age: 26, photo: photos[2] },
                { name: "Chris", age: 28, photo: photos[0] },
                { name: "Lena", age: 24, photo: photos[3] },
                { name: "Jamie", age: 27, photo: photos[1] },
                { name: "Robin", age: 25, photo: photos[2] },
                { name: "Taylor", age: 29, photo: photos[0] },
              ].map((person, index) => (
                <button
                  className="like-card"
                  key={`${person.name}-${index}`}
                  onClick={() => {
                    setFeedIndex(index % profiles.length);
                    navigate("detail");
                  }}
                >
                  <img src={person.photo} alt={`${person.name}'s profile`} />
                  <span className="like-card-caption">
                    <strong>{person.name}, {person.age}</strong>
                    <Heart size={17} fill="currentColor" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="likes" navigate={navigate} />
        </div>
      </>
    );
  } else if (page === "profile") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content edit-profile-content">
            <header className="screen-header">
              <div>
                <h1 className="page-title">My Profile</h1>
                <p className="page-subtitle">Make your profile feel like you.</p>
              </div>
              <button className="icon-button soft-icon" onClick={() => navigate("settings")} aria-label="Settings">
                <Settings size={19} />
              </button>
            </header>
            <div className="photo-editor">
              <div className="profile-photo-slot">
                <button
                  className="edit-photo"
                  type="button"
                  onClick={() => profilePhotoInput.current?.click()}
                  aria-label={authUser?.photoURL ? "Change profile picture" : "Upload profile picture"}
                  disabled={profilePhotoBusy}
                >
                  {authUser?.photoURL ? (
                    <img src={authUser.photoURL} alt="Your profile picture" />
                  ) : (
                    <ImagePlus size={24} />
                  )}
                  {profilePhotoBusy && <span className="photo-uploading">Saving…</span>}
                </button>
                {authUser?.photoURL && (
                  <button
                    className="photo-delete-button"
                    type="button"
                    onClick={removeProfilePhoto}
                    aria-label="Delete profile picture"
                    disabled={profilePhotoBusy}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                <input
                  ref={profilePhotoInput}
                  className="visually-hidden"
                  type="file"
                  accept="image/*"
                  onChange={uploadProfilePhoto}
                  aria-label="Choose a profile picture"
                />
              </div>
              <div className="edit-photo" aria-hidden="true">
                <img src={photos[1]} alt="" />
              </div>
              <div className="edit-photo photo-placeholder" aria-hidden="true">
                <ImagePlus size={24} />
              </div>
            </div>
            <label className="field-label" htmlFor="edit-name">Name</label>
            <div className="name-age-row">
              <input
                id="edit-name"
                className="text-field"
                value={name || "Alex"}
                onChange={(event) => setName(event.target.value)}
              />
              <span className="age-pill">27</span>
            </div>
            <label className="field-label" htmlFor="edit-bio">About me</label>
            <textarea
              id="edit-bio"
              className="text-field bio-field"
              rows="3"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
            <div className="label-with-count">
              <label className="field-label">My interests</label>
              <button className="text-link" onClick={() => navigate("onboarding")}>Edit</button>
            </div>
            <div className="profile-interest-list">
              {selectedInterests.map((interest) => (
                <span className="profile-interest" key={interest}>{interest}</span>
              ))}
            </div>
            <h2 className="section-title preferences-title">Discovery preferences</h2>
            <div className="preference-label">
              <span>Age range</span><strong>{ageRange[0]} – {ageRange[1]}</strong>
            </div>
            <div className="range-pair">
              <input
                type="range"
                min="18"
                max={ageRange[1] - 1}
                value={ageRange[0]}
                onChange={(event) => setAgeRange([Number(event.target.value), ageRange[1]])}
                aria-label="Minimum age"
              />
              <input
                type="range"
                min={ageRange[0] + 1}
                max="60"
                value={ageRange[1]}
                onChange={(event) => setAgeRange([ageRange[0], Number(event.target.value)])}
                aria-label="Maximum age"
              />
            </div>
            <div className="preference-label">
              <span>Maximum distance</span><strong>{distance} miles</strong>
            </div>
            <input
              className="single-range"
              type="range"
              min="1"
              max="100"
              value={distance}
              onChange={(event) => setDistance(Number(event.target.value))}
              aria-label="Maximum distance"
            />
          </section>
        </main>
        <div className="app-bottom">
          <div className="save-profile">
            <button className="button button-primary" onClick={() => showNotice("Your profile has been updated.")}>
              Save Changes
            </button>
          </div>
          <BottomNavigation page="profile" navigate={navigate} />
        </div>
      </>
    );
  } else {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content settings-content">
            <header className="settings-header">
              <button className="icon-button" onClick={() => navigate("profile")} aria-label="Back to profile">
                <ArrowLeft size={21} />
              </button>
              <h1 className="page-title">Settings</h1>
            </header>
            <p className="settings-group-label">YOUR ACCOUNT</p>
            <div className="settings-card">
              <div className="setting-row">
                <span className="setting-icon blue-icon"><Bell size={18} /></span>
                <span className="setting-copy"><strong>Notifications</strong><small>Likes, matches, and messages</small></span>
                <button className={`toggle ${notifications ? "on" : ""}`} onClick={() => setNotifications(!notifications)} aria-label="Toggle notifications"><i /></button>
              </div>
              <div className="setting-row">
                <span className="setting-icon pink-icon"><Sparkles size={18} /></span>
                <span className="setting-copy"><strong>Dark mode</strong><small>A softer look for nighttime scrolling</small></span>
                <button className={`toggle ${darkMode ? "on" : ""}`} onClick={() => setDarkMode(!darkMode)} aria-label="Toggle dark mode"><i /></button>
              </div>
              <div className="setting-row">
                <span className="setting-icon green-icon"><UserRound size={18} /></span>
                <span className="setting-copy"><strong>Show online status</strong><small>Let matches know when you’re around</small></span>
                <button className={`toggle ${onlineStatus ? "on" : ""}`} onClick={() => setOnlineStatus(!onlineStatus)} aria-label="Toggle online status"><i /></button>
              </div>
            </div>
            <p className="settings-group-label">PRIVACY & SAFETY</p>
            <div className="settings-card">
              <button className="setting-link" onClick={() => showNotice("Your privacy controls are up to date.")}>
                <span className="setting-icon blue-icon"><Shield size={18} /></span>
                <span className="setting-copy"><strong>Privacy & Safety</strong></span>
                <ChevronRight size={18} />
              </button>
              <button className="setting-link" onClick={() => showNotice("You haven’t blocked anyone.")}>
                <span className="setting-icon pink-icon"><X size={18} /></span>
                <span className="setting-copy"><strong>Blocked contacts</strong><small>Manage people you’ve blocked</small></span>
                <ChevronRight size={18} />
              </button>
              <button className="setting-link" onClick={() => showNotice("Help is on the way.")}>
                <span className="setting-icon yellow-icon"><CircleHelp size={18} /></span>
                <span className="setting-copy"><strong>Help & support</strong></span>
                <ChevronRight size={18} />
              </button>
            </div>
            <p className="settings-group-label">MORE</p>
            <div className="settings-card">
              <button className="setting-link" onClick={handleSignOut}>
                <span className="setting-icon neutral-icon"><ArrowLeft size={18} /></span>
                <span className="setting-copy"><strong>Log out</strong></span>
                <ChevronRight size={18} />
              </button>
              <button
                className="setting-link danger-link"
                onClick={handleDeleteAccount}
              >
                <span className="setting-icon pink-icon"><X size={18} /></span>
                <span className="setting-copy"><strong>Delete account</strong></span>
                <ChevronRight size={18} />
              </button>
            </div>
            <p className="version-note">CrushZone · Version 1.0.0</p>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="settings" navigate={navigate} />
        </div>
      </>
    );
  }

  return (
    <div className={appClass}>
      {content}
      {showCreateComposer && (
        <div className="composer-backdrop">
          <section
            className="create-composer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-composer-title"
          >
            <header className="composer-header">
              <div>
                <p className="eyebrow">SHARE A MOMENT</p>
                <h2 id="create-composer-title">Create something</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setShowCreateComposer(false)}
                aria-label="Close composer"
              >
                <X size={21} />
              </button>
            </header>
            <div className="composer-type-picker" aria-label="Choose what to create">
              <button
                type="button"
                className={createType === "post" ? "selected" : ""}
                onClick={() => {
                  setCreateType("post");
                  setCreateMediaName("");
                }}
              >
                Post
              </button>
              <button
                type="button"
                className={createType === "video" ? "selected" : ""}
                onClick={() => {
                  setCreateType("video");
                  setCreateMediaName("");
                }}
              >
                Video
              </button>
            </div>
            <form onSubmit={publishCreation}>
              <label className="composer-upload">
                <ImagePlus size={23} />
                <span>{createMediaName || `Choose a ${createType === "video" ? "video" : "photo"}`}</span>
                <input
                  type="file"
                  accept={createType === "video" ? "video/*" : "image/*"}
                  onChange={(event) =>
                    setCreateMediaName(event.target.files?.[0]?.name || "")
                  }
                />
              </label>
              <label className="sr-only" htmlFor="create-caption">Write a caption</label>
              <textarea
                id="create-caption"
                className="composer-caption"
                placeholder="Write a caption..."
                maxLength={500}
                value={createCaption}
                onChange={(event) => setCreateCaption(event.target.value)}
              />
              <button className="button button-primary composer-submit" type="submit">
                Create {createType}
              </button>
            </form>
          </section>
        </div>
      )}
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}
