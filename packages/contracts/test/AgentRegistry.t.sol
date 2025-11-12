// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../src/AgentRegistry.sol";

// Minimal Foundry tests without external libraries to avoid extra setup.
contract AgentRegistryTest {
    AgentRegistry private registry;

    function setUp() public {
        registry = new AgentRegistry();
    }

    function testRegisterAndUpdate() public {
        registry = new AgentRegistry();
        bytes32 agentId = keccak256(abi.encodePacked("agent1"));
        bytes32 metaHash = keccak256(abi.encodePacked("meta1"));
        registry.registerAgent(agentId, "ipfs://metadata1", metaHash);
        (address owner, string memory metadataURI, bytes32 storedHash, uint256 reputation) = registry.agents(agentId);
        require(owner == address(this), "owner mismatch");
        require(keccak256(bytes(metadataURI)) == keccak256(bytes("ipfs://metadata1")), "metadata mismatch");
        require(storedHash == metaHash, "metadata hash mismatch");
        require(reputation == 0, "reputation mismatch");

        registry.updateReputation(agentId, 42);
        (, , , uint256 newRep) = registry.agents(agentId);
        require(newRep == 42, "rep not updated");
    }

    function testCannotDoubleRegister() public {
        registry = new AgentRegistry();
        bytes32 agentId = keccak256(abi.encodePacked("agent1"));
        registry.registerAgent(agentId, "m1", bytes32(uint256(1)));
        bool reverted = false;
        try registry.registerAgent(agentId, "m2", bytes32(uint256(2))) {
            // should revert
        } catch {
            reverted = true;
        }
        require(reverted, "expected revert on double register");
    }

    // Helper to simulate a non-owner caller via an external contract
    function testOnlyOwnerCanUpdate() public {
        registry = new AgentRegistry();
        bytes32 agentId = keccak256(abi.encodePacked("agent1"));
        registry.registerAgent(agentId, "m1", bytes32(uint256(1)));
        Updater u = new Updater();
        bool reverted = false;
        try u.callUpdate(registry, agentId, 1) {
            // should revert
        } catch {
            reverted = true;
        }
        require(reverted, "expected revert when non-owner updates");
    }
}

contract Updater {
    function callUpdate(AgentRegistry registry, bytes32 agentId, uint256 rep) external {
        registry.updateReputation(agentId, rep);
    }
}


