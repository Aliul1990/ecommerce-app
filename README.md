# ই-কমার্স স্টোর

## নিজের কম্পিউটারে চালানো
Node.js 22.9+ ও MongoDB লাগবে।

1. `.env.example` কপি করে `.env` বানান, `ADMIN_PASSWORD` (৮+ অক্ষর) দিন।
2. `npm install` তারপর `npm start`
3. দোকান: http://localhost:3000 , অ্যাডমিন: http://localhost:3000/admin.html
4. npm start
5. Password: MyShop@2026

## অনলাইনে হোস্ট (Render + MongoDB Atlas)
1. MongoDB Atlas-এ ক্লাস্টার ও ডাটাবেস ইউজার বানিয়ে connection string নিন; Network Access-এ হোস্টের IP অনুমতি দিন।
2. কোড GitHub-এ আপলোড করুন (`.env` ছাড়া)।
3. Render-এ New Web Service: Build `npm install`, Start `npm start`।
4. Environment-এ `.env.example`-এর মানগুলো দিন (`PORT` বাদে)।

## জেনে রাখুন
- বিকাশ পেমেন্ট ম্যানুয়াল: অর্ডার নিশ্চিত করার আগে TrxID ও টাকার পরিমাণ নিজের বিকাশে মিলিয়ে নিন।
- পুরনো ডাটাবেসের পণ্যে স্টক ০ ধরা হবে; অ্যাডমিন থেকে স্টক দিন।
- বিক্রির আগে একটি টেস্ট অর্ডার করে দেখুন।

## MongoDB সার্ভারসহ চালানো (Docker, সবচেয়ে সহজ)
আলাদা করে Node.js বা MongoDB ইনস্টল করতে হবে না।
1. Docker Desktop (Windows/Mac) অথবা Docker Engine ও Compose (Linux VPS) ইনস্টল করুন।
2. `.env.example` কপি করে `.env` বানিয়ে `ADMIN_PASSWORD` দিন।
3. এই ফোল্ডারে চালান: `docker compose up -d --build`
4. খুলুন: http://localhost:3000

- প্রথমবার ডাটাবেস ও ৩টি নমুনা পণ্য নিজে থেকেই তৈরি হয়। বিক্রির আগে অ্যাডমিন থেকে মুছে দিন।
- বন্ধ করতে `docker compose down`। ডাটা থেকে যায়। `-v` যোগ করলে সব ডাটা মুছে যাবে।
- ব্যাকআপ: `docker compose exec -T mongo mongodump --archive --db=ecommerce > backup.archive` (Windows-এ Command Prompt ব্যবহার করুন)।
- অনলাইনে বিক্রির আগে ডোমেইনে HTTPS চালু করুন। তখন সামনে reverse proxy থাকলে `docker-compose.yml`-এ `TRUST_PROXY: 1` দিন।
