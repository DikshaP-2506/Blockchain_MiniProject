// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

import "./Escrow.sol";

contract EscrowFactory {
    mapping(uint256 => address) public orderToEscrow;
    uint256 public orderCount;

    event OrderCreated(uint256 indexed orderId, address escrowAddress, address vendor, address supplier, uint256 amount);

    function createOrder(address _supplier, bytes32 _orderHash) external payable returns (address) {
        require(msg.value > 0, "Amount must be greater than zero");
        
        orderCount++;
        Escrow newEscrow = new Escrow{value: msg.value}(
            msg.sender,
            _supplier,
            orderCount,
            _orderHash
        );

        orderToEscrow[orderCount] = address(newEscrow);
        
        emit OrderCreated(orderCount, address(newEscrow), msg.sender, _supplier, msg.value);
        
        return address(newEscrow);
    }

    function getEscrow(uint256 _orderId) external view returns (address) {
        return orderToEscrow[_orderId];
    }
}
