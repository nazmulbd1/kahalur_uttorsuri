import type {
  Post,
  Category,
  User,
  Application,
  ChatMessage,
  ChatRequest,
  ChatMember,
  SiteSettings,
  Stats,
  DashboardData,
  ArchiveItem,
  ContactMessage,
} from "@/types";

/** ক্যাটাগরি তালিকা */
export const mockCategories: Category[] = [
  {
    _id: "c1",
    name: { en: "Madrasa Support", bn: "মাদ্রাসা সহায়তা" },
    slug: "madrasa-support",
    description: {
      en: "Comprehensive support for madrasas and religious institutions",
      bn: "মাদ্রাসা ও ধর্মীয় প্রতিষ্ঠানে সার্বিক সহায়তা",
    },
    color: "#1F2A8A",
  },
  {
    _id: "c2",
    name: { en: "Orphanage", bn: "এতিমখানা" },
    slug: "orphanage",
    description: {
      en: "Food, clothing, and educational support for orphan children",
      bn: "এতিম শিশুদের খাদ্য, পোশাক ও শিক্ষা সহায়তা",
    },
    color: "#E11D1D",
  },
  {
    _id: "c3",
    name: { en: "Poor Aid", bn: "গরীব সহায়তা" },
    slug: "poor-aid",
    description: {
      en: "Financial and medical aid for underprivileged and sick people",
      bn: "অসহায় ও অসুস্থ মানুষের আর্থিক ও চিকিৎসা সহায়তা",
    },
    color: "#0E9F5A",
  },
  {
    _id: "c4",
    name: { en: "Education Aid", bn: "শিক্ষা সহায়তা" },
    slug: "education",
    description: {
      en: "Distributing textbooks, notebooks, and guides to needy students",
      bn: "গরীব শিক্ষার্থীদের বই, খাতা ও গাইড বিতরণ",
    },
    color: "#7C3AED",
  },
  {
    _id: "c5",
    name: { en: "Ramadan Food", bn: "রমজান খাদ্য" },
    slug: "ramadan-food",
    description: {
      en: "Distributing Iftar and essential food during the holy month of Ramadan",
      bn: "পবিত্র রমজান মাসে ইফতার ও খাদ্যসামগ্রী বিতরণ",
    },
    color: "#F59E0B",
  },
  {
    _id: "c6",
    name: { en: "Winter Aid", bn: "শীতকালীন সহায়তা" },
    slug: "winter-aid",
    description: {
      en: "Distributing blankets and winter clothes among cold-affected people",
      bn: "শীতার্ত মানুষের মাঝে কম্বল ও শীতবস্ত্র বিতরণ",
    },
    color: "#0EA5E9",
  },
  {
    _id: "c7",
    name: { en: "Awareness", bn: "সচেতনতা" },
    slug: "awareness",
    description: {
      en: "Social and health awareness campaigns",
      bn: "সামাজিক ও স্বাস্থ্য সচেতনতামূলক কার্যক্রম",
    },
    color: "#EC4899",
  },
  {
    _id: "c8",
    name: { en: "Emergency Relief", bn: "বিপদগ্রস্ত সহায়তা" },
    slug: "emergency-relief",
    description: {
      en: "Immediate relief support during disasters and emergencies",
      bn: "দুর্যোগ ও জরুরি বিপদে তাৎক্ষণিক ত্রাণ সহায়তা",
    },
    color: "#DC2626",
  },
];

