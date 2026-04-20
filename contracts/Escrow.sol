// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

contract Escrow {
    enum State { LOCKED, SHIPPED, DELIVERED, COMPLETE, DISPUTED }

    address public vendor;
    address public supplier;
    uint256 public orderId;
    bytes32 public orderHash;
    uint256 public amount;
    State public state;
    
    bytes32 public proofHash;
    uint256 public deliveryTimestamp;

    event DeliveryConfirmed(bytes32 proofHash, uint256 timestamp);
    event FundsReleased(address to, uint256 amount);

    modifier onlyVendor() {
        require(msg.sender == vendor, "Only vendor can call");
        _;
    }

    constructor(
        address _vendor,
        address _supplier,
        uint256 _orderId,
        bytes32 _orderHash
    ) payable {
        vendor = _vendor;
        supplier = _supplier;
        orderId = _orderId;
        orderHash = _orderHash;
        amount = msg.value;
        state = State.LOCKED;
    }

    function markAsShipped() external {
        require(msg.sender == supplier, "Only supplier can call");
        require(state == State.LOCKED, "Invalid state");
        state = State.SHIPPED;
    }

    function confirmDelivery(bytes32 _proofHash) external onlyVendor {
        require(state == State.SHIPPED || state == State.LOCKED, "Invalid state");
        
        proofHash = _proofHash;
        deliveryTimestamp = block.timestamp;
        state = State.DELIVERED;

        (bool success, ) = supplier.call{value: amount}("");
        require(success, "Transfer failed");

        state = State.COMPLETE;
        emit DeliveryConfirmed(_proofHash, block.timestamp);
        emit FundsReleased(supplier, amount);
    }

    function getStatus() external view returns (State) {
        return state;
    }

    function getDetails() external view returns (
        address _vendor,
        address _supplier,
        uint256 _orderId,
        bytes32 _orderHash,
        uint256 _amount,
        State _state
    ) {
        return (vendor, supplier, orderId, orderHash, amount, state);
    }
}
