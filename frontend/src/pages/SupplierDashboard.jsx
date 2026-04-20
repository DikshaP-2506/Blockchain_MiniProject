import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Package, Truck, QrCode, Wallet, ShoppingCart, Store, Trash2 } from 'lucide-react';
import { useWallet } from '../hooks/useWallet';
import { useContract } from '../hooks/useContract';
import { ethers } from 'ethers';
import { rsToEth, formatRs } from '../utils/conversions';

const SupplierDashboard = ({ account }) => {
  const { profile } = useWallet();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', priceRs: '', stock: '', category: 'Vegetables' });
  const [showIdQr, setShowIdQr] = useState(false);
  const [qrModal, setQrModal] = useState(null);

  useEffect(() => {
    if (account) {
      fetchProducts();
    }
  }, [account]);

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/supplier/profile/${account}`);
      setProducts(res.data.products);
      setOrders(res.data.orders || []);
    } catch (err) {
      console.log('Failed to fetch profile data');
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const ethPrice = rsToEth(formData.priceRs);
      const res = await axios.post('http://localhost:5000/api/products', {
        ...formData,
        price: ethPrice,
        priceRs: parseFloat(formData.priceRs),
        supplierWallet: account
      });
      setProducts([res.data, ...products]);
      setShowAddProduct(false);
      setFormData({ name: '', description: '', priceRs: '', stock: '', category: 'Vegetables' });
    } catch (err) {
      alert('Failed to add product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/products/${productId}`);
      setProducts(products.filter(p => p._id !== productId));
    } catch (err) {
      alert('Failed to delete product');
    }
  };

  const handleShip = async (orderId) => {
    try {
      const res = await axios.patch(`http://localhost:5000/api/orders/${orderId}/ship`);
      setQrModal(res.data.qrCodeImage);
      // Refresh orders... (need to implement fetchOrders)
    } catch (err) {
      alert('Shipping failed');
    }
  };

  if (!account) return (
    <div className="flex flex-col items-center justify-center h-[70vh]">
      <Wallet className="w-16 h-16 text-gray-300 mb-4" />
      <h2 className="text-xl font-bold text-gray-900">Connect Wallet</h2>
      <p className="text-gray-500">Please connect your MetaMask to access the Supplier Dashboard.</p>
    </div>
  );

  if (!profile) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
       <div className="animate-spin rounded-full h-12 w-12 border-[3px] border-primary-100 border-t-primary-600"></div>
       <p className="mt-4 text-gray-500 font-medium">Loading Dashboard...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-16 gap-6">
        <div>
          <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight mb-2">Storefront</h1>
          <p className="text-lg text-gray-500">
            Welcome back, <span className="font-bold text-primary-600">{profile.businessName}</span>. Manage your harvest and orders.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowIdQr(true)}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-100 rounded-2xl text-gray-600 font-bold text-sm hover:bg-gray-50 transition-all shadow-sm"
          >
            <QrCode className="w-5 h-5 text-primary-600" />
            Supplier ID
          </button>
          <button onClick={() => setShowAddProduct(true)} className="btn-primary">
            <Plus className="w-5 h-5" /> List Produce
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black flex items-center gap-3">
              <div className="p-2 bg-primary-50 rounded-xl">
                 <Package className="w-6 h-6 text-primary-600" />
              </div>
              Your Inventory
            </h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {products.map(p => (
              <div key={p._id} className="premium-card p-6 flex gap-6 items-center">
                <div className="w-24 h-24 bg-gray-50 rounded-3xl overflow-hidden shrink-0 shadow-inner">
                  <img src={p.imageUrl || `https://source.unsplash.com/featured/?${p.category},fresh`} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-bold text-primary-600 uppercase tracking-widest">{p.category}</span>
                    <button onClick={() => handleDeleteProduct(p._id)} className="text-gray-300 hover:text-red-500 transition-colors p-1" title="Delete Product">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="font-extrabold text-gray-900 text-lg truncate mb-1">{p.name}</h3>
                  <div className="flex items-baseline gap-2">
                     <p className="text-xl font-black text-gray-900">{formatRs(p.priceRs)}</p>
                     <p className="text-[10px] text-gray-400 font-bold uppercase truncate">({p.price} ETH)</p>
                  </div>
                  <div className="mt-1">
                     <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Stock: {p.stock} kg</p>
                  </div>
                </div>
              </div>
            ))}
            {products.length === 0 && (
               <div className="col-span-full py-20 text-center border-2 border-dashed border-gray-100 rounded-[2rem]">
                  <p className="text-gray-400 font-medium">No products listed yet.</p>
               </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <h2 className="text-2xl font-black flex items-center gap-3">
            <div className="p-2 bg-orange-50 rounded-xl">
               <Truck className="w-6 h-6 text-orange-500" />
            </div>
            Active Shipments
          </h2>
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="p-10 bg-white border border-gray-100 rounded-[2rem] text-center shadow-sm">
                 <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Package className="w-8 h-8 text-gray-200" />
                 </div>
                 <p className="text-gray-400 font-medium italic">Pending customer orders will appear here.</p>
              </div>
            ) : (
              orders.map(order => (
                <div key={order._id} className="premium-card p-6 flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-gray-50 pb-4">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">ORDER ID</span>
                    <span className="font-mono text-xs font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-md">{order.orderId}</span>
                  </div>
                  
                  <div className="flex gap-4 items-center">
                     <div className="w-16 h-16 bg-gray-50 rounded-2xl overflow-hidden shrink-0">
                        {order.productId && <img src={order.productId.imageUrl || `https://source.unsplash.com/featured/?${order.productId.category},fresh`} className="w-full h-full object-cover" />}
                     </div>
                     <div className="grow">
                        <h4 className="font-extrabold text-gray-900 leading-none mb-1">{order.productId ? order.productId.name : 'Unknown Product'}</h4>
                        <p className="text-sm text-gray-500 font-medium">{order.quantity} kg</p>
                     </div>
                     <div className="text-right">
                        <p className="text-xl font-black text-gray-900">{order.totalETH} <span className="text-[10px] text-gray-400 uppercase tracking-widest">ETH</span></p>
                        <p className="text-[10px] font-bold mt-1 uppercase tracking-widest text-orange-500">{order.status}</p>
                     </div>
                  </div>

                  {order.status === 'LOCKED' && (
                    <button onClick={() => handleShip(order.orderId)} className="w-full py-3 bg-gray-900 rounded-xl text-white font-bold text-sm hover:bg-orange-500 transition-colors mt-2">
                       Ship & Generate Dispatch QR
                    </button>
                  )}
                  {order.status === 'SHIPPED' && order.qrCodeData && (
                    <div className="mt-2 text-center p-4 bg-gray-50 rounded-2xl">
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Dispatch QR (Show to Driver/Vendor)</p>
                       <img src={order.qrCodeData} alt="Dispatch QR" className="w-32 h-32 mx-auto rounded-xl shadow-sm bg-white p-2" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showAddProduct && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[60] flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-w-xl p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
               <h2 className="text-3xl font-black text-gray-900">Add Product</h2>
               <button onClick={() => setShowAddProduct(false)} className="text-gray-400 hover:text-gray-900">✕</button>
            </div>
            <form onSubmit={handleAddProduct} className="space-y-6">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Product Name</label>
                <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Organic Bell Peppers" required className="input-field" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Description</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Describe your harvest..." className="input-field" rows="3" />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Price (Rs per kg)</label>
                    <span className="text-[10px] font-black text-primary-600 uppercase tracking-widest">≈ {rsToEth(formData.priceRs)} ETH</span>
                  </div>
                  <input value={formData.priceRs} onChange={e => setFormData({...formData, priceRs: e.target.value})} type="number" placeholder="e.g. 50" required className="input-field" />
                </div>
                <div>
                   <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Stock (kg)</label>
                   <input value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} type="number" placeholder="100" required className="input-field" />
                </div>
              </div>
              <div className="pt-4 flex gap-4">
                 <button type="submit" className="btn-primary grow">List Produce</button>
                 <button type="button" onClick={() => setShowAddProduct(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showIdQr && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[60] flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] p-10 text-center max-w-sm shadow-2xl animate-in zoom-in duration-300">
            <div className="bg-primary-50 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Store className="text-primary-600 w-10 h-10" />
            </div>
            <h3 className="text-3xl font-black mb-2">Supplier ID</h3>
            <p className="text-gray-500 mb-8 leading-relaxed font-medium">Show this QR to partners to verify your <span className="text-primary-600">GreenChain</span> identity.</p>
            
            <div className="bg-white border-2 border-primary-50 p-6 rounded-[2rem] mb-8 shadow-inner">
              <img src={profile.profileQrCode} alt="ID QR" className="w-full h-auto" />
            </div>
            
            <button onClick={() => setShowIdQr(false)} className="btn-primary w-full">Got it</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierDashboard;
