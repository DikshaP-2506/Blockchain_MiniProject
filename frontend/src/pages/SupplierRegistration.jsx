import React from 'react';
import axios from 'axios';
import { User, Mail, Briefcase } from 'lucide-react';
import { ethers } from 'ethers';
import { useContract } from '../hooks/useContract';

const SupplierRegistration = ({ account, onRegistered }) => {
  const registryContract = useContract('SupplierRegistry');

  const handleRegister = async (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const regData = {
      name: data.get('name'),
      email: data.get('email'),
      businessName: data.get('business'),
      walletAddress: account,
      role: 'supplier'
    };

    try {
      // 1. On-chain registration
      if (registryContract) {
         try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const contractWithSigner = registryContract.connect(signer);
            
            const idHash = ethers.keccak256(ethers.toUtf8Bytes(regData.businessName));
            const tx = await contractWithSigner.registerSupplier(idHash);
            await tx.wait();
         } catch (chainErr) {
            console.error('Blockchain registration failed:', chainErr);
         }
      }

      // 2. DB registration
      const res = await axios.post('http://localhost:5000/api/auth/register', regData);
      onRegistered(res.data.profile, 'supplier');
      alert('Supplier account created successfully!');
    } catch (err) {
      alert('Registration failed: ' + err.response?.data || err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-20 px-6">
      <div className="premium-card p-10 border-t-4 border-t-primary-600">
        <div className="mb-10 text-center">
           <h2 className="text-4xl font-black text-gray-900 mb-2">Supplier Signup</h2>
           <p className="text-gray-500 font-medium">Join the network to list your harvest and secure payments.</p>
        </div>
        
        <form onSubmit={handleRegister} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
            <div className="relative">
               <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="name" required className="input-field pl-12" placeholder="e.g. Farmer Bob" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative">
               <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="email" type="email" required className="input-field pl-12" placeholder="bob@farm.com" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Farm / Business Name</label>
            <div className="relative">
               <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="business" required className="input-field pl-12" placeholder="e.g. Sunrise Organic Farms" />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-5 text-xl shadow-2xl shadow-primary-500/30">
            Register as Supplier
          </button>
        </form>
      </div>
    </div>
  );
};

export default SupplierRegistration;
