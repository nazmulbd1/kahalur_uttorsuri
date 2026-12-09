export const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "আমরা কাহালুর উত্তরসূরী — REST API",
    version: "1.0.0",
    description:
      "কাহালু উপজেলার অরাজনৈতিক স্বেচ্ছাসেবী সংগঠন 'আমরা কাহালুর উত্তরসূরী'-এর অফিশিয়াল REST API ও রিয়েলটাইম চ্যাট ডকুমেন্টেশন।",
  },
  servers: [
    { url: "/api/v1", description: "API v1 Base URL" },
  ],
  tags: [
    { name: "Auth", description: "সদস্য নিবন্ধন, লগইন, টোকেন রিফ্রেশ ও প্রোফাইল" },
    { name: "Public", description: "পোস্ট, আর্কাইভ, ক্যাটাগরি, টিম ও সাইট তথ্য" },
    { name: "Posts Manage", description: "অ্যাডমিন ও মডারেটর পোস্ট ব্যবস্থাপনা" },
    { name: "Admin", description: "অ্যাডমিন ড্যাশবোর্ড, আবেদন, সদস্য ও মডারেটর" },
    { name: "Chat", description: "রিয়েলটাইম গ্রুপ চ্যাট (REST + Socket.io)" },
  ],
  paths: {
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "নতুন সদস্য হওয়ার আবেদন + ৬ ডিজিট OTP ইমেইল পাঠানো",
        responses: { "201": { description: "আবেদন জমা ও OTP পাঠানো হয়েছে" } },
      },
    },
    "/auth/verify-email": {
      post: {
        tags: ["Auth"],
        summary: "ইমেইল ও ৬ ডিজিট OTP যাচাই (body: { email, otp })",
        responses: { "200": { description: "ইমেইল যাচাই সম্পন্ন" } },
      },
    },
    "/auth/resend-otp": {
      post: {
        tags: ["Auth"],
        summary: "নতুন OTP পাঠানো (৬০ সেকেন্ড cooldown, ঘণ্টায় সর্বোচ্চ ৩ বার)",
        responses: { "200": { description: "জেনেরিক সাফল্য বার্তা" } },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "লগইন (httpOnly accessToken ও refreshToken cookie সেট করে)",
        responses: { "200": { description: "লগইন সফল বা status তথ্য" } },
      },
    },
    "/auth/logout": {
      post: { tags: ["Auth"], summary: "লগআউট", responses: { "200": { description: "সফল" } } },
    },
    "/auth/refresh": {
      post: { tags: ["Auth"], summary: "রিফ্রেশ টোকেন রোটেশন", responses: { "200": { description: "সফল" } } },
    },
    "/auth/me": {
      get: { tags: ["Auth"], summary: "বর্তমান অনুমোদিত ইউজার", responses: { "200": { description: "সফল" } } },
    },
    "/auth/profile": {
      patch: { tags: ["Auth"], summary: "নিজের প্রোফাইল ও avatar আপডেট", responses: { "200": { description: "সফল" } } },
    },
    "/auth/change-password": {
      patch: { tags: ["Auth"], summary: "পাসওয়ার্ড পরিবর্তন", responses: { "200": { description: "সফল" } } },
    },
    "/posts": {
      get: { tags: ["Public"], summary: "পাবলিশড পোস্ট তালিকা (ফিল্টার ও পেজিনেশন)", responses: { "200": { description: "সফল" } } },
      post: { tags: ["Posts Manage"], summary: "নতুন পোস্ট তৈরি (images[] max 10)", responses: { "201": { description: "তৈরি হয়েছে" } } },
    },
    "/posts/archive": {
      get: { tags: ["Public"], summary: "বছর-মাস ভিত্তিক পোস্ট আর্কাইভ", responses: { "200": { description: "সফল" } } },
    },
    "/posts/manage/list": {
      get: { tags: ["Posts Manage"], summary: "অ্যাডমিন সব পোস্ট ও মডারেটর নিজের পোস্ট দেখবে", responses: { "200": { description: "সফল" } } },
    },
    "/posts/{slug}": {
      get: { tags: ["Public"], summary: "পোস্ট বিস্তারিত (view count বাড়ে)", responses: { "200": { description: "সফল" } } },
    },
    "/posts/{id}": {
      patch: { tags: ["Posts Manage"], summary: "পোস্ট সম্পাদনা", responses: { "200": { description: "সফল" } } },
      delete: { tags: ["Posts Manage"], summary: "পোস্ট ডিলিট", responses: { "200": { description: "সফল" } } },
    },
    "/categories": {
      get: { tags: ["Public"], summary: "সব ক্যাটাগরি", responses: { "200": { description: "সফল" } } },
    },
    "/site/stats": {
      get: { tags: ["Public"], summary: "সাইট পরিসংখ্যান", responses: { "200": { description: "সফল" } } },
    },
    "/site/settings": {
      get: { tags: ["Public"], summary: "সাইট সেটিংস", responses: { "200": { description: "সফল" } } },
    },
    "/team": {
      get: { tags: ["Public"], summary: "অনুমোদিত সদস্য, মডারেটর ও অ্যাডমিন তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/contact": {
      post: { tags: ["Public"], summary: "যোগাযোগ ফর্ম সাবমিট", responses: { "201": { description: "পাঠানো হয়েছে" } } },
    },
    "/admin/dashboard": {
      get: { tags: ["Admin"], summary: "ড্যাশবোর্ড পরিসংখ্যান ও চার্ট ডেটা", responses: { "200": { description: "সফল" } } },
    },
    "/admin/applications": {
      get: { tags: ["Admin"], summary: "সদস্যপদ আবেদন তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/admin/applications/{id}/approve": {
      patch: { tags: ["Admin"], summary: "আবেদন অনুমোদন", responses: { "200": { description: "অনুমোদিত" } } },
    },
    "/admin/applications/{id}/reject": {
      patch: { tags: ["Admin"], summary: "আবেদন প্রত্যাখ্যান (কারণসহ)", responses: { "200": { description: "প্রত্যাখ্যাত" } } },
    },
    "/admin/members": {
      get: { tags: ["Admin"], summary: "সদস্য তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/admin/members/{id}/suspend": {
      patch: { tags: ["Admin"], summary: "সদস্য সাসপেন্ড/সক্রিয়", responses: { "200": { description: "সফল" } } },
    },
    "/admin/members/{id}/make-moderator": {
      patch: { tags: ["Admin"], summary: "মডারেটর নিয়োগ", responses: { "200": { description: "সফল" } } },
    },
    "/admin/members/{id}/remove-moderator": {
      patch: { tags: ["Admin"], summary: "মডারেটর রিমুভ", responses: { "200": { description: "সফল" } } },
    },
    "/admin/site/settings": {
      patch: { tags: ["Admin"], summary: "সাইট সেটিংস আপডেট", responses: { "200": { description: "সফল" } } },
    },
    "/admin/categories": {
      post: { tags: ["Admin"], summary: "নতুন ক্যাটাগরি তৈরি", responses: { "201": { description: "তৈরি হয়েছে" } } },
    },
    "/admin/contact-messages": {
      get: { tags: ["Admin"], summary: "যোগাযোগ বার্তা তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/chat/request": {
      post: { tags: ["Chat"], summary: "চ্যাটে যুক্ত হওয়ার অনুরোধ", responses: { "200": { description: "অনুরোধ পাঠানো হয়েছে" } } },
    },
    "/chat/status": {
      get: { tags: ["Chat"], summary: "বর্তমান চ্যাট অ্যাক্সেস স্ট্যাটাস", responses: { "200": { description: "সফল" } } },
    },
    "/chat/messages": {
      get: { tags: ["Chat"], summary: "cursor pagination সহ চ্যাট মেসেজ", responses: { "200": { description: "সফল" } } },
    },
    "/chat/upload": {
      post: { tags: ["Chat"], summary: "চ্যাটে ছবি আপলোড (সর্বোচ্চ ৫টি)", responses: { "201": { description: "আপলোড সম্পন্ন" } } },
    },
    "/chat/messages/{id}/unsend": {
      delete: { tags: ["Chat"], summary: "শুধু নিজের মেসেজ unsend করা", responses: { "200": { description: "unsend সম্পন্ন" } } },
    },
    "/admin/chat/messages": {
      get: { tags: ["Chat"], summary: "অ্যাডমিন প্যানেলের মেসেজ তালিকা (page, search, sender)", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/messages/{id}": {
      delete: { tags: ["Chat"], summary: "অ্যাডমিন কর্তৃক মেসেজ রিমুভ", responses: { "200": { description: "ডিলিট সম্পন্ন" } } },
    },
    "/admin/chat/requests": {
      get: { tags: ["Chat"], summary: "পেন্ডিং চ্যাট অনুরোধ তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/requests/{id}/approve": {
      patch: { tags: ["Chat"], summary: "চ্যাট অনুরোধ অনুমোদন", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/requests/{id}/reject": {
      patch: { tags: ["Chat"], summary: "চ্যাট অনুরোধ প্রত্যাখ্যান", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/members": {
      get: { tags: ["Chat"], summary: "চ্যাট সদস্য তালিকা", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/members/{id}/remove": {
      patch: { tags: ["Chat"], summary: "চ্যাট থেকে রিমুভ + Socket disconnect", responses: { "200": { description: "সফল" } } },
    },
    "/admin/chat/members/{id}/add": {
      patch: { tags: ["Chat"], summary: "চ্যাটে পুনরায় যুক্ত", responses: { "200": { description: "সফল" } } },
    },
  },
};
