const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  businessName: { type: String, required: true },
  identityHash: { type: String },
  isVerified: { type: Boolean, default: false },
  blockchainTxHash: { type: String },
  profileQrCode: { type: String }, // Base64 ID QR
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Supplier', supplierSchema);
