const mongoose = require('mongoose');
module.exports = mongoose.model('Order', new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  phone: { type: String, required: true },
  address: { type: String, required: true, maxlength: 400 },
  area: { type: String, enum: ['dhaka', 'outside'], required: true },
  payment: { type: String, enum: ['cod', 'bkash'], required: true },
  trxId: { type: String, maxlength: 40 },
  items: [{ product: mongoose.Schema.Types.ObjectId, name: String, price: Number, qty: Number }],
  delivery: Number,
  total: Number,
  status: { type: String, default: 'new', enum: ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'] }
}, { timestamps: true }));
