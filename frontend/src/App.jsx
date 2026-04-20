import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useWallet } from './hooks/useWallet';
import Navbar from './components/Navbar';
import VendorDashboard from './pages/VendorDashboard';
import SupplierDashboard from './pages/SupplierDashboard';
import QRScanner from './pages/QRScanner';
import VendorRegistration from './pages/VendorRegistration';
import SupplierRegistration from './pages/SupplierRegistration';
import { Truck, Store } from 'lucide-react';

const Landing = ({ onSelectRole }) => (
  <div className="flex flex-col items-center justify-center min-h-[90vh] text-center px-6 relative overflow-hidden">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-primary-100/20 blur-[100px] rounded-full -z-10"></div>
    
    <div className="bg-white/40 backdrop-blur-md p-4 rounded-3xl border border-white/50 mb-12 shadow-sm animate-bounce">
      <div className="bg-primary-600 p-6 rounded-2xl text-white shadow-xl shadow-primary-500/30">
         <ShoppingCart size={40} />
      </div>
    </div>
    
    <h1 className="text-6xl md:text-7xl font-black text-gray-900 mb-8 max-w-4xl tracking-tighter leading-[1.1]">
      The Next Generation of <br/>
      <span className="text-primary-600 bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-primary-800">Fresh Supply Chains</span>
    </h1>
    
    <p className="text-xl md:text-2xl text-gray-500 mb-14 max-w-2xl leading-relaxed font-medium">
      Secure, transparent B2B escrow for organic produce. <br className="hidden md:block"/>
      Choose your portal to begin.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
      <button 
        onClick={() => onSelectRole('supplier')}
        className="premium-card p-10 text-center hover:border-primary-300 group bg-white/60 backdrop-blur-sm"
      >
        <div className="bg-primary-50 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
          <Store className="text-primary-600 w-10 h-10" />
        </div>
        <h3 className="text-3xl font-black mb-2 text-gray-900">Supplier Portal</h3>
        <p className="text-gray-500 font-medium">List harvest & manage orders</p>
      </button>

      <button 
        onClick={() => onSelectRole('vendor')}
        className="premium-card p-10 text-center hover:border-orange-300 group bg-white/60 backdrop-blur-sm"
      >
        <div className="bg-orange-50 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
          <Truck className="text-orange-500 w-10 h-10" />
        </div>
        <h3 className="text-3xl font-black mb-2 text-gray-900">Vendor Market</h3>
        <p className="text-gray-500 font-medium">Browse & procure via Escrow</p>
      </button>
    </div>
    
    <div className="mt-16 flex items-center gap-10 text-gray-400 font-bold uppercase tracking-widest text-xs">
       <span>Verify via QR</span>
       <div className="w-1.5 h-1.5 bg-gray-200 rounded-full"></div>
       <span>Escrow Locked</span>
       <div className="w-1.5 h-1.5 bg-gray-200 rounded-full"></div>
       <span>Sepolia Testnet</span>
    </div>
  </div>
);

const ConnectChoice = ({ role, connectWallet, error, onBack }) => (
  <div className="flex flex-col items-center justify-center min-h-[80vh] text-center px-6">
    <div className={`p-6 rounded-[2.5rem] mb-8 bg-white shadow-premium border border-gray-50`}>
       {role === 'supplier' ? <Store size={64} className="text-primary-600" /> : <Truck size={64} className="text-orange-500" />}
    </div>
    <h2 className="text-5xl font-black text-gray-900 mb-4 tracking-tight uppercase">
      {role} <span className="text-gray-300">Authentication</span>
    </h2>
    <p className="text-xl text-gray-500 mb-12 max-w-md">Connect your MetaMask wallet to access your {role} profile and dashboard.</p>
    
    {error && (
      <div className="mb-8 px-6 py-3 bg-red-50 text-red-600 rounded-2xl font-bold text-sm border border-red-100">
         ⚠️ {error}
      </div>
    )}

    <button onClick={connectWallet} className="btn-primary px-12 py-5 text-xl hover:scale-105 active:scale-95 shadow-2xl">
      <Wallet className="w-6 h-6" />
      Connect to {role === 'supplier' ? 'Supplier' : 'Vendor'} Portal
    </button>
    
    <button onClick={onBack} className="mt-8 text-gray-400 font-bold hover:text-gray-900 transition-colors uppercase tracking-widest text-xs">
       ← Select different role
    </button>
  </div>
);
import { ShoppingCart, Wallet } from 'lucide-react';

