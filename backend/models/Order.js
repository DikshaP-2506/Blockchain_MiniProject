const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  vendorAddress: { type: String, required: true },
  supplierAddress: { type: String, required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  totalETH: { type: Number, required: true },
  orderHash: { type: String, required: true },
  escrowContractAddress: { type: String },
  status: { 
    type: String, 
    enum: ['PENDING', 'LOCKED', 'SHIPPED', 'DELIVERED', 'COMPLETE'], 
    default: 'PENDING' 
  },
  qrCodeData: { type: String }, // Base64 PNG
  proofHash: { type: String },
  expectedHash: { type: String }, // The hash the vendor MUST scan and verify
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
