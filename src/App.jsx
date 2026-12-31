import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Apple,
  Bell,
  BookOpen,
  Camera,
  CameraOff,
  Clapperboard,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  Forward,
  Heart,
  House,
  ImagePlus,
  Mic,
  MicOff,
  ListFilter,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Paperclip,
  Pause,
  Phone,
  Pin,
  Play,
  Plus,
  PhoneOff,
  Search,
  Send,
  Reply,
  RotateCcw,
  Share2,
  Settings,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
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
} from "./supabaseAuth.js";
import { auth, firebaseConfigured } from "./firebase.js";
import { supabase, supabaseConfigured } from "./supabase.js";
import {
  subscribeToTable,
  toCall,
  toConversation,
  toMessage,
  toProfile,
  toStory,
} from "./supabaseData.js";
import useWebRtcCall from "./useWebRtcCall.js";
import {
  fetchCommunityShorts,
  readShortLikes,
  saveShortLikes,
  readShortLikeCounts,
  saveShortLikeCounts,
  readShortComments,
  saveShortComments,
} from "./shortsStorage.js";

const photos = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1526510747491-58f928ec870f?auto=format&fit=crop&w=1100&q=85",
];
// Remote avatars (notably Google-hosted ones) are often refused when a Referer header is sent,
// so omit it; show the fallback only when the image genuinely fails to load.
function ProfileImage({ src, fallback = null, ...imgProps }) {
  const [failedSrc, setFailedSrc] = useState("");
  if (!src || failedSrc === src) return fallback;
  return (
    <img
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      {...imgProps}
      src={src}
      onError={() => setFailedSrc(src)}
    />
  );
}

function CrushZoneMark() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className="cz-logo-svg">
      <defs>
        <linearGradient id="cz-logo-grad" x1="6" y1="8" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff3f94" />
          <stop offset="58%" stopColor="#ff6c85" />
          <stop offset="100%" stopColor="#ffa259" />
        </linearGradient>
      </defs>
      <path
        d="M24 41.2C23.3 41.2 22.6 40.9 22 40.4C12.2 32.1 6.5 25.7 6.5 18.2C6.5 12.1 11.1 7.6 16.9 7.6C20.2 7.6 22.8 9.2 24 11.5C25.2 9.2 27.8 7.6 31.1 7.6C36.9 7.6 41.5 12.1 41.5 18.2C41.5 25.7 35.8 32.1 26 40.4C25.4 40.9 24.7 41.2 24 41.2Z"
        stroke="url(#cz-logo-grad)"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="22.8" r="8.4" stroke="url(#cz-logo-grad)" strokeWidth="2.1" />
      <circle cx="24" cy="22.8" r="4.6" stroke="url(#cz-logo-grad)" strokeWidth="1.9" />
      <circle cx="24" cy="22.8" r="1.4" fill="url(#cz-logo-grad)" />
      <path d="M24 12.1V15.4M24 30.2V33.5M13.3 22.8H16.6M31.4 22.8H34.7" stroke="url(#cz-logo-grad)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function RadarSweepIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="radar-sweep-svg">
      <circle cx="20" cy="20" r="14.5" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.82" />
      <circle cx="20" cy="20" r="9.2" stroke="currentColor" strokeWidth="1.7" strokeOpacity="0.86" />
      <circle cx="20" cy="20" r="4.1" stroke="currentColor" strokeWidth="1.7" />
      <path d="M20 3.5V36.5M3.5 20H36.5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M20 20L32.2 7.8" stroke="#ffb6d8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M27.4 7.8H32.2V12.6" stroke="#ffb6d8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShortsNavIcon({ active }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <rect
        x="2.8"
        y="4.8"
        width="18.4"
        height="14.4"
        rx="4.4"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M10.1 9.2L15.1 12L10.1 14.8V9.2Z"
        fill={active ? "#191130" : "currentColor"}
        stroke={active ? "#191130" : "currentColor"}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getAvatarGradient(seed) {
  const gradients = [
    "linear-gradient(145deg, #6d28d9, #db2777)",
    "linear-gradient(145deg, #4f46e5, #9333ea)",
    "linear-gradient(145deg, #7c3aed, #ec4899 68%, #fb923c)",
    "linear-gradient(145deg, #2563eb, #7c3aed)",
    "linear-gradient(145deg, #be185d, #f97316)",
  ];
  const text = String(seed || "");
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 997;
  }
  return gradients[Math.abs(hash) % gradients.length];
}

function getDailySeed() {
  const today = new Date();
  return `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
}

function getDailyRank(profile, seed) {
  const source = `${seed}:${profile.id || profile.name}`;
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) % 1000003;
  }
  return hash;
}

function getProfilePhoto(profile) {
  if (!profile) return "";
  const photoURL =
    profile.photoURL ||
    profile.photo_url ||
    profile.photo ||
    profile.image ||
    profile.ownerPhotoURL ||
    "";
  return typeof photoURL === "string" ? photoURL.trim() : "";
}

function profileFromRow(row) {
  const profile = toProfile(row);
  const resolvedPhoto = getProfilePhoto(profile);
  return {
    ...profile,
    name: profile.username,
    photo: resolvedPhoto,
    photoURL: resolvedPhoto,
    bio: "",
    interests: Array.isArray(row.interests) ? row.interests : [],
    birthday: row.birthday || "",
  };
}

function isValidCoords(latitude, longitude) {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function formatDistanceAway(distanceKm) {
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round((distanceKm * 1000) / 50) * 50);
    return `${meters}m`;
  }
  const rounded = Math.round(distanceKm * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}km`;
}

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
  "Gaming",
  "Photography",
  "Tech",
  "Fashion",
  "Cooking",
  "Yoga",
  "Dance",
  "Writing",
  "Music",
  "Reading",
];

const chatAttachmentTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "audio/mpeg",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/rtf",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
const maxChatAttachmentSize = 25 * 1024 * 1024;
const storyMediaTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
const maxStoryMediaSize = 25 * 1024 * 1024;
const shortVideoExtensions = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
const maxShortVideoSize = 50 * 1024 * 1024;

function getAuthErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "That email already has an account. Sign in instead.",
    "email_address_invalid": "Enter a valid email address.",
    "email_exists": "That email already has an account. Sign in instead.",
    "user_already_exists": "That email already has an account. Sign in instead.",
    "weak_password": "Choose a stronger password with at least 8 characters.",
    "signup_disabled": "Account creation is disabled in Supabase Authentication.",
    "unsupported_provider": "Google sign-in is not enabled in Supabase Authentication.",
    "over_email_send_rate_limit": "Too many verification emails. Please wait before trying again.",
    "over_request_rate_limit": "Too many attempts. Please wait before trying again.",
    "email_not_confirmed": "Confirm your email address before signing in.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Choose a password with at least 8 characters.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/user-not-found": "No account was found for that email.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/operation-not-allowed": "This sign-in method is disabled. Enable it under Firebase Console â†’ Authentication â†’ Sign-in method.",
    "auth/configuration-not-found": "Firebase Authentication is not configured for this project. Set it up in Firebase Console â†’ Authentication, then enable Email/Password.",
    "auth/unauthorized-domain": "This site domain is not authorized in Firebase Authentication settings.",
    "auth/api-key-not-valid": "The Firebase web API key is invalid. Check your Firebase app config.",
    "auth/invalid-api-key": "The Firebase web API key is invalid. Check your Firebase app config and API key restrictions.",
    "auth/app-not-authorized": "This app is not authorized for the Firebase API key. Check its API restrictions.",
    "auth/account-exists-with-different-credential": "An account already uses this email with a different sign-in method.",
    "auth/requires-recent-login": "Please sign in again before deleting your account.",
  };
  if (messages[error?.code]) return messages[error.code];
  if (error?.error_code === "validation_failed" && error?.msg?.includes("Unsupported provider")) {
    return "Google sign-in is not enabled. Enable Google under Supabase Authentication â†’ Providers.";
  }
  if (error?.code === "invalid_credentials") {
    return "The email or password is incorrect.";
  }
  if (error?.code) {
    return `${error.message || "Authentication failed"} (${error.code}).`;
  }
  if (error?.message) return error.message;
  return "Authentication failed unexpectedly. Please try again.";
}

function isValidUsername(value) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

function getFirestoreErrorMessage(error) {
  const code = error?.code;
  const message = error?.message || "";

  if (!error && !message) {
    return "Could not connect to Supabase. Check the project configuration and try again.";
  }
  if (code === "42501" || message.includes("row-level security") || message.includes("RLS")) {
    return "Database access denied. Check your Supabase session and the database permissions and row-level security policies.";
  }
  if (code === "PGRST301" || message.includes("JWT") || message.includes("JWTClaims") || message.includes("invalid token")) {
    return "Authentication is invalid. Sign out and sign in again.";
  }
  if (code === "PGRST205" || message.includes("Could not find the table") || (message.includes("relation") && message.includes("does not exist"))) {
    return "The Supabase database schema is missing or out of date. Apply the Supabase migrations, then refresh.";
  }
  if (message.includes("Supabase is not configured")) {
    return "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.";
  }
  return message || "Could not connect to Supabase. Check the project configuration and try again.";
}

function getChatErrorMessage(error) {
  return getFirestoreErrorMessage(error);
}

async function ensureUserProfile(user) {
  if (!supabaseConfigured || !supabase) {
    throw new Error("Supabase is not configured. Add its URL and publishable key.");
  }
  const sanitizedUsername = (user.displayName || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 20);
  const username =
    sanitizedUsername.length >= 3
      ? sanitizedUsername
      : `member_${user.uid.slice(0, 8)}`;
  const { data: profile, error } = await supabase.from("profiles").upsert({
    id: user.uid,
    username,
    username_normalized: username.toLowerCase(),
    updated_at: new Date().toISOString(),
  }).select("photo_url").single();
  if (error) throw error;
  if (!profile.photo_url && user.photoURL) {
    const { error: photoError } = await supabase
      .from("profiles")
      .update({ photo_url: user.photoURL })
      .eq("id", user.uid);
    if (photoError) throw photoError;
  }
  return username;
}

function formatChatTime(timestamp) {
  const date = timestamp instanceof Date ? timestamp : timestamp ? new Date(timestamp) : null;
  if (!date) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const messageDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let label = "";
  if (messageDay.getTime() === today.getTime()) {
    label = "Today";
  } else if (messageDay.getTime() === yesterday.getTime()) {
    label = "Yesterday";
  } else {
    label = date.toLocaleDateString([], { month: "short", day: "numeric" });
  }
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `${label} ${time}`;
}

function timestampMillis(timestamp) {
  if (timestamp?.toMillis) return timestamp.toMillis();
  const milliseconds = timestamp instanceof Date
    ? timestamp.getTime()
    : typeof timestamp === "number"
      ? timestamp
      : Date.parse(timestamp || "");
  return Number.isFinite(milliseconds) ? milliseconds : 0;
}

function isConversationUnread(conversation, userId) {
  const unreadCount = conversation.unreadCounts?.[userId];
  if (typeof unreadCount === "number") return unreadCount > 0;
  return Boolean(
    conversation.lastMessageSenderId &&
      conversation.lastMessageSenderId !== userId &&
      timestampMillis(conversation.lastMessageAt) >
        timestampMillis(conversation.lastReadAt?.[userId]),
  );
}

function getUnreadMessageCount(conversation, userId) {
  const unreadCount = conversation.unreadCounts?.[userId];
  if (typeof unreadCount === "number") return unreadCount;
  return isConversationUnread(conversation, userId) ? 1 : 0;
}

function getProfileAge(birthday) {
  if (!birthday) return 26;
  const birthDate = new Date(`${birthday}T00:00:00`);
  if (Number.isNaN(birthDate.getTime())) return 26;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayHasPassed =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() >= birthDate.getDate());
  if (!birthdayHasPassed) age -= 1;
  return age >= 0 && age <= 120 ? age : 26;
}

function getDiscoveryMatchScore(profile) {
  const source = `${profile?.id || ""}${profile?.name || ""}`;
  if (!source) return 96;
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) % 9973;
  }
  return 90 + (Math.abs(hash) % 10);
}

function getInterestIcon(interest) {
  const normalized = interest.toLowerCase();
  if (normalized.includes("music")) return Volume2;
  if (normalized.includes("travel") || normalized.includes("hiking")) return MapPin;
  if (normalized.includes("movie")) return Clapperboard;
  if (normalized.includes("fitness") || normalized.includes("sport")) return Star;
  return Sparkles;
}

