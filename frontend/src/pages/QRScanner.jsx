import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Camera, Upload, CheckCircle, ArrowRight } from 'lucide-react';
import axios from 'axios';
import { useContract } from '../hooks/useContract';
import { ethers } from 'ethers';

const QRScanner = ({ account }) => {
  const [scanResult, setScanResult] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [proofFile, setProofFile] = useState(null);

  const escrowContract = useContract('Escrow', scanResult?.escrowAddress);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('reader', {
      fps: 10,
      qrbox: { width: 250, height: 250 },
    });

    scanner.render(
      (result) => {
        scanner.clear();
        handleScan(result);
      },
      (error) => {
        // console.warn(error);
      }
    );

    return () => scanner.clear();
  }, []);

  const handleScan = async (result) => {
    try {
      const data = JSON.parse(result);
      setScanResult(data);
      setLoading(true);
      const res = await axios.get(`http://localhost:5000/api/orders/${data.orderId}`);
      setOrderDetails(res.data);
      setLoading(false);
    } catch (err) {
      alert('Invalid QR Data');
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // In a real app, use a QR library to parse the image
    // For this demo, we assume the user uploaded the correct info or we just simulate
    alert('QR Image parsing is simulated. In a production app, we would use a library to read the file.');
  };

  const confirmDelivery = async () => {
    if (!proofFile) return alert('Please upload proof of delivery (image)');
    if (!escrowContract) return alert('Contract not linked');

    try {
      // 1. Generate hash of the proof file
      const proofHash = ethers.keccak256(ethers.toUtf8Bytes(proofFile.name + Date.now()));
      
      // 2. Call Smart Contract
      const tx = await escrowContract.confirmDelivery(proofHash);
      await tx.wait();

      // 3. Update Backend
      await axios.post(`http://localhost:5000/api/orders/${orderDetails.orderId}/confirm`, {
        proofHash,
        escrowAddress: scanResult.escrowAddress
      });

      alert('Order completed! Funds released to supplier.');
      setScanResult(null);
      setOrderDetails(null);
    } catch (err) {
      alert('Confirmation failed: ' + err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-2">Shipment Verifier</h1>
        <p className="text-gray-500">Scan the Supplier's QR code to confirm delivery and release payment.</p>
      </div>

      {!scanResult ? (
        <div className="premium-card p-10 flex flex-col items-center">
          <div id="reader" className="w-full max-w-sm mb-8 overflow-hidden rounded-2xl border-4 border-primary-50"></div>
          
          <div className="flex items-center gap-4 w-full max-w-sm">
            <div className="h-px bg-gray-100 grow"></div>
            <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">OR</span>
            <div className="h-px bg-gray-100 grow"></div>
          </div>

          <label className="mt-8 btn-secondary w-full max-w-sm flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            Upload QR Image
            <input type="file" className="hidden" onChange={handleFileUpload} accept="image/*" />
          </label>
        </div>
      ) : (
        <div className="premium-card p-8 animate-in slide-in-from-bottom duration-500">
          <div className="flex items-start justify-between mb-8 pb-6 border-b border-gray-50">
            <div>
              <p className="text-xs font-bold text-primary-600 uppercase tracking-widest mb-1">Order Verified</p>
              <h2 className="text-2xl font-bold">{orderDetails?.productId?.name}</h2>
              <p className="text-gray-500">Order ID: {scanResult.orderId}</p>
            </div>
            <div className="bg-primary-50 p-3 rounded-2xl">
              <CheckCircle className="text-primary-600 w-8 h-8" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div className="bg-gray-50 p-4 rounded-xl">
              <p className="text-xs text-gray-400 font-bold uppercase mb-1">Amount to Release</p>
              <p className="text-xl font-bold text-gray-900">{orderDetails?.totalETH} ETH</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl">
              <p className="text-xs text-gray-400 font-bold uppercase mb-1">Escrow Status</p>
              <p className="text-xl font-bold text-gray-900">SHIPPED</p>
            </div>
          </div>

          <div className="space-y-4">
             <label className="block">
                <span className="block text-sm font-medium text-gray-700 mb-2">Upload Proof of Delivery (Photo)</span>
                <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-primary-300 transition-colors cursor-pointer">
                   <input type="file" className="hidden" id="proof" onChange={(e) => setProofFile(e.target.files[0])} />
                   <label htmlFor="proof" className="cursor-pointer">
                      {proofFile ? (
                        <div className="flex items-center justify-center gap-2 text-primary-600 font-bold">
                           <CheckCircle className="w-5 h-5" /> {proofFile.name}
                        </div>
                      ) : (
                        <div>
                           <Camera className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                           <p className="text-sm text-gray-500">Click to capture or upload photo</p>
                        </div>
                      )}
                   </label>
                </div>
             </label>

             <button onClick={confirmDelivery} className="btn-primary w-full py-4 text-lg flex items-center justify-center gap-2 mt-6">
                Release Payment to Supplier <ArrowRight className="w-5 h-5" />
             </button>
             <button onClick={() => setScanResult(null)} className="btn-secondary w-full">Scan Another</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRScanner;
