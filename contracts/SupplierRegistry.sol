// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

contract SupplierRegistry {
    struct SupplierRecord {
        bytes32 identityHash;
        bool verified;
        uint256 registeredAt;
    }

    mapping(address => SupplierRecord) public suppliers;
    address public owner;

    event SupplierRegistered(address indexed supplier, bytes32 identityHash, uint256 timestamp);

    constructor() {
        owner = msg.sender;
    }

    function registerSupplier(bytes32 _identityHash) external {
        require(suppliers[msg.sender].registeredAt == 0, "Supplier already registered");
        
        suppliers[msg.sender] = SupplierRecord({
            identityHash: _identityHash,
            verified: true, // Auto-verified for this specific demo as per plan
            registeredAt: block.timestamp
        });

        emit SupplierRegistered(msg.sender, _identityHash, block.timestamp);
    }

    function isVerified(address _supplier) external view returns (bool) {
        return suppliers[_supplier].verified;
    }
}