function BottomNavigation({
  page,
  navigate,
  unreadCount = 0,
  crushCount = 0,
  userPhotoURL = "",
  userName = "",
}) {
  const items = [
    { id: "discovery", label: "Home", icon: House, filled: true },
    { id: "shorts", label: "Shorts", customIcon: ShortsNavIcon },
    { id: "likes", label: "Crushes", icon: Crosshair, badge: crushCount, badgeLabel: "new crushes" },
    { id: "messages", label: "Messages", icon: MessageCircle, filled: true, badge: unreadCount, badgeLabel: "unread messages" },
    { id: "profile", label: "Profile", icon: UserRound, isProfileAvatar: true },
  ];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ id, label, icon: Icon, customIcon: CustomIcon, isProfileAvatar, filled, badge = 0, badgeLabel }) => {
        const isActive = page === id;
        return (
          <button
            className={`nav-item ${isActive ? "active" : ""}`}
            key={id}
            type="button"
            onClick={() => navigate(id)}
            aria-current={isActive ? "page" : undefined}
          >
            <span className={`nav-icon ${isProfileAvatar ? "nav-icon-profile" : ""}`}>
              {isProfileAvatar ? (
                <span className="nav-profile-avatar">
                  <ProfileImage
                    src={userPhotoURL}
                    alt=""
                    fallback={
                      <span
                        className="nav-profile-avatar-fallback"
                        style={{ background: getAvatarGradient(userName || "C") }}
                      >
                        {(userName || "C").charAt(0).toUpperCase()}
                      </span>
                    }
                  />
                </span>
              ) : CustomIcon ? (
                <CustomIcon active={isActive} />
              ) : (
                <Icon
                  size={21}
                  strokeWidth={isActive ? 2.4 : 1.95}
                  fill={filled ? "currentColor" : "none"}
                />
              )}
              {badge > 0 && (
                <span className="nav-unread-count" aria-label={`${badge} ${badgeLabel}`}>
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </span>
            <span className="nav-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default function App() {
  const [page, setPage] = useState("landing");
  const [feedIndex, setFeedIndex] = useState(0);
  const [discoveryHistory, setDiscoveryHistory] = useState([]);
  const [discoverySwipeOffset, setDiscoverySwipeOffset] = useState(0);
  const [discoverySearch, setDiscoverySearch] = useState("");
  const [discoverySearchResults, setDiscoverySearchResults] = useState([]);
  const [discoverySearchLoading, setDiscoverySearchLoading] = useState(false);
  const [discoverySearchLocal, setDiscoverySearchLocal] = useState(false);
  const [showDiscoverySearch, setShowDiscoverySearch] = useState(false);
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
  const [verificationResendAt, setVerificationResendAt] = useState(0);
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
  const [darkMode, setDarkMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [onlineStatus, setOnlineStatus] = useState(true);
  const [messageDraft, setMessageDraft] = useState("");
  const [chatFilter, setChatFilter] = useState("");
  const [showConversationSearch, setShowConversationSearch] = useState(false);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [showArchivedChats, setShowArchivedChats] = useState(false);
  const [chatConversations, setChatConversations] = useState([]);
  const [conversationProfilesById, setConversationProfilesById] = useState({});
  const [discoveryProfiles, setDiscoveryProfiles] = useState([]);
  const [viewedProfile, setViewedProfile] = useState(null);
  const [profileReturnPage, setProfileReturnPage] = useState("discovery");
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState("");
  const [incomingLikes, setIncomingLikes] = useState([]);
  const [seenLikeIds, setSeenLikeIds] = useState([]);
  const [outgoingLikes, setOutgoingLikes] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationSchemaMissing, setLocationSchemaMissing] = useState(false);
  const [likesLoading, setLikesLoading] = useState(false);
  const [likesError, setLikesError] = useState("");
  const [likeBusy, setLikeBusy] = useState(false);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [connectionsTab, setConnectionsTab] = useState("followers");
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [followingLoading, setFollowingLoading] = useState(false);
  const [relationshipError, setRelationshipError] = useState("");
  const [followBusyId, setFollowBusyId] = useState("");
  const [unmatchBusyId, setUnmatchBusyId] = useState("");
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [chatTargetProfile, setChatTargetProfile] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);
  const [selectedAttachment, setSelectedAttachment] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState("");
  const [editDraft, setEditDraft] = useState("");
  const [messageActionMenuId, setMessageActionMenuId] = useState("");
  // ðŸš« removed duplicate reply state
  const [replyingTo, setReplyingTo] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatActionBusy, setChatActionBusy] = useState(false);
  const [stories, setStories] = useState([]);
  const [storyNow, setStoryNow] = useState(Date.now());
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyFile, setStoryFile] = useState(null);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyError, setStoryError] = useState("");
  const [storyViewer, setStoryViewer] = useState(null);
  const [fullscreenVideos, setFullscreenVideos] = useState([]);
  const [fullscreenIndex, setFullscreenIndex] = useState(0);
  const [fullscreenLoading, setFullscreenLoading] = useState(false);
  const [chatPartnerPhotoURL, setChatPartnerPhotoURL] = useState("");
  const [showChatPhotoViewer, setShowChatPhotoViewer] = useState(false);
  const [shortVideos, setShortVideos] = useState([]);
  const [shortShareOpen, setShortShareOpen] = useState(false);
  const [shortShareVideo, setShortShareVideo] = useState(null);
  const [shortShareBusy, setShortShareBusy] = useState(false);
  const [profileShorts, setProfileShorts] = useState([]);
  const [profileShortsLoading, setProfileShortsLoading] = useState(false);
  const [profileShortsError, setProfileShortsError] = useState("");
  const [creatorProfileTab, setCreatorProfileTab] = useState("home");
  const [shortLikes, setShortLikes] = useState(readShortLikes);
  const [shortLikeCounts, setShortLikeCounts] = useState(readShortLikeCounts);
  const [shortComments, setShortComments] = useState({});
  const [commentDraft, setCommentDraft] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [commentsOpenFor, setCommentsOpenFor] = useState(null);
  const [shortUploadOpen, setShortUploadOpen] = useState(false);
  const [shortUploadQueue, setShortUploadQueue] = useState([]);
  const [shortUploadBusy, setShortUploadBusy] = useState(false);
  const [shortUploadError, setShortUploadError] = useState("");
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
  const discoverySwipeRef = useRef(null);
  const discoveryDidSwipeRef = useRef(false);
  const verificationNextPage = useRef("discovery");
  const shortFeedRef = useRef(null);
  const shortVideoRefs = useRef([]);
  const discoverySearchRef = useRef(null);
  const discoverySearchRequestId = useRef(0);
  const discoverySearchRpcBroken = useRef(false);
  const shortUploadInput = useRef(null);
  const commentListRef = useRef(null);
  const commentTextareaRef = useRef(null);
  const fullscreenScrollRef = useRef(null);
  const fullscreenVideoRefs = useRef([]);
  const chatScrollRef = useRef(null);
  const conversationSearchRef = useRef(null);
  const messageComposerRef = useRef(null);
  const messagePressTimer = useRef(null);
  const chatAttachmentInput = useRef(null);
  const storyFileInput = useRef(null);
  const profilePhotoInput = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  pageRef.current = page;
  const call = useWebRtcCall({ supabase, authUser });

  const searchTerm = discoverySearch.trim().toLowerCase();
  const dailySeed = getDailySeed();
  const discoveryProfilesWithDistance = discoveryProfiles.map((profile) => {
    const hasBothCoords =
      userLocation &&
      isValidCoords(userLocation.latitude, userLocation.longitude) &&
      isValidCoords(profile.latitude, profile.longitude);
    if (!hasBothCoords) {
      return { ...profile, distanceKm: null, distance: profile.distance || "" };
    }
    const distanceKm = calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      profile.latitude,
      profile.longitude,
    );
    return {
      ...profile,
      distanceKm,
      distance: `${formatDistanceAway(distanceKm)} away`,
    };
  });
  // Never recommend the signed-in member to themselves; rotate picks daily and prefer members with photos.
  const recommendableProfiles = discoveryProfilesWithDistance
    .filter((profile) => profile.id && profile.id !== authUser?.uid)
    .sort((a, b) =>
      Number(!a.photoURL) - Number(!b.photoURL) ||
      getDailyRank(a, dailySeed) - getDailyRank(b, dailySeed),
    );
  const localMatchingProfiles = recommendableProfiles.filter((profile) =>
    [profile.name, profile.bio, ...profile.interests]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm),
  );
  const hasSearchQuery = Boolean(discoverySearch.trim());
  const matchingProfiles = hasSearchQuery
    ? discoverySearchLocal
      ? localMatchingProfiles
      : discoverySearchResults
    : recommendableProfiles;
  const searchStatus = hasSearchQuery
    ? discoverySearchLoading
      ? "Searching membersâ€¦"
      : discoverySearchLocal
        ? "Searching loaded profilesâ€¦"
        : `${matchingProfiles.length} result${matchingProfiles.length === 1 ? "" : "s"}`
    : "";
  const currentProfile = matchingProfiles.length
    ? matchingProfiles[feedIndex % matchingProfiles.length]
    : null;
  const currentProfileInterests = Array.isArray(currentProfile?.interests)
    ? currentProfile.interests.filter(Boolean).slice(0, 3)
    : [];
  const currentProfileMatchScore = getDiscoveryMatchScore(currentProfile);
  const activeNowProfiles = recommendableProfiles.slice(0, 20);
  const detailProfile = viewedProfile || currentProfile || profiles[0];
  const otherMemberId = selectedConversation?.members?.find(
    (memberId) => memberId !== authUser?.uid,
  );
  const currentChatName =
    selectedConversation?.usernames?.[otherMemberId] ||
    (chatTargetProfile && chatTargetProfile.id === otherMemberId
      ? chatTargetProfile.name
      : "") ||
    "Private chat";
  const currentChatPhoto =
    chatPartnerPhotoURL ||
    (chatTargetProfile && chatTargetProfile.id === otherMemberId
      ? chatTargetProfile.photoURL || ""
      : "");
  const callPeerName =
    call.activeCall?.callerId === authUser?.uid
      ? call.activeCall?.calleeName || currentChatName
      : call.activeCall?.callerName || "CrushZone member";
  const callPeerPhoto =
    call.activeCall?.callerId === authUser?.uid
      ? call.activeCall?.calleePhotoURL
      : call.activeCall?.callerPhotoURL;
  const profileDisplayName = name || authUser?.displayName || "Alex";
  const profileAge = getProfileAge(birthday);
  const followingIds = new Set(following.map((person) => person.id));
  const matchedConversations = chatConversations;
  const unreadMessageCount = chatConversations.reduce(
    (total, conversation) =>
      total + getUnreadMessageCount(conversation, authUser?.uid),
    0,
  );
  const unseenLikeCount = incomingLikes.filter(
    (person) => !seenLikeIds.includes(person.id),
  ).length;
  const notificationCount = unreadMessageCount + unseenLikeCount;
  const filteredConversations = chatConversations
    .filter(
      (conversation) =>
        Boolean(conversation.archivedBy?.[authUser?.uid]) === showArchivedChats,
    )
    .filter(
      (conversation) =>
        !showUnreadOnly || isConversationUnread(conversation, authUser?.uid),
    )
    .filter((conversation) => {
      const partnerId = conversation.members?.find(
        (memberId) => memberId !== authUser?.uid,
      );
      const search = chatFilter.trim().toLowerCase();
      return (
        !search ||
        `${conversation.usernames?.[partnerId] || ""} ${conversation.lastMessage || ""}`
          .toLowerCase()
          .includes(search)
      );
    })
    .sort((left, right) => {
      const pinDifference =
        Number(Boolean(right.pinnedBy?.[authUser?.uid])) -
        Number(Boolean(left.pinnedBy?.[authUser?.uid]));
      return (
        pinDifference ||
        timestampMillis(right.updatedAt) - timestampMillis(left.updatedAt)
      );
    });
  const visibleStories = stories.filter(
    (story) => timestampMillis(story.expiresAt) > storyNow,
  );
  const storiesByOwner = new Map();
  visibleStories.forEach((story) => {
    if (!storiesByOwner.has(story.ownerId)) {
      storiesByOwner.set(story.ownerId, []);
    }
    storiesByOwner.get(story.ownerId).push(story);
  });
  const storyGroups = Array.from(storiesByOwner, ([ownerId, items]) => ({
    ownerId,
    items: items.sort(
      (left, right) =>
        timestampMillis(left.createdAt) - timestampMillis(right.createdAt),
    ),
  }));
  const storyViewerGroup = storyGroups.find(
    (group) => group.ownerId === storyViewer?.ownerId,
  );
  const activeStory = storyViewerGroup?.items[storyViewer?.index || 0];
  const currentFullscreen = fullscreenVideos[fullscreenIndex];

  useEffect(() => {
    if (page !== "shorts") return undefined;
    setRelationshipError("");
    if (!supabaseConfigured || !supabase) {
      setShortVideos([]);
      setShortsError("Supabase is not configured. Add its URL and publishable key.");
      setShortsLoading(false);
      return undefined;
    }

    let isCurrentRequest = true;
    setShortsLoading(true);
    setShortsError("");

    fetchCommunityShorts(supabase)
      .then((videos) => {
        if (!isCurrentRequest) return;
        setShortVideos(videos);
        setActiveShortIndex(0);
      })
      .catch((error) => {
        if (!isCurrentRequest || error.name === "AbortError") return;
        setShortVideos([]);
        setShortsError(getFirestoreErrorMessage(error));
      })
      .finally(() => {
        if (isCurrentRequest) setShortsLoading(false);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [page, authUser, shortsReload]);

  useEffect(() => {
    if (page !== "detail" || !detailProfile.id || !supabase) {
      setProfileShorts([]);
      setProfileShortsError("");
      setProfileShortsLoading(false);
      return undefined;
    }

    let active = true;
    setProfileShortsLoading(true);
    setProfileShortsError("");
    fetchCommunityShorts(supabase, detailProfile.id)
      .then((videos) => {
        if (active) setProfileShorts(videos);
      })
      .catch((error) => {
        if (active) setProfileShortsError(getFirestoreErrorMessage(error));
      })
      .finally(() => {
        if (active) setProfileShortsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, detailProfile.id]);

  useEffect(() => {
    try {
      saveShortLikes(shortLikes);
    } catch (error) {
      console.warn("Could not save local Shorts likes.", error);
      setNotice("Your Shorts likes couldnâ€™t be saved on this device.");
    }
  }, [shortLikes]);

  useEffect(() => {
    try {
      saveShortLikeCounts(shortLikeCounts);
    } catch (error) {
      console.warn("Could not save local Shorts like counts.", error);
    }
  }, [shortLikeCounts]);

  useEffect(() => {
    try {
      Object.entries(shortComments).forEach(([videoId, comments]) => {
        saveShortComments(videoId, comments);
      });
    } catch (error) {
      console.warn("Could not save local Shorts comments.", error);
    }
  }, [shortComments]);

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
        setConversationProfilesById({});
        setDiscoveryProfiles([]);
        setIncomingLikes([]);
        setOutgoingLikes([]);
        setSeenLikeIds([]);
        setUserLocation(null);
        setFollowers([]);
        setFollowing([]);
        setSelectedConversation(null);
        setChatTargetProfile(null);
        setLiveMessages([]);
        setChatError("");
        setRelationshipError("");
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
    if (!supabaseConfigured || !supabase || !authUser?.emailVerified) return;
    ensureUserProfile(authUser).catch((error) => {
      setChatError(getFirestoreErrorMessage(error));
    });
  }, [
    authUser?.uid,
    authUser?.displayName,
    authUser?.photoURL,
    authUser?.emailVerified,
  ]);

  useEffect(() => {
    if (!supabaseConfigured || !supabase || !authUser?.uid || !authUser.emailVerified) return;
    let active = true;
    const loadUserProfile = async () => {
      const selectColumns = "username, birthday";
      const { data, error } = await supabase
        .from("profiles")
        .select(selectColumns)
        .eq("id", authUser.uid)
        .maybeSingle();
      if (error) {
        if (error.code === "42703" || (error.message && error.message.includes("column"))) {
          const { data: fallback, error: fallbackError } = await supabase
            .from("profiles")
            .select("username")
            .eq("id", authUser.uid)
            .maybeSingle();
          if (fallbackError) throw fallbackError;
          if (!active) return;
          if (fallback?.username) {
            setName(fallback.username);
          }
          return;
        }
        throw error;
      }
      if (!active) return;
      if (data?.username) {
        setName(data.username);
      }
      if (data?.birthday) {
        setBirthday(data.birthday);
      }
    };
    loadUserProfile().catch((error) => {
      console.warn("Could not load user profile.", error);
    });
    return () => {
      active = false;
    };
  }, [authUser?.uid, authUser?.emailVerified, supabaseConfigured, supabase]);

  useEffect(() => {
    if (page !== "discovery") {
      setDiscoveryLoading(false);
      return undefined;
    }
    if (!supabaseConfigured || !supabase) {
      setDiscoveryProfiles([]);
      setDiscoveryError("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.");
      setDiscoveryLoading(false);
      return undefined;
    }
    if (!authUser?.uid || !authUser.emailVerified) {
      setDiscoveryProfiles([]);
      setDiscoveryError("");
      setDiscoveryLoading(false);
      return undefined;
    }
    setDiscoveryLoading(true);
    setDiscoveryError("");
    let active = true;
    const loadProfiles = async () => {
      const baseColumns = "id, username, username_normalized, photo_url";
      const withLocation = `${baseColumns}, latitude, longitude, location_updated_at`;
      const withInterests = `${withLocation}, interests`;
      let result = await supabase
        .from("profiles")
        .select(withInterests)
        .neq("id", authUser.uid)
        .order("username")
        .limit(100);
      if (result.error?.code === "42703") {
        let retry = await supabase
          .from("profiles")
          .select(withLocation)
          .neq("id", authUser.uid)
          .order("username")
          .limit(100);
        if (retry.error?.code === "42703") {
          retry = await supabase
            .from("profiles")
            .select(baseColumns)
            .neq("id", authUser.uid)
            .order("username")
            .limit(100);
          setLocationSchemaMissing(true);
        } else {
          setLocationSchemaMissing(false);
        }
        result = retry;
      } else if (!result.error) {
        setLocationSchemaMissing(false);
      }
      const { data, error } = result;
      if (error) throw error;
      if (!active) return;
      setDiscoveryProfiles((data || [])
          .filter((row) => row.id && row.id !== authUser.uid)
          .map(profileFromRow));
      setDiscoveryLoading(false);
    };
    loadProfiles().catch((error) => {
      if (!active) return;
      setDiscoveryError(getFirestoreErrorMessage(error));
      setDiscoveryLoading(false);
    });
    const unsubscribe = subscribeToTable(supabase, "profiles", () => {
      loadProfiles().catch((error) => {
        if (active) console.warn("Could not refresh discovery profiles.", error);
      });
    }, undefined, (error) => {
      if (active) console.warn("Discovery live updates are unavailable.", error);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.emailVerified, authUser?.uid, page]);

  useEffect(() => {
    const term = discoverySearch.trim();
    if (
      page !== "discovery" ||
      !supabaseConfigured ||
      !supabase ||
      !authUser?.uid ||
      !authUser.emailVerified
    ) {
      setDiscoverySearchResults([]);
      setDiscoverySearchLoading(false);
      setDiscoverySearchLocal(false);
      return undefined;
    }
    if (!term) {
      setDiscoverySearchResults([]);
      setDiscoverySearchLoading(false);
      setDiscoverySearchLocal(false);
      return undefined;
    }
    let active = true;
    const requestId = ++discoverySearchRequestId.current;
    setDiscoverySearchLoading(true);
    const timer = window.setTimeout(async () => {
      if (discoverySearchRpcBroken.current) {
        if (active && requestId === discoverySearchRequestId.current) {
          setDiscoverySearchLocal(true);
          setDiscoverySearchLoading(false);
        }
        return;
      }
      try {
        const { data, error } = await supabase.rpc("search_profiles", {
          p_query: term,
          p_limit: 50,
        });
        if (error) throw error;
        if (!active || requestId !== discoverySearchRequestId.current) return;
        setDiscoverySearchLocal(false);
        setDiscoverySearchResults(
          (data || [])
            .filter((row) => row.id && row.id !== authUser.uid)
            .map(profileFromRow),
        );
      } catch (error) {
        if (!active || requestId !== discoverySearchRequestId.current) return;
        if (error?.code === "42883" || error?.code === "PGRST202") {
          discoverySearchRpcBroken.current = true;
        }
        setDiscoverySearchLocal(true);
      } finally {
        if (active && requestId === discoverySearchRequestId.current) {
          setDiscoverySearchLoading(false);
        }
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [discoverySearch, page, supabaseConfigured, supabase, authUser?.uid, authUser?.emailVerified]);

  useEffect(() => {
    if (!supabase || !authUser?.uid || !authUser.emailVerified) return undefined;
    let active = true;
    const loadOutgoingLikes = async () => {
      const { data, error } = await supabase
        .from("member_likes")
        .select("liked_id")
        .eq("liker_id", authUser.uid);
      if (error) throw error;
      if (!active) return;
      setOutgoingLikes((data || []).map((like) => like.liked_id));
    };
    const reportError = (error) => {
      if (active) console.warn("Could not load outgoing likes.", error);
    };
    loadOutgoingLikes().catch(reportError);
    const unsubscribe = subscribeToTable(
      supabase,
      "member_likes",
      () => loadOutgoingLikes().catch(reportError),
      `liker_id=eq.${authUser.uid}`,
      reportError,
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.emailVerified, authUser?.uid]);

  useEffect(() => {
    if (
      page !== "discovery" ||
      !supabase ||
      !authUser?.uid ||
      !authUser.emailVerified ||
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      return undefined;
    }
    let active = true;
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (!active) return;
        const latitude = Math.round(position.coords.latitude * 1000) / 1000;
        const longitude = Math.round(position.coords.longitude * 1000) / 1000;
        if (!isValidCoords(latitude, longitude)) return;
        setUserLocation({ latitude, longitude });
        const { error } = await supabase
          .from("profiles")
          .update({
            latitude,
            longitude,
            location_updated_at: new Date().toISOString(),
          })
          .eq("id", authUser.uid);
        if (error?.code === "42703") {
          setLocationSchemaMissing(true);
        } else if (error) {
          console.warn("Could not save profile location.", error);
        }
      },
      (error) => {
        if (active) console.warn("Location access unavailable for Crush Radar.", error?.message);
      },
      { enableHighAccuracy: false, maximumAge: 5 * 60 * 1000, timeout: 10000 },
    );
    return () => {
      active = false;
    };
  }, [authUser?.emailVerified, authUser?.uid, page]);

  useEffect(() => {
    if (!supabase || !authUser?.uid || !authUser.emailVerified) return undefined;
    let active = true;
    if (page === "likes") {
      setLikesLoading(true);
      setLikesError("");
    }
    const loadLikes = async () => {
      const { data: likes, error } = await supabase
        .from("member_likes")
        .select("liker_id")
        .eq("liked_id", authUser.uid)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const ids = (likes || []).map((like) => like.liker_id);
      let profilesById = new Map();
      if (ids.length) {
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("id, username, username_normalized, photo_url")
          .in("id", ids);
        if (profileError) throw profileError;
        profilesById = new Map((data || []).map((profile) => [profile.id, toProfile(profile)]));
      }
      if (!active) return;
      setIncomingLikes(ids.map((id) => profilesById.get(id)).filter(Boolean));
      setLikesLoading(false);
    };
    const reportError = (error) => {
      if (!active) return;
      if (page === "likes") setLikesError(getFirestoreErrorMessage(error));
      setLikesLoading(false);
    };
    loadLikes().catch(reportError);
    const unsubscribe = subscribeToTable(
      supabase,
      "member_likes",
      () => loadLikes().catch(reportError),
      `liked_id=eq.${authUser.uid}`,
      reportError,
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.emailVerified, authUser?.uid, page]);

  useEffect(() => {
    if (!supabase || !authUser?.uid || page !== "messages") {
      return undefined;
    }
    setStoryError("");
    let active = true;
    const loadStories = async () => {
      const { data, error } = await supabase
        .from("stories")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const mappedStories = await Promise.all((data || []).map(async (row) => {
        const expiresAt = timestampMillis(row.expires_at);
        const { data: signed, error: signedError } = await supabase.storage
          .from("stories")
          .createSignedUrl(row.storage_path, Math.max(60, Math.ceil((expiresAt - Date.now()) / 1000)));
        if (signedError) throw signedError;
        return toStory(row, signed.signedUrl);
      }));
      if (!active) return;
      setStories(mappedStories);
      setStoryNow(Date.now());
    };
    loadStories().catch((error) => {
      if (active) setStoryError(getFirestoreErrorMessage(error));
    });
    const unsubscribe = subscribeToTable(supabase, "stories", () => {
      loadStories().catch((error) => {
        if (active) setStoryError(getFirestoreErrorMessage(error));
      });
    }, undefined, (error) => {
      if (active) setStoryError(getFirestoreErrorMessage(error));
    });
    const clock = window.setInterval(() => setStoryNow(Date.now()), 30000);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(clock);
    };
  }, [authUser?.uid, page]);

  useEffect(() => {
    setShowChatPhotoViewer(false);
    if (!supabase || !authUser?.uid || page !== "chat" || !otherMemberId) {
      setChatPartnerPhotoURL("");
      return undefined;
    }
    let active = true;
    const loadPartner = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("photo_url")
        .eq("id", otherMemberId)
        .maybeSingle();
      if (error) throw error;
      if (active) setChatPartnerPhotoURL(data?.photo_url || "");
    };
    loadPartner().catch((error) => {
      if (active) setChatError(getFirestoreErrorMessage(error));
    });
    const unsubscribe = subscribeToTable(
      supabase,
      "profiles",
      () => loadPartner().catch((error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      }),
      `id=eq.${otherMemberId}`,
      (error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.uid, otherMemberId, page]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject =
        call.remoteStream && call.activeCall?.callType === "video"
          ? call.remoteStream
          : null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = call.localStream || null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject =
        call.activeCall?.callType === "audio" ? call.remoteStream : null;
    }
  }, [call.activeCall?.callType, call.localStream, call.remoteStream]);

  useEffect(() => {
    if (
      !supabase ||
      !authUser?.uid ||
      !["discovery", "messages", "profile", "matches"].includes(page)
    ) {
      return undefined;
    }
    setChatError("");
    let active = true;
    const loadConversations = async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      const items = (data || []).map(toConversation);
      const partnerProfiles = {};
      for (const conversation of items) {
        const partnerId = conversation.members?.find(
          (memberId) => memberId !== authUser.uid,
        );
        if (!partnerId) continue;
        partnerProfiles[partnerId] = {
          id: partnerId,
          name: conversation.usernames?.[partnerId] || "CrushZone member",
          photoURL: "",
        };
      }
      const partnerIds = Object.keys(partnerProfiles);
      if (partnerIds.length) {
        const { data: profileRows, error: profileError } = await supabase
          .from("profiles")
          .select("id, username, photo_url")
          .in("id", partnerIds);
        if (profileError) {
          if (active) setChatError(getFirestoreErrorMessage(profileError));
        } else {
          for (const profile of profileRows || []) {
            partnerProfiles[profile.id] = {
              id: profile.id,
              name: profile.username || partnerProfiles[profile.id]?.name || "CrushZone member",
              photoURL: profile.photo_url || "",
            };
          }
        }
      }
      if (!active) return;
      setConversationProfilesById(partnerProfiles);
      setChatConversations(items);
      if (page !== "messages") return;
      for (const conversation of items) {
        if (
          conversation.lastMessageSenderId &&
          conversation.lastMessageSenderId !== authUser.uid &&
          timestampMillis(conversation.lastMessageAt) >
            timestampMillis(conversation.lastDeliveredAt?.[authUser.uid])
        ) {
          const { error: deliveredError } = await supabase.rpc(
            "update_conversation_user_state",
            {
              p_conversation_id: conversation.id,
              p_state: "delivered",
            },
          );
          if (deliveredError && active) {
            setChatError(getFirestoreErrorMessage(deliveredError));
          }
        }
      }
    };
    loadConversations().catch((error) => {
      if (active) setChatError(getFirestoreErrorMessage(error));
    });
    const unsubscribe = subscribeToTable(supabase, "conversations", () => {
      loadConversations().catch((error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      });
    }, undefined, (error) => {
      if (active) setChatError(getFirestoreErrorMessage(error));
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.uid, page]);

  useEffect(() => {
    if (
      !supabase ||
      !authUser?.uid ||
      !["profile", "followers", "matches", "detail", "shorts"].includes(page)
    ) {
      return undefined;
    }

    setRelationshipError("");
    setConnectionsLoading(true);
    setFollowingLoading(true);
    let active = true;
    const loadRelationships = async () => {
      const [followersResult, followingResult] = await Promise.all([
        supabase.from("follows").select("follower_id").eq("followed_id", authUser.uid),
        supabase.from("follows").select("followed_id").eq("follower_id", authUser.uid),
      ]);
      if (followersResult.error) throw followersResult.error;
      if (followingResult.error) throw followingResult.error;
      const followerIds = (followersResult.data || []).map((item) => item.follower_id);
      const followingIds = (followingResult.data || []).map((item) => item.followed_id);
      const allIds = [...new Set([...followerIds, ...followingIds])];
      let profilesById = new Map();
      if (allIds.length) {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, username")
          .in("id", allIds);
        if (error) throw error;
        profilesById = new Map((data || []).map((profile) => [profile.id, profile]));
      }
      if (!active) return;
      setFollowers(followerIds.map((id) => ({
        id,
        username: profilesById.get(id)?.username || "CrushZone member",
      })));
      setFollowing(followingIds.map((id) => ({
        id,
        username: profilesById.get(id)?.username || "CrushZone member",
      })));
      setConnectionsLoading(false);
      setFollowingLoading(false);
    };
    loadRelationships().catch((error) => {
      if (!active) return;
      setRelationshipError(getFirestoreErrorMessage(error));
      setConnectionsLoading(false);
      setFollowingLoading(false);
    });
    const unsubscribe = subscribeToTable(supabase, "follows", () => {
      loadRelationships().catch((error) => {
        if (active) setRelationshipError(getFirestoreErrorMessage(error));
      });
    }, undefined, (error) => {
      if (active) setRelationshipError(getFirestoreErrorMessage(error));
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUser?.uid, detailProfile.id, page]);

  useEffect(() => {
    if (!supabase || !authUser?.uid || page !== "chat" || !selectedConversation?.id) {
      setLiveMessages([]);
      return undefined;
    }
    setLiveMessages([]);
    setChatError("");
    const readTimestampRefValue = timestampMillis(
      selectedConversation.lastReadAt?.[authUser.uid],
    );
    const chatReadTimestampRef = { current: readTimestampRefValue };
    let active = true;
    const loadConversation = async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", selectedConversation.id)
        .maybeSingle();
      if (error) throw error;
      if (data && active) setSelectedConversation(toConversation(data));
    };
    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", selectedConversation.id)
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      const messages = await Promise.all((data || []).map(async (row) => {
        const message = toMessage(row);
        if (message.attachment?.path) {
          const { data: signed, error: signedError } = await supabase.storage
            .from("chat-attachments")
            .createSignedUrl(message.attachment.path, 31536000);
          if (signedError) throw signedError;
          message.attachment = { ...message.attachment, url: signed.signedUrl };
        }
        return message;
      }));
      if (!active) return;
      setLiveMessages(messages);
      const latestIncoming = [...messages].reverse().find(
        (message) => message.senderId !== authUser.uid,
      );
      if (
        latestIncoming &&
        timestampMillis(latestIncoming.createdAt) > chatReadTimestampRef.current
      ) {
        chatReadTimestampRef.current = timestampMillis(latestIncoming.createdAt);
        const { error: readError } = await supabase.rpc(
          "update_conversation_user_state",
          {
            p_conversation_id: selectedConversation.id,
            p_state: "read",
          },
        );
        if (readError && active) setChatError(getFirestoreErrorMessage(readError));
      }
    };
    const onChanged = () => {
      loadMessages().catch((error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      });
      loadConversation().catch((error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      });
    };
    onChanged();
    const unsubscribeConversation = subscribeToTable(
      supabase,
      "conversations",
      onChanged,
      `id=eq.${selectedConversation.id}`,
      (error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      },
    );
    const unsubscribeMessages = subscribeToTable(
      supabase,
      "messages",
      onChanged,
      `conversation_id=eq.${selectedConversation.id}`,
      (error) => {
        if (active) setChatError(getFirestoreErrorMessage(error));
      },
    );
    return () => {
      active = false;
      unsubscribeConversation();
      unsubscribeMessages();
    };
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
    if (!["detail", "match"].includes(nextPage)) setViewedProfile(null);
    setPage(nextPage);
    if (nextPage === "likes") {
      setSeenLikeIds((prev) => {
        const next = new Set(prev);
        incomingLikes.forEach((person) => next.add(person.id));
        return Array.from(next);
      });
    }
  };
  const showUserProfile = (profile, { showOwnPublicProfile = false } = {}) => {
    if (!profile) return;
    const userId = profile.id || profile.ownerId || profile.owner_id || null;
    if (userId && userId === authUser?.uid && !showOwnPublicProfile) {
      setStoryViewer(null);
      setShowChatPhotoViewer(false);
      navigate("profile");
      return;
    }
    const displayName =
      profile.name || profile.username || profile.userName || profile.ownerName || "CrushZone member";
    const photoURL = getProfilePhoto(profile);
    setProfileReturnPage(page);
    setViewedProfile({
      ...profile,
      id: userId,
      name: displayName,
      username: profile.username || displayName,
      photoURL,
      photo: photoURL,
      bio: profile.bio || "",
      interests: Array.isArray(profile.interests) ? profile.interests : [],
      isOwnPublicProfile: showOwnPublicProfile && userId === authUser?.uid,
    });
    setCreatorProfileTab("home");
    setStoryViewer(null);
    setShowChatPhotoViewer(false);
    navigate("detail");
  };
  const closeUserProfile = () => navigate(profileReturnPage);
  const openStory = (ownerId) => {
    setStoryViewer({ ownerId, index: 0 });
  };
  const moveStory = (direction) => {
    if (!storyViewer || !storyViewerGroup) return;
    const nextIndex = storyViewer.index + direction;
    if (nextIndex >= 0 && nextIndex < storyViewerGroup.items.length) {
      setStoryViewer({ ...storyViewer, index: nextIndex });
      return;
    }
    const currentGroupIndex = storyGroups.findIndex(
      (group) => group.ownerId === storyViewer.ownerId,
    );
    const nextGroupIndex = currentGroupIndex + direction;
    if (nextGroupIndex < 0 || nextGroupIndex >= storyGroups.length) {
      setStoryViewer(null);
      return;
    }
    const nextGroup = storyGroups[nextGroupIndex];
    setStoryViewer({
      ownerId: nextGroup.ownerId,
      index: direction > 0 ? 0 : nextGroup.items.length - 1,
    });
  };
  const selectStoryFile = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!storyMediaTypes.has(file.type)) {
      setStoryError("Choose a supported photo or video for your story.");
      setStoryFile(null);
      event.target.value = "";
      return;
    }
    if (file.size > maxStoryMediaSize) {
      setStoryError("Story photos and videos must be 25 MB or smaller.");
      setStoryFile(null);
      event.target.value = "";
      return;
    }
    setStoryError("");
    setStoryFile(file);
  };
  const shareStory = async (event) => {
    event.preventDefault();
    if (!authUser?.uid || !authUser.emailVerified) {
      setStoryError("Sign in with a verified account to add a story.");
      return;
    }
    if (!supabaseConfigured || !supabase) {
      setStoryError("Supabase must be configured to add stories.");
      return;
    }
    if (!storyFile) {
      setStoryError("Choose a photo or video first.");
      return;
    }

    setStoryBusy(true);
    setStoryError("");
    const storyId = crypto.randomUUID();
    const extension = storyFile.name.split(".").pop()?.toLowerCase() || "bin";
    const mediaPath = `${authUser.uid}/${storyId}.${extension}`;
    const storageBucket = supabase.storage.from("stories");
    try {
      const { error: uploadError } = await storageBucket.upload(mediaPath, storyFile, {
        contentType: storyFile.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from("stories").insert({
        id: storyId,
        owner_id: authUser.uid,
        owner_name: profileDisplayName,
        owner_photo_url: authUser.photoURL || "",
        caption: storyCaption.trim(),
        media_type: storyFile.type.startsWith("video/") ? "video" : "image",
        storage_path: mediaPath,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      if (insertError) throw insertError;
      setStoryComposerOpen(false);
      setStoryFile(null);
      setStoryCaption("");
      if (storyFileInput.current) storyFileInput.current.value = "";
      showNotice("Your story is live for 24 hours.");
    } catch (error) {
      let message = getChatErrorMessage(error);
      try {
        const { error: cleanupError } = await storageBucket.remove([mediaPath]);
        if (cleanupError) throw cleanupError;
      } catch (cleanupError) {
        console.error("Could not clean up an incomplete story upload.", cleanupError);
        message = `${message} The uploaded file could not be cleaned up.`;
      }
      setStoryError(message);
    } finally {
      setStoryBusy(false);
    }
  };
  const selectShortVideos = (event) => {
    const files = [...(event.target.files || [])];
    if (files.length === 0) return;
    const valid = [];
    for (const file of files) {
      if (!Object.hasOwn(shortVideoExtensions, file.type)) {
        setShortUploadError("Choose MP4, WebM, or MOV videos.");
        continue;
      }
      if (file.size > maxShortVideoSize) {
        setShortUploadError("Short videos must be 50 MB or smaller.");
        continue;
      }
      valid.push({
        id: crypto.randomUUID(),
        file,
        caption: "",
        url: URL.createObjectURL(file),
      });
    }
    setShortUploadError("");
    if (valid.length) {
      setShortUploadQueue((current) => [...current, ...valid]);
    }
    event.target.value = "";
  };
  const removeShortUploadItem = (id) => {
    setShortUploadQueue((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return current.filter((entry) => entry.id !== id);
    });
  };
  const uploadShort = async (event) => {
    event.preventDefault();
    if (!authUser?.uid || !authUser.emailVerified) {
      setShortUploadError("Sign in with a verified account to post a Short.");
      return;
    }
    if (!supabaseConfigured || !supabase) {
      setShortUploadError("Supabase must be configured to post a Short.");
      return;
    }
    if (shortUploadQueue.length === 0) {
      setShortUploadError("Choose a video first.");
      return;
    }

    setShortUploadBusy(true);
    setShortUploadError("");
    const uploaded = [];
    try {
      for (const item of shortUploadQueue) {
        const shortId = crypto.randomUUID();
        const extension = shortVideoExtensions[item.file.type];
        const storagePath = `${authUser.uid}/${shortId}.${extension}`;
        const storageBucket = supabase.storage.from("short-videos");
        const { error: uploadError } = await storageBucket.upload(storagePath, item.file, {
          contentType: item.file.type,
          upsert: false,
        });
        if (uploadError) throw uploadError;
        const { error: insertError } = await supabase.from("short_videos").insert({
          id: shortId,
          owner_id: authUser.uid,
          caption: item.caption.trim(),
          storage_path: storagePath,
        });
        if (insertError) throw insertError;
        uploaded.push(storagePath);
      }
      setShortUploadOpen(false);
      setShortUploadQueue([]);
      shortUploadQueue.forEach((item) => URL.revokeObjectURL(item.url));
      setShortsReload((attempt) => attempt + 1);
      showNotice(uploaded.length === 1 ? "Your Short is live." : `${uploaded.length} Shorts are live.`);
    } catch (error) {
      let message = getFirestoreErrorMessage(error);
      for (const path of uploaded) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("short-videos")
            .remove([path]);
          if (cleanupError) throw cleanupError;
        } catch (cleanupError) {
          console.error("Could not clean up an incomplete Short upload.", cleanupError);
          message = `${message} Some uploaded files could not be cleaned up.`;
        }
      }
      setShortUploadError(message);
    } finally {
      setShortUploadBusy(false);
    }
  };
  const deleteShort = async (video) => {
    if (!authUser?.uid || video.ownerId !== authUser.uid || !supabase) return;
    if (!window.confirm("Delete this Short?")) return;
    try {
      const { error: deleteError } = await supabase
        .from("short_videos")
        .delete()
        .eq("id", video.id)
        .eq("owner_id", authUser.uid);
      if (deleteError) throw deleteError;
      const { error: storageError } = await supabase.storage
        .from("short-videos")
        .remove([video.storagePath]);
      setShortsReload((attempt) => attempt + 1);
      showNotice(storageError ? "Short deleted; video cleanup is pending." : "Short deleted.");
    } catch (error) {
      showNotice(getFirestoreErrorMessage(error));
    }
  };
  const getCommentAuthor = () => {
    if (authUser) {
      return {
        name: authUser.displayName || "CrushZone member",
        photoURL: authUser.photoURL || "",
      };
    }
    return { name: "CrushZone member", photoURL: "" };
  };
  const formatCommentTime = (iso) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const now = Date.now();
    const diffSec = Math.floor((now - date.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}h`;
    const diffDay = Math.floor(diffHour / 24);
    return `${diffDay}d`;
  };
  const addShortComment = (videoId, text) => {
    if (!text || !text.trim()) return;
    const author = getCommentAuthor();
    const comment = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      videoId,
      authorName: author.name,
      authorPhotoURL: author.photoURL,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      likeCount: 0,
      likedByUser: false,
      replies: [],
    };
    setShortComments((current) => {
      const next = { ...current };
      const existing = next[videoId] || [];
      next[videoId] = [comment, ...existing];
      return next;
    });
    setCommentDraft("");
  };
  const toggleShortCommentLike = (videoId, commentId) => {
    setShortComments((current) => {
      const next = { ...current };
      const existing = next[videoId];
      if (!existing) return next;
      next[videoId] = existing.map((c) => {
        if (c.id !== commentId) return c;
        const nextLiked = !c.likedByUser;
        return {
          ...c,
          likedByUser: nextLiked,
          likeCount: Math.max(0, c.likeCount + (nextLiked ? 1 : -1)),
        };
      });
      return next;
    });
  };
  const addShortReply = (videoId, commentId, text) => {
    if (!text || !text.trim()) return;
    const author = getCommentAuthor();
    const reply = {
      id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      commentId,
      authorName: author.name,
      authorPhotoURL: author.photoURL,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      likeCount: 0,
      likedByUser: false,
    };
    setShortComments((current) => {
      const next = { ...current };
      const existing = next[videoId];
      if (!existing) return next;
      next[videoId] = existing.map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: [reply, ...(c.replies || [])],
        };
      });
      return next;
    });
    setReplyDraft("");
    setReplyingTo(null);
  };
  const toggleShortReplyLike = (videoId, commentId, replyId) => {
    setShortComments((current) => {
      const next = { ...current };
      const existing = next[videoId];
      if (!existing) return next;
      next[videoId] = existing.map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: (c.replies || []).map((r) => {
            if (r.id !== replyId) return r;
            const nextLiked = !r.likedByUser;
            return {
              ...r,
              likedByUser: nextLiked,
              likeCount: Math.max(0, r.likeCount + (nextLiked ? 1 : -1)),
            };
          }),
        };
      });
      return next;
    });
  };
  const saveProfileInterests = async () => {
    if (!supabase || !authUser?.uid) return;
    try {
      const { error } = await supabase.from("profiles").upsert({
        id: authUser.uid,
        interests: selectedInterests,
        birthday: birthday || null,
      });
      if (error && error.code !== "42703") throw error;
      if (error?.code === "42703") {
        const { error: retryError } = await supabase.from("profiles").upsert({
          id: authUser.uid,
          interests: selectedInterests,
        });
        if (retryError) console.warn("Could not save profile interests.", retryError);
      }
    } catch (error) {
      console.warn("Could not save profile interests.", error);
    }
  };
  const saveProfileChanges = async () => {
    if (!supabase || !authUser?.uid) {
      showNotice("Sign in to save profile changes.");
      return;
    }
    const basePayload = {
      id: authUser.uid,
      username: name.trim() || `member_${authUser.uid.slice(0, 8)}`,
      username_normalized: (name.trim() || `member_${authUser.uid.slice(0, 8)}`).toLowerCase(),
      interests: selectedInterests,
      updated_at: new Date().toISOString(),
    };
    try {
      const { error } = await supabase.from("profiles").upsert({
        ...basePayload,
        birthday: birthday || null,
      });
      if (error && error.code !== "42703") throw error;
      if (error?.code === "42703") {
        const { error: retryError } = await supabase.from("profiles").upsert(basePayload);
        if (retryError) throw retryError;
      }
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name.trim() || auth.currentUser.displayName });
        setAuthUser({ ...auth.currentUser, displayName: name.trim() || auth.currentUser.displayName });
      }
      showNotice("Your profile has been updated.");
    } catch (error) {
      showNotice(getFirestoreErrorMessage(error));
    }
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
    if (!auth.currentUser || !supabaseConfigured || !supabase) {
      showNotice("Sign in and configure Supabase to upload a picture.");
      return;
    }

    setProfilePhotoBusy(true);
    try {
      const extensionByType = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      };
      const extension = extensionByType[file.type];
      if (!extension) {
        showNotice("Choose a JPEG, PNG, WebP, or GIF image.");
        return;
      }
      const photoPath = `${auth.currentUser.uid}/avatar.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("profile-pictures")
        .upload(photoPath, file, { contentType: file.type, upsert: true });
      if (uploadError) throw uploadError;
      const { data: publicUrl } = supabase.storage
        .from("profile-pictures")
        .getPublicUrl(photoPath);
      const photoURL = publicUrl.publicUrl;
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ photo_url: photoURL, updated_at: new Date().toISOString() })
        .eq("id", auth.currentUser.uid);
      if (profileError) throw profileError;
      await updateProfile(auth.currentUser, { photoURL });
      setAuthUser({ ...auth.currentUser, photoURL });
      showNotice("Your profile picture has been updated.");
    } catch (error) {
      console.error("Could not upload the profile picture.", error);
      showNotice(
        error?.message || "Couldnâ€™t upload your picture. Check Supabase Storage setup and try again.",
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
      if (!supabase) throw new Error("Supabase is not configured.");
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ photo_url: null, updated_at: new Date().toISOString() })
        .eq("id", auth.currentUser.uid);
      if (profileError) throw profileError;
      await updateProfile(auth.currentUser, { photoURL: null });
      const { data: files, error: listError } = await supabase.storage
        .from("profile-pictures")
        .list(auth.currentUser.uid);
      if (listError) throw listError;
      if (files?.length) {
        const { error: removeError } = await supabase.storage
          .from("profile-pictures")
          .remove(files.map((file) => `${auth.currentUser.uid}/${file.name}`));
        if (removeError) throw removeError;
      }
      setAuthUser({ ...auth.currentUser });
      showNotice("Your profile picture has been removed.");
    } catch (error) {
      console.error("Could not remove the profile picture.", error);
      showNotice(
        "Couldnâ€™t fully remove your picture. Check your connection and try again.",
      );
    } finally {
      setProfilePhotoBusy(false);
    }
  };
  const advanceProfile = () => {
    if (matchingProfiles.length) {
      setDiscoveryHistory((history) => [...history, currentProfile.id]);
      setFeedIndex((index) => (index + 1) % matchingProfiles.length);
    }
  };
  const rewindProfile = () => {
    const previousId = discoveryHistory[discoveryHistory.length - 1];
    if (!previousId) return;
    const previousIndex = matchingProfiles.findIndex((profile) => profile.id === previousId);
    if (previousIndex >= 0) setFeedIndex(previousIndex);
    setDiscoveryHistory((history) => history.slice(0, -1));
  };
  const startDiscoverySwipe = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    discoverySwipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDiscoverySwipe = (event) => {
    const swipe = discoverySwipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const offset = event.clientX - swipe.startX;
    if (Math.abs(offset) > Math.abs(event.clientY - swipe.startY)) {
      setDiscoverySwipeOffset(offset);
    }
  };
  const endDiscoverySwipe = (event) => {
    const swipe = discoverySwipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const offset = event.clientX - swipe.startX;
    discoverySwipeRef.current = null;
    setDiscoverySwipeOffset(0);
    if (Math.abs(offset) < 100) return;
    discoveryDidSwipeRef.current = true;
    window.setTimeout(() => {
      discoveryDidSwipeRef.current = false;
    }, 0);
    if (offset < 0) advanceProfile();
    else likeProfile(currentProfile);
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
  const openChat = async (conversation, targetProfile = null) => {
    try {
      if (conversation.archivedBy?.[authUser?.uid]) {
        const { error } = await supabase.rpc("update_conversation_user_state", {
          p_conversation_id: conversation.id,
          p_state: "archive",
          p_value: false,
        });
        if (error) throw error;
        conversation = {
          ...conversation,
          archivedBy: { ...conversation.archivedBy, [authUser.uid]: false },
        };
      }
      setSelectedConversation(conversation);
      setChatTargetProfile(targetProfile);
      setLiveMessages([]);
      setMessageDraft("");
      setReplyingTo(null);
      setMessageActionMenuId("");
      setSelectedAttachment(null);
      setChatError("");
      setShowChatMenu(false);
      navigate("chat");
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    }
  };
  const openConversationFromMessages = (conversation) => {
    const partnerId = conversation.members?.find(
      (memberId) => memberId !== authUser?.uid,
    );
    const fallbackName = conversation.usernames?.[partnerId] || "CrushZone member";
    const partnerProfile = partnerId
      ? conversationProfilesById[partnerId] || {
        id: partnerId,
        name: fallbackName,
        photoURL: "",
      }
      : null;
    openChat(conversation, partnerProfile);
  };
  const createOrOpenChatWithUser = async (otherUser) => {
    const otherProfile = otherUser;
    const currentUsername = await ensureUserProfile(authUser);
    const { data, error } = await supabase.rpc("create_or_open_conversation", {
      partner_id: otherUser.id,
      current_username: authUser.displayName || currentUsername,
    });
    if (error) throw error;
    const conversationRow = Array.isArray(data) ? data[0] : data;
    if (!conversationRow) throw new Error("Supabase did not return the conversation.");
    const conversation = toConversation(conversationRow);
    await openChat(conversation, {
      id: otherUser.id,
      name: otherProfile.username || "CrushZone member",
      photoURL: otherProfile.photo_url || otherProfile.photoURL || "",
    });
  };
  const messageDiscoveryProfile = async (profile) => {
    if (!authUser?.uid || !authUser.emailVerified) {
      openAuth("signin");
      return;
    }
    if (!supabase || !profile?.id) {
      showNotice("Supabase is not configured or this profile is unavailable.");
      return;
    }
    setChatBusy(true);
    try {
      const { data: user, error } = await supabase
        .from("profiles")
        .select("id, username, photo_url")
        .eq("id", profile.id)
        .maybeSingle();
      if (error) throw error;
      if (!user || user.id === authUser.uid) {
        showNotice("This member is no longer available.");
        return;
      }
      await createOrOpenChatWithUser(user);
    } catch (error) {
      showNotice(getFirestoreErrorMessage(error));
    } finally {
      setChatBusy(false);
    }
  };
  const sendMessage = async (event) => {
    event.preventDefault();
    const text = messageDraft.trim();
    const file = selectedAttachment;
    if (!text && !file) return;
    if (!authUser?.uid || !selectedConversation?.id || !supabase) {
      setChatError("Open a private conversation before sending a message.");
      return;
    }
    if (text.length > 2000) {
      setChatError("Messages must be 2,000 characters or fewer.");
      return;
    }
    setChatError("");
    setChatSending(true);
    let uploadedAttachmentPath;
    try {
      const messageId = crypto.randomUUID();
      let attachment = null;
      if (file) {
        if (!chatAttachmentTypes.has(file.type)) {
          throw new Error("Choose a supported image, video, audio, or document file.");
        }
        if (file.size > maxChatAttachmentSize) {
          throw new Error("Chat attachments must be 25 MB or smaller.");
        }
        const extensionByType = {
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
        const extension = extensionByType[file.type];
        const path = `${selectedConversation.id}/${messageId}/${authUser.uid}/file.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("chat-attachments")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        uploadedAttachmentPath = path;
        attachment = {
          name: file.name,
          contentType: file.type,
          size: file.size,
          path,
        };
      }
      const lastMessage = text || `Attachment: ${file.name}`;
      const { error } = await supabase.rpc("send_chat_message", {
        message_id: messageId,
        conversation_id: selectedConversation.id,
        message_text: text,
        message_attachment: attachment,
        message_summary: lastMessage,
        message_reply_to_id: replyingTo?.id || null,
      });
      if (error) throw error;
      setMessageDraft("");
      setReplyingTo(null);
      setSelectedAttachment(null);
      if (chatAttachmentInput.current) chatAttachmentInput.current.value = "";
    } catch (error) {
      let errorMessage = getChatErrorMessage(error);
      if (uploadedAttachmentPath) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("chat-attachments")
            .remove([uploadedAttachmentPath]);
          if (cleanupError) throw cleanupError;
        } catch (cleanupError) {
          errorMessage = `${errorMessage} The uploaded file could not be cleaned up; contact support if it remains in Storage.`;
          console.error("Could not clean up an unsent chat attachment.", cleanupError);
        }
      }
      setChatError(errorMessage);
    } finally {
      setChatSending(false);
    }
  };
  const selectChatAttachment = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!supabaseConfigured || !supabase) {
      setChatError("Supabase Storage is not configured.");
      event.target.value = "";
      return;
    }
    if (!chatAttachmentTypes.has(file.type)) {
      setChatError("Choose a supported image, video, audio, or document file.");
      event.target.value = "";
      return;
    }
    if (file.size > maxChatAttachmentSize) {
      setChatError("Chat attachments must be 25 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (file.name.length > 255) {
      setChatError("Attachment filenames must be 255 characters or fewer.");
      event.target.value = "";
      return;
    }
    setChatError("");
    setSelectedAttachment(file);
  };
  const toggleFollow = async (targetId) => {
    if (!supabase || !authUser?.uid) {
      setRelationshipError("Sign in to manage your follows.");
      return;
    }
    if (!targetId) {
      setRelationshipError("This example profile cannot be followed.");
      return;
    }
    if (targetId === authUser.uid) {
      setRelationshipError("You canâ€™t follow your own account.");
      return;
    }

    const isFollowing = followingIds.has(targetId);
    setFollowBusyId(targetId);
    setRelationshipError("");
    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", authUser.uid)
          .eq("followed_id", targetId);
        if (error) throw error;
        setFollowing((current) => current.filter((person) => person.id !== targetId));
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: authUser.uid,
          followed_id: targetId,
        });
        if (error) throw error;
        setFollowing((current) => current.some((person) => person.id === targetId)
          ? current
          : [...current, { id: targetId, username: "" }]);
      }
    } catch (error) {
      setRelationshipError(getFirestoreErrorMessage(error));
    } finally {
      setFollowBusyId("");
    }
  };
  const likeProfile = async (profile) => {
    if (!supabase || !authUser?.uid || !authUser.emailVerified) {
      showNotice("Sign in and verify your email to like a member.");
      return;
    }
    if (!profile?.id || profile.id === authUser.uid) {
      showNotice("This profile cannot be liked.");
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const { error } = await supabase.from("member_likes").upsert(
        { liker_id: authUser.uid, liked_id: profile.id },
        { onConflict: "liker_id,liked_id", ignoreDuplicates: true },
      );
      if (error) throw error;
      setOutgoingLikes((current) =>
        current.includes(profile.id) ? current : [...current, profile.id],
      );
      const { data: reciprocal, error: reciprocalError } = await supabase
        .from("member_likes")
        .select("liker_id")
        .eq("liker_id", profile.id)
        .eq("liked_id", authUser.uid)
        .maybeSingle();
      if (reciprocalError) throw reciprocalError;
      if (reciprocal) {
        showNotice("It's a match!");
      } else {
        showNotice("Like sent.");
      }
      if (page === "discovery") advanceProfile();
    } catch (error) {
      showNotice(getFirestoreErrorMessage(error));
    } finally {
      setLikeBusy(false);
    }
  };
  const unmatch = async (conversation) => {
    if (!supabase || !authUser?.uid) {
      setChatError("Supabase is not configured for conversation deletion.");
      return;
    }
    const partnerId = conversation.members?.find(
      (memberId) => memberId !== authUser.uid,
    );
    const partnerName =
      conversation.usernames?.[partnerId] || "this person";
    if (
      !window.confirm(
        `Unmatch from ${partnerName}? This also permanently deletes your shared conversation and attachments.`,
      )
    ) {
      return;
    }

    setUnmatchBusyId(conversation.id);
    setChatError("");
    try {
      const { error } = await supabase.functions.invoke("delete-conversation", {
        body: { conversationId: conversation.id },
      });
      if (error) throw error;
      setChatConversations((current) =>
        current.filter((item) => item.id !== conversation.id),
      );
      setSelectedConversation((current) =>
        current?.id === conversation.id ? null : current,
      );
      if (selectedConversation?.id === conversation.id) {
        setLiveMessages([]);
      }
      showNotice(`You unmatched from ${partnerName}.`);
    } catch (error) {
      setChatError(getChatErrorMessage(error));
    } finally {
      setUnmatchBusyId("");
    }
  };
  const toggleConversationPin = async (conversation) => {
    if (!supabase || !authUser?.uid) return;
    const isPinned = Boolean(conversation.pinnedBy?.[authUser.uid]);
    try {
      const { error } = await supabase.rpc("update_conversation_user_state", {
        p_conversation_id: conversation.id,
        p_state: "pin",
        p_value: !isPinned,
      });
      if (error) throw error;
      setChatConversations((current) =>
        current.map((item) =>
          item.id === conversation.id
            ? {
                ...item,
                pinnedBy: { ...item.pinnedBy, [authUser.uid]: !isPinned },
              }
            : item,
        ),
      );
      setSelectedConversation((current) =>
        current?.id === conversation.id
          ? {
              ...current,
              pinnedBy: { ...current.pinnedBy, [authUser.uid]: !isPinned },
            }
          : current,
      );
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    }
  };
  const toggleConversationArchive = async (conversation) => {
    if (!supabase || !authUser?.uid) return;
    const isArchived = Boolean(conversation.archivedBy?.[authUser.uid]);
    try {
      const { error } = await supabase.rpc("update_conversation_user_state", {
        p_conversation_id: conversation.id,
        p_state: "archive",
        p_value: !isArchived,
      });
      if (error) throw error;
      setChatConversations((current) =>
        current.map((item) =>
          item.id === conversation.id
            ? {
                ...item,
                archivedBy: { ...item.archivedBy, [authUser.uid]: !isArchived },
              }
            : item,
        ),
      );
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    }
  };
  const archiveSelectedConversation = async () => {
    if (!supabase || !selectedConversation || !authUser?.uid) return;
    setChatActionBusy(true);
    try {
      const { error } = await supabase.rpc("update_conversation_user_state", {
        p_conversation_id: selectedConversation.id,
        p_state: "archive",
        p_value: true,
      });
      if (error) throw error;
      setShowChatMenu(false);
      setSelectedConversation(null);
      setLiveMessages([]);
      navigate("messages");
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    } finally {
      setChatActionBusy(false);
    }
  };
  const deleteSelectedConversation = async () => {
    if (!selectedConversation || !supabase || !authUser?.uid) {
      setChatError("Supabase is not configured for conversation deletion.");
      return;
    }
    if (
      !window.confirm(
        `Delete your conversation with ${currentChatName} for both people? This also deletes all messages and attachments and cannot be undone.`,
      )
    ) {
      return;
    }
    setChatActionBusy(true);
    try {
      const { error } = await supabase.functions.invoke("delete-conversation", {
        body: { conversationId: selectedConversation.id },
      });
      if (error) throw error;
      setChatConversations((current) =>
        current.filter((item) => item.id !== selectedConversation.id),
      );
      setSelectedConversation(null);
      setLiveMessages([]);
      setShowChatMenu(false);
      navigate("messages");
      showNotice("Conversation and its messages were deleted for both people.");
    } catch (error) {
      setChatError(getChatErrorMessage(error));
    } finally {
      setChatActionBusy(false);
    }
  };
  const saveMessageEdit = async (event, message) => {
    event.preventDefault();
    const text = editDraft.trim();
    if (!text || text.length > 2000 || !supabase) return;
    setChatActionBusy(true);
    try {
      const { error } = await supabase.rpc("edit_chat_message", {
        p_message_id: message.id,
        p_message_text: text,
      });
      if (error) throw error;
      setEditingMessageId("");
      setEditDraft("");
      setChatError("");
    } catch (error) {
      setChatError(getFirestoreErrorMessage(error));
    } finally {
      setChatActionBusy(false);
    }
  };
  const deleteOwnMessage = async (message) => {
    if (!supabase || !authUser?.uid) return;
    if (!window.confirm("Delete this message for everyone in the conversation?")) {
      return;
    }
    setChatActionBusy(true);
    try {
      const { error: deleteError } = await supabase.rpc("delete_chat_message", {
        p_message_id: message.id,
      });
      if (deleteError) throw deleteError;
      if (message.attachment) {
        const { error: removeError } = await supabase.storage
          .from("chat-attachments")
          .remove([message.attachment.path]);
        if (removeError) {
          throw new Error(`Message deleted, but its attachment could not be removed: ${removeError.message}`);
        }
      }
      setChatError("");
    } catch (error) {
      setChatError(getChatErrorMessage(error));
    } finally {
      setChatActionBusy(false);
    }
  };
  const clearMessagePressTimer = () => {
    if (messagePressTimer.current) {
      window.clearTimeout(messagePressTimer.current);
      messagePressTimer.current = null;
    }
  };
  const startMessageLongPress = (event, message) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest("button, a, input, textarea, audio, video")) return;
    clearMessagePressTimer();
    messagePressTimer.current = window.setTimeout(() => {
      setMessageActionMenuId(message.id);
      messagePressTimer.current = null;
    }, 500);
  };
  const openMessageContextMenu = (event, message) => {
    event.preventDefault();
    clearMessagePressTimer();
    setMessageActionMenuId(message.id);
  };
  const copyMessage = async (message) => {
    const text = message.text || message.attachment?.name || "";
    try {
      await navigator.clipboard.writeText(text);
      setMessageActionMenuId("");
      showNotice("Message copied.");
    } catch (error) {
      setChatError("Could not copy this message. Check clipboard permissions and try again.");
    }
  };
  const replyToMessage = (message) => {
    setReplyingTo(message);
    setMessageActionMenuId("");
    window.setTimeout(() => messageComposerRef.current?.focus(), 0);
  };
  const forwardMessageToConversation = async (targetConversation) => {
    if (!forwardingMessage || !supabase || !authUser?.uid) return;
    setChatActionBusy(true);
    setChatError("");
    const messageId = crypto.randomUUID();
    let uploadedAttachmentPath = "";
    try {
      let attachment = null;
      if (forwardingMessage.attachment?.path) {
        const sourceAttachment = forwardingMessage.attachment;
        const { data: file, error: downloadError } = await supabase.storage
          .from("chat-attachments")
          .download(sourceAttachment.path);
        if (downloadError) throw downloadError;
        const extension = sourceAttachment.name?.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
        const path = `${targetConversation.id}/${messageId}/${authUser.uid}/file.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("chat-attachments")
          .upload(path, file, {
            contentType: sourceAttachment.contentType,
            upsert: false,
          });
        if (uploadError) throw uploadError;
        uploadedAttachmentPath = path;
        attachment = {
          name: sourceAttachment.name,
          contentType: sourceAttachment.contentType,
          size: sourceAttachment.size,
          path,
        };
      }

      const forwardedText = forwardingMessage.text
        ? `Forwarded message:\n${forwardingMessage.text}`
        : `Forwarded attachment: ${forwardingMessage.attachment?.name || "file"}`;
      const text = forwardedText.slice(0, 2000);
      const { error } = await supabase.rpc("send_chat_message", {
        message_id: messageId,
        conversation_id: targetConversation.id,
        message_text: text,
        message_attachment: attachment,
        message_summary: text || `Forwarded attachment: ${attachment?.name || "file"}`,
        message_reply_to_id: null,
      });
      if (error) throw error;
      const recipientId = targetConversation.members.find((id) => id !== authUser.uid);
      setForwardingMessage(null);
      setMessageActionMenuId("");
      showNotice(`Message forwarded to ${targetConversation.usernames?.[recipientId] || "chat"}.`);
    } catch (error) {
      if (uploadedAttachmentPath) {
        await supabase.storage.from("chat-attachments").remove([uploadedAttachmentPath]);
      }
      setChatError(getChatErrorMessage(error));
    } finally {
      setChatActionBusy(false);
    }
  };
  const startAudioCall = () =>
    call.startCall(
      selectedConversation,
      "audio",
      profileDisplayName,
      authUser?.photoURL,
      currentChatName,
      currentChatPhoto,
    );
  const startVideoCall = () =>
    call.startCall(
      selectedConversation,
      "video",
      profileDisplayName,
      authUser?.photoURL,
      currentChatName,
      currentChatPhoto,
    );
  const handleSignUp = async (event) => {
    event.preventDefault();
    setAuthError("");
    const cleanUsername = username.trim();
    const cleanEmail = email.trim();
    if (!firebaseConfigured) {
      setAuthError("Supabase Auth is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart Vite.");
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setAuthError("Username must be 3â€“20 characters using letters, numbers, or underscores.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setAuthError("Enter a valid email address. Weâ€™ll send a verification link before you can continue.");
      return;
    }
    if (password.length < 8) {
      setAuthError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Your passwords donâ€™t match.");
      return;
    }
    setAuthBusy(true);
    verificationNextPage.current = "onboarding";
    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password, cleanUsername);
      setAuthUser(credential.user);
      setName(cleanUsername);
      verificationNextPage.current = "onboarding";
      setVerificationMessage(`We sent a verification link to ${cleanEmail}.`);
      navigate("verify");
    } catch (error) {
      if (["over_email_send_rate_limit", "over_request_rate_limit"].includes(error?.code)) {
        setAuthUser({ uid: "", email: cleanEmail, emailVerified: false, displayName: cleanUsername });
        setName(cleanUsername);
        verificationNextPage.current = "onboarding";
        setVerificationMessage("The account request was received. If you already received a verification email, open it instead of requesting another.");
        navigate("verify");
      } else if (["email_exists", "user_already_exists"].includes(error?.code)) {
        setAuthError("That email already has an account. Sign in instead.");
      } else {
        setAuthError(getAuthErrorMessage(error));
      }
    } finally {
      setAuthBusy(false);
    }
  };
  const handleSignIn = async (event) => {
    event.preventDefault();
    setAuthError("");
    const cleanEmail = email.trim();
    if (!firebaseConfigured) {
      setAuthError("Supabase Auth is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart Vite.");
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
        verificationNextPage.current = "discovery";
        setVerificationMessage(`Verify your email address to continue. We sent a new link to ${cleanEmail}.`);
        navigate("verify");
      } else {
        setName(credential.user.displayName || "");
        navigate("discovery");
      }
    } catch (error) {
      if (error?.code === "email_not_confirmed") {
        setAuthUser({ uid: "", email: cleanEmail, emailVerified: false, displayName: "" });
        verificationNextPage.current = "discovery";
        setVerificationMessage(`Confirm the verification link sent to ${cleanEmail}, then try signing in again.`);
        navigate("verify");
      } else {
        setAuthError(getAuthErrorMessage(error));
      }
    } finally {
      setAuthBusy(false);
    }
  };
  const handleSocialSignIn = async (providerName) => {
    setAuthError("");
    if (!firebaseConfigured) {
      setAuthError("Supabase Auth is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart Vite.");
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
      setAuthError("Username must be 3â€“20 characters using letters, numbers, or underscores.");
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
    setAuthBusy(true);
    try {
      const checkedUser = auth?.currentUser || { emailVerified: false };
      await reload(checkedUser);
      if (auth.currentUser?.emailVerified || checkedUser.emailVerified) {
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
    const now = Date.now();
    if (now < verificationResendAt) {
      const seconds = Math.ceil((verificationResendAt - now) / 1000);
      setAuthError(`Please wait ${seconds} seconds before requesting another verification email.`);
      return;
    }
    const resendEmail = auth?.currentUser?.email || authUser?.email || email.trim();
    if (!resendEmail) {
      setAuthError("Enter your email address first.");
      navigate("auth");
      return;
    }
    setAuthBusy(true);
    try {
      await sendEmailVerification({ email: resendEmail });
      setVerificationResendAt(Date.now() + 60_000);
      setVerificationMessage(`A new verification link was sent to ${resendEmail}.`);
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  };
  const handlePasswordReset = async () => {
    if (!firebaseConfigured || !auth) {
      setAuthError("Supabase Auth is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local and restart Vite.");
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
        showNotice("This short couldnâ€™t play. Check your connection and try again.");
      });
    } else {
      video.pause();
      setShortPaused(true);
    }
  };
  const openShortFullscreen = async (video) => {
    const feedVideo = shortVideoRefs.current[activeShortIndex];
    if (feedVideo) feedVideo.pause();
    setFullscreenLoading(true);
    let videos = [video];
    let index = 0;
    try {
      if (supabase && video.ownerId) {
        const creatorVideos = await fetchCommunityShorts(supabase, video.ownerId);
        if (creatorVideos && creatorVideos.length) {
          videos = creatorVideos;
          index = Math.max(
            0,
            creatorVideos.findIndex((item) => item.id === video.id),
          );
        }
      }
    } catch (error) {
      console.warn("Could not load creator Shorts.", error);
    }
    setFullscreenVideos(videos);
    setFullscreenIndex(index);
    setFullscreenLoading(false);
  };
  const closeShortFullscreen = () => {
    setFullscreenVideos([]);
    setFullscreenIndex(0);
  };
  const goToFullscreenIndex = (index) => {
    const clamped = Math.max(0, Math.min(fullscreenVideos.length - 1, index));
    setFullscreenIndex(clamped);
    const container = fullscreenScrollRef.current;
    if (container) {
      container.scrollTo({ top: clamped * container.clientHeight, behavior: "smooth" });
    }
  };
  useEffect(() => {
    if (!fullscreenVideos.length) return undefined;
    const container = fullscreenScrollRef.current;
    if (!container) return undefined;

    const handleScroll = () => {
      const index = Math.round(container.scrollTop / container.clientHeight);
      setFullscreenIndex((current) => (current === index ? current : index));
    };
    const handleWheel = (event) => {
      event.preventDefault();
      const direction = event.deltaY > 0 ? 1 : -1;
      goToFullscreenIndex(fullscreenIndex + direction);
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      container.removeEventListener("wheel", handleWheel);
    };
  }, [fullscreenVideos.length, fullscreenIndex]);

  useEffect(() => {
    if (!fullscreenVideos.length) return undefined;
    fullscreenVideoRefs.current.forEach((element, index) => {
      if (!element) return;
      if (index === fullscreenIndex) {
        element.play().catch(() => {});
      } else {
        element.pause();
      }
    });
  }, [fullscreenVideos, fullscreenIndex]);
  const openShortShare = (video) => {
    if (!video) return;
    setShortShareVideo(video);
    setShortShareOpen(true);
  };

  const closeShortShare = () => {
    setShortShareOpen(false);
    setShortShareVideo(null);
    setShortShareBusy(false);
  };

  const shareShortToConversation = async (conversation) => {
    if (!supabase || !authUser?.uid || !shortShareVideo) return;
    setShortShareBusy(true);
    let uploadedPath;
    try {
      const messageId = crypto.randomUUID();
      const response = await fetch(shortShareVideo.src);
      const blob = await response.blob();
      const file = new File([blob], `${shortShareVideo.id || "short"}.mp4`, { type: blob.type || "video/mp4" });
      const extension = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
      const path = `${conversation.id}/${messageId}/${authUser.uid}/file.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("chat-attachments")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      const attachment = { name: file.name, contentType: file.type, size: file.size, path };
      const text = shortShareVideo.caption || `Shared a Short by ${shortShareVideo.userName || "CrushZone member"}.`;
      const { error } = await supabase.rpc("send_chat_message", {
        message_id: messageId,
        conversation_id: conversation.id,
        message_text: text,
        message_attachment: attachment,
        message_summary: text,
        message_reply_to_id: null,
      });
      if (error) throw error;
      showNotice("Short sent.");
      closeShortShare();
    } catch (error) {
      if (uploadedPath) {
        try {
          await supabase.storage.from("chat-attachments").remove([uploadedPath]);
        } catch (cleanupError) {
          console.error("Could not clean up an unsent chat attachment.", cleanupError);
        }
      }
      showNotice("This short couldnâ€™t be sent.");
    } finally {
      setShortShareBusy(false);
    }
  };

  const shareShortExternally = async () => {
    if (!shortShareVideo) return;
    try {
      const response = await fetch(shortShareVideo.src);
      const blob = await response.blob();
      const file = new File([blob], "short.mp4", { type: blob.type || "video/mp4" });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: "CrushZone Short", text: "Check out this short on CrushZone.", files: [file] });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: "CrushZone Short", text: "Check out this short on CrushZone.", url: shortShareVideo.src });
        return;
      }
      showNotice("Sharing isnâ€™t available in this browser yet.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        showNotice("This short couldnâ€™t be shared.");
      }
    }
  };

  const saveShortToGallery = async () => {
    if (!shortShareVideo) return;
    try {
      const response = await fetch(shortShareVideo.src);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "short.mp4";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showNotice("Saved to gallery.");
    } catch (error) {
      showNotice("This short couldnâ€™t be saved.");
    }
  };

  const appClass = `app-shell ${page !== "landing" ? "app-theme" : ""} ${page !== "landing" && darkMode ? "dark" : ""} ${page === "discovery" ? "discovery-home" : ""}`;
  const activeTab = page === "detail"
    ? "discovery"
    : ["matches", "followers"].includes(page)
      ? "profile"
      : page;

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
                ? "Add a username and a real email address. Weâ€™ll verify your email before you get started."
                : "Sign in with the email address linked to your account."}
            </p>
            {!firebaseConfigured && (
              <div className="auth-info" role="status">
                Supabase Auth is not configured. Copy <code>.env.example</code> to{" "}
                <code>.env.local</code>, add your Supabase publishable key as{" "}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, then restart Vite.
              </div>
            )}
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            {verificationMessage && <p className="auth-success" role="status">{verificationMessage}</p>}
            <form onSubmit={signingUp ? handleSignUp : handleSignIn} className="auth-form">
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
                {authBusy ? "Please waitâ€¦" : signingUp ? "Create Account" : "Sign In"}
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
              <p className="field-hint">3â€“20 letters, numbers, or underscores.</p>
              <button className="button button-primary auth-submit" disabled={authBusy}>
                {authBusy ? "Please waitâ€¦" : "Continue"}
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
              {authBusy ? "Checkingâ€¦" : "Iâ€™ve verified my email"}
            </button>
            <button
              className="button button-quiet resend-button"
              onClick={handleResendVerification}
              disabled={authBusy}
            >
              {verificationResendAt > Date.now() ? "Verification email sent" : "Resend verification email"}
            </button>
            <p className="verify-hint">Check your spam folder if itâ€™s not in your inbox.</p>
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
              <span className="photo-sparkle sparkle-one">âœ¦</span>
              <span className="photo-sparkle sparkle-two">âœ¦</span>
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
            <h1 className="page-title">Letâ€™s get to know you</h1>
            <p className="page-subtitle">A few little things help us find your people.</p>

            <div className="onboarding-photo">
              <div className="onboarding-photo-preview">
                {authUser?.photoURL ? (
                  <ProfileImage src={authUser.photoURL} alt="Profile picture" />
                ) : (
                  <span className="onboarding-photo-fallback">{name ? name.charAt(0).toUpperCase() : "?"}</span>
                )}
                <button
                  type="button"
                  className="onboarding-photo-camera"
                  onClick={() => profilePhotoInput.current?.click()}
                  disabled={profilePhotoBusy}
                  aria-label="Choose profile picture"
                >
                  <Camera size={16} />
                </button>
              </div>
              <p className="onboarding-photo-hint">Add a photo so people recognize you.</p>
              <input
                ref={profilePhotoInput}
                className="visually-hidden"
                type="file"
                accept="image/*"
                onChange={uploadProfilePhoto}
                aria-label="Choose a profile picture"
              />
            </div>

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
                saveProfileInterests();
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
    const outgoingLikeSet = new Set(outgoingLikes);
    const nearbyOutgoingCrushes = userLocation
      ? discoveryProfilesWithDistance
        .filter(
          (profile) =>
            profile.id &&
            profile.id !== authUser?.uid &&
            outgoingLikeSet.has(profile.id) &&
            typeof profile.distanceKm === "number" &&
            profile.distanceKm <= 10,
        )
        .sort((a, b) => a.distanceKm - b.distanceKm)
      : [];
    const nearbyCrushCount = nearbyOutgoingCrushes.length;
    const closestCrushDistance = nearbyOutgoingCrushes[0]
      ? formatDistanceAway(nearbyOutgoingCrushes[0].distanceKm)
      : "";
    const radarDescription = locationSchemaMissing
      ? "Run the location migration to enable 10km Crush Radar"
      : !userLocation
        ? "Enable location to see crushes within 10km"
        : nearbyCrushCount === 0
          ? "0 people you crushed on within 10km"
          : nearbyCrushCount === 1
            ? `1 person you crushed on is near you. ${closestCrushDistance} away`
            : `${nearbyCrushCount} people you crushed on are near you. ${closestCrushDistance} away`;
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content discovery-content">
            <header className="discovery-toolbar">
              <div className="discovery-heading">
                <h1>
                  <span className="discovery-logo" aria-hidden="true">
                    <CrushZoneMark />
                  </span>
                  CrushZone
                </h1>
              </div>
              <button
                className="icon-button notification-button"
                type="button"
                onClick={() => navigate("likes")}
                aria-label={`${notificationCount} notifications`}
              >
                <Bell size={23} strokeWidth={1.9} />
                {notificationCount > 0 && (
                  <span className="notification-count" aria-label={`${notificationCount} unread notifications`}>
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </button>
              <button
                className="icon-button discovery-settings-button"
                type="button"
                aria-label="Settings and filters"
                onClick={() => navigate("settings")}
              >
                <ListFilter size={23} strokeWidth={2.1} />
              </button>
            </header>
            <div className="discovery-tagline-row">
              <p className="discovery-tagline">Your crush, now in your zone</p>
              <button
                className="icon-button discovery-search-toggle"
                type="button"
                aria-label={showDiscoverySearch ? "Close profile search" : "Search profiles"}
                aria-expanded={showDiscoverySearch}
                onClick={() => {
                  if (showDiscoverySearch) {
                    setDiscoverySearch("");
                    setFeedIndex(0);
                    setDiscoveryHistory([]);
                    setShowDiscoverySearch(false);
                    return;
                  }
                  setShowDiscoverySearch(true);
                  window.setTimeout(() => discoverySearchRef.current?.focus(), 0);
                }}
              >
                {showDiscoverySearch ? <X size={18} /> : <Search size={18} />}
              </button>
            </div>
            {showDiscoverySearch && (
              <label className="discovery-search">
                <Search size={17} aria-hidden="true" />
                <input
                  ref={discoverySearchRef}
                  type="search"
                  aria-label="Search profiles"
                  placeholder="Search people"
                  value={discoverySearch}
                  onChange={(event) => {
                    setDiscoverySearch(event.target.value);
                    setFeedIndex(0);
                    setDiscoveryHistory([]);
                  }}
                />
              </label>
            )}
            {searchStatus && (
              <p className="discovery-search-status" role="status">{searchStatus}</p>
            )}
            {activeNowProfiles.length > 0 && (
              <section className="discovery-members" aria-label="Active members">
                <div className="discovery-section-heading">
                  <h2>Active Now</h2>
                  <button type="button" onClick={() => navigate("shorts")}>
                    Shorts <ChevronRight size={16} />
                  </button>
                </div>
                <div className="discovery-member-list">
                  {activeNowProfiles.map((profile) => (
                    <button
                      className="discovery-member"
                      key={profile.id}
                      type="button"
                      onClick={() => showUserProfile(profile)}
                      aria-label={`View ${profile.name}'s profile`}
                    >
                      <span className="discovery-member-avatar-wrap">
                        <span
                          className="discovery-member-avatar"
                          style={{ background: getAvatarGradient(profile.id || profile.name) }}
                        >
                          <ProfileImage
                            src={profile.photoURL}
                            alt={profile.name}
                            fallback={<b>{profile.name.charAt(0).toUpperCase()}</b>}
                          />
                        </span>
                        <i className="community-online-dot" aria-label="Online" />
                      </span>
                      <span className="discovery-member-label">
                        <span>{profile.name}</span>
                        {profile.age ? <small>{profile.age}</small> : null}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            <button className="discovery-likes-link" type="button" onClick={() => navigate("radar")}>
              <span className="discovery-likes-icon"><RadarSweepIcon /></span>
              <span className="discovery-likes-copy">
                <strong>Crush Radar</strong>
                <small>{radarDescription}</small>
              </span>
              <span className="discovery-likes-view">View</span>
            </button>
            <div className="discovery-feature-heading">
              <h2>Daily Crush For You</h2>
            </div>
            {discoveryLoading ? (
              <div className="discovery-empty" role="status">Loading membersâ€¦</div>
            ) : discoveryError ? (
              <div className="discovery-empty" role="alert">{discoveryError}</div>
            ) : hasSearchQuery && discoverySearchLoading ? (
              <div className="discovery-empty" role="status">Searching membersâ€¦</div>
            ) : matchingProfiles.length && currentProfile ? (
              <div className="discovery-card">
                <div
                  className="discovery-swipe-card"
                  style={{
                    transform: `translate3d(${discoverySwipeOffset}px, 0, 0) rotate(${discoverySwipeOffset * 0.025}deg)`,
                    transition: discoverySwipeOffset ? "none" : "transform 180ms ease-out",
                  }}
                  onPointerDown={startDiscoverySwipe}
                  onPointerMove={moveDiscoverySwipe}
                  onPointerUp={endDiscoverySwipe}
                  onPointerCancel={endDiscoverySwipe}
                >
                  <div className="discovery-media-frame">
                    <button
                      className="discovery-photo"
                      type="button"
                      onClick={() => {
                        if (discoveryDidSwipeRef.current) return;
                        showUserProfile(currentProfile);
                      }}
                      aria-label={`View ${currentProfile.name}'s profile`}
                    >
                      <span className="discovery-match-badge">{currentProfileMatchScore}% Match</span>
                      <ProfileImage
                        key={currentProfile.id}
                        src={currentProfile.photoURL || currentProfile.photo}
                        alt={`${currentProfile.name}'s profile`}
                        loading="eager"
                        fallback={
                          <span
                            className="discovery-photo-fallback"
                            style={{ background: getAvatarGradient(currentProfile.id || currentProfile.name) }}
                          >
                            <span>{currentProfile.name.charAt(0).toUpperCase()}</span>
                          </span>
                        }
                      />
                      <span className="discovery-photo-scrim" aria-hidden="true" />
                    </button>
                    {discoveryHistory.length > 0 && (
                      <button
                        className="round-action rewind-action"
                        type="button"
                        aria-label="Previous profile"
                        onClick={rewindProfile}
                      >
                        <RotateCcw size={17} />
                      </button>
                    )}
                    <div className="profile-summary">
                      <div className="profile-heading">
                        <div>
                          <h2>
                            {currentProfile.name}
                            {currentProfile.age ? `, ${currentProfile.age}` : ""}
                          </h2>
                          <p className="location-line">
                            <MapPin size={13} aria-hidden="true" />
                            <span>
                              {[currentProfile.city, currentProfile.distance || "Nearby"].filter(Boolean).join(" â€¢ ")}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="profile-meta">
                        {currentProfileInterests.length ? (
                          currentProfileInterests.map((interest) => (
                            <span className="tag-mini" key={interest}>{interest}</span>
                          ))
                        ) : (
                          <span className="tag-mini"><UserRound size={12} /> CrushZone member</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="discovery-actions">
                  <button className="round-action pass-action" type="button" aria-label="Pass" onClick={advanceProfile}>
                    <X size={24} strokeWidth={2.2} />
                  </button>
                  <button className="round-action like-action" type="button" disabled={likeBusy} onClick={() => likeProfile(currentProfile)}>
                    <span>Send Crush</span> <Heart size={18} strokeWidth={2.2} />
                  </button>
                  <button className="round-action star-action" type="button" aria-label="View profile details" onClick={() => showUserProfile(currentProfile)}>
                    <BookOpen size={21} strokeWidth={1.9} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="discovery-empty">
                <Search size={25} />
                <strong>
                  {hasSearchQuery
                    ? "No profiles found"
                    : recommendableProfiles.length
                      ? "No profiles found"
                      : "No members to discover yet"}
                </strong>
                <span>
                  {hasSearchQuery || recommendableProfiles.length
                    ? "Try another name or interest."
                    : "More CrushZone members will appear here when they join."}
                </span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page={activeTab} navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "detail") {
    const creatorHandle = (detailProfile.username || detailProfile.name || "member").replace(/^@/, "");
    const isOwnCreatorProfile = detailProfile.id === authUser?.uid;
    const visibleProfileShorts = creatorProfileTab === "home"
      ? profileShorts.slice(0, 3)
      : profileShorts;
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content creator-channel-page">
            <header className="creator-channel-toolbar">
              <button className="icon-button" onClick={closeUserProfile} aria-label="Back">
                <ArrowLeft size={21} />
              </button>
              <span>Creator</span>
              <button className="icon-button" aria-label="More options">
                <MoreHorizontal size={22} />
              </button>
            </header>
            <div className="creator-channel-banner">
              <ProfileImage
                src={detailProfile.photoURL || detailProfile.photo}
                alt=""
                fallback={<span>{detailProfile.name.charAt(0).toUpperCase()}</span>}
              />
              <div />
            </div>
            <section className="creator-channel-identity">
              <div className="creator-channel-avatar">
                <ProfileImage
                  src={detailProfile.photoURL || detailProfile.photo}
                  alt=""
                  fallback={<span>{detailProfile.name.charAt(0).toUpperCase()}</span>}
                />
              </div>
              <div className="creator-channel-copy">
                <h1>{detailProfile.name}{detailProfile.age ? `, ${detailProfile.age}` : ""}</h1>
                <p>@{creatorHandle} <span>Â·</span> {profileShorts.length} Shorts</p>
              </div>
            </section>
            <div className="creator-channel-actions">
              {isOwnCreatorProfile ? (
                <button
                  className="creator-follow-button following"
                  type="button"
                  onClick={() => navigate("profile")}
                >
                  Edit profile
                </button>
              ) : (
                <button
                  className={`creator-follow-button ${followingIds.has(detailProfile.id) ? "following" : ""}`}
                  type="button"
                  onClick={() => toggleFollow(detailProfile.id)}
                  disabled={!detailProfile.id || followBusyId === detailProfile.id}
                  aria-pressed={followingIds.has(detailProfile.id)}
                >
                  {followBusyId === detailProfile.id
                    ? "Savingâ€¦"
                    : followingIds.has(detailProfile.id) ? "Following" : "Follow"}
                </button>
              )}
              {!isOwnCreatorProfile && !detailProfile.id && (
                <p className="auth-error">This example profile cannot be followed.</p>
              )}
              {relationshipError && <p className="auth-error" role="alert">{relationshipError}</p>}
            </div>
            <nav className="creator-channel-tabs" aria-label="Creator content">
              {[
                ["home", "Home"],
                ["shorts", "Shorts"],
                ["about", "About"],
              ].map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  className={creatorProfileTab === tab ? "active" : ""}
                  aria-current={creatorProfileTab === tab ? "page" : undefined}
                  onClick={() => setCreatorProfileTab(tab)}
                >
                  {label}
                </button>
              ))}
            </nav>
            {creatorProfileTab === "about" ? (
              <section className="creator-about-section">
                <h2>About</h2>
                <p>{detailProfile.bio || "No description added yet."}</p>
                {detailProfile.interests?.length > 0 && (
                  <div className="detail-tags">
                    {detailProfile.interests.map((interest) => (
                      <span className="detail-tag" key={interest}>{interest}</span>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <section className="creator-shorts-section">
                <header className="creator-content-heading">
                  <h2>{creatorProfileTab === "home" ? "Latest Shorts" : "Shorts"}</h2>
                  {creatorProfileTab === "home" && profileShorts.length > 3 && (
                    <button type="button" onClick={() => setCreatorProfileTab("shorts")}>View all</button>
                  )}
                </header>
                {profileShortsLoading ? (
                  <p className="creator-content-status" role="status">Loading creator videosâ€¦</p>
                ) : profileShortsError ? (
                  <p className="creator-content-status" role="alert">{profileShortsError}</p>
                ) : visibleProfileShorts.length ? (
                  <div className="creator-video-grid">
                    {visibleProfileShorts.map((video) => (
                      <article className="creator-video-card" key={video.id}>
                        <video
                          src={video.src}
                          poster={video.image || undefined}
                          controls
                          muted
                          playsInline
                          preload="metadata"
                        />
                        <p>{video.caption || "Short"}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="creator-content-status">No Shorts posted yet.</p>
                )}
              </section>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <div className="detail-actions">
            {!isOwnCreatorProfile && (
              <>
              <button
                className="button button-outline"
                onClick={() => messageDiscoveryProfile(detailProfile)}
                disabled={chatBusy || !detailProfile.id}
              >
                <MessageCircle size={17} /> {chatBusy ? "Opening chatâ€¦" : "Message"}
              </button>
              <button className="button button-pink" disabled={likeBusy || !detailProfile.id} onClick={() => likeProfile(detailProfile)}>
                <Heart size={17} fill="currentColor" /> Like
              </button>
              </>
            )}
          </div>
          <BottomNavigation page="discovery" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "shorts") {
    content = (
      <>
        <main className="page-scroll shorts-scroll" ref={shortFeedRef}>
          {shortsLoading && (
            <div className="shorts-status" role="status">Loading Shortsâ€¦</div>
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
            <div className="shorts-status" role="status">
              <p>No Shorts yet. Share a video with the community.</p>
              <button
                className="shorts-retry"
                onClick={() => authUser?.emailVerified ? setShortUploadOpen(true) : openAuth("signin")}
              >
                Upload a video
              </button>
            </div>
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
                  onClick={() => openShortFullscreen(video)}
                  aria-label={`Play ${video.userName}'s short`}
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
                    <div className="shorts-topbar-actions">
                      <button
                        className="shorts-icon-button shorts-upload-button"
                        onClick={() => authUser?.emailVerified ? setShortUploadOpen(true) : openAuth("signin")}
                        aria-label="Upload a Short"
                        title="Upload a Short"
                      >
                        <Plus size={20} />
                      </button>
                      <button
                        className="shorts-icon-button"
                        onClick={() => setShortMuted((muted) => !muted)}
                        aria-label={shortMuted ? "Unmute video" : "Mute video"}
                      >
                        {shortMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                      </button>
                    </div>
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
                        <button
                          className="shorts-creator-profile"
                          type="button"
                          onClick={() => showUserProfile({
                            id: video.ownerId,
                            name: video.userName,
                            username: video.userName,
                            photoURL: video.image,
                          }, { showOwnPublicProfile: true })}
                          aria-label={`View ${video.userName}'s profile`}
                        >
                          <img src={video.image || photos[0]} alt="" />
                          <span className="shorts-creator-name">
                          {video.userName}
                          </span>
                        </button>
                        {video.ownerId && (
                          <button
                            className={`shorts-follow-button ${followingIds.has(video.ownerId) ? "following" : ""}`}
                            type="button"
                            onClick={() => toggleFollow(video.ownerId)}
                            disabled={followBusyId === video.ownerId}
                            aria-pressed={followingIds.has(video.ownerId)}
                          >
                            {followBusyId === video.ownerId
                              ? "Savingâ€¦"
                              : followingIds.has(video.ownerId) ? "Following" : "Follow"}
                          </button>
                        )}
                      </div>
                      <p>{video.caption || `Shared by ${video.userName}.`}</p>
                      <span className="shorts-audio">Shared on CrushZone</span>
                      {relationshipError && <p className="auth-error" role="alert">{relationshipError}</p>}
                    </div>
                    <div className="shorts-actions">
                      <button
                        className={`shorts-action ${liked ? "liked" : ""}`}
                        onClick={() => {
                          const nextLiked = !liked;
                          setShortLikes((current) => ({
                            ...current,
                            [video.id]: nextLiked,
                          }));
                          setShortLikeCounts((counts) => {
                            const next = { ...counts };
                            next[video.id] = Math.max(
                              0,
                              (next[video.id] || 0) + (nextLiked ? 1 : -1),
                            );
                            return next;
                          });
                        }}
                        aria-label={liked ? "Unlike video" : "Like video"}
                      >
                        <Heart size={27} fill={liked ? "currentColor" : "none"} />
                        <span>{shortLikeCounts[video.id] || 0}</span>
                      </button>
                      <button
                        className="shorts-action"
                        onClick={() => {
                          setCommentsOpenFor(video.id);
                          setCommentDraft("");
                        }}
                        aria-label="View comments"
                      >
                        <MessageCircle size={26} />
                        <span>{shortComments[video.id]?.length || 0}</span>
                      </button>
                      <button className="shorts-action" onClick={() => openShortShare(video)} aria-label="Share video">
                        <Share2 size={25} />
                        <span>Share</span>
                      </button>
                      {video.ownerId === authUser?.uid && (
                        <button
                          className="shorts-action"
                          onClick={() => deleteShort(video)}
                          aria-label="Delete Short"
                        >
                          <Trash2 size={23} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </main>
        <div className="app-bottom">
          <BottomNavigation page="shorts" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
        {commentsOpenFor && (
          <>
            <div className="shorts-comments-backdrop" onClick={() => setCommentsOpenFor(null)} />
            <div className="shorts-comments-panel">
            <div className="shorts-comments-header">
              <button
                className="shorts-comments-close"
                type="button"
                onClick={() => setCommentsOpenFor(null)}
                aria-label="Close comments"
              >
                <X size={20} />
              </button>
              <h2 className="shorts-comments-title">Comments</h2>
              <span className="shorts-comments-count">
                {shortComments[commentsOpenFor]?.length || 0} comments
              </span>
            </div>
            <div className="shorts-comments-list" ref={commentListRef}>
              {(shortComments[commentsOpenFor] || []).map((comment) => {
                const authorPhoto = comment.authorPhotoURL || photos[0];
                const isReplyingToThis = replyingTo === comment.id;
                return (
                  <div
                    className="shorts-comment"
                    key={comment.id}
                  >
                    <div className="shorts-comment-avatar">
                      {comment.authorPhotoURL ? (
                        <img src={comment.authorPhotoURL} alt="" />
                      ) : (
                        <span
                          className="shorts-comment-avatar-fallback"
                          style={{ background: getAvatarGradient(comment.authorName) }}
                        >
                          {comment.authorName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="shorts-comment-body">
                      <div className="shorts-comment-header">
                        <span className="shorts-comment-name">{comment.authorName}</span>
                        <span className="shorts-comment-time">{formatCommentTime(comment.createdAt)}</span>
                      </div>
                      <p className="shorts-comment-text">{comment.text}</p>
                      <div className="shorts-comment-actions">
                        <button
                          className={`shorts-comment-like ${comment.likedByUser ? "liked" : ""}`}
                          type="button"
                          onClick={() => toggleShortCommentLike(commentsOpenFor, comment.id)}
                          aria-label={comment.likedByUser ? "Unlike comment" : "Like comment"}
                        >
                          <Heart size={18} fill={comment.likedByUser ? "currentColor" : "none"} />
                          <span>{comment.likeCount}</span>
                        </button>
                        <button
                          className="shorts-comment-reply"
                          type="button"
                          onClick={() => {
                            setReplyingTo(isReplyingToThis ? null : comment.id);
                            if (isReplyingToThis) setReplyDraft("");
                          }}
                          aria-label={isReplyingToThis ? "Cancel reply" : "Reply"}
                        >
                          Reply
                        </button>
                        {comment.replies?.length && (
                          <span className="shorts-comment-reply-count">
                            {comment.replies.length} reply{comment.replies.length !== 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      {(comment.replies || []).length > 0 && (
                        <div className="shorts-comment-replies">
                          {(comment.replies || []).map((reply) => {
                            const replyPhoto = reply.authorPhotoURL || photos[0];
                            return (
                              <div
                                className="shorts-comment-reply"
                                key={reply.id}
                              >
                                <div className="shorts-comment-reply-avatar">
                                  {reply.authorPhotoURL ? (
                                    <img src={reply.authorPhotoURL} alt="" />
                                  ) : (
                                    <span
                                      className="shorts-comment-reply-avatar-fallback"
                                      style={{ background: getAvatarGradient(reply.authorName) }}
                                    >
                                      {reply.authorName.charAt(0).toUpperCase()}
                                    </span>
)}
                                </div>
                                <div className="shorts-comment-reply-body">
                                  <div className="shorts-comment-header">
                                    <span className="shorts-comment-name">{reply.authorName}</span>
                                    <span className="shorts-comment-time">{formatCommentTime(reply.createdAt)}</span>
                                  </div>
                                  <p className="shorts-comment-reply-text">{reply.text}</p>
                                  <button
                                    className={`shorts-comment-reply-like ${reply.likedByUser ? "liked" : ""}`}
                                    type="button"
                                    onClick={() => toggleShortReplyLike(commentsOpenFor, comment.id, reply.id)}
                                    aria-label={reply.likedByUser ? "Unlike reply" : "Like reply"}
                                  >
                                    <Heart size={16} fill={reply.likedByUser ? "currentColor" : "none"} />
                                    <span>{reply.likeCount}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {isReplyingToThis && (
                        <div className="shorts-comment-reply-input">
                          <textarea
                            className="shorts-comment-reply-textarea"
                            placeholder="Write a replyâ€¦"
                            value={replyDraft}
                            onChange={(event) => setReplyDraft(event.target.value)}
                            rows={1}
                          />
                          <button
                            className="shorts-comment-reply-post"
                            type="button"
                            disabled={!replyDraft.trim()}
                            onClick={() => {
                              addShortReply(commentsOpenFor, comment.id, replyDraft);
                            }}
                            aria-label="Post reply"
                          >
                            Reply
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {(shortComments[commentsOpenFor] || []).length === 0 && (
                <div className="shorts-comments-empty">No comments yet. Be the first to comment.</div>
              )}
            </div>
            <div className="shorts-comments-input">
              <div className="shorts-comment-avatar">
                {authUser?.photoURL ? (
                  <img src={authUser.photoURL} alt="" />
                ) : (
                  <span
                    className="shorts-comment-avatar-fallback"
                    style={{ background: getAvatarGradient(authUser?.displayName || "C") }}
                  >
                    {(authUser?.displayName || "C").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <textarea
                className="shorts-comment-textarea"
                placeholder="Add a commentâ€¦"
                value={commentDraft}
                onChange={(event) => setCommentDraft(event.target.value)}
                rows={1}
              />
              <button
                className="shorts-comment-post"
                type="button"
                disabled={!commentDraft.trim()}
                onClick={() => {
                  addShortComment(commentsOpenFor, commentDraft);
                  window.setTimeout(() => commentTextareaRef.current?.focus(), 0);
                }}
                aria-label="Post comment"
              >
                Post
              </button>
            </div>
          </div>
          </>
        )}
      </>
    );
  } else if (page === "messages") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content messages-content">
            <header className="screen-header">
              <h1 className="page-title">Messages</h1>
              <button
                className="icon-button messages-search-toggle"
                type="button"
                aria-label={showConversationSearch ? "Close conversation search" : "Search conversations"}
                aria-expanded={showConversationSearch}
                onClick={() => {
                  if (showConversationSearch) {
                    setShowConversationSearch(false);
                    setChatFilter("");
                  } else {
                    setShowConversationSearch(true);
                    window.setTimeout(() => conversationSearchRef.current?.focus(), 0);
                  }
                }}
              >
                {showConversationSearch ? <X size={20} /> : <Search size={20} />}
              </button>
            </header>
            <section className="stories-strip" aria-label="Stories">
              <div className="stories-strip-heading">
                <strong>Stories</strong>
                <span>Disappear after 24 hours</span>
              </div>
              <div className="stories-list">
                <button
                  className="story-person story-add"
                  type="button"
                  onClick={() => {
                    setStoryError("");
                    setStoryComposerOpen(true);
                  }}
                  aria-label="Add a story"
                >
                  <span className="story-avatar story-add-avatar">
                    <ProfileImage
                      src={authUser?.photoURL}
                      alt=""
                      fallback={<span>{profileDisplayName.charAt(0).toUpperCase()}</span>}
                    />
                    <i><Plus size={14} /></i>
                  </span>
                  <span>Your story</span>
                </button>
                {storyGroups.map((group) => {
                  const latestStory = group.items[group.items.length - 1];
                  const isOwnStory = group.ownerId === authUser?.uid;
                  return (
                    <button
                      className="story-person story-open-button"
                      key={group.ownerId}
                      type="button"
                      onClick={() => openStory(group.ownerId)}
                      aria-label={`View ${isOwnStory ? "your" : (latestStory.ownerName || "Member") + "'s"} story`}
                      title={isOwnStory ? "Your story" : latestStory.ownerName || "Member"}
                    >
                      <span className="story-avatar">
                        <ProfileImage
                          src={latestStory.ownerPhotoURL}
                          alt=""
                          fallback={<span>{(latestStory.ownerName || "C").charAt(0).toUpperCase()}</span>}
                        />
                      </span>
                      <span className="story-view-open">
                        {isOwnStory ? "Your story" : latestStory.ownerName || "Member"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
            {storyError && <p className="chat-error" role="alert">{storyError}</p>}
            {chatError && <p className="chat-error" role="alert">{chatError}</p>}
            {showConversationSearch && (
              <div className="chat-filter-input">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={conversationSearchRef}
                  id="chat-filter"
                  value={chatFilter}
                  onChange={(event) => setChatFilter(event.target.value)}
                  placeholder="Search"
                  autoComplete="off"
                />
              </div>
            )}
            <div className="section-row">
              <h2 className="section-title">
                {showArchivedChats
                  ? "Archived chats"
                  : showUnreadOnly
                    ? "Unread messages"
                    : "Your conversations"}
              </h2>
              <div className="chat-list-tools">
                {!showArchivedChats && (
                  <button
                    className={`chat-filter-toggle ${showUnreadOnly ? "active" : ""}`}
                    type="button"
                    aria-pressed={showUnreadOnly}
                    onClick={() => setShowUnreadOnly((current) => !current)}
                  >
                    Unread
                  </button>
                )}
                <button
                  className="chat-filter-toggle"
                  type="button"
                  aria-pressed={showArchivedChats}
                  onClick={() => {
                    setShowArchivedChats((current) => !current);
                    setShowUnreadOnly(false);
                  }}
                >
                  {showArchivedChats ? "Show chats" : "Archived"}
                </button>
              </div>
            </div>
            <div className="conversation-list">
              {filteredConversations.map((conversation) => {
                const partnerId = conversation.members?.find(
                  (memberId) => memberId !== authUser?.uid,
                );
                const fallbackPartnerName =
                  conversation.usernames?.[partnerId] || "CrushZone member";
                const partnerProfile = partnerId
                  ? conversationProfilesById[partnerId] || {
                    id: partnerId,
                    name: fallbackPartnerName,
                    photoURL: "",
                  }
                  : null;
                const partnerName = partnerProfile?.name || fallbackPartnerName;
                const unread = isConversationUnread(conversation, authUser?.uid);
                const pinned = Boolean(conversation.pinnedBy?.[authUser?.uid]);
                const archived = Boolean(conversation.archivedBy?.[authUser?.uid]);
                return (
                  <div
                    className={`conversation-row ${unread ? "has-unread" : ""}`}
                    key={conversation.id}
                  >
                    <button
                      className="conversation-profile-link"
                      type="button"
                      onClick={() => showUserProfile({
                        id: partnerId,
                        name: partnerName,
                        photoURL: partnerProfile?.photoURL || "",
                      })}
                      aria-label={`View ${partnerName}'s profile`}
                    >
                      <span className="conversation-avatar fallback-avatar">
                        <ProfileImage
                          src={partnerProfile?.photoURL}
                          alt=""
                          fallback={partnerName.charAt(0).toUpperCase()}
                        />
                      </span>
                    </button>
                    <div className={`conversation-text ${unread ? "is-unread" : ""}`}>
                      <button
                        className="conversation-profile-name"
                        type="button"
                        onClick={() => showUserProfile({
                          id: partnerId,
                          name: partnerName,
                          photoURL: partnerProfile?.photoURL || "",
                        })}
                      >
                        <strong>{partnerName}</strong>
                      </button>
                      <button
                        className="conversation-open-preview"
                        type="button"
                        onClick={() => openConversationFromMessages(conversation)}
                        aria-label={`Open chat with ${partnerName}`}
                      >
                        {conversation.lastMessage || "Start the conversation"}
                      </button>
                    </div>
                    <button
                      className="conversation-meta conversation-open-preview"
                      type="button"
                      onClick={() => openConversationFromMessages(conversation)}
                      aria-label={`Open chat with ${partnerName}`}
                    >
                      <span className="conversation-time">
                        {formatChatTime(conversation.updatedAt)}
                      </span>
                      {unread && (
                        <span className="conversation-unread-count">
                          {getUnreadMessageCount(conversation, authUser?.uid)}
                        </span>
                      )}
                    </button>
                    <div className="conversation-actions">
                      <button
                        type="button"
                        aria-label={pinned ? "Unpin conversation" : "Pin conversation"}
                        aria-pressed={pinned}
                        title={pinned ? "Unpin conversation" : "Pin conversation"}
                        onClick={() => toggleConversationPin(conversation)}
                      >
                        <Pin size={16} fill={pinned ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        aria-label={archived ? "Restore conversation" : "Archive conversation"}
                        title={archived ? "Restore conversation" : "Archive conversation"}
                        onClick={() => toggleConversationArchive(conversation)}
                      >
                        <Archive size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {!chatBusy && filteredConversations.length === 0 && !chatError && (
              <div className="empty-conversations">
                <span className="empty-chat-icon"><MessageCircle size={23} /></span>
                <strong>
                  {showArchivedChats
                    ? "No archived chats"
                    : showUnreadOnly
                      ? "No unread conversations"
                      : chatFilter
                        ? "No matching conversations"
                        : "No conversations yet"}
                </strong>
                <span>
                  {showArchivedChats
                    ? "Chats you archive will appear here."
                    : showUnreadOnly
                      ? "Youâ€™re all caught up."
                      : chatFilter
                        ? "Try a different name or message."
                        : "Visit Discover and message someone to start a conversation."}
                </span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation
            page="messages"
            navigate={navigate}
            unreadCount={unreadMessageCount}
            crushCount={unseenLikeCount}
            userPhotoURL={authUser?.photoURL || ""}
            userName={profileDisplayName}
          />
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
              <button
                className="chat-avatar-button chat-avatar-fallback"
                type="button"
                onClick={() => showUserProfile({
                  id: otherMemberId,
                  name: currentChatName,
                  photoURL: currentChatPhoto,
                })}
                aria-label={`View ${currentChatName}'s profile`}
              >
                <ProfileImage
                  src={currentChatPhoto}
                  alt=""
                  fallback={currentChatName.charAt(0).toUpperCase()}
                />
              </button>
              <div className="chat-header-copy">
                <strong>{currentChatName}</strong>
                <span>Private conversation</span>
              </div>
              <button
                className="icon-button call-button"
                type="button"
                aria-label="Start audio call"
                onClick={startAudioCall}
                disabled={call.callState !== "idle"}
              >
                <Phone size={18} />
              </button>
              <button
                className="icon-button call-button"
                type="button"
                aria-label="Start video call"
                onClick={startVideoCall}
                disabled={call.callState !== "idle"}
              >
                <Video size={18} />
              </button>
              <button
                className="icon-button chat-more"
                type="button"
                aria-label="More options"
                aria-expanded={showChatMenu}
                onClick={() => setShowChatMenu((current) => !current)}
              >
                <MoreHorizontal size={22} />
              </button>
            </header>
            {showChatMenu && (
              <div className="chat-menu" role="menu" aria-label="Conversation actions">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => toggleConversationPin(selectedConversation)}
                  disabled={chatActionBusy}
                >
                  <Pin size={16} />
                  {selectedConversation?.pinnedBy?.[authUser?.uid]
                    ? "Unpin conversation"
                    : "Pin conversation"}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={archiveSelectedConversation}
                  disabled={chatActionBusy}
                >
                  <Archive size={16} />
                  Archive for me
                </button>
                <button
                  className="danger-action"
                  type="button"
                  role="menuitem"
                  onClick={deleteSelectedConversation}
                  disabled={chatActionBusy}
                >
                  <Trash2 size={16} />
                  Delete for everyone
                </button>
              </div>
            )}
            <div className="chat-date">MESSAGES</div>
            {chatError && <p className="chat-error" role="alert">{chatError}</p>}
            {liveMessages.length === 0 && !chatError && (
              <div className="empty-chat">
                <strong>Say hello to {currentChatName}</strong>
                <span>Your messages will appear here in real time.</span>
              </div>
            )}
            {liveMessages.map((message) => {
              const isMine = message.senderId === authUser?.uid;
              const messageTime = timestampMillis(message.createdAt);
              const lastReadTime = timestampMillis(
                selectedConversation?.lastReadAt?.[otherMemberId],
              );
              const lastDeliveredTime = timestampMillis(
                selectedConversation?.lastDeliveredAt?.[otherMemberId],
              );
              const messageStatus = !isMine
                ? ""
                : lastReadTime >= messageTime && messageTime > 0
                  ? "Read"
                  : lastDeliveredTime >= messageTime && messageTime > 0
                    ? "Delivered"
                    : "Sent";
              const repliedToMessage = liveMessages.find(
                (item) => item.id === message.replyToMessageId,
              );
              return (
                <article
                  className={`sent-message-group ${isMine ? "mine" : "theirs"}`}
                  key={message.id}
                  onPointerDown={(event) => startMessageLongPress(event, message)}
                  onPointerUp={clearMessagePressTimer}
                  onPointerCancel={clearMessagePressTimer}
                  onPointerLeave={clearMessagePressTimer}
                  onContextMenu={(event) => openMessageContextMenu(event, message)}
                >
                  {editingMessageId === message.id ? (
                    <form
                      className="message-edit-form"
                      onSubmit={(event) => saveMessageEdit(event, message)}
                    >
                      <textarea
                        value={editDraft}
                        maxLength={2000}
                        autoFocus
                        aria-label="Edit message"
                        onChange={(event) => setEditDraft(event.target.value)}
                      />
                      <div>
                        <button type="submit" disabled={chatActionBusy || !editDraft.trim()}>
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId("");
                            setEditDraft("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className={`message-bubble ${isMine ? "sent" : "received"}`}>
                        {message.replyToMessageId && (
                          <div className="message-reply-quote">
                            <strong>
                              {repliedToMessage?.senderId === authUser?.uid
                                ? "You"
                                : currentChatName}
                            </strong>
                            <span>
                              {repliedToMessage?.text || repliedToMessage?.attachment?.name || "Original message"}
                            </span>
                          </div>
                        )}
                        {message.text && <span>{message.text}</span>}
                        {message.attachment?.contentType?.startsWith("image/") && (
                          <a
                            className="chat-attachment-image"
                            href={message.attachment.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <img src={message.attachment.url} alt={message.attachment.name} />
                          </a>
                        )}
                        {message.attachment?.contentType?.startsWith("video/") && (
                          <video
                            className="chat-attachment-video"
                            src={message.attachment.url}
                            controls
                            preload="metadata"
                          >
                            Your browser cannot play this video.
                          </video>
                        )}
                        {message.attachment?.contentType?.startsWith("audio/") && (
                          <audio
                            className="chat-attachment-audio"
                            src={message.attachment.url}
                            controls
                            preload="metadata"
                          >
                            Your browser cannot play this audio.
                          </audio>
                        )}
                        {message.attachment &&
                          !message.attachment.contentType.startsWith("image/") &&
                          !message.attachment.contentType.startsWith("video/") &&
                          !message.attachment.contentType.startsWith("audio/") && (
                            <a
                              className="chat-attachment-file"
                              href={message.attachment.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <FileText size={18} />
                              <span>{message.attachment.name}</span>
                            </a>
                          )}
                      </div>
                      <div className={`message-meta ${isMine ? "mine" : "theirs"}`}>
                        <span className="message-time">
                          {formatChatTime(message.createdAt)}
                          {message.editedAt ? " Â· edited" : ""}
                        </span>
                        {isMine && <span className="message-status">{messageStatus}</span>}
                      </div>
                      {messageActionMenuId === message.id && (
                        <div className="message-context-menu" role="menu" aria-label="Message actions">
                          <button type="button" role="menuitem" onClick={() => replyToMessage(message)}>
                            <Reply size={16} /> Reply
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setForwardingMessage(message);
                              setMessageActionMenuId("");
                            }}
                          >
                            <Forward size={16} /> Forward
                          </button>
                          <button type="button" role="menuitem" onClick={() => copyMessage(message)}>
                            <Copy size={16} /> Copy
                          </button>
                          {isMine && message.text && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setEditingMessageId(message.id);
                                setEditDraft(message.text);
                                setMessageActionMenuId("");
                              }}
                            >
                              <Pencil size={16} /> Edit
                            </button>
                          )}
                          {isMine && (
                            <button
                              className="danger-action"
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMessageActionMenuId("");
                                deleteOwnMessage(message);
                              }}
                              disabled={chatActionBusy}
                            >
                              <Trash2 size={16} /> Delete
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </section>
        </main>
        <form className="chat-composer" onSubmit={sendMessage}>
          {replyingTo && (
            <div className="reply-composer-preview">
              <div>
                <strong>
                  {replyingTo.senderId === authUser?.uid ? "Replying to yourself" : `Replying to ${currentChatName}`}
                </strong>
                <span>{replyingTo.text || replyingTo.attachment?.name || "Attachment"}</span>
              </div>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={() => setReplyingTo(null)}
              >
                <X size={17} />
              </button>
            </div>
          )}
          <input
            ref={chatAttachmentInput}
            className="chat-attachment-input"
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.rtf"
            onChange={selectChatAttachment}
            aria-label="Choose an attachment"
            disabled={chatSending || !selectedConversation}
          />
          {selectedAttachment && (
            <div className="selected-chat-attachment">
              <Paperclip size={14} />
              <span>{selectedAttachment.name}</span>
              <button
                type="button"
                aria-label="Remove attachment"
                onClick={() => {
                  setSelectedAttachment(null);
                  if (chatAttachmentInput.current) chatAttachmentInput.current.value = "";
                }}
              >
                <X size={15} />
              </button>
            </div>
          )}
          <button
            className="composer-attach"
            type="button"
            aria-label="Attach a file"
            onClick={() => chatAttachmentInput.current?.click()}
            disabled={chatSending || !selectedConversation}
          >
            <Paperclip size={19} />
          </button>
          <input
            ref={messageComposerRef}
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
            disabled={
              chatSending ||
              !selectedConversation ||
              (!messageDraft.trim() && !selectedAttachment)
            }
          >
            <Send size={18} />
          </button>
        </form>
        {forwardingMessage && (
          <div className="story-composer-backdrop">
            <section
              className="story-composer forward-message-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="forward-message-title"
            >
              <header className="composer-header">
                <div>
                  <p className="eyebrow">SHARE A MESSAGE</p>
                  <h2 id="forward-message-title">Forward to</h2>
                </div>
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => setForwardingMessage(null)}
                  aria-label="Close forward dialog"
                >
                  <X size={21} />
                </button>
              </header>
              <div className="forward-chat-list">
                {chatConversations
                  .filter((conversation) => conversation.id !== selectedConversation?.id)
                  .map((conversation) => {
                    const recipientId = conversation.members.find((id) => id !== authUser?.uid);
                    const recipientName = conversation.usernames?.[recipientId] || "CrushZone member";
                    return (
                      <button
                        key={conversation.id}
                        type="button"
                        onClick={() => forwardMessageToConversation(conversation)}
                        disabled={chatActionBusy}
                      >
                        <span className="forward-chat-avatar">{recipientName.charAt(0).toUpperCase()}</span>
                        <span>{recipientName}</span>
                        <Forward size={16} />
                      </button>
                    );
                  })}
                {!chatConversations.some((conversation) => conversation.id !== selectedConversation?.id) && (
                  <p className="forward-chat-empty">No other chats are available to forward to.</p>
                )}
              </div>
            </section>
          </div>
        )}
      </>
    );
  } else if (page === "likes") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content likes-content">
            <h1 className="page-title">Likes You</h1>
            <p className="page-subtitle">Members who liked your profile.</p>
            {likesLoading && <p role="status">Loading likesâ€¦</p>}
            {likesError && <p className="auth-error" role="alert">{likesError}</p>}
            {!likesLoading && !likesError && !incomingLikes.length && (
              <p>No likes yet.</p>
            )}
            <div className="likes-grid">
              {incomingLikes.map((person) => (
                <button
                  className="like-card"
                  key={person.id}
                  onClick={() => showUserProfile(person)}
                >
                  <ProfileImage
                    src={person.photoURL}
                    alt={`${person.username}'s profile`}
                    fallback={<span className="like-card-avatar">{person.username.charAt(0).toUpperCase()}</span>}
                  />
                  <span className="like-card-caption">
                    <strong>{person.username}</strong>
                    <Heart size={17} fill="currentColor" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="likes" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "radar") {
    const radiusKm = distance * 1.60934;
    const radarProfiles = userLocation && isValidCoords(userLocation.latitude, userLocation.longitude)
      ? discoveryProfilesWithDistance.filter(
          (profile) =>
            profile.id &&
            profile.id !== authUser?.uid &&
            typeof profile.distanceKm === "number" &&
            profile.distanceKm <= radiusKm,
        )
          .sort((a, b) => a.distanceKm - b.distanceKm)
      : [];
    const radarDescription = !userLocation
      ? "Enable location to see crushes near you."
      : radarProfiles.length === 0
        ? `No crushes within ${distance} miles.`
        : radarProfiles.length === 1
          ? `1 crush within ${distance} miles.`
          : `${radarProfiles.length} crushes within ${distance} miles.`;
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content likes-content">
            <h1 className="page-title">Crush Radar</h1>
            <p className="page-subtitle">{radarDescription}</p>
            {!userLocation && (
              <p>Turn on location in your device settings to see nearby crushes.</p>
            )}
            {userLocation && !radarProfiles.length && (
              <p>No crushes found within your radius. Try increasing your maximum distance in settings.</p>
            )}
            <div className="likes-grid">
              {radarProfiles.map((person) => (
                <button
                  className="like-card"
                  key={person.id}
                  onClick={() => showUserProfile(person)}
                >
                  <ProfileImage
                    src={person.photoURL}
                    alt={`${person.name}'s profile`}
                    fallback={<span className="like-card-avatar">{person.name.charAt(0).toUpperCase()}</span>}
                  />
                  <span className="like-card-caption">
                    <strong>{person.name}</strong>
                    {person.age ? <span>, {person.age}</span> : null}
                    {typeof person.distanceKm === "number" ? (
                      <span className="like-card-distance">{formatDistanceAway(person.distanceKm)} away</span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="radar" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "profile") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content profile-content">
            <header className="profile-header">
              <div>
                <p className="profile-eyebrow">YOUR SPACE</p>
                <p className="profile-welcome">My profile</p>
              </div>
              <button className="icon-button soft-icon" onClick={() => navigate("settings")} aria-label="Settings">
                <Settings size={19} />
              </button>
            </header>
            <div className="profile-cover">
              {authUser?.photoURL && (
                <ProfileImage
                  className="profile-cover-backdrop"
                  src={authUser.photoURL}
                  alt=""
                  aria-hidden="true"
                />
              )}
              <ProfileImage
                className="profile-cover-image"
                src={authUser?.photoURL}
                alt={`${profileDisplayName}'s profile`}
                fallback={
                  <div className="profile-cover-fallback" aria-hidden="true">
                    {profileDisplayName.charAt(0).toUpperCase()}
                  </div>
                }
              />
              <div className="profile-cover-shade" />
              <div className="profile-photo-actions">
                <button
                  className="profile-photo-action"
                  type="button"
                  onClick={() => profilePhotoInput.current?.click()}
                  aria-label={authUser?.photoURL ? "Change profile picture" : "Upload profile picture"}
                  disabled={profilePhotoBusy}
                >
                  <ImagePlus size={16} />
                  {profilePhotoBusy ? "Savingâ€¦" : authUser?.photoURL ? "Change photo" : "Add photo"}
                </button>
                {authUser?.photoURL && (
                  <button
                    className="profile-photo-action profile-photo-delete"
                    type="button"
                    onClick={removeProfilePhoto}
                    aria-label="Delete profile picture"
                    disabled={profilePhotoBusy}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
              <div className="profile-summary-card">
                <div className="profile-identity">
                  <div>
                    <h1>{profileDisplayName}, {profileAge}</h1>
                    <p><MapPin size={14} /> Brooklyn, NY</p>
                  </div>
                  {authUser?.emailVerified && (
                    <span className="profile-verified" aria-label="Verified account">
                      <Check size={14} />
                    </span>
                  )}
                </div>
                <div className="profile-stats" aria-label="Profile connections">
                  <button
                    type="button"
                    className="profile-stat"
                    onClick={() => navigate("matches")}
                    aria-label={`View ${matchedConversations.length} matches`}
                  >
                    <strong>{matchedConversations.length}</strong><span>Matches</span>
                  </button>
                  <button
                    type="button"
                    className="profile-stat"
                    onClick={() => navigate("likes")}
                    aria-label={`View ${incomingLikes.length} likes`}
                  >
                    <strong>{incomingLikes.length}</strong><span>Likes</span>
                  </button>
                  <button
                    type="button"
                    className="profile-stat"
                    onClick={() => {
                      setConnectionsTab("followers");
                      navigate("followers");
                    }}
                    aria-label={`View ${followers.length} followers`}
                  >
                    <strong>{connectionsLoading ? "â€¦" : followers.length}</strong>
                    <span>Followers</span>
                  </button>
                </div>
              </div>
              <input
                ref={profilePhotoInput}
                className="visually-hidden"
                type="file"
                accept="image/*"
                onChange={uploadProfilePhoto}
                aria-label="Choose a profile picture"
              />
            </div>
            <section className="profile-section">
              <div className="profile-section-heading">
                <h2>Interests</h2>
                <button className="text-link" onClick={() => navigate("onboarding")}>Edit</button>
              </div>
              <div className="profile-interest-list">
                {selectedInterests.map((interest) => {
                  const InterestIcon = getInterestIcon(interest);
                  return (
                    <span className="profile-interest" key={interest}>
                      <InterestIcon size={15} />
                      {interest}
                    </span>
                  );
                })}
              </div>
            </section>
            <section className="profile-section profile-account-section">
              <h2>Account</h2>
              <div className="profile-account-list">
                <button className="setting-link" onClick={() => navigate("settings")}>
                  <span className="setting-icon blue-icon"><Shield size={18} /></span>
                  <span className="setting-copy"><strong>Privacy</strong><small>Control who can see your profile</small></span>
                  <ChevronRight size={18} />
                </button>
                <button className="setting-link" onClick={() => navigate("settings")}>
                  <span className="setting-icon pink-icon"><Bell size={18} /></span>
                  <span className="setting-copy"><strong>Notifications</strong><small>Likes, matches, and messages</small></span>
                  <ChevronRight size={18} />
                </button>
                <button className="setting-link" onClick={() => showNotice("Premium is coming soon.")}>
                  <span className="setting-icon yellow-icon"><Sparkles size={18} /></span>
                  <span className="setting-copy"><strong>Connect Premium</strong><small>Get more out of CrushZone</small></span>
                  <ChevronRight size={18} />
                </button>
                <button className="setting-link danger-link" onClick={handleSignOut}>
                  <span className="setting-icon pink-icon"><ArrowLeft size={18} /></span>
                  <span className="setting-copy"><strong>Log out</strong></span>
                  <ChevronRight size={18} />
                </button>
              </div>
            </section>
            <details className="profile-edit-details">
              <summary><Pencil size={16} /> Edit profile details</summary>
              <div className="profile-edit-form">
                <label className="field-label" htmlFor="edit-name">Name</label>
                <div className="name-age-row">
                  <input
                    id="edit-name"
                    className="text-field"
                    value={name || authUser?.displayName || "Alex"}
                    onChange={(event) => setName(event.target.value)}
                  />
                  <span className="age-pill">{profileAge}</span>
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
                <h2 className="section-title preferences-title">Discovery preferences</h2>
                <div className="preference-label">
                  <span>Age range</span><strong>{ageRange[0]} â€“ {ageRange[1]}</strong>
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
                <button className="button button-primary profile-save-button" onClick={saveProfileChanges}>
                  Save Changes
                </button>
              </div>
            </details>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="profile" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "matches") {
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content connections-content">
            <header className="connections-header">
              <button className="icon-button" onClick={() => navigate("profile")} aria-label="Back to profile">
                <ArrowLeft size={21} />
              </button>
              <div>
                <h1 className="page-title">Matches</h1>
                <p className="page-subtitle">People youâ€™ve started a connection with.</p>
              </div>
            </header>
            {chatError && <p className="auth-error" role="alert">{chatError}</p>}
            {relationshipError && <p className="auth-error" role="alert">{relationshipError}</p>}
            {matchedConversations.length ? (
              <div className="connection-list">
                {matchedConversations.map((conversation) => {
                  const partnerId = conversation.members?.find(
                    (memberId) => memberId !== authUser?.uid,
                  );
                  const partnerName =
                    conversation.usernames?.[partnerId] || "CrushZone member";
                  const isFollowing = followingIds.has(partnerId);
                  return (
                    <article className="connection-card" key={conversation.id}>
                      <button
                        className="connection-person connection-profile-link"
                        type="button"
                        onClick={() => showUserProfile({ id: partnerId, name: partnerName })}
                        aria-label={`View ${partnerName}'s profile`}
                      >
                        <span className="connection-avatar" aria-hidden="true">
                          {partnerName.charAt(0).toUpperCase()}
                        </span>
                        <span className="connection-copy">
                          <strong>{partnerName}</strong>
                          <small>Connected on CrushZone</small>
                        </span>
                      </button>
                      <div className="connection-actions">
                        <button
                          className="connection-button"
                          onClick={() => openChat(conversation)}
                        >
                          Message
                        </button>
                        <button
                          className="connection-button connection-follow-button"
                          onClick={() => toggleFollow(partnerId)}
                          disabled={followBusyId === partnerId}
                        >
                          {followBusyId === partnerId
                            ? "Savingâ€¦"
                            : isFollowing
                              ? "Unfollow"
                              : "Follow"}
                        </button>
                        <button
                          className="connection-button connection-danger-button"
                          onClick={() => unmatch(conversation)}
                          disabled={unmatchBusyId === conversation.id}
                        >
                          {unmatchBusyId === conversation.id ? "Unmatchingâ€¦" : "Unmatch"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="connections-empty">
                <Heart size={25} />
                <strong>No matches yet</strong>
                <span>Your conversations with other members will appear here.</span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page={activeTab} navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
        </div>
      </>
    );
  } else if (page === "followers") {
    const connectionPeople =
      connectionsTab === "followers" ? followers : following;
    const isConnectionListLoading =
      connectionsTab === "followers" ? connectionsLoading : followingLoading;
    content = (
      <>
        <main className="page-scroll">
          <section className="page-content connections-content">
            <header className="connections-header">
              <button className="icon-button" onClick={() => navigate("profile")} aria-label="Back to profile">
                <ArrowLeft size={21} />
              </button>
              <div>
                <h1 className="page-title">Followers</h1>
                <p className="page-subtitle">Your people, all in one place.</p>
              </div>
            </header>
            <div className="connection-tabs" role="tablist" aria-label="Followers and following">
              <button
                role="tab"
                aria-selected={connectionsTab === "followers"}
                className={connectionsTab === "followers" ? "active" : ""}
                onClick={() => setConnectionsTab("followers")}
              >
                Followers <span>{followers.length}</span>
              </button>
              <button
                role="tab"
                aria-selected={connectionsTab === "following"}
                className={connectionsTab === "following" ? "active" : ""}
                onClick={() => setConnectionsTab("following")}
              >
                Following <span>{following.length}</span>
              </button>
            </div>
            {relationshipError && <p className="auth-error" role="alert">{relationshipError}</p>}
            {isConnectionListLoading ? (
              <p className="connections-loading" role="status">Loading connectionsâ€¦</p>
            ) : connectionPeople.length ? (
              <div className="connection-list">
                {connectionPeople.map((person) => {
                  const isFollowing = followingIds.has(person.id);
                  return (
                    <article className="connection-card follower-card" key={person.id}>
                      <button
                        className="connection-person connection-profile-link"
                        type="button"
                        onClick={() => showUserProfile(person)}
                        aria-label={`View ${person.username}'s profile`}
                      >
                        <span className="connection-avatar" aria-hidden="true">
                          {person.username.charAt(0).toUpperCase()}
                        </span>
                        <span className="connection-copy">
                          <strong>{person.username}</strong>
                          <small>{connectionsTab === "followers" ? "Follows you" : "You follow"}</small>
                        </span>
                      </button>
                      <button
                        className={`connection-button ${isFollowing ? "connection-follow-button" : ""}`}
                        onClick={() => toggleFollow(person.id)}
                        disabled={followBusyId === person.id}
                        aria-pressed={isFollowing}
                      >
                        {followBusyId === person.id
                          ? "Savingâ€¦"
                          : isFollowing
                            ? "Unfollow"
                            : connectionsTab === "followers"
                              ? "Follow back"
                              : "Follow"}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="connections-empty">
                <UserRound size={25} />
                <strong>{connectionsTab === "followers" ? "No followers yet" : "Youâ€™re not following anyone yet"}</strong>
                <span>
                  {connectionsTab === "followers"
                    ? "People who follow you will appear here."
                    : "People you follow will appear here. You can follow a match from their list."}
                </span>
              </div>
            )}
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page={activeTab} navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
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
                <span className="setting-copy"><strong>Show online status</strong><small>Let matches know when youâ€™re around</small></span>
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
              <button className="setting-link" onClick={() => showNotice("You havenâ€™t blocked anyone.")}>
                <span className="setting-icon pink-icon"><X size={18} /></span>
                <span className="setting-copy"><strong>Blocked contacts</strong><small>Manage people youâ€™ve blocked</small></span>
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
            <p className="version-note">CrushZone Â· Version 1.0.0</p>
          </section>
        </main>
        <div className="app-bottom">
          <BottomNavigation page="settings" navigate={navigate} unreadCount={unreadMessageCount} crushCount={unseenLikeCount} userPhotoURL={authUser?.photoURL || ""} userName={profileDisplayName} />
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
      {shortUploadOpen && (
        <div className="story-composer-backdrop">
          <section
            className="story-composer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="short-upload-title"
          >
            <header className="composer-header">
              <div>
                <p className="eyebrow">A VIDEO, SHARED</p>
                <h2 id="short-upload-title">Post a Short</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => {
                  setShortUploadOpen(false);
                  setShortUploadQueue([]);
                  setShortUploadError("");
                }}
                aria-label="Close Short composer"
                disabled={shortUploadBusy}
              >
                <X size={21} />
              </button>
            </header>
            <form onSubmit={uploadShort}>
              <button
                className="story-upload-picker"
                type="button"
                onClick={() => shortUploadInput.current?.click()}
                disabled={shortUploadBusy}
              >
                <Video size={22} />
                <span>{shortUploadQueue.length === 0 ? "Choose video(s)" : `Add more video(s)`}</span>
              </button>
              <input
                ref={shortUploadInput}
                className="visually-hidden"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                multiple
                onChange={selectShortVideos}
                aria-label="Choose Short video(s)"
              />
              {shortUploadQueue.length > 0 && (
                <div className="short-upload-queue">
                  {shortUploadQueue.map((item) => (
                    <div
                      className="short-upload-queue-item"
                      key={item.id}
                    >
                      <video
                        className="short-upload-queue-preview"
                        src={item.url}
                        muted
                        playsInline
                        preload="metadata"
                      />
                      <div className="short-upload-queue-info">
                        <span className="short-upload-queue-name">{item.file.name}</span>
                        <input
                          className="short-upload-queue-caption"
                          type="text"
                          placeholder="Add a captionâ€¦"
                          maxLength={240}
                          value={item.caption}
                          disabled={shortUploadBusy}
                          onChange={(event) => {
                            const caption = event.target.value;
                            setShortUploadQueue((current) =>
                              current.map((entry) =>
                                entry.id === item.id ? { ...entry, caption } : entry,
                              ),
                            );
                          }}
                        />
                      </div>
                      <button
                        className="short-upload-queue-remove"
                        type="button"
                        onClick={() => removeShortUploadItem(item.id)}
                        disabled={shortUploadBusy}
                        aria-label="Remove video"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="story-expiry-note">MP4, WebM, or MOV videos up to 50 MB each. You can add several.</p>
              {shortUploadError && <p className="chat-error" role="alert">{shortUploadError}</p>}
              <button
                className="button button-primary composer-submit"
                type="submit"
                disabled={shortUploadBusy || shortUploadQueue.length === 0}
              >
                {shortUploadBusy
                  ? "Uploadingâ€¦"
                  : shortUploadQueue.length === 1
                    ? "Preview & Post"
                    : `Post ${shortUploadQueue.length} Shorts`}
              </button>
            </form>
          </section>
        </div>
      )}
      {storyComposerOpen && (
        <div className="story-composer-backdrop">
          <section
            className="story-composer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-composer-title"
          >
            <header className="composer-header">
              <div>
                <p className="eyebrow">A MOMENT, SHARED</p>
                <h2 id="story-composer-title">Add to your story</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => {
                  setStoryComposerOpen(false);
                  setStoryError("");
                }}
                aria-label="Close story composer"
                disabled={storyBusy}
              >
                <X size={21} />
              </button>
            </header>
            <form onSubmit={shareStory}>
              <button
                className="story-upload-picker"
                type="button"
                onClick={() => storyFileInput.current?.click()}
                disabled={storyBusy}
              >
                <ImagePlus size={22} />
                <span>{storyFile?.name || "Choose a photo or video"}</span>
              </button>
              <input
                ref={storyFileInput}
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                onChange={selectStoryFile}
                aria-label="Choose a story photo or video"
              />
              <label className="sr-only" htmlFor="story-caption">Add a caption</label>
              <textarea
                id="story-caption"
                className="composer-caption"
                placeholder="Add a caption (optional)"
                maxLength={240}
                value={storyCaption}
                onChange={(event) => setStoryCaption(event.target.value)}
                disabled={storyBusy}
              />
              <p className="story-expiry-note">Photos and videos are up to 25 MB and expire after 24 hours.</p>
              {storyError && <p className="chat-error" role="alert">{storyError}</p>}
              <button
                className="button button-primary composer-submit"
                type="submit"
                disabled={storyBusy}
              >
                {storyBusy ? "Uploadingâ€¦" : "Share story"}
              </button>
            </form>
          </section>
        </div>
      )}
      {storyViewer && activeStory && (
        <div
          className="story-viewer-backdrop"
          role="presentation"
          onClick={() => setStoryViewer(null)}
        >
          <section
            className="story-viewer"
            role="dialog"
            aria-modal="true"
            aria-label={`${activeStory.ownerName || "Member"}'s story`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="story-progress">
              {storyViewerGroup.items.map((item, index) => (
                <span
                  className={index <= storyViewer.index ? "viewed" : ""}
                  key={item.id}
                />
              ))}
            </div>
            <header className="story-viewer-header">
              <span className="story-viewer-spacer" aria-hidden="true" />
              <button
                className="story-viewer-close"
                type="button"
                onClick={() => setStoryViewer(null)}
                aria-label="Close story"
              >
                <X size={20} />
              </button>
            </header>
            <div className="story-media">
              {activeStory.mediaType === "video" ? (
                <video src={activeStory.mediaUrl} autoPlay controls playsInline />
              ) : (
                <img src={activeStory.mediaUrl} alt={activeStory.caption || "Story"} />
              )}
              {activeStory.caption && (
                <p className="story-caption">{activeStory.caption}</p>
              )}
            </div>
            <div className="story-viewer-footer">
              <button
                className="story-viewer-owner"
                type="button"
                onClick={() => showUserProfile({
                  id: activeStory.ownerId,
                  name: activeStory.ownerName,
                  photoURL: activeStory.ownerPhotoURL,
                })}
                aria-label={`View ${activeStory.ownerName || "Member"}'s profile`}
              >
                <span className="story-viewer-avatar">
                  <ProfileImage
                    src={activeStory.ownerPhotoURL}
                    alt=""
                    fallback={(activeStory.ownerName || "C").charAt(0).toUpperCase()}
                  />
                </span>
                <strong>
                  {activeStory.ownerId === authUser?.uid
                    ? "Your story"
                    : activeStory.ownerName || "CrushZone member"}
                </strong>
              </button>
            </div>
            <button
              className="story-step story-step-previous"
              type="button"
              onClick={() => moveStory(-1)}
              aria-label="Previous story"
            />
            <button
              className="story-step story-step-next"
              type="button"
              onClick={() => moveStory(1)}
              aria-label="Next story"
            />
          </section>
        </div>
      )}
      {fullscreenVideos.length > 0 && (
        <div
          className="shorts-fullscreen-backdrop"
          role="presentation"
          onClick={closeShortFullscreen}
        >
          <div
            className="shorts-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label="Full screen short"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="shorts-fullscreen-scroll"
              ref={fullscreenScrollRef}
            >
              {fullscreenVideos.map((video, index) => (
                <section
                  className="shorts-fullscreen-slide"
                  key={video.id}
                  aria-label={`Short ${index + 1} of ${fullscreenVideos.length}`}
                >
                  <video
                    ref={(element) => {
                      fullscreenVideoRefs.current[index] = element;
                    }}
                    className="shorts-fullscreen-video"
                    src={video.src}
                    poster={video.image}
                    playsInline
                    loop
                    preload="metadata"
                    onClick={(event) => event.stopPropagation()}
                  />
                </section>
              ))}
            </div>
            <header className="shorts-fullscreen-header">
              <button
                className="shorts-fullscreen-creator"
                type="button"
                onClick={() => {
                  const video = currentFullscreen;
                  closeShortFullscreen();
                  if (video) {
                    showUserProfile(
                      {
                        id: video.ownerId,
                        name: video.userName,
                        username: video.userName,
                        photoURL: video.image,
                      },
                      { showOwnPublicProfile: true },
                    );
                  }
                }}
                aria-label={`View ${currentFullscreen?.userName || "creator"}'s profile`}
              >
                <span className="shorts-fullscreen-avatar">
                  <ProfileImage
                    src={currentFullscreen?.image}
                    alt=""
                    fallback={(currentFullscreen?.userName || "C").charAt(0).toUpperCase()}
                  />
                </span>
                <span className="shorts-fullscreen-creator-name">
                  {currentFullscreen?.userName || "CrushZone member"}
                </span>
              </button>
              {currentFullscreen?.ownerId && (
                <button
                  className={`shorts-follow-button ${followingIds.has(currentFullscreen.ownerId) ? "following" : ""}`}
                  type="button"
                  onClick={() => toggleFollow(currentFullscreen.ownerId)}
                  disabled={followBusyId === currentFullscreen.ownerId}
                  aria-pressed={followingIds.has(currentFullscreen.ownerId)}
                >
                  {followBusyId === currentFullscreen.ownerId
                    ? "Savingâ€¦"
                    : followingIds.has(currentFullscreen.ownerId) ? "Following" : "Follow"}
                </button>
              )}
              <button
                className="shorts-fullscreen-close"
                type="button"
                onClick={closeShortFullscreen}
                aria-label="Close full screen"
              >
                <X size={22} />
              </button>
            </header>
            <div className="shorts-fullscreen-actions">
              <button
                className={`shorts-action ${Boolean(shortLikes[currentFullscreen?.id]) ? "liked" : ""}`}
                type="button"
                onClick={() => {
                  const video = currentFullscreen;
                  if (!video) return;
                  const liked = Boolean(shortLikes[video.id]);
                  setShortLikes((current) => ({ ...current, [video.id]: !liked }));
                  setShortLikeCounts((counts) => {
                    const next = { ...counts };
                    next[video.id] = Math.max(0, (next[video.id] || 0) + (liked ? -1 : 1));
                    return next;
                  });
                }}
                aria-label="Like video"
              >
                <Heart size={28} fill={shortLikes[currentFullscreen?.id] ? "currentColor" : "none"} />
                <span>{shortLikeCounts[currentFullscreen?.id] || 0}</span>
              </button>
              <button
                className="shorts-action"
                type="button"
                onClick={() => {
                  setCommentsOpenFor(currentFullscreen?.id || "");
                  setCommentDraft("");
                }}
                aria-label="View comments"
              >
                <MessageCircle size={28} />
                <span>{shortComments[currentFullscreen?.id]?.length || 0}</span>
              </button>
              <button className="shorts-action" type="button" onClick={() => openShortShare(currentFullscreen)} aria-label="Share video">
                <Share2 size={28} />
                <span>Share</span>
              </button>
            </div>
            <div className="shorts-fullscreen-bottom">
              <p className="shorts-fullscreen-caption">
                {currentFullscreen?.caption || `Shared by ${currentFullscreen?.userName || "CrushZone member"}.`}
              </p>
            </div>
            <div className="shorts-fullscreen-counter">
              {fullscreenIndex + 1} / {fullscreenVideos.length}
            </div>
          </div>
        </div>
      )}
      {shortShareOpen && (
        <div className="shorts-comments-backdrop" role="presentation" onClick={closeShortShare}>
          <section className="shorts-comments-panel" role="dialog" aria-modal="true" aria-label="Share Short" onClick={(event) => event.stopPropagation()}>
            <header className="shorts-comments-header">
              <h2>Share Short</h2>
              <button type="button" className="shorts-comments-close" onClick={closeShortShare} aria-label="Close share">
                <X size={20} />
              </button>
            </header>
            <div className="shorts-share-options">
              <button type="button" className="button button-primary" onClick={shareShortExternally} disabled={shortShareBusy}>
                Share via other apps
              </button>
              <button type="button" className="button button-outline" onClick={saveShortToGallery} disabled={shortShareBusy}>
                Save to gallery
              </button>
            </div>
            <div className="shorts-share-conversations">
              <h3>Send to chat</h3>
              {shortShareBusy && <p>Sending…</p>}
              {!shortShareBusy && filteredConversations.length === 0 && <p>No conversations yet.</p>}
              {filteredConversations.map((conversation) => {
                const partnerId = conversation.members?.find((memberId) => memberId !== authUser?.uid);
                const partnerName = conversation.usernames?.[partnerId] || "CrushZone member";
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    className="shorts-share-conversation"
                    onClick={() => shareShortToConversation(conversation)}
                    disabled={shortShareBusy}
                  >
                    {partnerName}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
      {showChatPhotoViewer && page === "chat" && (
        <div
          className="photo-viewer-backdrop"
          role="presentation"
          onClick={() => setShowChatPhotoViewer(false)}
        >
          <section
            className="photo-viewer"
            role="dialog"
            aria-modal="true"
            aria-label={`${currentChatName}'s profile photo`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="photo-viewer-close"
              type="button"
              onClick={() => setShowChatPhotoViewer(false)}
              aria-label="Close profile photo"
            >
              <X size={22} />
            </button>
            <ProfileImage
              src={currentChatPhoto}
              alt={`${currentChatName}'s profile`}
              fallback={
                <span className="photo-viewer-fallback">
                  {currentChatName.charAt(0).toUpperCase()}
                </span>
              }
            />
            <strong>{currentChatName}</strong>
          </section>
        </div>
      )}
      {call.callState !== "idle" && (
        <div className="call-overlay">
          <section
            className={`call-dialog ${call.activeCall?.callType === "video" ? "video-call-dialog" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="call-dialog-title"
          >
            <header className="call-dialog-header">
              <span className="call-peer-avatar">
                <ProfileImage
                  src={callPeerPhoto}
                  alt=""
                  fallback={callPeerName.charAt(0).toUpperCase()}
                />
              </span>
              <div>
                <h2 id="call-dialog-title">{callPeerName}</h2>
                <p>
                  {call.callState === "incoming"
                    ? `Incoming ${call.activeCall?.callType || "audio"} call`
                    : call.callState === "active"
                      ? "Connected"
                      : call.callState === "requesting"
                        ? "Requesting microphone and cameraâ€¦"
                        : call.callState === "ringing"
                          ? "Callingâ€¦"
                          : "Connectingâ€¦"}
                </p>
              </div>
            </header>
            {call.activeCall?.callType === "video" && (
              <div className="call-video-stage">
                <video
                  ref={remoteVideoRef}
                  className="call-remote-video"
                  autoPlay
                  playsInline
                />
                {call.localStream && (
                  <video
                    ref={localVideoRef}
                    className="call-local-video"
                    autoPlay
                    muted
                    playsInline
                  />
                )}
              </div>
            )}
            {call.activeCall?.callType === "audio" && (
              <audio ref={remoteAudioRef} autoPlay />
            )}
            {call.callState === "incoming" ? (
              <div className="incoming-call-actions">
                <button
                  className="call-action-button decline"
                  type="button"
                  onClick={call.hangUp}
                  aria-label="Decline call"
                >
                  <PhoneOff size={20} />
                  Decline
                </button>
                <button
                  className="call-action-button accept"
                  type="button"
                  onClick={call.acceptIncomingCall}
                  aria-label="Accept call"
                >
                  <Phone size={20} />
                  Accept
                </button>
              </div>
            ) : (
              <div className="active-call-actions">
                {call.activeCall?.callType === "video" && (
                  <button
                    className={`call-control-button ${call.cameraEnabled ? "" : "off"}`}
                    type="button"
                    onClick={call.toggleCamera}
                    aria-label={call.cameraEnabled ? "Turn camera off" : "Turn camera on"}
                  >
                    {call.cameraEnabled ? <Camera size={19} /> : <CameraOff size={19} />}
                  </button>
                )}
                <button
                  className={`call-control-button ${call.microphoneMuted ? "off" : ""}`}
                  type="button"
                  onClick={call.toggleMicrophone}
                  aria-label={call.microphoneMuted ? "Unmute microphone" : "Mute microphone"}
                >
                  {call.microphoneMuted ? <MicOff size={19} /> : <Mic size={19} />}
                </button>
                <button
                  className="call-control-button end"
                  type="button"
                  onClick={call.hangUp}
                  aria-label="End call"
                >
                  <PhoneOff size={20} />
                </button>
              </div>
            )}
          </section>
        </div>
      )}
      {call.callError && (
        <div className="call-error-banner" role="alert">
          <span>{call.callError}</span>
          <button
            type="button"
            onClick={call.clearCallError}
            aria-label="Dismiss call message"
          >
            <X size={17} />
          </button>
        </div>
      )}
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}
