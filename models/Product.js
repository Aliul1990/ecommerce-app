const mongoose = require('mongoose');
module.exports = mongoose.model('Product', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  price: { type: Number, required: true, min: 0 },
  image: { type: String, default: '' },
  photo: { type: { data: Buffer, mime: String }, select: false },
  category: { type: String, default: 'অন্যান্য', trim: true },
  description: { type: String, default: '', maxlength: 1000 },
  stock: { type: Number, default: 0, min: 0 }
}, { timestamps: true }));
