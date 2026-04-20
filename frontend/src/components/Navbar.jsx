import React from 'react';
import { ShoppingCart, User, Wallet, History } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = ({ account, balance, connectWallet }) => {
  return (
    <nav className="glass-nav px-6 py-4">
      <div className="max-auto max-w-7xl flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-primary-600 p-2 rounded-lg">
            <ShoppingCart className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">GreenChain <span className="text-primary-600">B2B</span></span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          <Link to="/vendor" className="text-gray-600 hover:text-primary-600 transition-colors">Vendor View</Link>
          <Link to="/supplier" className="text-gray-600 hover:text-primary-600 transition-colors">Supplier View</Link>
          <Link to="/history" className="text-gray-600 hover:text-primary-600 transition-colors">History</Link>
        </div>

        <div className="flex items-center gap-4">
          {account ? (
            <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 px-4 py-2 rounded-xl">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Balance</p>
                <p className="text-sm font-bold text-gray-900">{parseFloat(balance).toFixed(4)} ETH</p>
              </div>
              <div className="h-8 w-px bg-gray-200 hidden sm:block"></div>
              <div className="flex flex-col">
                <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Wallet</p>
                <p className="text-sm font-bold text-primary-700">{account.slice(0, 6)}...{account.slice(-4)}</p>
              </div>
            </div>
          ) : (
            <button onClick={connectWallet} className="btn-primary flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Connect MetaMask
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
