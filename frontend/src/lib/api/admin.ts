import apiClient, { USE_MOCK, successResponse } from "./axios";
import type {
  ApiResponse,
  Application,
  User,
  DashboardData,
  Post,
  Category,
  SiteSettings,
  Stats,
  AuditLogItem,
  ProfileChangeItem,
  ContactMessage,
} from "@/types";
import {
  mockApplications,
  mockMembers,
  mockDashboard,
  mockPosts,
  mockCategories,
  mockSettings,
  mockStats,
  mockChatMembers,
  mockContactMessages,
  getMockCurrentUser,
} from "@/lib/mock";

/* ============ আবেদন ============ */
export async function getApplications(
  status?: string,
  search?: string,
  page = 1
): Promise<ApiResponse<{ items: Application[]; meta: any }>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    let list = mockApplications.filter((a) => a.emailVerified !== false);
    if (status) list = list.filter((a) => a.status === status);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(s) ||
          a.phone.includes(search) ||
          a.email.toLowerCase().includes(s)
      );
    }
    return successResponse({
      items: list,
      meta: { page, limit: 10, total: list.length, totalPages: 1 },
    });
  }
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (search) params.set("search", search);
  const res = await apiClient.get(`/admin/applications?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page,
          limit: 10,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

export async function getApplication(id: string): Promise<ApiResponse<Application>> {
  if (USE_MOCK) {
    const app = mockApplications.find((a) => a._id === id);
    return successResponse(app as Application);
  }
  const res = await apiClient.get(`/admin/applications/${id}`);
  return res.data;
}

export async function approveApplication(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const app = mockApplications.find((a) => a._id === id);
    if (app) {
      app.status = "approved";
      const existing = mockMembers.find((m) => m.email === app.email || m.phone === app.phone);
      if (existing) {
        existing.status = "approved";
      } else {
        mockMembers.push({
          _id: `u_${Date.now()}`,
          name: app.name,
          fatherName: app.fatherName,
          email: app.email,
          phone: app.phone,
          avatar: app.avatar,
          role: "member",
          status: "approved",
          chatAccess: "none",
          dateOfBirth: app.dateOfBirth,
          bloodGroup: app.bloodGroup,
          profession: app.profession,
          presentAddress: app.presentAddress,
          permanentAddress: app.permanentAddress,
          education: app.education,
          bio: app.motivation,
          createdAt: new Date().toISOString(),
        });
      }
    }
    return successResponse(null, "অনুমোদিত হয়েছে");
  }
  const res = await apiClient.patch(`/admin/applications/${id}/approve`);
  return res.data;
}

export async function rejectApplication(id: string, reason: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const app = mockApplications.find((a) => a._id === id);
    if (app) {
      app.status = "rejected";
      app.rejectReason = reason;
      const existing = mockMembers.find((m) => m.email === app.email || m.phone === app.phone);
      if (existing) {
        existing.status = "rejected";
        existing.rejectReason = reason;
      }
    }
    return successResponse(null, "প্রত্যাখ্যাত হয়েছে");
  }
  const res = await apiClient.patch(`/admin/applications/${id}/reject`, { reason });
  return res.data;
}

/* ============ সদস্য ============ */
export async function getMembers(): Promise<ApiResponse<User[]>> {
  if (USE_MOCK) return successResponse([...mockMembers]);
  const res = await apiClient.get("/admin/members");
  return res.data;
}

export async function suspendMember(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const m = mockMembers.find((u) => u._id === id);
    if (m) m.status = m.status === "suspended" ? "approved" : "suspended";
    return successResponse(null, m?.status === "suspended" ? "সাসপেন্ড করা হয়েছে" : "সদস্য পুনরায় সক্রিয় করা হয়েছে");
  }
  const res = await apiClient.patch(`/admin/members/${id}/suspend`);
  return res.data;
}

export async function deleteMember(
  id: string,
  deleteMessages = false
): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockMembers.findIndex((u) => u._id === id);
    if (idx !== -1) mockMembers.splice(idx, 1);
    return successResponse(null, "মুছে ফেলা হয়েছে");
  }
  const res = await apiClient.delete(`/admin/members/${id}`, {
    params: { deleteMessages: deleteMessages ? "true" : "false" },
  });
  return res.data;
}

export async function getDeletionRequests(
  search?: string,
  page = 1,
  limit = 10
): Promise<ApiResponse<{ items: User[]; meta: any }>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    let list = mockMembers.filter((m) => m.status === "deletion_requested");
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(s) ||
          m.email.toLowerCase().includes(s)
      );
    }
    const start = (page - 1) * limit;
    const paged = list.slice(start, start + limit);
    return successResponse({
      items: paged,
      meta: {
        page,
        limit,
        total: list.length,
        totalPages: Math.max(1, Math.ceil(list.length / limit)),
      },
    });
  }
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.set("search", search);
  const res = await apiClient.get(`/admin/deletion-requests?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page,
          limit,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

export async function permanentDeleteMember(
  id: string,
  deleteMessages = false
): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockMembers.findIndex((u) => u._id === id);
    if (idx !== -1) mockMembers.splice(idx, 1);
    return successResponse({ userId: id }, "স্থায়ীভাবে মুছে ফেলা হয়েছে");
  }
  const res = await apiClient.delete(`/admin/members/${id}/permanent`, {
    params: { deleteMessages: deleteMessages ? "true" : "false" },
  });
  return res.data;
}

