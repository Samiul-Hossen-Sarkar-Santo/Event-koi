import { Schema, model, models, type Model, type Types } from "mongoose";
import { ACCOUNT_STATUSES, ROLES, type AccountStatus, type Role } from "@/lib/constants";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  role: Role;
  locale: "en" | "bn";
  emailVerifiedAt: Date | null;
  avatar?: { url: string; publicId: string } | null;
  bio?: string;
  university?: string;
  organization?: string;
  phone?: string;
  website?: string;
  skills: string[];
  interests: string[];
  emailPrefs: { activity: boolean; digest: boolean };
  status: AccountStatus;
  statusReason?: string;
  statusUntil?: Date | null;
  restrictions: { canPost: boolean; canAsk: boolean; canReport: boolean };
  warningsCount: number;
  /** Organizers with events must wait for an admin before their account is deleted. */
  deletionRequest?: { reason: string; at: Date } | null;
  lastLoginAt?: Date | null;
  terms: { version: string; acceptedAt: Date; ageConfirmed: boolean };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    username: { type: String, required: true, trim: true, lowercase: true, maxlength: 30 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "user" },
    locale: { type: String, enum: ["en", "bn"], default: "en" },
    emailVerifiedAt: { type: Date, default: null },
    avatar: { type: { url: String, publicId: String }, default: null, _id: false },
    bio: { type: String, trim: true, maxlength: 500 },
    university: { type: String, trim: true, maxlength: 120 },
    organization: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 30 },
    website: { type: String, trim: true, maxlength: 300 },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    emailPrefs: {
      activity: { type: Boolean, default: true },
      digest: { type: Boolean, default: false },
    },
    status: { type: String, enum: ACCOUNT_STATUSES, default: "active" },
    statusReason: { type: String, trim: true, maxlength: 1000 },
    statusUntil: { type: Date, default: null },
    restrictions: {
      canPost: { type: Boolean, default: true },
      canAsk: { type: Boolean, default: true },
      canReport: { type: Boolean, default: true },
    },
    warningsCount: { type: Number, default: 0 },
    deletionRequest: { type: { reason: { type: String, maxlength: 1000 }, at: Date }, default: null, _id: false },
    lastLoginAt: { type: Date, default: null },
    terms: {
      version: { type: String, required: true },
      acceptedAt: { type: Date, required: true },
      ageConfirmed: { type: Boolean, required: true },
    },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ status: 1 });

export const User: Model<IUser> = (models.User as Model<IUser>) || model<IUser>("User", userSchema);
