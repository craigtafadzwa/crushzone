import { supabase, supabaseConfigured } from "./supabase.js";

export const supabaseAuthConfigured = supabaseConfigured;

function authRedirectUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

function adaptUser(user) {
  if (!user) return null;
  const metadata = user.user_metadata || {};
  return {
    uid: user.id,
    id: user.id,
    email: user.email || null,
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
    displayName: metadata.full_name || metadata.name || "",
    photoURL: metadata.avatar_url || metadata.picture || null,
  };
}

export let currentUser = null;

export const auth = supabaseAuthConfigured
  ? {
      get currentUser() {
        return currentUser;
      },
    }
  : null;

export function onAuthStateChanged(_auth, callback) {
  supabase.auth.getSession().then(({ data }) => {
    currentUser = adaptUser(data.session?.user);
    callback(currentUser);
  });

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = adaptUser(session?.user);
    callback(currentUser);
  });
  return () => data.subscription.unsubscribe();
}

export async function createUserWithEmailAndPassword(_auth, email, password, displayName = "") {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: authRedirectUrl(),
      data: { full_name: displayName },
    },
  });
  if (error) throw error;
  currentUser = adaptUser(data.user);
  return { user: currentUser };
}

export async function signInWithEmailAndPassword(_auth, email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = adaptUser(data.user);
  return { user: currentUser };
}

export class GoogleAuthProvider {
  constructor() {
    this.providerName = "google";
  }
  addScope() {}
}

export class OAuthProvider {
  constructor(providerName) {
    this.providerName = providerName;
  }
  addScope() {}
}

export async function signInWithPopup(_auth, provider) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: provider.providerName,
    options: { redirectTo: authRedirectUrl() },
  });
  if (error) throw error;
  return { user: null };
}

export async function updateProfile(user, updates) {
  const { data, error } = await supabase.auth.updateUser({
    data: {
      full_name: updates.displayName,
      avatar_url: updates.photoURL,
    },
  });
  if (error) throw error;
  currentUser = adaptUser(data.user);
  return currentUser;
}

export async function sendEmailVerification(user) {
  if (!user?.email) return;
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: { emailRedirectTo: authRedirectUrl() },
  });
  if (error) throw error;
}

export async function sendPasswordResetEmail(_auth, email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: authRedirectUrl(),
  });
  if (error) throw error;
}

export async function reload(user) {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  currentUser = adaptUser(data.user);
  if (user) {
    user.emailVerified = currentUser?.emailVerified || false;
    user.displayName = currentUser?.displayName || "";
  }
  return currentUser;
}

export async function getIdToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

export async function deleteUser(_user) {
  if (!supabaseConfigured || !supabase) {
    throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.");
  }
  const { error } = await supabase.functions.invoke("delete-account");
  if (error) throw error;
  currentUser = null;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  currentUser = null;
}

export function getAdditionalUserInfo() {
  return { isNewUser: false };
}
