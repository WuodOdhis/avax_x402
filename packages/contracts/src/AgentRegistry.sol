// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// AgentRegistry allows owners to register AI agents with metadata and maintain a simple reputation score.
contract AgentRegistry {
    struct Agent {
        address owner;
        string metadataURI;
        bytes32 metadataHash;
        uint256 reputation;
    }

    mapping(bytes32 => Agent) public agents;
    event AgentRegistered(bytes32 indexed agentId, address owner, string metadataURI, bytes32 metadataHash);
    event ReputationUpdated(bytes32 indexed agentId, uint256 newReputation);

    function registerAgent(bytes32 agentId, string calldata metadataURI, bytes32 metadataHash) external {
        require(agents[agentId].owner == address(0), "Already registered");
        agents[agentId] = Agent(msg.sender, metadataURI, metadataHash, 0);
        emit AgentRegistered(agentId, msg.sender, metadataURI, metadataHash);
    }

    function updateReputation(bytes32 agentId, uint256 newRep) external {
        require(msg.sender == agents[agentId].owner, "Not owner");
        agents[agentId].reputation = newRep;
        emit ReputationUpdated(agentId, newRep);
    }

    function getMetadataURI(bytes32 agentId) external view returns (string memory) {
        return agents[agentId].metadataURI;
    }
}


