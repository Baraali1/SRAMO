# SRAMO — Streaming Platform

منصة بث مفتوحة المصدر مستوحاة من Stremio و Amazon Prime Video.

## النشر على Render.com (مجاني)

1. ارفع هذا المجلد إلى GitHub
2. سجل في [Render.com](https://render.com)
3. اختر "New Web Service" → اربطه بمستودع GitHub
4. Render يقرأ `render.yaml` تلقائياً

### المتغيرات المطلوبة (أضفها في Render Dashboard):

| المتغير | الوصف |
|---------|-------|
| `MONGO_URI` | رابط MongoDB Atlas |
| `JWT_SECRET` | مفتاح تشفير JWT |
| `TMDB_API_KEY` | مفتاح TMDB API |

### تشغيل محلي:

```bash
npm install
npm run build:core
npm run build:server
node packages/server/dist/index.js
```

يفتح على `http://localhost:5000`
