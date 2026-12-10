/**
 * সব TypeScript টাইপ ডেফিনিশন।
 */

export type UserRole = "member" | "moderator" | "admin";
export type UserStatus = "pending" | "approved" | "rejected" | "suspended" | "deletion_requested";
export type ChatAccess = "none" | "pending" | "approved" | "removed";
export type PostStatus = "draft" | "published" | "hidden";
export type PreferredLang = "en" | "bn";
export type LocalizedString = string | { en?: string; bn?: string };

export interface User {
  _id: string;
  name: string;
  fatherName?: string;
  email: string;
  phone: string;
  avatar?: string;
  role: UserRole;
  status: UserStatus;
  preferredLang?: PreferredLang;
  emailVerified?: boolean;
  rejectReason?: string;
  chatAccess: ChatAccess;
  previousStatus?: UserStatus;
  deletionRequestedAt?: string;
  deletionReason?: string;
  deletedBy?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  gender?: string;
  religion?: string;
  maritalStatus?: string;
  orgPosition?: string;
  profession?: string;
  presentAddress?: string;
  permanentAddress?: string;
  education?: string;
  bio?: string;
  lastActiveAt?: string | null;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: LocalizedString;
  slug: string;
  description?: LocalizedString;
  color?: string;
}

export interface PostImageAsset {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  caption?: LocalizedString;
  order?: number;
}

export interface Post {
  _id: string;
  title: LocalizedString;
  slug: string;
  content: LocalizedString;
  excerpt: LocalizedString;
  category: Category | string;
  images: (string | PostImageAsset)[];
  coverImage: string | PostImageAsset | null;
  imagesCount?: number;
  eventDate: string;
  status: PostStatus;
  publishedAt?: string;
  hiddenAt?: string;
  author: User | string;
  authorRole?: UserRole;
  authorRoleAtPost?: UserRole;
  updatedBy?: { _id: string; name: string } | string;
  editedBy?: User | string;
  editedAt?: string;
  views?: number;
  createdAt: string;
  updatedAt: string;
}

export type ReactionType = "like" | "care" | "love" | "haha" | "sad" | "angry";

export interface SeenUserBrief {
  _id: string;
  name: string;
  avatar?: string;
}

export interface ChatReplyPreview {
  _id: string;
  text: string;
  hasImages?: boolean;
  isUnsent?: boolean;
  senderId?: string;
  senderName?: string;
}

export interface ChatMessage {
  _id: string;
  sender: User | string;
  /** true হলে এটি অ্যাডমিন কর্তৃক সদস্য যোগ/সরানোর সিস্টেম নোটিফিকেশন */
  isSystem?: boolean;
  systemAction?: "member_added" | "member_removed";
  systemTarget?: { _id: string; name: string; avatar?: string } | null;
  text?: string;
  images?: string[];
  isUnsent?: boolean;
  isDeleted?: boolean;
  unsentFirstName?: string;
  replyTo?: ChatReplyPreview | null;
  editedAt?: string | null;
  isEdited?: boolean;
  seenCount?: number;
  seenBy?: SeenUserBrief[];
  reactionSummary?: Partial<Record<ReactionType, number>>;
  totalReactions?: number;
  myReaction?: ReactionType | null;
  createdAt: string;
}

export interface ChatUnreadSummary {
  count: number;
  firstUnreadMessageId: string | null;
}

export interface ChatPresenceItem {
  user: {
    _id: string;
    name: string;
    avatar?: string;
    role: UserRole;
  };
  online: boolean;
  lastActiveAt: string | null;
}

export interface MessageSeenDetail {
  seenBy: { user: SeenUserBrief; seenAt: string }[];
  notSeen?: { user: SeenUserBrief }[];
}

export interface MessageReactionDetail {
  reactions: { user: SeenUserBrief; type: ReactionType }[];
  counts: Record<ReactionType, number>;
  totalReactions: number;
}

export interface Application {
  _id: string;
  name: string;
  fatherName: string;
  phone: string;
  email: string;
  avatar?: string;
  dateOfBirth: string;
  bloodGroup: string;
  gender?: string;
  religion?: string;
  maritalStatus?: string;
  orgPosition?: string;
  profession: string;
  presentAddress: string;
  permanentAddress: string;
  education: string;
  motivation: string;
  status: UserStatus;
  emailVerified?: boolean;
  rejectReason?: string;
  createdAt: string;
}

export interface ChatMember {
  _id: string;
  user: User;
  joinedAt: string;
}

export interface DeveloperProfile {
  name: string;
  title: LocalizedString;
  bio: LocalizedString;
  avatarUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface SiteSettings {
  organizationName: LocalizedString;
  tagline: LocalizedString;
  heroTitle: LocalizedString;
  heroSubtitle: LocalizedString;
  description: LocalizedString;
  address: LocalizedString;
  phone: string;
  email: string;
  facebookGroup: string;
  facebookPage: string;
  mapEmbed: string;
  developer: DeveloperProfile;
}

export interface Stats {
  totalPosts: number;
  totalMembers: number;
  totalBeneficiaries: number;
  years: number;
}

export interface DashboardData {
  stats: Stats;
  pendingApplications: number;
  chatMembers: number;
  deletionRequests?: number;
  profileChanges?: number;
  unreadMessages?: number;
  monthlyPosts: { month: string; count: number }[];
  monthlyMembers: { month: string; count: number }[];
}

export interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileFieldChange {
  field: string;
  from: string;
  to: string;
}

export interface ProfileChangeItem {
  _id: string;
  action: string;
  actor: { _id: string; name: string; role?: UserRole } | string;
  targetUser?: { userId?: string; name?: string };
  meta?: { changes?: ProfileFieldChange[]; byAdmin?: boolean };
  createdAt: string;
}

export interface AuditLogItem {
  _id: string;
  action: string;
  actor: { _id: string; name: string; role?: UserRole } | string;
  targetUser?: { userId?: string; name?: string };
  targetPost?: { postId?: string; title?: string; slug?: string };
  meta?: Record<string, any>;
  createdAt: string;
}

export interface ArchiveItem {
  year: number;
  months: { month: number; count: number }[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  code?: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PostsQuery {
  page?: number;
  limit?: number;
  category?: string;
  month?: number;
  year?: number;
  search?: string;
  status?: PostStatus | "";
  author?: string;
  dateFrom?: string;
  dateTo?: string;
  includeDrafts?: boolean;
}