/** সদস্য/টিম মেম্বার (সব রোল ও স্ট্যাটাস টেস্টিংয়ের জন্য) */
export const mockMembers: User[] = [
  {
    _id: "u1",
    name: "Nazmul Sheikh Nahid",
    fatherName: "মরহুম হাজী আব্দুর রহমান",
    email: "nazmulsheikhnahid@gmail.com",
    phone: "01748052136",
    avatar: "",
    role: "admin",
    status: "approved",
    chatAccess: "approved",
    dateOfBirth: "1990-02-14",
    profession: "শিক্ষক ও সংগঠক",
    orgPosition: "প্রতিষ্ঠাতা সভাপতি",
    education: "স্নাতকোত্তর",
    presentAddress: "কাহালু বাজার, বগুড়া",
    permanentAddress: "পাইকড় ইউনিয়ন, কাহালু, বগুড়া",
    bloodGroup: "A+",
    bio: "সংগঠনের প্রতিষ্ঠাতা ও প্রধান সমন্বয়ক।",
    createdAt: "2020-01-15T10:00:00Z",
  },
  {
    _id: "u10",
    name: "আলহাজ্ব মোঃ ফারুক হোসেন",
    fatherName: "মরহুম মোজাম্মেল হক",
    email: "faruk@example.com",
    phone: "01712345678",
    avatar: "",
    role: "admin",
    status: "approved",
    chatAccess: "approved",
    profession: "প্রধান উপদেষ্টা ও সমাজসেবক",
    orgPosition: "প্রধান উপদেষ্টা",
    education: "স্নাতক",
    presentAddress: "কাহালু সদর, বগুড়া",
    permanentAddress: "কাহালু সদর, বগুড়া",
    bloodGroup: "O+",
    bio: "সংগঠনের প্রধান উপদেষ্টা।",
    createdAt: "2020-01-20T10:00:00Z",
  },
  {
    _id: "u2",
    name: "মোঃ রফিকুল ইসলাম",
    fatherName: "মোঃ মজিবর রহমান",
    email: "rafiq@example.com",
    phone: "01722334455",
    avatar: "",
    role: "moderator",
    status: "approved",
    chatAccess: "approved",
    profession: "ব্যবসায়ী",
    orgPosition: "সাংগঠনিক সম্পাদক",
    education: "স্নাতক",
    presentAddress: "নারহট্ট, কাহালু, বগুড়া",
    permanentAddress: "নারহট্ট ইউনিয়ন, কাহালু, বগুড়া",
    bloodGroup: "B+",
    bio: "মডারেটর ও মাঠপর্যায়ের কার্যক্রম সমন্বয়ক।",
    createdAt: "2020-06-10T10:00:00Z",
  },
  {
    _id: "u3",
    name: "মোঃ সোহেল রানা",
    fatherName: "মোঃ তাজুল ইসলাম",
    email: "sohel@example.com",
    phone: "01733445566",
    avatar: "",
    role: "member",
    status: "approved",
    chatAccess: "approved",
    profession: "ছাত্র (স্নাতক)",
    orgPosition: "সাধারণ সদস্য",
    education: "স্নাতক (অধ্যয়নরত)",
    presentAddress: "মালঞ্চা, কাহালু, বগুড়া",
    permanentAddress: "মালঞ্চা ইউনিয়ন, কাহালু, বগুড়া",
    bloodGroup: "O+",
    bio: "সক্রিয় স্বেচ্ছাসেবক ও রক্তদাতা।",
    createdAt: "2021-03-20T10:00:00Z",
  },
  {
    _id: "u4",
    name: "মোঃ কামাল হোসেন",
    fatherName: "মোঃ আজিজার রহমান",
    email: "kamal@example.com",
    phone: "01744556677",
    avatar: "",
    role: "member",
    status: "approved",
    chatAccess: "none",
    profession: "কৃষি উদ্যোক্তা",
    orgPosition: "সদস্য",
    education: "এইচএসসি",
    presentAddress: "জামগ্রাম, কাহালু, বগুড়া",
    permanentAddress: "জামগ্রাম ইউনিয়ন, কাহালু, বগুড়া",
    bloodGroup: "AB+",
    createdAt: "2022-08-05T10:00:00Z",
  },
  {
    _id: "u5",
    name: "মোঃ জামাল উদ্দিন",
    fatherName: "মোঃ সালামত আলী",
    email: "jamal@example.com",
    phone: "01755667788",
    avatar: "",
    role: "member",
    status: "pending",
    emailVerified: true,
    chatAccess: "none",
    profession: "চাকরিজীবী",
    bloodGroup: "A-",
    createdAt: "2025-01-01T10:00:00Z",
  },
  {
    _id: "u11",
    name: "মোঃ মিজানুর রহমান",
    fatherName: "মোঃ হাতেম আলী",
    email: "unverified@example.com",
    phone: "01700001122",
    avatar: "",
    role: "member",
    status: "pending",
    emailVerified: false,
    chatAccess: "none",
    profession: "ছাত্র",
    bloodGroup: "O+",
    createdAt: "2026-02-21T10:00:00Z",
  },
  {
    _id: "u6",
    name: "ডাঃ মোঃ নুর মোহাম্মদ",
    fatherName: "মোঃ হাবিবুর রহমান",
    email: "nur@example.com",
    phone: "01766778899",
    avatar: "",
    role: "member",
    status: "approved",
    chatAccess: "pending",
    profession: "চিকিৎসক",
    orgPosition: "স্বাস্থ্য বিষয়ক সম্পাদক",
    education: "এমবিবিএস",
    presentAddress: "বগুড়া সদর",
    permanentAddress: "কালাই ইউনিয়ন, কাহালু, বগুড়া",
    bloodGroup: "B-",
    createdAt: "2023-11-12T10:00:00Z",
  },
  {
    _id: "u7",
    name: "মোঃ তারেক মাহমুদ",
    fatherName: "মোঃ শফিকুল ইসলাম",
    email: "tarek@example.com",
    phone: "01777001122",
    avatar: "",
    role: "member",
    status: "rejected",
    rejectReason: "কাহালু উপজেলার স্থায়ী ঠিকানার তথ্য অসম্পূর্ণ ছিল।",
    chatAccess: "none",
    profession: "ফ্রিল্যান্সার",
    bloodGroup: "O-",
    createdAt: "2025-02-05T10:00:00Z",
  },
  {
    _id: "u8",
    name: "মোঃ বাবুল আক্তার",
    fatherName: "মোঃ ইসমাইল হোসেন",
    email: "babul@example.com",
    phone: "01788001122",
    avatar: "",
    role: "member",
    status: "approved",
    chatAccess: "removed",
    profession: "ব্যবসায়ী",
    orgPosition: "সদস্য",
    bloodGroup: "A+",
    createdAt: "2023-04-18T10:00:00Z",
  },
];

