// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title MultiElectionVoting
 * @dev Smart contract for blockchain-based voting system with multiple elections support
 */
contract Voting {
    mapping(address => bool) public isAdmin;
    address[] public adminList;

    struct Election {
        string title;
        string name;
        string description;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
        uint256 candidateCount;
        uint256 totalVotes;
        address creator;
        mapping(uint256 => Candidate) candidates;
        mapping(address => bool) hasVoted;
        mapping(address => bool) isEligibleVoter;
    }

    struct Candidate {
        string name;
        uint256 voteCount;
        bool exists;
    }

    mapping(uint256 => Election) public elections;
    uint256 public electionCount;

    event AdminAdded(address admin);
    event AdminRemoved(address admin);
    event ElectionCreated(
        uint256 electionId,
        string title,
        string name,
        string description,
        uint256 startTime,
        uint256 endTime,
        address creator
    );
    event CandidateAdded(uint256 electionId, uint256 candidateId, string name);
    event VoteCast(uint256 electionId, address voter, uint256 candidateId);
    event VoterRegistered(uint256 electionId, address voter);

    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "Only admin can perform this action");
        _;
    }

    modifier validElection(uint256 _electionId) {
        require(_electionId < electionCount, "Election does not exist");
        _;
    }

    modifier electionInProgress(uint256 _electionId) {
        Election storage election = elections[_electionId];
        require(election.isActive, "Election is not active");
        require(
            block.timestamp >= election.startTime,
            "Election has not started yet"
        );
        require(block.timestamp <= election.endTime, "Election has ended");
        _;
    }

    constructor() {
        isAdmin[msg.sender] = true;
        adminList.push(msg.sender);
        electionCount = 0;

        emit AdminAdded(msg.sender);
    }

    /**
     * @dev Add a new admin
     * @param _admin Address to add as admin
     */
    function addAdmin(address _admin) external onlyAdmin {
        require(!isAdmin[_admin], "Address is already an admin");
        require(_admin != address(0), "Cannot add zero address as admin");

        isAdmin[_admin] = true;
        adminList.push(_admin);

        emit AdminAdded(_admin);
    }

    /**
     * @dev Remove an admin
     * @param _admin Address to remove from admin
     */
    function removeAdmin(address _admin) external onlyAdmin {
        require(isAdmin[_admin], "Address is not an admin");
        require(adminList.length > 1, "Cannot remove the last admin");

        isAdmin[_admin] = false;

        for (uint256 i = 0; i < adminList.length; i++) {
            if (adminList[i] == _admin) {
                adminList[i] = adminList[adminList.length - 1];
                adminList.pop();
                break;
            }
        }

        emit AdminRemoved(_admin);
    }

    /**
     * @dev Create a new election
     * @param _title Title of the election
     * @param _name Short name of the election
     * @param _description Description of the election
     * @param _startTime Start time (Unix timestamp)
     * @param _endTime End time (Unix timestamp)
     */
    function createElection(
        string memory _title,
        string memory _name,
        string memory _description,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyAdmin returns (uint256) {
        require(bytes(_title).length > 0, "Election title cannot be empty");
        require(bytes(_name).length > 0, "Election name cannot be empty");
        require(_endTime > _startTime, "End time must be after start time");
        require(
            _startTime >= block.timestamp - 300,
            "Start time cannot be more than 5 minutes in the past"
        );

        uint256 electionId = electionCount++;
        Election storage newElection = elections[electionId];

        newElection.title = _title;
        newElection.name = _name;
        newElection.description = _description;
        newElection.startTime = _startTime;
        newElection.endTime = _endTime;
        newElection.isActive = true;
        newElection.candidateCount = 0;
        newElection.totalVotes = 0;
        newElection.creator = msg.sender;

        emit ElectionCreated(
            electionId,
            _title,
            _name,
            _description,
            _startTime,
            _endTime,
            msg.sender
        );

        return electionId;
    }

    /**
     * @dev Add a candidate to an election
     * @param _electionId ID of the election
     * @param _name Name of the candidate
     */
    function addCandidate(
        uint256 _electionId,
        string memory _name
    ) external onlyAdmin validElection(_electionId) {
        Election storage election = elections[_electionId];
        require(
            block.timestamp < election.startTime,
            "Cannot add candidates after election has started"
        );
        require(bytes(_name).length > 0, "Candidate name cannot be empty");

        uint256 candidateId = election.candidateCount++;
        election.candidates[candidateId] = Candidate({
            name: _name,
            voteCount: 0,
            exists: true
        });

        emit CandidateAdded(_electionId, candidateId, _name);
    }

    /**
     * @dev Register a voter for an election
     * @param _electionId ID of the election
     * @param _voter Address of the voter to register
     */
    function registerVoter(
        uint256 _electionId,
        address _voter
    ) external onlyAdmin validElection(_electionId) {
        Election storage election = elections[_electionId];
        require(
            !election.isEligibleVoter[_voter],
            "Voter is already registered"
        );

        election.isEligibleVoter[_voter] = true;
        emit VoterRegistered(_electionId, _voter);
    }

    /**
     * @dev Cast a vote for a candidate in an election
     * @param _electionId ID of the election
     * @param _candidateId ID of the candidate
     */
    function vote(
        uint256 _electionId,
        uint256 _candidateId
    ) external validElection(_electionId) electionInProgress(_electionId) {
        Election storage election = elections[_electionId];
        require(
            election.isEligibleVoter[msg.sender],
            "You are not eligible to vote in this election"
        );
        require(
            !election.hasVoted[msg.sender],
            "You have already voted in this election"
        );
        require(_candidateId < election.candidateCount, "Invalid candidate ID");
        require(
            election.candidates[_candidateId].exists,
            "Candidate does not exist"
        );

        election.hasVoted[msg.sender] = true;
        election.candidates[_candidateId].voteCount++;
        election.totalVotes++;

        emit VoteCast(_electionId, msg.sender, _candidateId);
    }

    /**
     * @dev Get election information
     * @param _electionId ID of the election
     */
    function getElectionInfo(
        uint256 _electionId
    )
        external
        view
        validElection(_electionId)
        returns (
            string memory title,
            string memory name,
            string memory description,
            uint256 startTime,
            uint256 endTime,
            bool isActive,
            uint256 candidateCount,
            uint256 totalVotes,
            address creator
        )
    {
        Election storage election = elections[_electionId];
        return (
            election.title,
            election.name,
            election.description,
            election.startTime,
            election.endTime,
            election.isActive,
            election.candidateCount,
            election.totalVotes,
            election.creator
        );
    }

    /**
     * @dev Get candidate information
     * @param _electionId ID of the election
     * @param _candidateId ID of the candidate
     */
    function getCandidate(
        uint256 _electionId,
        uint256 _candidateId
    )
        external
        view
        validElection(_electionId)
        returns (string memory name, uint256 voteCount)
    {
        Election storage election = elections[_electionId];
        require(_candidateId < election.candidateCount, "Invalid candidate ID");

        Candidate storage candidate = election.candidates[_candidateId];
        return (candidate.name, candidate.voteCount);
    }

    /**
     * @dev Check if an address is eligible to vote in an election
     * @param _electionId ID of the election
     * @param _voter Address to check
     */
    function isVoterEligible(
        uint256 _electionId,
        address _voter
    ) external view validElection(_electionId) returns (bool) {
        return elections[_electionId].isEligibleVoter[_voter];
    }

    /**
     * @dev Check if an address has voted in an election
     * @param _electionId ID of the election
     * @param _voter Address to check
     */
    function hasVoterVoted(
        uint256 _electionId,
        address _voter
    ) external view validElection(_electionId) returns (bool) {
        return elections[_electionId].hasVoted[_voter];
    }

    /**
     * @dev Get all admin addresses
     */
    function getAdmins() external view returns (address[] memory) {
        return adminList;
    }

    /**
     * @dev Get basic election info for listing (without mappings)
     * @param _electionId ID of the election
     */
    function getElectionBasicInfo(
        uint256 _electionId
    )
        external
        view
        validElection(_electionId)
        returns (
            string memory title,
            string memory name,
            uint256 startTime,
            uint256 endTime,
            bool isActive,
            uint256 candidateCount,
            uint256 totalVotes
        )
    {
        Election storage election = elections[_electionId];
        return (
            election.title,
            election.name,
            election.startTime,
            election.endTime,
            election.isActive,
            election.candidateCount,
            election.totalVotes
        );
    }
}
