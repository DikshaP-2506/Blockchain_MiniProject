import React from 'react';
import axios from 'axios';
import { User, Mail, Briefcase } from 'lucide-react';

const VendorRegistration = ({ account, onRegistered }) => {
  const handleRegister = async (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const regData = {
      name: data.get('name'),
      email: data.get('email'),
      businessName: data.get('business'),
      walletAddress: account,
      role: 'vendor'
    };

    try {
      const res = await axios.post('http://localhost:5000/api/auth/register', regData);
      onRegistered(res.data.profile, 'vendor');
      alert('Vendor account created successfully!');
    } catch (err) {
      alert('Registration failed: ' + err.response?.data || err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-20 px-6">
      <div className="premium-card p-10">
        <div className="mb-10 text-center">
           <h2 className="text-4xl font-black text-gray-900 mb-2">Vendor Signup</h2>
           <p className="text-gray-500 font-medium">Join the marketplace to source fresh produce directly.</p>
        </div>
        
        <form onSubmit={handleRegister} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Contact Name</label>
            <div className="relative">
               <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="name" required className="input-field pl-12" placeholder="e.g. John Doe" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
            <div className="relative">
               <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="email" type="email" required className="input-field pl-12" placeholder="john@grocery.com" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Company / Store Name</label>
            <div className="relative">
               <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
               <input name="business" required className="input-field pl-12" placeholder="e.g. Green Valley Organics" />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-5 text-xl shadow-2xl shadow-primary-500/30">
            Create Vendor Account
          </button>
        </form>
      </div>
    </div>
  );
};

export default VendorRegistration;