/** সাইট সেটিংস */
export const mockSettings: SiteSettings = {
  organizationName: {
    en: "Kahalur Uttorsuri",
    bn: "আমরা কাহালুর উত্তরসূরী",
  },
  tagline: {
    en: "People of Kahalu for the People of Kahalu",
    bn: "কাহালুর মানুষের জন্য কাহালুর মানুষ",
  },
  heroTitle: {
    en: "Working Together, Building Kahalu",
    bn: "একসাথে কাজ করি, কাহালুকে সাজাই",
  },
  heroSubtitle: {
    en: "Kahalur Uttorsuri is a non-political voluntary organization dedicated to madrasas, orphanages, the poor, and people in distress.",
    bn: "আমরা কাহালুর উত্তরসূরী, একটি অরাজনৈতিক স্বেচ্ছাসেবী সংগঠন। মাদ্রাসা, এতিমখানা, গরীব ও বিপদগ্রস্ত মানুষের জন্য কাজ করি।",
  },
  description: {
    en: "Dedicated to the welfare of the people of Kahalu Upazila. Serving humanity since 2020.",
    bn: "কাহালু উপজেলার মানুষের কল্যাণে নিবেদিত প্রাণ। ২০২০ সাল থেকে সেবাময় পথে এগিয়ে যাচ্ছি।",
  },
  address: {
    en: "Kahalu Upazila, Bogura District, Bangladesh",
    bn: "কাহালু উপজেলা, বগুড়া জেলা, বাংলাদেশ",
  },
  phone: "01711-223344",
  email: "info@kahaluruttorsuri.org",
  facebookGroup: "https://www.facebook.com/groups/kahaluruttorsuri",
  facebookPage: "https://www.facebook.com/kahaluruttorsuri",
  mapEmbed: "https://www.google.com/maps?q=Kahalu+Bogra+Bangladesh&output=embed",
  developer: {
    name: "Nazmul Islam",
    title: { en: "Full-Stack Developer", bn: "ফুল-স্ট্যাক ডেভেলপার" },
    bio: {
      en: "I built this website with Next.js, Node.js and MongoDB. Need a website? Get in touch.",
      bn: "আমি এই ওয়েবসাইটটি Next.js, Node.js ও MongoDB দিয়ে তৈরি করেছি। ওয়েবসাইট লাগবে? যোগাযোগ করুন।",
    },
    avatarUrl: "",
    phone: "01711-223344",
    whatsapp: "8801711223344",
    email: "info@kahaluruttorsuri.org",
    linkedin: "https://www.linkedin.com/",
    github: "https://github.com/",
    portfolio: "",
  },
};

/** পরিসংখ্যান */
export const mockStats: Stats = {
  totalPosts: 156,
  totalMembers: 342,
  totalBeneficiaries: 5200,
  years: 6,
};