export async function restoreMemberDeletion(id: string): Promise<ApiResponse<User>> {
  if (USE_MOCK) {
    const m = mockMembers.find((u) => u._id === id);
    if (m) {
      m.status = m.previousStatus || "approved";
      m.previousStatus = undefined;
      m.deletionRequestedAt = undefined;
      m.deletionReason = undefined;
    }
    return successResponse(m as User, "অ্যাকাউন্ট পুনরুদ্ধার করা হয়েছে");
  }
  const res = await apiClient.patch(`/admin/members/${id}/restore-deletion`);
  return res.data;
}

export async function getAuditLogs(
  page = 1,
  limit = 20
): Promise<ApiResponse<{ items: AuditLogItem[]; meta: any }>> {
  if (USE_MOCK) {
    return successResponse({
      items: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    });
  }
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const res = await apiClient.get(`/admin/audit-logs?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page,
          limit,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

/* ============ প্রোফাইল পরিবর্তনের ইতিহাস ============ */
export async function getProfileChanges(
  page = 1,
  limit = 20,
  search?: string
): Promise<ApiResponse<{ items: ProfileChangeItem[]; meta: any }>> {
  if (USE_MOCK) {
    return successResponse({
      items: [],
      meta: { page, limit, total: 0, totalPages: 1 },
    });
  }
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.set("search", search);
  const res = await apiClient.get(`/admin/profile-changes?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page,
          limit,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

export async function markProfileChangesViewed(): Promise<ApiResponse> {
  if (USE_MOCK) return successResponse(null);
  const res = await apiClient.post("/admin/profile-changes/seen");
  return res.data;
}

export async function updateMemberProfile(
  id: string,
  data: Partial<User>
): Promise<ApiResponse<User>> {
  if (USE_MOCK) {
    const m = mockMembers.find((u) => u._id === id);
    if (m) Object.assign(m, data);
    return successResponse(m as User, "প্রোফাইল আপডেট হয়েছে");
  }
  const res = await apiClient.patch(`/admin/members/${id}/profile`, data);
  return res.data;
}

/* ============ মডারেটর ============ */
export async function makeModerator(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const m = mockMembers.find((u) => u._id === id);
    if (m) m.role = "moderator";
    return successResponse(null, "মডারেটর নিযুক্ত হয়েছে");
  }
  const res = await apiClient.patch(`/admin/members/${id}/make-moderator`);
  return res.data;
}

export async function removeModerator(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const m = mockMembers.find((u) => u._id === id);
    if (m) m.role = "member";
    return successResponse(null, "মডারেটর পদ থেকে সরানো হয়েছে");
  }
  const res = await apiClient.patch(`/admin/members/${id}/remove-moderator`);
  return res.data;
}

