# আমরা কাহালুর উত্তরসূরী — ব্যাকএন্ড (REST API + Socket.io)

**"আমরা কাহালুর উত্তরসূরী"** স্বেচ্ছাসেবী সংগঠনের অফিশিয়াল প্রোডাকশন-রেডি ব্যাকএন্ড।

## টেক স্ট্যাক
- **Node.js + Express 5 + TypeScript**
- **MongoDB + Mongoose**
- **Socket.io** (রিয়েলটাইম গ্রুপ চ্যাট)
- **JWT (Access 15m + Refresh 7d with Rotation, httpOnly Cookie) + bcrypt (cost 12)**
- **Zod** ভ্যালিডেশন, **Multer + Cloudinary** (লোকাল `/uploads` ফলব্যাকসহ)
- **Helmet, CORS (`credentials: true`), Rate Limit, Express 5-safe Mongo Sanitize, HPP, Compression, Morgan**
- **Swagger / OpenAPI (`/api-docs`)** ও **Postman Collection (`postman_collection.json`)**

---

## সেটআপ ও চালানোর নির্দেশ

### ১. ডিপেন্ডেন্সি ইনস্টল
```bash
cd backend
npm install
```

### ২. এনভায়রনমেন্ট ভ্যারিয়েবল (`.env`)
`.env.example` থেকে `.env` তৈরি করে মান দিন:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/kahaluruttorsuri
JWT_ACCESS_SECRET=your_strong_access_secret
JWT_REFRESH_SECRET=your_strong_refresh_secret
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
ADMIN_EMAIL=admin@kahaluruttorsuri.org
ADMIN_PHONE=01711223344
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=মোঃ আব্দুল হাকিম
MAIL_USER=your-gmail-address@gmail.com
MAIL_APP_PASSWORD=your-google-app-password
# Brevo HTTPS API (recommended for Render)
BREVO_API_KEY=your-brevo-api-key
MAIL_FROM_EMAIL=your-verified-sender@gmail.com
MAIL_FROM_NAME="আমরা কাহালুর উত্তরসূরী"
# Optional Gmail SMTP fallback for local development
MAIL_FROM="আমরা কাহালুর উত্তরসূরী <your-gmail-address@gmail.com>"
```

> **নোট:** Cloudinary কী ফাঁকা থাকলে ডেভেলপমেন্টে ছবিগুলো স্বয়ংক্রিয়ভাবে `backend/uploads/` ফোল্ডারে সংরক্ষিত হবে এবং `/uploads/...` থেকে সার্ভ হবে।
> **ইমেইল:** Render Free outbound SMTP ports `25`, `465`, এবং `587` ব্লক করে। তাই Render-এ OTP পাঠাতে Brevo-তে একটি verified sender যোগ করে `BREVO_API_KEY`, `MAIL_FROM_EMAIL` (Brevo-তে verified sender), এবং ঐচ্ছিক `MAIL_FROM_NAME` backend service-এর Environment-এ সেট করুন। `MAIL_USER` ও `MAIL_APP_PASSWORD` Gmail SMTP fallback হিসেবে শুধু local development-এ ব্যবহার করুন; এগুলো Render Free-তে কাজ করবে না।

### ৩. প্রাথমিক অ্যাডমিন, ক্যাটাগরি ও সেটিংস Seed করুন
```bash
npm run seed
```

### ৪. ডেভেলপমেন্ট সার্ভার চালান
```bash
npm run dev
```

- API Base URL: `http://localhost:5000/api/v1`
- Swagger API Docs: `http://localhost:5000/api-docs`
- Health Check: `http://localhost:5000/health`

### ৫. প্রোডাকশন বিল্ড ও রান
```bash
npm run build
npm run start
```

---

## প্রধান API এন্ডপয়েন্টসমূহ (`/api/v1`)

