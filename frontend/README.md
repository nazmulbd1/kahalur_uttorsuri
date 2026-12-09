# আমরা কাহালুর উত্তরসূরী — ফ্রন্টএন্ড

**"আমরা কাহালুর উত্তরসূরী"** (স্থাপিত: ২০২০ ইং) — কাহালু উপজেলা, বগুড়া জেলার একটি অরাজনৈতিক স্বেচ্ছাসেবী সংগঠনের অফিশিয়াল ওয়েব অ্যাপ্লিকেশন (ফ্রন্টএন্ড)।

## টেক স্ট্যাক

- **Next.js 16 (App Router) + TypeScript**
- **Tailwind CSS v4 + shadcn/ui**
- **Framer Motion** (অ্যানিমেশন ও কাউন্টার)
- **TanStack Query** (ডেটা ফেচিং ও ক্যাশিং)
- **React Hook Form + Zod** (ফর্ম ও বাংলাদেশি ফোন ফরম্যাটসহ ভ্যালিডেশন)
- **Zustand** (Auth স্টেট ম্যানেজমেন্ট)
- **Axios** (`withCredentials: true` সহ কেন্দ্রীয় ইনস্ট্যান্স)
- **Socket.io Client** (রিয়েলটাইম গ্রুপ চ্যাট)
- **Tiptap** (Rich Text Editor) ও **Recharts** (ড্যাশবোর্ড চার্ট)
- **next-themes** (Light / Dark থিম) ও **lucide-react**
- **next/font/google** (`Hind Siliguri` ও `Noto Sans Bengali`)

## চালানোর নির্দেশাবলী

### ১. ডিপেন্ডেন্সি ইনস্টল করুন

```bash
cd frontend
npm install
```

### ২. এনভায়রনমেন্ট ভ্যারিয়েবল সেট করুন

`.env.example` কপি করে `.env.local` তৈরি করুন:

```bash
cp .env.example .env.local
```

`.env.local` ফাইল:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
NEXT_PUBLIC_USE_MOCK=true
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **নোট:** ব্যাকএন্ড ছাড়াই পুরো ফ্রন্টএন্ড পরীক্ষা করতে `NEXT_PUBLIC_USE_MOCK=true` রাখুন। ব্যাকএন্ড যুক্ত হলে এটি `false` করে দিন।

### ৩. ডেভেলপমেন্ট সার্ভার চালান

```bash
npm run dev
```

ব্রাউজারে খুলুন: `http://localhost:3000`

### ৪. প্রোডাকশন বিল্ড

```bash
npm run build
npm run start
```

## ডেমো অ্যাকাউন্ট (Mock Mode)

`NEXT_PUBLIC_USE_MOCK=true` অবস্থায় `/login` পেজে গিয়ে নিচের যেকোনো অ্যাকাউন্ট দিয়ে পরীক্ষা করতে পারবেন (যেকোনো ৬+ অক্ষরের পাসওয়ার্ড):

- **অ্যাডমিন:** `hakim@example.com` (ড্যাশবোর্ড, আবেদন, সদস্য, মডারেটর, চ্যাট, পোস্ট, ক্যাটাগরি, সেটিংস)
- **মডারেটর:** `rafiq@example.com` (নিজের পোস্ট ও চ্যাট মডারেশন)
- **সদস্য (চ্যাট অনুমোদিত):** `sohel@example.com`
- **সদস্য (চ্যাট অনুরোধ নেই):** `kamal@example.com`
- **সদস্য (চ্যাট পেন্ডিং):** `nur@example.com`
- **সদস্য (চ্যাট রিমুভড):** `babul@example.com`
- **আবেদন পেন্ডিং:** `jamal@example.com`
- **আবেদন প্রত্যাখ্যাত:** `tarek@example.com`