function App() {
  const { account, balance, connectWallet, error, role, profile, loading, setRole, setProfile } = useWallet();
  const [viewRole, setViewRole] = React.useState(null); // The portal the user is TRYING to enter

  const handleRegistered = (profile, role) => {
    setProfile(profile);
    setRole(role);
    setViewRole(role);
  };

  React.useEffect(() => {
    if (role && !viewRole) {
      setViewRole(role);
    }
  }, [role, viewRole]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#fcfcfc]">
       <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-16 w-16 border-[3px] border-primary-50 border-t-primary-600"></div>
          <p className="text-xs font-bold text-primary-600 uppercase tracking-widest animate-pulse">Syncing Blockchain Profile...</p>
       </div>
    </div>
  );

  // Flow Logic
  const renderContent = () => {
    // 1. Role selection first
    if (!viewRole) {
      return <Landing onSelectRole={setViewRole} />;
    }

    // 2. Connect wallet for that role
    if (!account) {
      return <ConnectChoice role={viewRole} connectWallet={connectWallet} error={error} onBack={() => setViewRole(null)} />;
    }

    // 3. Once connected, handle role-based navigation and registration
    return (
      <Routes>
        <Route path="/" element={
           role === viewRole ? (role === 'supplier' ? <SupplierDashboard account={account} /> : <VendorDashboard account={account} />) :
           !role ? (viewRole === 'supplier' ? <SupplierRegistration account={account} onRegistered={handleRegistered} /> : <VendorRegistration account={account} onRegistered={handleRegistered} />) :
           <div className="py-32 text-center p-6">
              <div className="max-w-xl mx-auto premium-card p-12 border-t-4 border-t-red-500">
                <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">RESTRICTED ACCESS</h2>
                <p className="text-lg text-gray-500 mb-8 leading-relaxed">
                  Your wallet is registered as a <span className="text-primary-600 font-bold uppercase">{role}</span>. 
                  You cannot access the {viewRole} portal with this account.
                </p>
                <button onClick={() => setViewRole(null)} className="btn-secondary w-full">Back to Role Selection</button>
              </div>
           </div>
        } />
        
        {/* Helper routes for navigation links */}
        <Route path="/supplier" element={
          role === 'supplier' ? <SupplierDashboard account={account} /> : 
          (!role && viewRole === 'supplier') ? <SupplierRegistration account={account} onRegistered={handleRegistered} /> :
          <div className="py-20 text-center font-bold text-red-500">Access Denied: Wrong Role.</div>
        } />
        
        <Route path="/vendor" element={
          role === 'vendor' ? <VendorDashboard account={account} /> :
          (!role && viewRole === 'vendor') ? <VendorRegistration account={account} onRegistered={handleRegistered} /> :
          <div className="py-20 text-center font-bold text-red-500">Access Denied: Wrong Role.</div>
        } />

        <Route path="/verify" element={<QRScanner account={account} />} />
        <Route path="/history" element={<div className="p-20 text-center text-gray-400">Transaction History arriving soon...</div>} />
      </Routes>
    );
  };

  return (
    <Router>
      <div className="min-h-screen bg-[#fcfcfc]">
        <Navbar account={account} balance={balance} connectWallet={connectWallet} />
        <main>{renderContent()}</main>

        <footer className="py-12 border-t border-gray-100 text-center">
           <p className="text-gray-400 text-sm">© 2026 GreenChain B2B. Secured by Ethereum.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
