const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/escrow_db')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('Could not connect to MongoDB', err));

// Models
const Supplier = require('./models/Supplier');
const Vendor = require('./models/Vendor');
const Product = require('./models/Product');
const Order = require('./models/Order');

// QR Code Utility
const QRCode = require('qrcode');

// Routes
app.get('/api/auth/user/:wallet', async (req, res) => {
  try {
    const walletAddress = req.params.wallet.toLowerCase();
    console.log('--- AUTH ATTEMPT ---');
    console.log('Wallet:', walletAddress);
    
    const supplier = await Supplier.findOne({ walletAddress });
    if (supplier) {
      console.log('Found Supplier:', supplier.businessName);
      
      // AUTO-REPAIR: If QR is missing or invalid, generate and save it
      const isInvalidQr = !supplier.profileQrCode || !supplier.profileQrCode.startsWith('data:image');
      if (isInvalidQr) {
        console.log('Force-regenerating missing/invalid QR for', supplier.businessName);
        const idQrData = JSON.stringify({ wallet: walletAddress, businessName: supplier.businessName, role: 'supplier' });
        supplier.profileQrCode = await QRCode.toDataURL(idQrData);
        await supplier.save();
      }

      return res.json({ role: 'supplier', profile: supplier });
    }

    const vendor = await Vendor.findOne({ walletAddress });
    if (vendor) {
      console.log('Found Vendor:', vendor.businessName);
      return res.json({ role: 'vendor', profile: vendor });
    }

    console.log('No user found for this wallet.');
    res.json({ role: null, profile: null });
  } catch (err) {
    console.error('Auth Error:', err);
    res.status(500).send(err.message);
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, walletAddress, businessName, role } = req.body;
    const wallet = walletAddress.toLowerCase();

    if (role === 'supplier') {
      let supplier = await Supplier.findOne({ walletAddress: wallet });
      if (supplier) return res.status(400).send('Already registered as Supplier');

      const idQrData = JSON.stringify({ wallet, businessName, role: 'supplier' });
      const idQrImage = await QRCode.toDataURL(idQrData);

      supplier = new Supplier({
        name,
        email,
        walletAddress: wallet,
        businessName,
        profileQrCode: idQrImage,
        isVerified: true
      });
      await supplier.save();
      return res.status(201).json({ role: 'supplier', profile: supplier });
    } else {
      let vendor = await Vendor.findOne({ walletAddress: wallet });
      if (vendor) return res.status(400).send('Already registered as Vendor');

      vendor = new Vendor({
        name,
        email,
        walletAddress: wallet,
        businessName
      });
      await vendor.save();
      return res.status(201).json({ role: 'vendor', profile: vendor });
    }
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/supplier/profile/:wallet', async (req, res) => {
  try {
    const wallet = req.params.wallet.toLowerCase();
    const supplier = await Supplier.findOne({ walletAddress: wallet });
    if (!supplier) return res.status(404).send('Supplier not found');
    const products = await Product.find({ supplierWallet: wallet });
    const orders = await Order.find({ supplierAddress: wallet }).populate('productId').sort({ createdAt: -1 });
    res.json({ supplier, products, orders });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/vendor/profile/:wallet', async (req, res) => {
  try {
    const wallet = req.params.wallet.toLowerCase();
    const vendor = await Vendor.findOne({ walletAddress: wallet });
    if (!vendor) return res.status(404).send('Vendor not found');
    const orders = await Order.find({ vendorAddress: wallet }).populate('productId').sort({ createdAt: -1 });
    res.json({ vendor, orders });
  } catch (err) {
    res.status(500).send(err.message);
  }
});


app.post('/api/products', async (req, res) => {
  try {
    const { supplierWallet, name, description, price, priceRs, stock, category, imageUrl } = req.body;
    const wallet = supplierWallet.toLowerCase();
    const supplier = await Supplier.findOne({ walletAddress: wallet });
    if (!supplier) return res.status(404).send('Supplier not registered');

    const product = new Product({
      supplierId: supplier._id,
      supplierWallet: wallet,
      name,
      description,
      price,
      priceRs,
      stock,
      category,
      imageUrl
    });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).send('Product not found');
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { vendorAddress, supplierAddress, productId, quantity, totalETH, orderHash, escrowAddress } = req.body;
    const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    
    const order = new Order({
      orderId,
      vendorAddress: vendorAddress.toLowerCase(),
      supplierAddress: supplierAddress.toLowerCase(),
      productId,
      quantity,
      totalETH,
      orderHash,
      escrowContractAddress: escrowAddress,
      status: 'LOCKED' // Vendor just locked money
    });
    await order.save();
    res.status(201).json(order);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.patch('/api/orders/:id/ship', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.id });
    if (!order) return res.status(404).send('Order not found');

    const rawSecret = `${order.orderId}-${Date.now()}-secret-salt`;
    const proofHash = '0x' + crypto.createHash('sha256').update(rawSecret).digest('hex');

    const qrData = JSON.stringify({
      orderId: order.orderId,
      proofHash: proofHash
    });

    const qrCodeImage = await QRCode.toDataURL(qrData);
    
    order.status = 'SHIPPED';
    order.qrCodeData = qrCodeImage;
    order.expectedHash = proofHash;
    await order.save();

    res.json({ order, qrCodeImage });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.id }).populate('productId');
    if (!order) return res.status(404).send('Order not found');
    res.json(order);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/orders/:id/confirm', async (req, res) => {
  try {
    const { proofHash } = req.body;
    const order = await Order.findOne({ orderId: req.params.id });
    if (!order) return res.status(404).send('Order not found');

    if (order.expectedHash && order.expectedHash !== proofHash) {
       return res.status(400).send('Invalid delivery QR code (Hash mismatch)');
    }

    order.status = 'DELIVERED';
    order.proofHash = proofHash;
    await order.save();

    res.json(order);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
