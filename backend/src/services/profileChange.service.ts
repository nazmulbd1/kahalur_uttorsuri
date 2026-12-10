import { AuditLog } from "../models/AuditLog";
import { emitStaffNotification } from "../sockets/notification.socket";

/**
 * প্রোফাইল ইতিহাসে ট্র্যাক করা ফিল্ড।
 * `key` = ডেটাবেজের ফিল্ড, `field` = ক্লায়েন্ট/ইতিহাসে দেখানো নাম।
 */
export const PROFILE_TRACKED_FIELDS: { key: string; field: string }[] = [
  { key: "name", field: "name" },
  { key: "fatherName", field: "fatherName" },
  { key: "email", field: "email" },
  { key: "phone", field: "phone" },
  { key: "dateOfBirth", field: "dateOfBirth" },
  { key: "bloodGroup", field: "bloodGroup" },
  { key: "gender", field: "gender" },
  { key: "religion", field: "religion" },
  { key: "maritalStatus", field: "maritalStatus" },
  { key: "orgPosition", field: "orgPosition" },
  { key: "occupation", field: "profession" },
  { key: "education", field: "education" },
  { key: "presentAddress", field: "presentAddress" },
  { key: "permanentAddress", field: "permanentAddress" },
  { key: "bio", field: "bio" },
];

export interface ProfileFieldChange {
  field: string;
  from: string;
  to: string;
}

type ProfileSource = Record<string, any>;

export function snapshotProfile(user: ProfileSource): Record<string, string> {
  const snap: Record<string, string> = {};
  for (const { key } of PROFILE_TRACKED_FIELDS) {
    const value = user?.[key];
    snap[key] = value === undefined || value === null ? "" : String(value);
  }
  return snap;
}

export function diffProfile(
  before: Record<string, string>,
  after: Record<string, string>
): ProfileFieldChange[] {
  const changes: ProfileFieldChange[] = [];
  for (const { key, field } of PROFILE_TRACKED_FIELDS) {
    const from = before[key] ?? "";
    const to = after[key] ?? "";
    if (from !== to) changes.push({ field, from, to });
  }
  return changes;
}

/** ক্লায়েন্ট থেকে আসা প্রোফাইল ফিল্ডগুলো একটি ইউজার ডকুমেন্টে প্রয়োগ করে। */
export function applyProfileFields(user: ProfileSource, body: ProfileSource): void {
  const {
    name,
    fatherName,
    dateOfBirth,
    bloodGroup,
    gender,
    religion,
    maritalStatus,
    orgPosition,
    profession,
    occupation,
    education,
    presentAddress,
    permanentAddress,
    bio,
  } = body || {};

  if (name !== undefined) user.name = name;
  if (fatherName !== undefined) user.fatherName = fatherName;
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
  if (bloodGroup !== undefined) user.bloodGroup = bloodGroup;
  if (gender !== undefined) user.gender = gender;
  if (religion !== undefined) user.religion = religion;
  if (maritalStatus !== undefined) user.maritalStatus = maritalStatus;
  if (orgPosition !== undefined) user.orgPosition = orgPosition;
  if (occupation !== undefined || profession !== undefined) {
    user.occupation = occupation ?? profession;
  }
  if (education !== undefined) user.education = education;
  if (presentAddress !== undefined) user.presentAddress = presentAddress;
  if (permanentAddress !== undefined) user.permanentAddress = permanentAddress;
  if (bio !== undefined) user.bio = bio;
}

/** পরিবর্তন থাকলে ইতিহাস (AuditLog) সংরক্ষণ করে এবং স্টাফদের লাইভ নোটিফিকেশন পাঠায়। */
export async function recordProfileChanges(params: {
  targetUserId: string;
  targetName: string;
  actorId: string;
  actorIsAdmin: boolean;
  changes: ProfileFieldChange[];
}): Promise<void> {
  const { targetUserId, targetName, actorId, actorIsAdmin, changes } = params;
  if (changes.length === 0) return;

  try {
    await AuditLog.create({
      action: "PROFILE_UPDATED",
      actor: actorId,
      targetUser: { userId: targetUserId, name: targetName },
      meta: { changes, byAdmin: actorIsAdmin },
    });

    emitStaffNotification("profile:updated", {
      targetUserId,
      targetName,
      actorId,
      byAdmin: actorIsAdmin,
      changes,
      at: new Date().toISOString(),
    });
  } catch {
    // ইতিহাস সংরক্ষণ ব্যর্থ হলেও মূল প্রোফাইল আপডেট ব্লক করা যাবে না
  }
}
