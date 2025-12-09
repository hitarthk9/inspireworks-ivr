import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Call status types
export type CallStatus = 
  | "initiated" 
  | "ringing" 
  | "in-progress" 
  | "completed" 
  | "failed" 
  | "busy" 
  | "no-answer";

// Language options
export type Language = "english" | "spanish";

// IVR menu level
export type IVRLevel = "language_selection" | "action_selection";

// Call initiation request
export const initiateCallSchema = z.object({
  phoneNumber: z.string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number format"),
});

export type InitiateCallRequest = z.infer<typeof initiateCallSchema>;

// Call response from Plivo
export interface CallResponse {
  callUuid: string;
  message: string;
  status: CallStatus;
}

// IVR State for tracking call flow
export interface IVRState {
  callUuid: string;
  currentLevel: IVRLevel;
  language?: Language;
  timestamp: string;
}

// DTMF callback data from Plivo
export interface DTMFCallback {
  CallUUID: string;
  Digits: string;
  From: string;
  To: string;
}

// Call event for status updates
export interface CallEvent {
  callUuid: string;
  status: CallStatus;
  timestamp: string;
  message?: string;
}
