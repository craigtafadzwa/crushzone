import { auth, firebaseConfigured, projectId } from "./firebase.js";

const pexelsFunctionUrl =
  import.meta.env.VITE_PEXELS_FUNCTION_URL ||
  `https://us-central1-${projectId}.cloudfunctions.net/getPexelsShorts`;

export async function fetchPexelsShorts(signal) {
  if (!firebaseConfigured || !auth?.currentUser) {
    throw new Error("Sign in to load Shorts.");
  }

  const token = await auth.currentUser.getIdToken();
  let response;
  try {
    response = await fetch(pexelsFunctionUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Could not reach the Shorts service. Confirm the Firebase function is deployed and its URL is correct.",
    );
  }

  if (response.status === 404) {
    throw new Error(
      "The Shorts function was not found. Deploy getPexelsShorts or configure VITE_PEXELS_FUNCTION_URL.",
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`The Shorts service returned HTTP ${response.status}.`);
    }
    throw new Error("The Shorts service returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(payload?.error || "Could not load Shorts. Please try again.");
  }
  if (!Array.isArray(payload?.videos)) {
    throw new Error("The Shorts service returned an invalid video list.");
  }

  return payload.videos;
}
