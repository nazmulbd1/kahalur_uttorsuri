// সদস্য প্রোফাইলের ডেমোগ্রাফিক অপশন কোড।
// ডেটাবেজে স্থির কোড সংরক্ষণ হয়; প্রদর্শনের লোকালাইজড লেবেল আসে
// i18n এর `common.profileOptions.*` থেকে (bn/en উভয় ভাষায়)।

export const GENDER_OPTIONS = ["male", "female", "other"] as const;
export const RELIGION_OPTIONS = [
  "islam",
  "hindu",
  "christian",
  "buddhist",
  "other",
] as const;
export const MARITAL_STATUS_OPTIONS = [
  "unmarried",
  "married",
  "divorced",
  "widowed",
  "other",
] as const;

export type ProfileOptionGroup = "gender" | "religion" | "maritalStatus";

export const PROFILE_OPTION_GROUPS: Record<ProfileOptionGroup, readonly string[]> = {
  gender: GENDER_OPTIONS,
  religion: RELIGION_OPTIONS,
  maritalStatus: MARITAL_STATUS_OPTIONS,
};