| গ্রুপ | এন্ডপয়েন্ট | বিবরণ |
|---|---|---|
| **Auth** | `POST /auth/register` | নতুন সদস্য আবেদন (multipart `avatar`) |
| | `POST /auth/login` | লগইন (`accessToken` ও `refreshToken` httpOnly cookie) |
| | `POST /auth/logout` | লগআউট ও টোকেন বাতিল |
| | `POST /auth/refresh` | রিফ্রেশ টোকেন রোটেশন |
| | `GET /auth/me` | বর্তমান অনুমোদিত ইউজার |
| | `PATCH /auth/profile`, `PATCH /auth/avatar`, `PATCH /auth/change-password` | প্রোফাইল ও পাসওয়ার্ড আপডেট |
| **Public** | `GET /posts`, `GET /posts/archive`, `GET /posts/:slug`, `GET /posts/:slug/related` | পোস্ট, আর্কাইভ ও বিস্তারিত |
| | `GET /categories`, `GET /site/stats`, `GET /site/settings`, `GET /team`, `POST /contact` | পাবলিক ডেটা ও যোগাযোগ |
| **Posts Manage** | `GET /posts/manage/list`, `POST /posts`, `PATCH /posts/:id`, `DELETE /posts/:id` | অ্যাডমিন ও মডারেটর পোস্ট CRUD |
| **Admin** | `GET /admin/dashboard`, `GET /admin/applications`, `PATCH /admin/applications/:id/approve\|reject` | ড্যাশবোর্ড ও আবেদন ব্যবস্থাপনা |
| | `GET /admin/members`, `PATCH /admin/members/:id/suspend`, `DELETE /admin/members/:id` | সদস্য ব্যবস্থাপনা |
| | `PATCH /admin/members/:id/make-moderator`, `PATCH /admin/members/:id/remove-moderator` | মডারেটর নিয়োগ/রিমুভ |
| | `PATCH /admin/site/settings`, `PATCH /admin/site/stats`, `/admin/categories`, `GET /admin/contact-messages` | সেটিংস, ক্যাটাগরি ও বার্তা |
| **Chat** | `POST /chat/request`, `GET /chat/status`, `GET /chat/messages`, `POST /chat/upload`, `DELETE /chat/messages/:id` | মেম্বার চ্যাট API |
| | `GET /admin/chat/requests`, `PATCH /admin/chat/requests/:id/approve\|reject`, `GET /admin/chat/members`, `PATCH /admin/chat/members/:id/remove\|add` | চ্যাট মডারেশন |

---

## ডিপ্লয়মেন্ট নির্দেশনা (Production)

1. **ডাটাবেস (MongoDB Atlas):** Atlas Network Access-এ হোস্টিং সার্ভারের IP (অথবা `0.0.0.0/0`) অনুমোদন দিন এবং `MONGODB_URI`-এ সঠিক username/password বসান।
2. **ব্যাকএন্ড (Render / Railway / VPS):**
   - Build command: `npm install && npm run build`
   - Start command: `npm run start`
   - Env: `NODE_ENV=production`, `CLIENT_URL=https://your-frontend-domain.com`, `SERVER_URL=https://your-backend-domain.com`।
3. **Cross-Site Cookie (Vercel + Render):**
   - `NODE_ENV=production` থাকলে ব্যাকএন্ড স্বয়ংক্রিয়ভাবে `httpOnly: true`, `secure: true`, `sameSite: "none"` সেট করে (`app.set("trust proxy", 1)` সহ)।
   - ফ্রন্টএন্ডে Axios (`withCredentials: true`) ও Socket.io (`withCredentials: true`) ব্যবহার করায় কুকি ব্রাউজারে সঠিকভাবে কাজ করবে।
4. **Cloudinary:** প্রোডাকশনে স্থায়ী ইমেজ হোস্টিংয়ের জন্য `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` অবশ্যই সেট করুন।
5. **একাধিক সার্ভার ইনস্ট্যান্স ও Socket.io Redis Adapter (Horizontal Scaling):**
   - বর্তমানে চ্যাটের অনলাইন উপস্থিতি (active socket connection counter per user) ও `staff-presence` ব্রডকাস্ট ইন-মেমরি `Map`-এ রাখা আছে, যা একক Node.js ইনস্ট্যান্সে সঠিকভাবে কাজ করে।
   - ভবিষ্যতে লোড ব্যালেন্সারের পেছনে **একাধিক সার্ভার ইনস্ট্যান্স** চালালে `@socket.io/redis-adapter` (Pub/Sub-এর জন্য `redis` বা `ioredis` সহ) ব্যবহার করে সব ইনস্ট্যান্সের মধ্যে Socket.io রুম (`group-chat`, `staff-presence`, `user:<id>`) শেয়ার করতে হবে এবং ইন-মেমরি `onlineUserSockets` কাউন্টারের বদলে Redis Hash/Set (`HINCRBY` / `SADD`) ব্যবহার করে প্রতি ইউজারের সক্রিয় সকেট সংখ্যা শেয়ার করতে হবে।