/** পোস্টের ছবি (placeholder) */
const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/500`;

/** পোস্ট তালিকা */
export const mockPosts: Post[] = [
  {
    _id: "p1",
    title: {
      en: "Holy Quran Distribution at Kahalu Alia Madrasa",
      bn: "কাহালু আলিয়া মাদ্রাসায় কোরআন শরীফ বিতরণ",
    },
    slug: "kahalu-alia-madrasa-quran-distribution",
    content: {
      en: "<p>Today we distributed 50 copies of the Holy Quran among the students of Kahalu Alia Madrasa. The program was held under the supervision of Principal Mohammad Abdullah.</p><p>The students were delighted and welcomed our initiative. We will continue organizing similar educational projects in the future.</p>",
      bn: "<p>আজ আমরা কাহালু আলিয়া মাদ্রাসার শিক্ষার্থীদের মধ্যে ৫০ কপি কোরআন শরীফ বিতরণ করেছি। মাদ্রাসার প্রধান শিক্ষক মোহাম্মদ আব্দুল্লাহ সাহেবের তত্ত্বাবধানে এই অনুষ্ঠান সম্পন্ন হয়।</p><p>শিক্ষার্থীরা খুবই আনন্দিত হয়েছে এবং আমাদের কাজকে স্বাগত জানিয়েছে। আমরা ভবিষ্যতেও এ ধরনের শিক্ষামূলক কাজ চালিয়ে যাব।</p>",
    },
    excerpt: {
      en: "50 copies of the Holy Quran were distributed among students of Kahalu Alia Madrasa.",
      bn: "কাহালু আলিয়া মাদ্রাসার শিক্ষার্থীদের মধ্যে ৫০ কপি কোরআন শরীফ বিতরণ করা হয়েছে।",
    },
    category: mockCategories[0],
    images: [img("quran1"), img("quran2"), img("quran3")],
    coverImage: img("quran1"),
    eventDate: "2026-01-15T10:00:00Z",
    status: "published",
    author: mockMembers[0],
    createdAt: "2026-01-15T12:00:00Z",
    updatedAt: "2026-01-15T12:00:00Z",
  },
  {
    _id: "p2",
    title: {
      en: "Ramadan Food Distribution for Underprivileged Families",
      bn: "গরীব পরিবারের মধ্যে রমজান খাদ্যসামগ্রী বিতরণ",
    },
    slug: "ramadan-food-distribution-poor-families",
    content: {
      en: "<p>During Ramadan, we distributed essential food packages to 100 underprivileged families in Kahalu Upazila. Each package included rice, lentils, cooking oil, sugar, and daily essentials.</p><p>Beneficiaries expressed heartfelt gratitude and prayed for everyone involved.</p>",
      bn: "<p>রমজান মাসে আমরা কাহালু উপজেলার ১০০ গরীব পরিবারের মধ্যে খাদ্যসামগ্রী বিতরণ করেছি। প্রতিটি প্যাকেটে চাল, ডাল, তেল, চিনি, সয়াবিন সহ প্রয়োজনীয় সব দ্রব্য ছিল।</p><p>উপকারভোগীরা আমাদের প্রতি কৃতজ্ঞতা প্রকাশ করেছেন এবং দোয়া করেছেন।</p>",
    },
    excerpt: {
      en: "Essential food packages were distributed among 100 underprivileged families during Ramadan.",
      bn: "রমজান মাসে ১০০ গরীব পরিবারের মধ্যে খাদ্যসামগ্রী বিতরণ করা হয়েছে।",
    },
    category: mockCategories[4],
    images: [img("food1"), img("food2"), img("food3")],
    coverImage: img("food1"),
    eventDate: "2025-03-10T10:00:00Z",
    status: "published",
    author: mockMembers[2],
    createdAt: "2025-03-10T12:00:00Z",
    updatedAt: "2025-03-10T12:00:00Z",
  },
  {
    _id: "p3",
    title: {
      en: "Winter Blanket Distribution Drive",
      bn: "শীতে কম্বল বিতরণ কার্যক্রম",
    },
    slug: "winter-blanket-distribution",
    content: {
      en: "<p>During winter, we distributed 200 warm blankets among cold-affected residents of Kahalu. Local community leaders attended the distribution program.</p>",
      bn: "<p>শীতকালে আমরা কাহালুর শীতার্ত মানুষদের মধ্যে ২০০ টি কম্বল বিতরণ করেছি। কম্বল বিতরণের সময় স্থানীয় গণ্যমান্য ব্যক্তিবর্গ উপস্থিত ছিলেন।</p>",
    },
    excerpt: {
      en: "200 blankets were distributed among cold-affected people in Kahalu.",
      bn: "শীতার্ত মানুষদের মধ্যে ২০০ টি কম্বল বিতরণ করা হয়েছে।",
    },
    category: mockCategories[5],
    images: [img("blanket1"), img("blanket2")],
    coverImage: img("blanket1"),
    eventDate: "2025-01-05T10:00:00Z",
    status: "published",
    author: mockMembers[0],
    createdAt: "2025-01-05T12:00:00Z",
    updatedAt: "2025-01-05T12:00:00Z",
  },
  {
    _id: "p4",
    title: {
      en: "Textbooks and Study Guides for Needy Students",
      bn: "গরীব শিক্ষার্থীদের বই ও গাইড কিনে দেওয়া",
    },
    slug: "books-for-poor-students",
    content: {
      en: "<p>At the start of the new academic year, we provided textbooks and study guides to 30 underprivileged students to help them continue their studies without interruption.</p>",
      bn: "<p>নতুন শিক্ষাবর্ষে আমরা ৩০ জন গরীব শিক্ষার্থীকে তাদের পাঠ্যবই ও গাইড কিনে দিয়েছি। এটি তাদের পড়াশোনা চালিয়ে যেতে সাহায্য করবে।</p>",
    },
    excerpt: {
      en: "Textbooks and study guides were purchased for 30 underprivileged students.",
      bn: "৩০ জন গরীব শিক্ষার্থীকে পাঠ্যবই ও গাইড কিনে দেওয়া হয়েছে।",
    },
    category: mockCategories[3],
    images: [img("books1"), img("books2")],
    coverImage: img("books1"),
    eventDate: "2025-01-02T10:00:00Z",
    status: "published",
    author: mockMembers[2],
    createdAt: "2025-01-02T12:00:00Z",
    updatedAt: "2025-01-02T12:00:00Z",
  },
  {
    _id: "p5",
    title: {
      en: "Food & Clothing Support at Kahalu Orphanage",
      bn: "কাহালুর এতিমখানায় খাবার ও পোশাক সহায়তা",
    },
    slug: "help-orphanage-kahalu",
    content: {
      en: "<p>Today we visited a local orphanage in Kahalu and distributed meals, clothing, and educational supplies to the orphan children. The time spent with them was truly memorable.</p>",
      bn: "<p>আজ আমরা কাহালুর একটি এতিমখানায় গিয়েছি। সেখানকার এতিম শিশুদের খাবার, পোশাক ও শিক্ষাসামগ্রী দিয়েছি। তাদের সাথে কাটানো মুহূর্তগুলো খুবই স্মরণীয়।</p>",
    },
    excerpt: {
      en: "Meals, clothing, and study supplies were distributed at a Kahalu orphanage.",
      bn: "কাহালুর এতিমখানায় খাবার, পোশাক ও শিক্ষাসামগ্রী বিতরণ করা হয়েছে।",
    },
    category: mockCategories[1],
    images: [img("orphan1"), img("orphan2")],
    coverImage: img("orphan1"),
    eventDate: "2024-12-20T10:00:00Z",
    status: "published",
    author: mockMembers[0],
    createdAt: "2024-12-20T12:00:00Z",
    updatedAt: "2024-12-20T12:00:00Z",
  },
  {
    _id: "p6",
    title: {
      en: "Health & Hygiene Awareness Campaign",
      bn: "স্বাস্থ্য ও পরিচ্ছন্নতা সচেতনতা কর্মসূচি",
    },
    slug: "health-awareness-program",
    content: {
      en: "<p>We organized health awareness campaigns across several villages in Kahalu Upazila, educating residents about hygiene and preventing common illnesses.</p>",
      bn: "<p>কাহালু উপজেলার বিভিন্ন গ্রামে আমরা স্বাস্থ্য সচেতনতা কর্মসূচি আয়োজন করেছি। সেখানে মানুষদের পরিচ্ছন্নতা এবং সাধারণ রোগ প্রতিরোধ সম্পর্কে জানানো হয়।</p>",
    },
    excerpt: {
      en: "A health and hygiene awareness program was conducted in local villages.",
      bn: "গ্রামে স্বাস্থ্য ও পরিচ্ছন্নতা সচেতনতা কর্মসূচি আয়োজন করা হয়েছে।",
    },
    category: mockCategories[6],
    images: [img("health1")],
    coverImage: img("health1"),
    eventDate: "2024-11-15T10:00:00Z",
    status: "published",
    author: mockMembers[2],
    createdAt: "2024-11-15T12:00:00Z",
    updatedAt: "2024-11-15T12:00:00Z",
  },
  {
    _id: "p7",
    title: {
      en: "Financial Assistance for Patient's Medical Treatment",
      bn: "অসুস্থ রোগীর চিকিৎসার জন্য আর্থিক সহায়তা প্রদান",
    },
    slug: "medical-aid-for-patient",
    content: {
      en: "<p>Financial assistance was provided on behalf of the organization for the surgical treatment of an underprivileged patient in Kahalu Sadar.</p>",
      bn: "<p>কাহালু সদরের এক অসহায় অসুস্থ রোগীর অপারেশনের জন্য সংগঠনের পক্ষ থেকে আর্থিক সহায়তা প্রদান করা হয়েছে।</p>",
    },
    excerpt: {
      en: "Financial aid was extended for an underprivileged patient's medical treatment.",
      bn: "অসহায় অসুস্থ রোগীর চিকিৎসার জন্য আর্থিক সহায়তা প্রদান করা হয়েছে।",
    },
    category: mockCategories[2],
    images: [img("medical1")],
    coverImage: img("medical1"),
    eventDate: "2026-02-12T10:00:00Z",
    status: "published",
    author: mockMembers[0],
    createdAt: "2026-02-12T12:00:00Z",
    updatedAt: "2026-02-12T12:00:00Z",
  },
  {
    _id: "p8",
    title: {
      en: "Emergency Relief for Storm-Affected Families",
      bn: "ঝড়ে ক্ষতিগ্রস্ত পরিবারকে জরুরি ত্রাণ সহায়তা",
    },
    slug: "storm-emergency-relief",
    content: {
      en: "<p>Corrugated tin sheets and dry food rations were distributed to families in Kahalu affected by the seasonal storm.</p>",
      bn: "<p>কালবৈশাখী ঝড়ে ক্ষতিগ্রস্ত কাহালুর কয়েকটি পরিবারকে ঢেউটিন ও শুকনো খাবার বিতরণ করা হয়েছে।</p>",
    },
    excerpt: {
      en: "Corrugated tin and dry food distributed to storm-affected families.",
      bn: "ঝড়ে ক্ষতিগ্রস্ত পরিবারকে ঢেউটিন ও শুকনো খাবার বিতরণ।",
    },
    category: mockCategories[7],
    images: [img("relief1"), img("relief2")],
    coverImage: img("relief1"),
    eventDate: "2025-05-18T10:00:00Z",
    status: "published",
    author: mockMembers[2],
    createdAt: "2025-05-18T12:00:00Z",
    updatedAt: "2025-05-18T12:00:00Z",
  },
  {
    _id: "p9",
    title: {
      en: "Prize Distribution for Online Quiz Competition",
      bn: "অনলাইন কুইজ প্রতিযোগিতার পুরস্কার বিতরণ",
    },
    slug: "online-quiz-prize-giving",
    content: {
      en: "<p>Prizes were handed over to winners of the Islamic and general knowledge competition hosted in the 'Kahalur Uttorshuri' Facebook group.</p>",
      bn: "<p>'কাহালুর উত্তরসূরী' ফেসবুক গ্রুপে আয়োজিত ইসলামিক ও সাধারণ জ্ঞান প্রতিযোগিতার বিজয়ীদের হাতে পুরস্কার তুলে দেওয়া হয়েছে।</p>",
    },
    excerpt: {
      en: "Awards presented to winners of our Facebook group online competition.",
      bn: "ফেসবুক গ্রুপের অনলাইন প্রতিযোগিতার বিজয়ীদের পুরস্কার প্রদান।",
    },
    category: mockCategories[3],
    images: [img("quiz1")],
    coverImage: img("quiz1"),
    eventDate: "2025-02-21T10:00:00Z",
    status: "published",
    author: mockMembers[0],
    createdAt: "2025-02-21T12:00:00Z",
    updatedAt: "2025-02-21T12:00:00Z",
  },
];

/** আবেদন তালিকা */
export const mockApplications: Application[] = [
  {
    _id: "a1",
    name: "মোঃ আসলাম আলী",
    fatherName: "মোঃ কাসেম আলী",
    phone: "01777889900",
    email: "aslam@example.com",
    avatar: "",
    dateOfBirth: "1998-05-10",
    bloodGroup: "O+",
    profession: "ছাত্র",
    presentAddress: "কাহালু, বগুড়া",
    permanentAddress: "পাইকড় ইউনিয়ন, কাহালু, বগুড়া",
    education: "স্নাতক",
    motivation: "কাহালুর অসহায় মানুষের সেবাময় কাজে অংশ নিতে চাই।",
    status: "pending",
    emailVerified: true,
    createdAt: "2026-02-20T10:00:00Z",
  },
  {
    _id: "a2",
    name: "মোঃ রহিম মিয়া",
    fatherName: "মোঃ সিরাজ মিয়া",
    phone: "01788990011",
    email: "rahim@example.com",
    avatar: "",
    dateOfBirth: "1995-03-15",
    bloodGroup: "A+",
    profession: "ব্যবসায়ী",
    presentAddress: "বগুড়া সদর",
    permanentAddress: "নারহট্ট, কাহালু, বগুড়া",
    education: "এইচএসসি",
    motivation: "সংগঠনের সাথে স্বেচ্ছাসেবী হিসেবে কাজ করতে চাই।",
    status: "pending",
    emailVerified: true,
    createdAt: "2026-02-18T10:00:00Z",
  },
  {
    _id: "a3",
    name: "মোঃ সামসুল হক",
    fatherName: "মোঃ আউয়াল হক",
    phone: "01799001122",
    email: "samsul@example.com",
    avatar: "",
    dateOfBirth: "1992-07-22",
    bloodGroup: "B+",
    profession: "চাকরিজীবী",
    presentAddress: "ঢাকা",
    permanentAddress: "মালঞ্চা, কাহালু, বগুড়া",
    education: "স্নাতক",
    motivation: "গরীব মানুষের সেবায় অবদান রাখতে চাই।",
    status: "approved",
    emailVerified: true,
    createdAt: "2024-12-01T10:00:00Z",
  },
];

/** চ্যাট মেসেজ (pagination টেস্টের জন্য ১২টি মেসেজ) */
export const mockChatMessages: ChatMessage[] = [
  {
    _id: "m1",
    sender: mockMembers[0],
    text: "আসসালামু আলাইকুম ভাইয়েরা। সবাই কেমন আছেন?",
    seenCount: 3,
    seenBy: [
      { _id: mockMembers[1]._id, name: mockMembers[1].name, avatar: mockMembers[1].avatar },
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
      { _id: mockMembers[3]._id, name: mockMembers[3].name, avatar: mockMembers[3].avatar },
    ],
    reactionSummary: { like: 2, love: 1 },
    totalReactions: 3,
    myReaction: null,
    createdAt: "2026-02-19T08:00:00Z",
  },
  {
    _id: "m2",
    sender: mockMembers[2],
    text: "ওয়ালাইকুম সালাম। আলহামদুলিল্লাহ ভালো আছি ভাই।",
    seenCount: 3,
    seenBy: [
      { _id: mockMembers[0]._id, name: mockMembers[0].name, avatar: mockMembers[0].avatar },
      { _id: mockMembers[1]._id, name: mockMembers[1].name, avatar: mockMembers[1].avatar },
      { _id: mockMembers[3]._id, name: mockMembers[3].name, avatar: mockMembers[3].avatar },
    ],
    reactionSummary: { like: 1 },
    totalReactions: 1,
    myReaction: null,
    createdAt: "2026-02-19T08:05:00Z",
  },
  {
    _id: "m3",
    sender: mockMembers[3],
    text: "গত সপ্তাহের বই বিতরণ কার্যক্রম খুব সুন্দরভাবে সম্পন্ন হয়েছে।",
    seenCount: 2,
    seenBy: [
      { _id: mockMembers[0]._id, name: mockMembers[0].name, avatar: mockMembers[0].avatar },
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
    ],
    reactionSummary: { love: 2, care: 1 },
    totalReactions: 3,
    myReaction: "love",
    createdAt: "2026-02-19T08:12:00Z",
  },
  {
    _id: "m4",
    sender: mockMembers[0],
    text: "আলহামদুলিল্লাহ। সবার পরিশ্রমেই এটা সম্ভব হয়েছে।",
    seenCount: 2,
    seenBy: [
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
      { _id: mockMembers[3]._id, name: mockMembers[3].name, avatar: mockMembers[3].avatar },
    ],
    reactionSummary: { care: 2 },
    totalReactions: 2,
    myReaction: null,
    createdAt: "2026-02-19T08:15:00Z",
  },
  {
    _id: "m5",
    sender: mockMembers[0],
    text: "আজকের কাজের বিষয়ে আলোচনা করি। আগামী শুক্রবার আমাদের নতুন প্রকল্প।",
    seenCount: 2,
    seenBy: [
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
      { _id: mockMembers[3]._id, name: mockMembers[3].name, avatar: mockMembers[3].avatar },
    ],
    reactionSummary: { like: 2 },
    totalReactions: 2,
    myReaction: null,
    createdAt: "2026-02-20T09:00:00Z",
  },
  {
    _id: "m6",
    sender: mockMembers[2],
    text: "ওয়ালাইকুম সালাম। ঠিক আছে ভাই, কী পরিকল্পনা?",
    seenCount: 2,
    seenBy: [
      { _id: mockMembers[0]._id, name: mockMembers[0].name, avatar: mockMembers[0].avatar },
      { _id: mockMembers[3]._id, name: mockMembers[3].name, avatar: mockMembers[3].avatar },
    ],
    reactionSummary: {},
    totalReactions: 0,
    myReaction: null,
    createdAt: "2026-02-20T09:05:00Z",
  },
  {
    _id: "m7",
    sender: mockMembers[3],
    text: "আমরা শনিবার মাদ্রাসায় কোরআন শরীফ বিতরণ করব। সবাই যোগ দেবেন?",
    images: [img("chatimg1")],
    seenCount: 1,
    seenBy: [
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
    ],
    reactionSummary: { love: 2, haha: 1 },
    totalReactions: 3,
    myReaction: null,
    createdAt: "2026-02-20T09:10:00Z",
  },
  {
    _id: "m8",
    sender: mockMembers[1],
    text: "আমি উপস্থিত থাকব ইনশাআল্লাহ। সবার জন্য দোয়া রইল।",
    seenCount: 1,
    seenBy: [
      { _id: mockMembers[2]._id, name: mockMembers[2].name, avatar: mockMembers[2].avatar },
    ],
    reactionSummary: { care: 1, love: 1 },
    totalReactions: 2,
    myReaction: null,
    createdAt: "2026-02-20T09:15:00Z",
  },
];

/** চ্যাট অনুরোধ */
export const mockChatRequests: ChatRequest[] = [
  {
    _id: "cr1",
    user: mockMembers[6],
    status: "pending",
    createdAt: "2026-02-19T10:00:00Z",
  },
];

/** চ্যাট মেম্বার */
export const mockChatMembers: ChatMember[] = [
  { _id: "cm1", user: mockMembers[0], joinedAt: "2020-01-15T10:00:00Z" },
  { _id: "cm2", user: mockMembers[1], joinedAt: "2020-01-20T10:00:00Z" },
  { _id: "cm3", user: mockMembers[2], joinedAt: "2020-06-10T10:00:00Z" },
  { _id: "cm4", user: mockMembers[3], joinedAt: "2021-03-20T10:00:00Z" },
];

/** কন্টাক্ট ফর্ম থেকে আসা মেসেজ (admin ইনবক্স) */
export const mockContactMessages: ContactMessage[] = [
  {
    _id: "msg1",
    name: "রফিকুল ইসলাম",
    email: "rafiqul@example.com",
    phone: "01711000001",
    subject: "এতিমখানায় সহায়তা",
    message:
      "আসসালামু আলাইকুম। আমাদের এলাকার এতিমখানায় কিছু সহায়তা প্রয়োজন। বিস্তারিত জানতে চাই।",
    isRead: false,
    createdAt: "2026-12-08T09:15:00Z",
    updatedAt: "2026-12-08T09:15:00Z",
  },
  {
    _id: "msg2",
    name: "সাদিয়া আক্তার",
    email: "sadia@example.com",
    phone: "01811000002",
    subject: "স্বেচ্ছাসেবক হিসেবে যুক্ত হতে চাই",
    message:
      "আমি সংগঠনের সাথে স্বেচ্ছাসেবক হিসেবে কাজ করতে আগ্রহী। কীভাবে আবেদন করব জানাবেন।",
    isRead: false,
    createdAt: "2026-12-07T14:40:00Z",
    updatedAt: "2026-12-07T14:40:00Z",
  },
  {
    _id: "msg3",
    name: "কামরুল হাসান",
    email: "kamrul@example.com",
    phone: "01911000003",
    subject: "শীতবস্ত্র বিতরণ",
    message: "আগামী শীতে শীতবস্ত্র বিতরণ কর্মসূচিতে অংশ নিতে চাই। সময়সূচি জানালে উপকৃত হব।",
    isRead: true,
    createdAt: "2026-12-05T11:05:00Z",
    updatedAt: "2026-12-05T11:05:00Z",
  },
];

/** ড্যাশবোর্ড ডেটা */
export const mockDashboard: DashboardData = {
  stats: mockStats,
  pendingApplications: 2,
  chatMembers: 4,
  unreadMessages: mockContactMessages.filter((m) => !m.isRead).length,
  monthlyPosts: [
    { month: "জানুয়ারি", count: 4 },
    { month: "ফেব্রুয়ারি", count: 3 },
    { month: "মার্চ", count: 6 },
    { month: "এপ্রিল", count: 5 },
    { month: "মে", count: 4 },
    { month: "জুন", count: 7 },
  ],
  monthlyMembers: [
    { month: "জানুয়ারি", count: 12 },
    { month: "ফেব্রুয়ারি", count: 8 },
    { month: "মার্চ", count: 15 },
    { month: "এপ্রিল", count: 10 },
    { month: "মে", count: 18 },
    { month: "জুন", count: 22 },
  ],
};

/** আর্কাইভ (পোস্ট থেকে ডায়নামিক্যালি তৈরি) */
export function computeMockArchive(posts: Post[] = mockPosts): ArchiveItem[] {
  const published = posts.filter((p) => p.status === "published");
  const byYear = new Map<number, Map<number, number>>();
  for (const p of published) {
    const d = new Date(p.eventDate);
    if (isNaN(d.getTime())) continue;
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    if (!byYear.has(y)) byYear.set(y, new Map());
    const monthsMap = byYear.get(y)!;
    monthsMap.set(m, (monthsMap.get(m) || 0) + 1);
  }
  return Array.from(byYear.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, monthsMap]) => ({
      year,
      months: Array.from(monthsMap.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([month, count]) => ({ month, count })),
    }));
}

export const mockArchive: ArchiveItem[] = computeMockArchive(mockPosts);

/** Mock সেশনের বর্তমান ইউজার ট্র্যাক করার হেল্পার (client-only) */
const MOCK_USER_KEY = "kahalur_mock_user_id";

export function getMockCurrentUser(): User {
  if (typeof window !== "undefined") {
    const savedId = localStorage.getItem(MOCK_USER_KEY);
    if (savedId) {
      const found = mockMembers.find((m) => m._id === savedId);
      if (found) return found;
    }
  }
  return mockMembers[0];
}

export function setMockCurrentUserId(id: string | null) {
  if (typeof window !== "undefined") {
    if (id) localStorage.setItem(MOCK_USER_KEY, id);
    else localStorage.removeItem(MOCK_USER_KEY);
  }
}
