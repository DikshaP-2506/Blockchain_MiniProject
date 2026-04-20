import { useMemo } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES } from '../config/contractAddresses';

// Placeholder ABIs - Normally imported from JSON
const REGISTRY_ABI = ["function registerSupplier(bytes32 _identityHash) external", "function isVerified(address _supplier) external view returns (bool)"];
const FACTORY_ABI = [
  "function createOrder(address _supplier, bytes32 _orderHash) external payable returns (address)", 
  "function getEscrow(uint256 _orderId) external view returns (address)",
  "event OrderCreated(uint256 indexed orderId, address escrowAddress, address vendor, address supplier, uint256 amount)"
];
const ESCROW_ABI = ["function confirmDelivery(bytes32 _proofHash) external", "function getStatus() external view returns (uint8)", "function getDetails() external view returns (address, address, uint256, bytes32, uint256, uint8)"];

export const useContract = (contractName, address = null) => {
  const contract = useMemo(() => {
    if (!window.ethereum) return null;
    
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = provider.getSigner();
    
    const targetAddress = address || CONTRACT_ADDRESSES[contractName];
    if (!targetAddress) return null;

    let abi;
    if (contractName === 'SupplierRegistry') abi = REGISTRY_ABI;
    else if (contractName === 'EscrowFactory') abi = FACTORY_ABI;
    else abi = ESCROW_ABI;

    return new ethers.Contract(targetAddress, abi, signer);
  }, [contractName, address]);

  return contract;
};