/* ============ ড্যাশবোর্ড ============ */
export async function getDashboard(): Promise<ApiResponse<DashboardData>> {
  if (USE_MOCK) {
    return successResponse({
      ...mockDashboard,
      stats: { ...mockStats },
      pendingApplications: mockApplications.filter((a) => a.status === "pending").length,
      chatMembers: mockChatMembers.filter((cm) => cm.user.chatAccess === "approved").length,
      deletionRequests: mockMembers.filter((m) => m.status === "deletion_requested").length,
      profileChanges: 0,
    });
  }
  const res = await apiClient.get("/admin/dashboard");
  return res.data;
}

/* ============ কন্টাক্ট মেসেজ (admin ইনবক্স) ============ */
export async function getContactMessages(
  status?: "all" | "unread" | "read",
  search?: string,
  page = 1,
  limit = 20
): Promise<ApiResponse<{ items: ContactMessage[]; meta: any }>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    let list = [...mockContactMessages];
    if (status === "unread") list = list.filter((m) => !m.isRead);
    else if (status === "read") list = list.filter((m) => m.isRead);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(s) ||
          m.email.toLowerCase().includes(s) ||
          m.subject.toLowerCase().includes(s)
      );
    }
    return successResponse({
      items: list,
      meta: {
        page,
        limit,
        total: list.length,
        totalPages: 1,
        unread: mockContactMessages.filter((m) => !m.isRead).length,
      },
    });
  }
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status && status !== "all") params.set("status", status);
  if (search) params.set("search", search);
  const res = await apiClient.get(`/admin/contact-messages?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page,
          limit,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

export async function markContactMessageRead(
  id: string,
  isRead = true
): Promise<ApiResponse<ContactMessage>> {
  if (USE_MOCK) {
    const m = mockContactMessages.find((x) => x._id === id);
    if (m) m.isRead = isRead;
    return successResponse(m as ContactMessage);
  }
  const res = await apiClient.patch(`/admin/contact-messages/${id}/read`, { isRead });
  return res.data;
}

export async function markAllContactMessagesRead(): Promise<ApiResponse> {
  if (USE_MOCK) {
    mockContactMessages.forEach((m) => {
      m.isRead = true;
    });
    return successResponse(null);
  }
  const res = await apiClient.patch("/admin/contact-messages/read-all");
  return res.data;
}

export async function deleteContactMessage(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockContactMessages.findIndex((x) => x._id === id);
    if (idx !== -1) mockContactMessages.splice(idx, 1);
    return successResponse(null, "মেসেজ মুছে ফেলা হয়েছে");
  }
  const res = await apiClient.delete(`/admin/contact-messages/${id}`);
  return res.data;
}

/* ============ পোস্ট CRUD ============ */
function buildExcerptFromHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
}

function parseLocalizedFormField(raw: FormDataEntryValue | null): { en?: string; bn?: string } | string {
  const s = String(raw ?? "");
  if (s.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(s);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {}
  }
  return s;
}

export async function createPost(
  data: FormData,
  onUploadProgress?: (percent: number) => void
): Promise<ApiResponse<Post>> {
  if (USE_MOCK) {
    onUploadProgress?.(40);
    await new Promise((r) => setTimeout(r, 350));
    onUploadProgress?.(100);
    const title = parseLocalizedFormField(data.get("title")) || "নতুন পোস্ট";
    const categoryId = String(data.get("category") || "c1");
    const eventDate = String(data.get("eventDate") || new Date().toISOString());
    const content = parseLocalizedFormField(data.get("content"));
    const excerptRaw = parseLocalizedFormField(data.get("excerpt"));
    const status = String(data.get("status") || "published") as Post["status"];
    const coverIndex = Number(data.get("coverIndex") || 0);

    const files = data.getAll("images") as File[];
    const imageUrls = files
      .filter((f) => typeof f === "object" && f.size > 0)
      .map((f) => URL.createObjectURL(f));
    if (imageUrls.length === 0) {
      imageUrls.push(`https://picsum.photos/seed/${Date.now()}/1200/675`);
    }

    const excerpt =
      typeof content === "object"
        ? {
            en:
              (typeof excerptRaw === "object" ? excerptRaw.en : "") ||
              buildExcerptFromHtml(content.en || ""),
            bn:
              (typeof excerptRaw === "object" ? excerptRaw.bn : "") ||
              buildExcerptFromHtml(content.bn || ""),
          }
        : (typeof excerptRaw === "string" && excerptRaw) ||
          buildExcerptFromHtml(content);

    const current = getMockCurrentUser();
    const cat = mockCategories.find((c) => c._id === categoryId) || mockCategories[0];
    const newPost: Post = {
      _id: `p_${Date.now()}`,
      title,
      slug: `post-${Date.now()}`,
      content,
      excerpt,
      category: cat,
      images: imageUrls,
      coverImage: imageUrls[coverIndex] || imageUrls[0],
      eventDate: new Date(eventDate).toISOString(),
      status,
      author: current,
      authorRole: current.role,
      views: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockPosts.unshift(newPost);
    return successResponse(newPost, "পোস্ট তৈরি হয়েছে");
  }
  const res = await apiClient.post("/posts", data, {
    onUploadProgress: (evt) => {
      if (evt.total && onUploadProgress) {
        onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return res.data;
}

export async function updatePost(
  id: string,
  data: FormData,
  onUploadProgress?: (percent: number) => void
): Promise<ApiResponse<Post>> {
  if (USE_MOCK) {
    onUploadProgress?.(40);
    await new Promise((r) => setTimeout(r, 350));
    onUploadProgress?.(100);
    const post = mockPosts.find((p) => p._id === id || p.slug === id);
    if (!post) throw new Error("পোস্ট পাওয়া যায়নি");

    const title = parseLocalizedFormField(data.get("title")) || post.title;
    const categoryId = String(data.get("category") || "");
    const eventDate = String(data.get("eventDate") || post.eventDate);
    const content = parseLocalizedFormField(data.get("content")) || post.content;
    const excerptRaw = parseLocalizedFormField(data.get("excerpt"));
    const status = String(data.get("status") || post.status) as Post["status"];
    const coverIndex = Number(data.get("coverIndex") || 0);

    const existingImages = data.getAll("existingImages").map(String);
    const newFiles = (data.getAll("images") as File[])
      .filter((f) => typeof f === "object" && f.size > 0)
      .map((f) => URL.createObjectURL(f));
    const combinedImages = [...existingImages, ...newFiles];

    const cat = mockCategories.find((c) => c._id === categoryId) || post.category;
    post.title = title;
    post.category = cat;
    post.eventDate = new Date(eventDate).toISOString();
    post.content = content;
    post.excerpt =
      typeof content === "object"
        ? {
            en:
              (typeof excerptRaw === "object" ? excerptRaw.en : "") ||
              buildExcerptFromHtml(content.en || ""),
            bn:
              (typeof excerptRaw === "object" ? excerptRaw.bn : "") ||
              buildExcerptFromHtml(content.bn || ""),
          }
        : (typeof excerptRaw === "string" && excerptRaw) ||
          buildExcerptFromHtml(content);
    post.status = status;
    if (combinedImages.length > 0) {
      post.images = combinedImages;
      post.coverImage = combinedImages[coverIndex] || combinedImages[0];
    } else {
      post.images = [];
      post.coverImage = "";
    }
    post.editedBy = getMockCurrentUser();
    post.editedAt = new Date().toISOString();
    post.updatedAt = new Date().toISOString();
    return successResponse(post, "পোস্ট আপডেট হয়েছে");
  }
  const res = await apiClient.patch(`/posts/${id}`, data, {
    onUploadProgress: (evt) => {
      if (evt.total && onUploadProgress) {
        onUploadProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return res.data;
}

export async function hidePost(id: string): Promise<ApiResponse<Post>> {
  if (USE_MOCK) {
    const post = mockPosts.find((p) => p._id === id);
    if (post) {
      post.status = "hidden";
      post.editedBy = getMockCurrentUser();
      post.editedAt = new Date().toISOString();
    }
    return successResponse(post as Post, "পোস্টটি লুকানো হয়েছে");
  }
  const res = await apiClient.patch(`/posts/${id}/hide`);
  return res.data;
}

export async function unhidePost(id: string): Promise<ApiResponse<Post>> {
  if (USE_MOCK) {
    const post = mockPosts.find((p) => p._id === id);
    if (post) {
      post.status = "published";
      post.editedBy = getMockCurrentUser();
      post.editedAt = new Date().toISOString();
    }
    return successResponse(post as Post, "পোস্টটি পুনরায় প্রকাশ করা হয়েছে");
  }
  const res = await apiClient.patch(`/posts/${id}/unhide`);
  return res.data;
}

export async function deletePost(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockPosts.findIndex((p) => p._id === id);
    if (idx !== -1) mockPosts.splice(idx, 1);
    return successResponse(null, "পোস্ট মুছে ফেলা হয়েছে");
  }
  const res = await apiClient.delete(`/posts/${id}`);
  return res.data;
}

/* ============ ক্যাটাগরি CRUD ============ */
export async function createCategory(data: Partial<Category>): Promise<ApiResponse<Category>> {
  if (USE_MOCK) {
    const created: Category = {
      _id: `c_${Date.now()}`,
      name: data.name || "নতুন ক্যাটাগরি",
      slug: data.slug || `cat-${Date.now()}`,
      description: data.description || "",
      color: data.color || "#1F2A8A",
    };
    mockCategories.push(created);
    return successResponse(created);
  }
  const res = await apiClient.post("/categories", data);
  return res.data;
}

export async function updateCategory(id: string, data: Partial<Category>): Promise<ApiResponse<Category>> {
  if (USE_MOCK) {
    const cat = mockCategories.find((c) => c._id === id);
    if (cat) Object.assign(cat, data);
    return successResponse(cat as Category);
  }
  const res = await apiClient.patch(`/categories/${id}`, data);
  return res.data;
}

export async function deleteCategory(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockCategories.findIndex((c) => c._id === id);
    if (idx !== -1) mockCategories.splice(idx, 1);
    return successResponse(null, "ক্যাটাগরি মুছে ফেলা হয়েছে");
  }
  const res = await apiClient.delete(`/categories/${id}`);
  return res.data;
}

/* ============ সাইট সেটিংস ও পরিসংখ্যান ============ */
export async function updateSettings(data: Partial<SiteSettings>): Promise<ApiResponse<SiteSettings>> {
  if (USE_MOCK) {
    Object.assign(mockSettings, data);
    return successResponse({ ...mockSettings });
  }
  const res = await apiClient.patch("/site/settings", data);
  return res.data;
}

export async function updateStats(data: Partial<Stats>): Promise<ApiResponse<Stats>> {
  if (USE_MOCK) {
    Object.assign(mockStats, data);
    return successResponse({ ...mockStats });
  }
  const res = await apiClient.patch("/site/stats", data);
  return res.data;
}

export async function updateDeveloperAvatar(
  file: File
): Promise<ApiResponse<SiteSettings>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    mockSettings.developer = {
      ...mockSettings.developer,
      avatarUrl: URL.createObjectURL(file),
    };
    return successResponse({ ...mockSettings });
  }
  const form = new FormData();
  form.append("avatar", file);
  const res = await apiClient.patch("/site/developer/avatar", form);
  return res.data;
}
