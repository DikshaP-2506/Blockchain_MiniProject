import { useState, useEffect } from 'react';
import { ethers } from 'ethers';

export const useWallet = () => {
  const [account, setAccount] = useState(null);
  const [balance, setBalance] = useState('0');
  const [error, setError] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [role, setRole] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (address) => {
    try {
      const res = await fetch(`http://localhost:5000/api/auth/user/${address}`);
      if (!res.ok) {
         setLoading(false);
         return;
      }
      const data = await res.json();
      setRole(data.role);
      setProfile(data.profile);
    } catch (err) {
      console.error('Profile fetch failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      setError('Please install MetaMask');
      setLoading(false);
      return;
    }

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const addr = accounts[0];
      setAccount(addr);
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const balance = await provider.getBalance(addr);
      setBalance(ethers.formatEther(balance));

      const network = await provider.getNetwork();
      setChainId(network.chainId);

      await fetchProfile(addr);

      // Check if on Sepolia
      if (network.chainId !== 11155111n) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0xaa36a7' }], 
          });
        } catch (switchError) {
          setError('Please switch to Sepolia Testnet');
        }
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        // Initial check for existing connection
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            setAccount(accounts[0]);
            await fetchProfile(accounts[0]);
          } else {
            setLoading(false);
          }
        } catch (err) {
          console.error(err);
          setLoading(false);
        }

        window.ethereum.on('accountsChanged', (accounts) => {
          const addr = accounts[0] || null;
          setAccount(addr);
          if (addr) fetchProfile(addr);
          else {
            setRole(null);
            setProfile(null);
            setLoading(false);
          }
        });
        window.ethereum.on('chainChanged', () => {
          window.location.reload();
        });
      } else {
        setLoading(false);
      }
    };
    init();
  }, []);

  return { account, balance, error, chainId, role, profile, loading, connectWallet, setRole, setProfile };
};
