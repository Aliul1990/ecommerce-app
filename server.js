const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Product = require('./models/Product');
const Order = require('./models/Order');

const env = process.env;
if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) {
  console.error('ADMIN_PASSWORD (কমপক্ষে ৮ অক্ষর) সেট করুন');
  process.exit(1);
}
const config = {
  shop: env.SHOP_NAME || 'আমার দোকান',
  bkash: env.BKASH_NUMBER || '',
  delivery: { dhaka: Number(env.DELIVERY_DHAKA || 60), outside: Number(env.DELIVERY_OUTSIDE || 120) }
};

const app = express();
app.set('trust proxy', Number(env.TRUST_PROXY ?? 1));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname + '/public'));

const fail = (status, message) => Object.assign(new Error(message), { status });

const hits = new Map();
setInterval(() => hits.clear(), 15 * 60 * 1000).unref();
const limit = (key, max) => {
  const n = (hits.get(key) || 0) + 1;
  hits.set(key, n);
  if (n > max) throw fail(429, 'অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পরে চেষ্টা করুন');
};

const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const admin = (req, res, next) => {
  const key = 'admin:' + req.ip;
  if ((hits.get(key) || 0) >= 10) throw fail(429, '১৫ মিনিট পরে চেষ্টা করুন');
  if (!crypto.timingSafeEqual(hash(req.get('x-admin-password') || ''), hash(encodeURIComponent(env.ADMIN_PASSWORD)))) {
    limit(key, 10);
    throw fail(401, 'পাসওয়ার্ড ভুল');
  }
  next();
};

app.get('/api/config', (req, res) => res.json(config));
app.get('/api/products', async (req, res) => res.json(await Product.find().sort('-createdAt').lean()));
app.get('/img/:id', async (req, res) => {
  const p = await Product.findById(req.params.id).select('+photo');
  if (!p?.photo?.data) return res.sendStatus(404);
  res.set({ 'Content-Type': p.photo.mime, 'X-Content-Type-Options': 'nosniff' }).send(p.photo.data);
});

app.post('/api/orders', async (req, res) => {
  limit('order:' + req.ip, 20);
  const b = req.body || {};
  const data = {};
  for (const k of ['name', 'phone', 'address', 'area', 'payment', 'trxId']) data[k] = String(b[k] || '').trim();
  if (!/^01[3-9]\d{8}$/.test(data.phone)) throw fail(400, 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন');
  if (data.payment === 'bkash' && (!config.bkash || !data.trxId)) throw fail(400, 'বিকাশ TrxID দিন');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) throw fail(400, 'কার্ট খালি');
  const order = new Order({ ...data, delivery: config.delivery[data.area] });
  await order.validate();

  const taken = [];
  try {
    for (const { id, qty } of b.items) {
      if (!Number.isInteger(qty) || qty < 1 || qty > 100 || !mongoose.isValidObjectId(id)) throw fail(400, 'ভুল পরিমাণ বা পণ্য');
      const p = await Product.findOneAndUpdate({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (!p) throw fail(409, 'কোনো একটি পণ্যের পর্যাপ্ত স্টক নেই। পেজটি রিফ্রেশ করুন');
      taken.push({ product: p._id, name: p.name, price: p.price, qty });
    }
    order.items = taken;
    order.total = order.delivery + taken.reduce((s, i) => s + i.price * i.qty, 0);
    await order.save();
  } catch (e) {
    for (const i of taken) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
    throw e;
  }
  res.status(201).json({ id: order.id.slice(-6).toUpperCase(), total: order.total });
});

function productData(b = {}) {
  const data = {};
  for (const k of ['name', 'price', 'category', 'description', 'stock']) if (b[k] !== undefined) data[k] = b[k];
  if (b.photo) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(b.photo);
    if (!m) throw fail(400, 'শুধু JPG, PNG বা WEBP ছবি দিন');
    data.photo = { mime: m[1], data: Buffer.from(m[2], 'base64') };
  }
  return data;
}
app.post('/api/admin/products', admin, async (req, res) => {
  const p = new Product(productData(req.body));
  if (p.photo?.data) p.image = `/img/${p.id}`;
  await p.save();
  res.status(201).json({ ok: true });
});
app.put('/api/admin/products/:id', admin, async (req, res) => {
  const data = productData(req.body);
  if (data.photo) data.image = `/img/${req.params.id}?v=${Date.now()}`;
  await Product.findByIdAndUpdate(req.params.id, data, { runValidators: true });
  res.json({ ok: true });
});
app.delete('/api/admin/products/:id', admin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});
app.get('/api/admin/orders', admin, async (req, res) => res.json(await Order.find().sort('-createdAt').limit(200)));
app.put('/api/admin/orders/:id', admin, async (req, res) => {
  const status = String(req.body?.status);
  if (!Order.schema.path('status').enumValues.includes(status)) throw fail(400, 'ভুল স্ট্যাটাস');
  const old = await Order.findOneAndUpdate({ _id: req.params.id, status: { $ne: 'cancelled' } }, { status });
  if (!old) throw fail(409, 'বাতিল অর্ডার পরিবর্তন করা যায় না');
  if (status === 'cancelled')
    for (const i of old.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  const bad = ['ValidationError', 'CastError'].includes(err.name);
  const status = err.status || (bad ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'সার্ভারে সমস্যা হয়েছে' : bad ? 'তথ্য সঠিকভাবে পূরণ করুন' : err.message });
});

mongoose.connect(env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce')
  .then(() => app.listen(env.PORT || 3000, () => console.log('Server running on port ' + (env.PORT || 3000))))
  .catch(e => { console.error('MongoDB সংযোগ হয়নি:', e.message); process.exit(1); });
