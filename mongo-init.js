const shop = db.getSiblingDB('ecommerce');
const now = new Date();
shop.products.insertMany([
  ['নমুনা টি-শার্ট', 450, 'পোশাক', 20],
  ['নমুনা হেডফোন', 850, 'ইলেকট্রনিক্স', 15],
  ['নমুনা পানির বোতল', 250, 'গৃহস্থালি', 30]
].map(([name, price, category, stock]) => ({ name, price, category, stock, image: '', description: 'নমুনা পণ্য', createdAt: now, updatedAt: now })));
