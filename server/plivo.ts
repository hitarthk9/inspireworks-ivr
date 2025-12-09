import plivo from "plivo";

// Initialize Plivo client
const authId = process.env.PLIVO_AUTH_ID;
const authToken = process.env.PLIVO_AUTH_TOKEN;
const plivoNumber = process.env.PLIVO_PHONE_NUMBER;

if (!authId || !authToken || !plivoNumber) {
  console.warn("Warning: Plivo credentials not configured. Set PLIVO_AUTH_ID, PLIVO_AUTH_TOKEN, and PLIVO_PHONE_NUMBER.");
}

export const plivoClient = authId && authToken ? new plivo.Client(authId, authToken) : null;
export const plivoPhoneNumber = plivoNumber || "";

// In-memory store for IVR state (call UUID -> state)
interface IVRCallState {
  language?: "english" | "spanish";
  currentLevel: "language_selection" | "action_selection";
}

export const ivrStateStore = new Map<string, IVRCallState>();

// Associate phone number (placeholder)
export const ASSOCIATE_PHONE_NUMBER = "+15551234567";

// Audio URLs for playback (public MP3 files)
export const AUDIO_URLS = {
  english: {
    welcome: "https://s3.amazonaws.com/plivocloud/music.mp3",
    thankyou: "https://s3.amazonaws.com/plivocloud/Trumpet.mp3",
  },
  spanish: {
    welcome: "https://s3.amazonaws.com/plivocloud/music.mp3",
    thankyou: "https://s3.amazonaws.com/plivocloud/Trumpet.mp3",
  },
};

// Generate Plivo XML Response helper
export function generateXML(content: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${content}</Response>`;
}
