import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Search, ShoppingBag, ArrowRight } from 'lucide-react';
import { useContract } from '../hooks/useContract';
import { ethers } from 'ethers';
import { formatRs } from '../utils/conversions';
import jsQR from 'jsqr';

const VendorDashboard = ({ account }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [buyQuantity, setBuyQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('Marketplace');
  const [myOrders, setMyOrders] = useState([]);
  const factoryContract = useContract('EscrowFactory');

  useEffect(() => {
    if (account) {
      fetchProducts();
    }
  }, [account]);

  const fetchProducts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/products');
      setProducts(res.data);
      if (account) {
        const orderRes = await axios.get(`http://localhost:5000/api/vendor/profile/${account}`);
        setMyOrders(orderRes.data.orders || []);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleBuy = async (e) => {
    e.preventDefault();
    if (!account) return alert('Connect wallet first');
    if (!factoryContract) return alert('Contract not initialized');

    try {
      const product = selectedProduct;
      const quantity = parseInt(buyQuantity);
      const totalETH = (product.price * quantity).toFixed(4);
      const amountInWei = ethers.parseEther(totalETH.toString());
      const orderHash = ethers.keccak256(ethers.toUtf8Bytes(Date.now().toString()));

      // 1. Transaction to Factory Contract
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contractWithSigner = factoryContract.connect(signer);

      const tx = await contractWithSigner.createOrder(product.supplierWallet, orderHash, {
        value: amountInWei
      });
      
      const receipt = await tx.wait();

      let escrowAddress = '';
      for (const log of receipt.logs) {
         try {
           const parsed = factoryContract.interface.parseLog(log);
           if (parsed && parsed.name === 'OrderCreated') {
             escrowAddress = parsed.args.escrowAddress;
           }
         } catch(e) {}
      }

      // 2. Save to DB
      await axios.post('http://localhost:5000/api/orders', {
        vendorAddress: account,
        supplierAddress: product.supplierWallet,
        productId: product._id,
        quantity,
        totalETH: parseFloat(totalETH),
        orderHash: orderHash,
        escrowAddress
      });

      setSelectedProduct(null);
      setBuyQuantity(1);
      alert('Order placed successfully! Funds locked in escrow.');
    } catch (err) {
      console.error(err);
      alert('Order failed: ' + err.message);
    }
  };

  const handleConfirmDelivery = async (order, proofHash) => {
    if (!order.escrowContractAddress) return alert('Escrow address missing for this order from factory deploy.');
    try {
       const provider = new ethers.BrowserProvider(window.ethereum);
       const signer = await provider.getSigner();
       const escrowAbi = [
           "function confirmDelivery(bytes32 _proofHash) external"
       ];
       const escrowContract = new ethers.Contract(order.escrowContractAddress, escrowAbi, signer);

       const tx = await escrowContract.confirmDelivery(proofHash);
       alert('Crypto Hash Verified! Transaction submitted, waiting for blockchain...');
       await tx.wait();

       await axios.post(`http://localhost:5000/api/orders/${order.orderId}/confirm`, {
         proofHash,
         escrowAddress: order.escrowContractAddress
       });

       alert('Delivery confirmed! Funds are now securely released to the Supplier.');
       fetchProducts(); 
    } catch(err) {
       console.error(err);
       alert('Failed to execute confirmDelivery on Blockchain: ' + err.message);
    }
  };

  const handleFileUpload = (e, order) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code) {
          try {
            const data = JSON.parse(code.data);
            if (data.orderId !== order.orderId) {
               return alert('This QR code belongs to a different order! Hash rejected.');
            }
            if (!data.proofHash) {
               return alert('Invalid GreenChain QR format. Missing cryptographic security hash.');
            }
            handleConfirmDelivery(order, data.proofHash);
          } catch(err) {
             alert('Failed to decrypt QR code JSON payload.');
          }
        } else {
          alert('No detectable QR code pattern found in the uploaded image.');
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };


  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="max-w-2xl">
          <h1 className="text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">Marketplace</h1>
          <p className="text-lg text-gray-500 leading-relaxed">
            Welcome to the future of agriculture. Direct B2B procurement of the freshest 
            <span className="text-primary-600 font-bold"> fruit & vegetables</span>, secured by Ethereum.
          </p>
        </div>
        
        <div className="flex gap-4">
          <button 
             onClick={() => setActiveTab('Marketplace')}
             className={`px-6 py-3 rounded-2xl font-bold transition-all ${activeTab === 'Marketplace' ? 'bg-primary-600 text-white shadow-lg' : 'bg-white text-gray-400 hover:text-gray-900 shadow-sm border border-gray-100'}`}
          >
             Marketplace
          </button>
          <button 
             onClick={() => setActiveTab('Deliveries')}
             className={`px-6 py-3 rounded-2xl font-bold transition-all ${activeTab === 'Deliveries' ? 'bg-gray-900 text-white shadow-lg' : 'bg-white text-gray-400 hover:text-gray-900 shadow-sm border border-gray-100'}`}
          >
             My Deliveries
          </button>
        </div>
      </header>

      {activeTab === 'Marketplace' && (
        <>
          {loading ? (
        <div className="flex flex-col justify-center items-center h-96 gap-4">
          <div className="animate-spin rounded-full h-16 w-16 border-[3px] border-primary-50 border-t-primary-600"></div>
          <p className="text-sm font-bold text-primary-600 uppercase tracking-widest animate-pulse">Loading Fresh Goods...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
          {products.map((product) => (
            <div key={product._id} className="premium-card group overflow-hidden flex flex-col">
              <div className="aspect-[4/3] overflow-hidden bg-gray-50 relative">
                <div className="absolute top-4 right-4 z-10">
                  <span className="bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-primary-700 uppercase tracking-wider shadow-sm">
                    {product.category}
                  </span>
                </div>
                <img 
                  src={product.imageUrl || `https://source.unsplash.com/featured/?${product.category},fresh`} 
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </div>
              <div className="p-8 flex flex-col grow">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="font-extrabold text-gray-900 text-xl leading-tight group-hover:text-primary-600 transition-colors">{product.name}</h3>
                </div>
                
                <p className="text-gray-500 text-sm mb-8 line-clamp-2 leading-relaxed">{product.description}</p>
                
                  <div className="mt-auto flex items-center justify-between pt-6 border-t border-gray-50">
                   <div>
                     <p className="text-2xl font-black text-gray-900">{formatRs(product.priceRs)}</p>
                     <p className="text-[10px] text-gray-400 font-bold uppercase truncate">({product.price} ETH per kg)</p>
                     <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-bold uppercase mt-1">
                       <Package className="w-3 h-3 text-primary-400" />
                       <span>{product.stock} kg available</span>
                     </div>
                   </div>
                  <button 
                    onClick={() => {
                      setSelectedProduct(product);
                      setBuyQuantity(1);
                    }}
                    className="h-14 w-14 rounded-2xl bg-gray-900 text-white flex items-center justify-center transition-all hover:bg-primary-600 active:scale-90 shadow-lg"
                  >
                    <ShoppingBag className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </>
    )}

      {activeTab === 'Deliveries' && (
        <div className="space-y-6 max-w-3xl">
           {myOrders.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-[2.5rem]">
                 <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                 <p className="text-gray-500 font-medium">You haven't purchased any goods yet.</p>
              </div>
           ) : (
              myOrders.map(order => (
                <div key={order._id} className="premium-card p-8 flex flex-col gap-6">
                  <div className="flex justify-between items-center border-b border-gray-50 pb-4">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Order <span className="text-primary-600">{order.orderId}</span></span>
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${order.status === 'COMPLETE' || order.status === 'DELIVERED' ? 'bg-green-100 text-green-600' : 'bg-orange-50 text-orange-500'}`}>
                      {order.status}
                    </span>
                  </div>
                  
                  <div className="flex gap-6 items-center">
                     <div className="w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden shrink-0 shadow-inner">
                        {order.productId && <img src={order.productId.imageUrl || `https://source.unsplash.com/featured/?${order.productId.category},fresh`} className="w-full h-full object-cover" />}
                     </div>
                     <div className="grow">
                        <h4 className="font-extrabold text-gray-900 text-xl border-b-2 border-transparent hover:border-gray-900 transition-all inline-block mb-1">{order.productId ? order.productId.name : 'Unknown Product'}</h4>
                        <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">{order.quantity} kg</p>
                     </div>
                     <div className="text-right">
                        <p className="text-2xl font-black text-gray-900">{order.totalETH} <span className="text-xs text-gray-400 uppercase tracking-widest">ETH</span></p>
                        <p className="text-[10px] font-bold mt-1 uppercase tracking-widest text-primary-400">Locked in Escrow</p>
                     </div>
                  </div>

                  {order.status === 'SHIPPED' && (
                    <div className="mt-4 p-6 bg-gray-50 rounded-3xl border border-gray-100">
                      <p className="text-sm text-gray-600 font-medium mb-4">Supplier has generated the Dispatch QR. Once received, upload the image to extract the Crypto Proof Hash and unlock the Escrow on-chain.</p>
                      
                      <div className="relative overflow-hidden w-full h-14 rounded-xl bg-gray-900 flex items-center justify-center text-white font-bold hover:bg-orange-500 transition-colors shadow-lg cursor-pointer">
                         <input 
                           type="file" 
                           accept="image/*" 
                           className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                           onChange={(e) => handleFileUpload(e, order)}
                         />
                         Upload Dispatch QR to Verify
                      </div>
                    </div>
                  )}

                  {(order.status === 'DELIVERED' || order.status === 'COMPLETE') && order.proofHash && (
                    <div className="mt-4 p-4 bg-green-50/50 rounded-2xl flex items-center gap-4">
                       <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-green-600 font-black">✓</span>
                       </div>
                       <div className="min-w-0 pr-4">
                          <p className="text-xs font-bold text-green-700 uppercase tracking-widest mb-1">Cryptography Verified</p>
                          <p className="text-[10px] text-green-600/70 font-mono truncate">{order.proofHash}</p>
                       </div>
                    </div>
                  )}
                </div>
              ))
           )}
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[60] flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-w-xl p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex justify-between items-center mb-8">
               <h2 className="text-3xl font-black text-gray-900">Checkout</h2>
               <button onClick={() => setSelectedProduct(null)} className="text-gray-400 hover:text-gray-900">✕</button>
            </div>
            
            <div className="flex gap-6 mb-10 p-4 bg-gray-50 rounded-3xl">
               <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-inner">
                  <img src={selectedProduct.imageUrl || `https://source.unsplash.com/featured/?${selectedProduct.category},fresh`} className="w-full h-full object-cover" />
               </div>
               <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedProduct.name}</h3>
                  <p className="text-primary-600 font-bold">{formatRs(selectedProduct.priceRs)} per kg</p>
                  <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase">≈ {selectedProduct.price} ETH</p>
               </div>
            </div>

            <form onSubmit={handleBuy} className="space-y-8">
              <div className="space-y-4">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 block">How many kg needed?</label>
                <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-2xl border border-gray-100">
                   <button 
                    type="button"
                    onClick={() => setBuyQuantity(Math.max(1, buyQuantity - 1))}
                    className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-xl font-bold shadow-sm hover:bg-gray-100"
                   >-</button>
                   <input 
                    type="number" 
                    value={buyQuantity}
                    onChange={(e) => setBuyQuantity(Math.min(selectedProduct.stock, Math.max(1, parseInt(e.target.value) || 1)))}
                    className="grow text-center bg-transparent font-black text-2xl outline-none"
                   />
                   <button 
                    type="button"
                    onClick={() => setBuyQuantity(Math.min(selectedProduct.stock, buyQuantity + 1))}
                    className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-xl font-bold shadow-sm hover:bg-gray-100"
                   >+</button>
                </div>
              </div>

              <div className="p-8 bg-primary-600 rounded-[2rem] text-white flex justify-between items-center shadow-xl shadow-primary-500/30">
                 <div>
                    <p className="text-primary-100 text-[10px] font-bold uppercase tracking-widest mb-1">Total Payment</p>
                    <p className="text-3xl font-black">{formatRs(selectedProduct.priceRs * buyQuantity)}</p>
                    <p className="text-[10px] text-primary-100 font-bold opacity-80 uppercase tracking-widest">(≈ {(selectedProduct.price * buyQuantity).toFixed(4)} ETH)</p>
                 </div>
                 <ArrowRight className="w-8 h-8 text-primary-100" />
              </div>

              <div className="flex gap-4">
                 <button type="submit" className="btn-primary grow py-5 text-xl">Confirm & Lock Funds</button>
                 <button type="button" onClick={() => setSelectedProduct(null)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;
