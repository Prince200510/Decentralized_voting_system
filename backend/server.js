require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

// Import enterprise cryptographic modules
const EnterpriseCryptoOrchestrator = require('./src/crypto/EnterpriseCryptoOrchestrator');
const PrivacyLayer = require('./src/crypto/PrivacyLayer');
const ZKProofSystem = require('./src/crypto/ZKProofSystem');
const AdvancedCryptoServices = require('./src/crypto/AdvancedCryptoServices');
const EnhancedVerificationSystem = require('./src/crypto/EnhancedVerificationSystem');
const GDPRComplianceModule = require('./src/crypto/GDPRComplianceModule');
const AdvancedSecurityMonitoring = require('./src/crypto/AdvancedSecurityMonitoring');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const web3 = new Web3(process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:7545');

let votingContract;
let contractAddress;
let adminAccount;

// Initialize enterprise cryptographic services
let enterpriseOrchestrator;
let privacyLayer;
let zkProofSystem;
let advancedCrypto;
let verificationSystem;
let gdprModule;
let securityMonitoring;

async function initializeContract() {
  try {
    const contractPath = path.join(__dirname, '../blockchain/build/contracts/Voting.json');
    
    if (!fs.existsSync(contractPath)) {
      console.error('Contract build file not found. Please compile and deploy the contract first.');
      return;
    }

    const contractData = JSON.parse(fs.readFileSync(contractPath));
    const networkId = await web3.eth.net.getId();
    
    if (!contractData.networks[networkId]) {
      console.error('Contract not deployed on current network. Please deploy the contract first.');
      return;
    }

    contractAddress = contractData.networks[networkId].address;
    votingContract = new web3.eth.Contract(contractData.abi, contractAddress);
    
    const accounts = await web3.eth.getAccounts();
    adminAccount = accounts[0];
    
    console.log('Contract initialized successfully!');
    console.log('Contract Address:', contractAddress);
    console.log('Admin Account:', adminAccount);
    console.log('Available accounts:', accounts.length);

    // Initialize enterprise cryptographic services
    await initializeEnterpriseServices();
    
  } catch (error) {
    console.error('Error initializing contract:', error);
  }
}

async function initializeEnterpriseServices() {
  try {
    console.log('Initializing enterprise cryptographic services...');
    
    // Initialize core services
    privacyLayer = new PrivacyLayer();
    zkProofSystem = new ZKProofSystem();
    advancedCrypto = new AdvancedCryptoServices();
    verificationSystem = new EnhancedVerificationSystem(privacyLayer, zkProofSystem);
    gdprModule = new GDPRComplianceModule();
    securityMonitoring = new AdvancedSecurityMonitoring();
    
    // Initialize the main orchestrator
    enterpriseOrchestrator = new EnterpriseCryptoOrchestrator();
    await enterpriseOrchestrator.initializeEnterpriseServices();
    
    console.log('✅ Enterprise cryptographic services initialized successfully!');
    console.log('✅ Privacy Layer active');
    console.log('✅ ZK Proof System active');
    console.log('✅ Advanced Crypto Services active');
    console.log('✅ Enhanced Verification System active');
    console.log('✅ GDPR Compliance Module active');
    console.log('✅ Security Monitoring active');
    console.log('✅ Enterprise Orchestrator active');
    
  } catch (error) {
    console.error('❌ Error initializing enterprise services:', error);
  }
}

app.get('/api/admin/election-stats', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionCount = await votingContract.methods.electionCount().call();
    const electionCountNumber = Number(electionCount); 
    const elections = [];
    const duplicates = [];
    const titles = {};

    for (let i = 0; i < electionCountNumber; i++) {
      try {
        const electionInfo = await votingContract.methods.getElectionInfo(i).call();
        const election = {
          id: i,
          title: electionInfo[0],
          name: electionInfo[1],
          description: electionInfo[2],
          startTime: Number(electionInfo[3]), 
          endTime: Number(electionInfo[4]), 
          isActive: electionInfo[5],
          candidateCount: Number(electionInfo[6]), 
          totalVotes: Number(electionInfo[7]), 
          creator: electionInfo[8]
        };
        
        elections.push(election);
        
        const titleKey = election.title.toLowerCase();
        if (titles[titleKey]) {
          duplicates.push({
            title: election.title,
            originalId: titles[titleKey],
            duplicateId: i
          });
        } else {
          titles[titleKey] = i;
        }
      } catch (error) {
        console.error(`Error reading election ${i}:`, error);
      }
    }

    res.json({
      success: true,
      totalElections: electionCountNumber, 
      elections: elections,
      duplicates: duplicates,
      hasDuplicates: duplicates.length > 0
    });

  } catch (error) {
    console.error('Error getting election stats:', error);
    res.status(500).json({ error: 'Failed to get election statistics' });
  }
});

app.get('/api/health', async (req, res) => {
  try {
    const response = {
      server: 'running',
      contract: 'unknown',
      admin: 'unknown',
      network: 'unknown'
    };
    
    if (votingContract) {
      response.contract = 'initialized';
      response.contractAddress = contractAddress;
    }
    
    if (adminAccount) {
      response.admin = adminAccount;
      const balance = await web3.eth.getBalance(adminAccount);
      response.adminBalance = web3.utils.fromWei(balance, 'ether') + ' ETH';
    }
    
    const networkId = await web3.eth.net.getId();
    response.network = networkId.toString();
    
    if (votingContract) {
      const electionCount = await votingContract.methods.electionCount().call();
      response.electionCount = Number(electionCount).toString(); 
    }
    
    res.json(response);
  } catch (error) {
    res.status(500).json({ 
      error: 'Health check failed', 
      details: error.message 
    });
  }
});

app.get('/api/election-info', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionId = req.query.id ? parseInt(req.query.id) : 0;
    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const currentTime = Math.floor(Date.now() / 1000);
    
    res.json({
      electionTitle: electionInfo[0],
      electionName: electionInfo[1],
      electionDescription: electionInfo[2],
      startTime: Number(electionInfo[3]), 
      endTime: Number(electionInfo[4]), 
      isActive: electionInfo[5],
      candidateCount: Number(electionInfo[6]), 
      totalVotes: Number(electionInfo[7]), 
      creator: electionInfo[8],
      currentTime: currentTime,
      isLive: electionInfo[5] && currentTime >= Number(electionInfo[3]) && currentTime <= Number(electionInfo[4])
    });
  } catch (error) {
    console.error('Error getting election info:', error);
    res.status(500).json({ error: 'Failed to get election info' });
  }
});

app.get('/api/elections', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionCount = await votingContract.methods.electionCount().call();
    const electionCountNumber = Number(electionCount); 
    const currentTime = Math.floor(Date.now() / 1000);
    
    const elections = [];

    for (let i = 0; i < electionCountNumber; i++) {
      try {
        const electionInfo = await votingContract.methods.getElectionInfo(i).call();
        
        if (electionInfo[0]) { 
          const startTime = Number(electionInfo[3]); 
          const endTime = Number(electionInfo[4]); 
          const isActive = electionInfo[5];
          
          let status = 'not-started';
          if (!isActive) {
            status = 'inactive';
          } else if (currentTime < startTime) {
            status = 'upcoming';
          } else if (currentTime >= startTime && currentTime <= endTime) {
            status = 'live';
          } else if (currentTime > endTime) {
            status = 'ended';
          }
          
          elections.push({
            id: i,
            title: electionInfo[0],
            name: electionInfo[1],
            description: electionInfo[2],
            startTime: startTime,
            endTime: endTime,
            isActive: isActive,
            candidateCount: Number(electionInfo[6]), 
            totalVotes: Number(electionInfo[7]), 
            creator: electionInfo[8],
            status: status,
            isLive: status === 'live'
          });
        }
      } catch (error) {
        console.error(`Error getting election ${i}:`, error);
      }
    }
    
    res.json({ success: true, elections: elections });
  } catch (error) {
    console.error('Error getting elections:', error);
    res.status(500).json({ success: false, error: 'Failed to get elections' });
  }
});

// New endpoint for admins to get only their own elections
app.get('/api/admin/my-elections', async (req, res) => {
  try {
    const { adminAddress } = req.query;
    
    if (!adminAddress || adminAddress === 'null' || adminAddress === 'undefined') {
      return res.status(400).json({ error: 'Valid admin address is required' });
    }

    // Validate address format
    if (!web3.utils.isAddress(adminAddress)) {
      return res.status(400).json({ error: 'Invalid admin address format' });
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    // Verify that the requesting address is actually an admin
    const isAdminResult = await votingContract.methods.isAdmin(adminAddress).call();
    if (!isAdminResult) {
      return res.status(403).json({ error: 'Address is not an admin' });
    }

    const electionCount = await votingContract.methods.electionCount().call();
    const electionCountNumber = Number(electionCount); 
    const currentTime = Math.floor(Date.now() / 1000);
    
    const adminElections = [];

    for (let i = 0; i < electionCountNumber; i++) {
      try {
        const electionInfo = await votingContract.methods.getElectionInfo(i).call();
        
        // Only include elections created by this admin
        if (electionInfo[0] && electionInfo[8].toLowerCase() === adminAddress.toLowerCase()) { 
          const startTime = Number(electionInfo[3]); 
          const endTime = Number(electionInfo[4]); 
          const isActive = electionInfo[5];
          
          let status = 'not-started';
          if (!isActive) {
            status = 'inactive';
          } else if (currentTime < startTime) {
            status = 'upcoming';
          } else if (currentTime >= startTime && currentTime <= endTime) {
            status = 'live';
          } else if (currentTime > endTime) {
            status = 'ended';
          }
          
          adminElections.push({
            id: i,
            title: electionInfo[0],
            name: electionInfo[1],
            description: electionInfo[2],
            startTime: startTime,
            endTime: endTime,
            isActive: isActive,
            candidateCount: Number(electionInfo[6]), 
            totalVotes: Number(electionInfo[7]), 
            creator: electionInfo[8],
            status: status,
            isLive: status === 'live'
          });
        }
      } catch (error) {
        console.error(`Error getting election ${i} for admin ${adminAddress}:`, error);
      }
    }
    
    res.json({ success: true, elections: adminElections });
  } catch (error) {
    console.error('Error getting admin elections:', error);
    res.status(500).json({ success: false, error: 'Failed to get admin elections' });
  }
});

app.post('/api/createElection', async (req, res) => {
  try {
    const { electionTitle, electionName, electionDescription, startTime, endTime } = req.body;
    
    console.log('Creating election:', { electionTitle, electionName, startTime, endTime });
    
    if (!electionTitle || !electionName) {
      return res.status(400).json({ 
        success: false, 
        error: 'Election title and name are required' 
      });
    }

    if (!startTime || !endTime) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start time and end time are required' 
      });
    }

    if (!votingContract) {
      return res.status(500).json({ 
        success: false, 
        error: 'Contract not initialized' 
      });
    }

    if (!adminAccount) {
      return res.status(500).json({ 
        success: false, 
        error: 'Admin account not available' 
      });
    }

    const now = Math.floor(Date.now() / 1000);
    const start = parseInt(startTime);
    const end = parseInt(endTime);
    
    if (start >= end) {
      return res.status(400).json({ 
        success: false, 
        error: 'End time must be after start time' 
      });
    }

    if (end <= now) {
      return res.status(400).json({ 
        success: false, 
        error: 'End time must be in the future' 
      });
    }

    try {
      const electionCount = await votingContract.methods.electionCount().call();
      const electionCountNumber = Number(electionCount); 
      console.log('Current election count:', electionCountNumber);
      
      for (let i = 0; i < electionCountNumber; i++) {
        try {
          const existingElection = await votingContract.methods.getElectionInfo(i).call();
          if (existingElection[0].toLowerCase() === electionTitle.toLowerCase()) {
            return res.status(409).json({ 
              success: false, 
              error: `An election with title "${electionTitle}" already exists (ID: ${i})` 
            });
          }
        } catch (error) {
          console.warn(`Could not read election ${i}:`, error.message);
        }
      }
    } catch (error) {
      console.error('Error checking for duplicate elections:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to check for duplicate elections' 
      });
    }

    try {
      const balance = await web3.eth.getBalance(adminAccount);
      const balanceInEth = web3.utils.fromWei(balance, 'ether');
      console.log('Admin account balance:', balanceInEth, 'ETH');
      
      if (parseFloat(balanceInEth) < 0.01) {
        return res.status(500).json({ 
          success: false, 
          error: 'Insufficient funds in admin account for gas fees' 
        });
      }
    } catch (balanceError) {
      console.error('Error checking balance:', balanceError);
    }

    try {
      console.log('Estimating gas for createElection...');
      const gasEstimate = await votingContract.methods.createElection(
        electionTitle.trim(), 
        electionName.trim(), 
        electionDescription ? electionDescription.trim() : '', 
        start, 
        end
      ).estimateGas({ from: adminAccount });
      
      const gasEstimateNumber = Number(gasEstimate); 
      console.log('Gas estimate:', gasEstimateNumber);
      
      console.log('Sending createElection transaction...');
      const receipt = await votingContract.methods.createElection(
        electionTitle.trim(), 
        electionName.trim(), 
        electionDescription ? electionDescription.trim() : '', 
        start, 
        end
      ).send({
        from: adminAccount,
        gas: Math.floor(gasEstimateNumber * 1.2) 
      });

      console.log('Election created successfully:', receipt.transactionHash);

      let electionId = null;
      if (receipt.events && receipt.events.ElectionCreated) {
        electionId = receipt.events.ElectionCreated.returnValues.electionId;
      }

      if (!electionId) {
        try {
          const newCount = await votingContract.methods.electionCount().call();
          electionId = (Number(newCount) - 1).toString(); 
        } catch (error) {
          console.warn('Could not get election ID, using null');
        }
      }

      res.json({
        success: true,
        transactionHash: receipt.transactionHash,
        electionId: electionId ? electionId.toString() : null,
        electionTitle: electionTitle.trim(),
        electionName: electionName.trim(),
        gasUsed: Number(receipt.gasUsed) 
      });

    } catch (contractError) {
      console.error('Contract execution error:', contractError);
      
      let errorMessage = contractError.message || contractError.toString();
      
      if (errorMessage.includes('revert')) {
        const revertMatch = errorMessage.match(/revert (.+)/);
        if (revertMatch) {
          errorMessage = revertMatch[1];
        }
      }
      
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to create election: ' + errorMessage 
      });
    }

  } catch (error) {
    console.error('Error creating election:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create election: ' + (error.message || error.toString()) 
    });
  }
});

app.post('/api/addCandidate', async (req, res) => {
  try {
    const { candidateName } = req.body;
    
    if (!candidateName) {
      return res.status(400).json({ error: 'Candidate name is required' });
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.addCandidate(candidateName).estimateGas({ from: adminAccount });
    
    const receipt = await votingContract.methods.addCandidate(candidateName).send({
      from: adminAccount,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      candidateName: candidateName
    });
  } catch (error) {
    console.error('Error adding candidate:', error);
    res.status(500).json({ error: 'Failed to add candidate' });
  }
});

app.post('/api/registerVoter', async (req, res) => {
  try {
    const { voterAddress } = req.body;
    
    if (!voterAddress) {
      return res.status(400).json({ error: 'Voter address is required' });
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.registerVoter(voterAddress).estimateGas({ from: adminAccount });
    
    const receipt = await votingContract.methods.registerVoter(voterAddress).send({
      from: adminAccount,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      voterAddress: voterAddress
    });
  } catch (error) {
    console.error('Error registering voter:', error);
    res.status(500).json({ error: 'Failed to register voter' });
  }
});

app.post('/api/startElection', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.startElection().estimateGas({ from: adminAccount });
    
    const receipt = await votingContract.methods.startElection().send({
      from: adminAccount,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash
    });
  } catch (error) {
    console.error('Error starting election:', error);
    res.status(500).json({ error: 'Failed to start election' });
  }
});

app.post('/api/vote', async (req, res) => {
  try {
    const { electionId, candidateId, voterAddress } = req.body;
    
    if (electionId === undefined || candidateId === undefined || !voterAddress) {
      return res.status(400).json({ error: 'Election ID, candidate ID and voter address are required' });
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.vote(electionId, candidateId).estimateGas({ from: voterAddress });
    
    const receipt = await votingContract.methods.vote(electionId, candidateId).send({
      from: voterAddress,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      electionId: electionId,
      candidateId: candidateId,
      voter: voterAddress
    });
  } catch (error) {
    console.error('Error casting vote:', error);
    res.status(500).json({ error: 'Failed to cast vote' });
  }
});

app.get('/api/results', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionId = req.query.electionId ? parseInt(req.query.electionId) : 0;
    const electionCount = await votingContract.methods.electionCount().call();
    if (electionId >= parseInt(electionCount)) {
      return res.status(404).json({ error: 'Election not found' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const candidateCount = parseInt(electionInfo[6].toString());
    
    const candidates = [];
    for (let i = 0; i < candidateCount; i++) {
      try {
        const candidate = await votingContract.methods.getCandidate(electionId, i).call();
        candidates.push({
          id: i,
          name: candidate[0],
          voteCount: parseInt(candidate[1].toString())
        });
      } catch (error) {
        console.error(`Error getting candidate ${i}:`, error);
      }
    }

    res.json({
      electionId: electionId,
      electionTitle: electionInfo[0],
      electionName: electionInfo[1],
      electionDescription: electionInfo[2],
      startTime: parseInt(electionInfo[3].toString()),
      endTime: parseInt(electionInfo[4].toString()),
      isActive: electionInfo[5],
      candidateCount: candidateCount,
      totalVotes: parseInt(electionInfo[7].toString()),
      candidates: candidates
    });
  } catch (error) {
    console.error('Error getting results:', error);
    res.status(500).json({ error: 'Failed to get results' });
  }
});

app.get('/api/candidates', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }
    const electionId = req.query.electionId ? parseInt(req.query.electionId) : 0;
    const electionCount = await votingContract.methods.electionCount().call();
    const electionCountNumber = Number(electionCount); 
    if (electionId >= electionCountNumber) {
      return res.status(404).json({ error: 'Election not found' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const candidateCount = Number(electionInfo[6]); 
    
    const candidateList = [];
    for (let i = 0; i < candidateCount; i++) {
      try {
        const candidate = await votingContract.methods.getCandidate(electionId, i).call();
        candidateList.push({
          id: i,
          name: candidate[0],
          voteCount: Number(candidate[1]) 
        });
      } catch (error) {
        console.error(`Error getting candidate ${i}:`, error);
      }
    }

    res.json({ 
      electionId: electionId,
      candidates: candidateList 
    });
  } catch (error) {
    console.error('Error getting candidates:', error);
    res.status(500).json({ error: 'Failed to get candidates' });
  }
});

app.get('/api/accounts', async (req, res) => {
  try {
    const accounts = await web3.eth.getAccounts();
    res.json({ accounts: accounts });
  } catch (error) {
    console.error('Error getting accounts:', error);
    res.status(500).json({ error: 'Failed to get accounts' });
  }
});

app.get('/api/voter-status/:address', async (req, res) => {
  try {
    const { address } = req.params;
    
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const isEligible = await votingContract.methods.isVoterEligible(address).call();
    const hasVoted = await votingContract.methods.hasVoterVoted(address).call();

    res.json({
      address: address,
      isEligible: isEligible,
      hasVoted: hasVoted
    });
  } catch (error) {
    console.error('Error checking voter status:', error);
    res.status(500).json({ error: 'Failed to check voter status' });
  }
});

app.get('/api/election/:id', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const currentTime = Math.floor(Date.now() / 1000);
    
    res.json({
      id: electionId,
      title: electionInfo[0],
      name: electionInfo[1],
      description: electionInfo[2],
      startTime: parseInt(electionInfo[3].toString()),
      endTime: parseInt(electionInfo[4].toString()),
      isActive: electionInfo[5],
      candidateCount: parseInt(electionInfo[6].toString()),
      totalVotes: parseInt(electionInfo[7].toString()),
      creator: electionInfo[8],
      status: currentTime < parseInt(electionInfo[3].toString()) ? 'upcoming' : 
             (currentTime <= parseInt(electionInfo[4].toString()) ? 'live' : 'ended')
    });
  } catch (error) {
    console.error('Error getting election info:', error);
    res.status(500).json({ error: 'Failed to get election info' });
  }
});

app.post('/api/election/:id/addCandidate', async (req, res) => {
  try {
    const electionIdParam = req.params.id;
    const electionId = parseInt(electionIdParam);
    const { candidateName } = req.body;
    
    console.log('Add candidate request:', { electionIdParam, electionId, candidateName });
    
    if (isNaN(electionId)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid election ID: ${electionIdParam}` 
      });
    }
    
    if (!candidateName || candidateName.trim() === '') {
      return res.status(400).json({ 
        success: false, 
        error: 'Candidate name is required and cannot be empty' 
      });
    }

    if (!votingContract) {
      return res.status(500).json({ 
        success: false, 
        error: 'Contract not initialized' 
      });
    }

    if (!adminAccount) {
      return res.status(500).json({ 
        success: false, 
        error: 'Admin account not available' 
      });
    }

    console.log('Using admin account:', adminAccount);
    
    try {
      const electionCount = await votingContract.methods.electionCount().call();
      const electionCountNumber = Number(electionCount);
      console.log('Total elections:', electionCountNumber);
      
      if (electionId >= electionCountNumber) {
        return res.status(404).json({ 
          success: false, 
          error: `Election ${electionId} does not exist. Only elections 0-${electionCountNumber-1} exist.` 
        });
      }
      
      const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
      console.log('Election info:', {
        title: electionInfo[0],
        isActive: electionInfo[5],
        creator: electionInfo[8],
        startTime: Number(electionInfo[3]),
        endTime: Number(electionInfo[4]),
        candidateCount: Number(electionInfo[6])
      });
      
    } catch (electionCheckError) {
      console.error('Error checking election:', electionCheckError);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to verify election: ' + electionCheckError.message 
      });
    }

    try {
      const balance = await web3.eth.getBalance(adminAccount);
      const balanceInEth = web3.utils.fromWei(balance, 'ether');
      console.log('Admin account balance:', balanceInEth, 'ETH');
      
      if (parseFloat(balanceInEth) < 0.001) {
        return res.status(500).json({ 
          success: false, 
          error: 'Insufficient funds in admin account for gas fees' 
        });
      }
    } catch (balanceError) {
      console.error('Error checking balance:', balanceError);
    }

    try {
      console.log('Estimating gas for addCandidate...');
      const gasEstimate = await votingContract.methods.addCandidate(electionId, candidateName.trim()).estimateGas({ 
        from: adminAccount 
      });
      const gasEstimateNumber = Number(gasEstimate); 
      console.log('Gas estimate:', gasEstimateNumber);
      
      console.log('Sending addCandidate transaction...');
      const receipt = await votingContract.methods.addCandidate(electionId, candidateName.trim()).send({
        from: adminAccount,
        gas: Math.floor(gasEstimateNumber * 1.2) 
      });
      
      console.log('Transaction successful:', receipt.transactionHash);

      res.json({
        success: true,
        transactionHash: receipt.transactionHash,
        candidateName: candidateName.trim(),
        electionId: electionId,
        gasUsed: Number(receipt.gasUsed) 
      });
      
    } catch (contractError) {
      console.error('Contract execution error:', contractError);
      let errorMessage = contractError.message || contractError.toString();
      
      if (errorMessage.includes('revert')) {
        const revertMatch = errorMessage.match(/revert (.+)/);
        if (revertMatch) {
          errorMessage = revertMatch[1];
        }
      }
      
      throw new Error('Contract execution failed: ' + errorMessage);
    }
    
  } catch (error) {
    console.error('Error adding candidate:', error);
    
    if (error.message && error.message.includes('Election does not exist')) {
      return res.status(404).json({ 
        success: false, 
        error: `Election ${electionId} does not exist` 
      });
    }
    
    if (error.message && error.message.includes('Cannot add candidates after election has started')) {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot add candidates after election has started' 
      });
    }
    
    if (error.message && error.message.includes('Only admin can perform this action')) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only admin can add candidates' 
      });
    }
    
    if (error.message && error.message.includes('Candidate name cannot be empty')) {
      return res.status(400).json({ 
        success: false, 
        error: 'Candidate name cannot be empty' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to add candidate: ' + (error.message || error.toString()) 
    });
  }
});

app.get('/api/election/:id/candidates', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const candidateCount = parseInt(electionInfo[6].toString());
    const candidates = [];

    for (let i = 0; i < candidateCount; i++) {
      try {
        const candidate = await votingContract.methods.getCandidate(electionId, i).call();
        candidates.push({
          id: i,
          name: candidate[0],
          voteCount: parseInt(candidate[1].toString())
        });
      } catch (err) {
        console.error(`Error fetching candidate ${i}:`, err);
      }
    }

    res.json({
      success: true,
      candidates: candidates
    });
  } catch (error) {
    console.error('Error getting candidates:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get candidates' 
    });
  }
});

app.post('/api/election/:id/registerVoter', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    let { voterAddress } = req.body;
    
    if (!voterAddress) {
      return res.status(400).json({ error: 'Voter address is required' });
    }

    // Clean and validate the address
    voterAddress = voterAddress.trim();
    
    // Ensure address starts with 0x
    if (!voterAddress.startsWith('0x')) {
      voterAddress = '0x' + voterAddress;
    }
    
    // Validate address format (should be 42 characters: 0x + 40 hex chars)
    if (voterAddress.length !== 42) {
      return res.status(400).json({ 
        error: `Invalid address format. Expected 42 characters, got ${voterAddress.length}. Address: ${voterAddress}` 
      });
    }
    
    // Validate hex format
    if (!/^0x[a-fA-F0-9]{40}$/.test(voterAddress)) {
      return res.status(400).json({ 
        error: 'Invalid address format. Must be a valid Ethereum address.' 
      });
    }
    
    // Convert to checksum format for Web3
    voterAddress = web3.utils.toChecksumAddress(voterAddress);
    
    console.log('Registering voter:', { electionId, voterAddress, length: voterAddress.length });

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.registerVoter(electionId, voterAddress).estimateGas({ from: adminAccount });
    
    const receipt = await votingContract.methods.registerVoter(electionId, voterAddress).send({
      from: adminAccount,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      voterAddress: voterAddress,
      electionId: electionId
    });
  } catch (error) {
    console.error('Error registering voter:', error);
    
    if (error.message && error.message.includes('Voter is already registered')) {
      return res.status(400).json({ 
        success: false, 
        error: 'This voter is already registered for this election' 
      });
    }
    
    if (error.message && error.message.includes('Election does not exist')) {
      return res.status(404).json({ 
        success: false, 
        error: 'Election not found' 
      });
    }
    
    if (error.message && error.message.includes('Only admin can perform this action')) {
      return res.status(403).json({ 
        success: false, 
        error: 'Only admin can register voters' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to register voter: ' + (error.message || error.toString()) 
    });
  }
});

app.get('/api/election/:id/voter-status/:address', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    const voterAddress = req.params.address;
    
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const isEligible = await votingContract.methods.isVoterEligible(electionId, voterAddress).call();
    const hasVoted = await votingContract.methods.hasVoterVoted(electionId, voterAddress).call();
    
    res.json({
      success: true,
      electionId: electionId,
      voterAddress: voterAddress,
      isEligible: isEligible,
      hasVoted: hasVoted,
      canVote: isEligible && !hasVoted
    });
  } catch (error) {
    console.error('Error checking voter status:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to check voter status' 
    });
  }
});

app.post('/api/election/:id/vote', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    const { candidateId, voterAddress } = req.body;
    
    if (candidateId === undefined || !voterAddress) {
      return res.status(400).json({ error: 'Candidate ID and voter address are required' });
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.vote(electionId, candidateId).estimateGas({ from: voterAddress });
    
    const receipt = await votingContract.methods.vote(electionId, candidateId).send({
      from: voterAddress,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      candidateId: candidateId,
      electionId: electionId
    });
  } catch (error) {
    console.error('Error casting vote:', error);
    res.status(500).json({ error: 'Failed to cast vote' });
  }
});

// 🔒 ENTERPRISE CRYPTOGRAPHIC VOTING ENDPOINT
app.post('/api/enterprise/vote', async (req, res) => {
  try {
    const { electionId, candidateId, voterAddress, metadata } = req.body;
    
    if (electionId === undefined || candidateId === undefined || !voterAddress) {
      return res.status(400).json({ 
        success: false, 
        error: 'Election ID, candidate ID and voter address are required' 
      });
    }

    if (!enterpriseOrchestrator) {
      return res.status(500).json({ 
        success: false, 
        error: 'Enterprise cryptographic services not initialized' 
      });
    }

    if (!votingContract) {
      return res.status(500).json({ 
        success: false, 
        error: 'Contract not initialized' 
      });
    }

    console.log('🔐 Processing enterprise vote with advanced cryptography...');
    
    // Step 1: Process vote through enterprise orchestrator
    const voteData = {
      electionId: parseInt(electionId),
      candidateId: parseInt(candidateId),
      voterAddress: voterAddress
    };

    const voterData = {
      address: voterAddress,
      timestamp: Date.now(),
      ip: req.ip || req.connection.remoteAddress
    };

    const enterpriseResults = await enterpriseOrchestrator.processEnterpriseVote(
      voteData, 
      voterData, 
      electionId, 
      metadata || {}
    );

    console.log('✅ Enterprise cryptographic processing completed');

    // Step 2: Execute blockchain transaction
    const gasEstimate = await votingContract.methods.vote(electionId, candidateId).estimateGas({ 
      from: voterAddress 
    });
    
    const blockchainReceipt = await votingContract.methods.vote(electionId, candidateId).send({
      from: voterAddress,
      gas: gasEstimate
    });

    console.log('✅ Blockchain transaction completed');

    // Step 3: Generate cryptographic receipt
    const voteHash = web3.utils.keccak256(JSON.stringify({
      electionId,
      candidateId,
      voterAddress,
      transactionHash: blockchainReceipt.transactionHash,
      timestamp: Date.now()
    }));

    const cryptographicReceipt = await verificationSystem.generateCryptographicReceipt(
      voteData,
      voterData,
      electionId
    );

    console.log('✅ Cryptographic receipt generated');

    // Step 4: Register personal data for GDPR compliance
    await gdprModule.registerPersonalData(
      voterAddress,
      'voting_transaction',
      {
        electionId,
        voteHash,
        timestamp: Date.now(),
        receiptId: cryptographicReceipt.receiptId
      },
      'legitimate_interest'
    );

    console.log('✅ GDPR compliance data registered');

    res.json({
      success: true,
      transactionHash: blockchainReceipt.transactionHash,
      electionId: electionId,
      candidateId: candidateId,
      // Enterprise cryptographic features
      enterpriseFeatures: {
        anonymousIdentity: enterpriseResults.anonymousIdentity,
        zkProof: enterpriseResults.zkProof,
        privacyProtection: enterpriseResults.privacyProtection,
        securityAnalysis: enterpriseResults.securityAnalysis,
        cryptographicReceipt: cryptographicReceipt,
        gdprCompliance: true
      },
      // Verification details
      verification: {
        receiptId: cryptographicReceipt.receiptId,
        voteHash: voteHash,
        verificationInstructions: cryptographicReceipt.instructions.en
      },
      // Security metrics
      security: {
        riskScore: enterpriseResults.securityAnalysis.riskScore,
        threatLevel: enterpriseResults.securityAnalysis.threatLevel,
        anomaliesDetected: enterpriseResults.securityAnalysis.anomalies.length
      }
    });

  } catch (error) {
    console.error('❌ Error in enterprise vote processing:', error);
    
    // Log security incident if this was a potential attack
    if (securityMonitoring) {
      try {
        await securityMonitoring.generateSecurityAlert('HIGH', {
          type: 'vote_processing_error',
          error: error.message,
          voterAddress: req.body.voterAddress,
          electionId: req.body.electionId,
          timestamp: Date.now(),
          ip: req.ip
        });
      } catch (alertError) {
        console.error('Failed to generate security alert:', alertError);
      }
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process enterprise vote: ' + (error.message || error.toString()),
      fallbackAvailable: true
    });
  }
});

app.get('/api/admins', async (req, res) => {
  try {
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const admins = await votingContract.methods.getAdmins().call();
    res.json({
      success: true,
      admins: admins
    });
  } catch (error) {
    console.error('Error getting admins:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get admins' 
    });
  }
});

app.post('/api/addAdmin', async (req, res) => {
  try {
    const { adminAddress } = req.body;
    
    if (!adminAddress) {
      return res.status(400).json({ error: 'Admin address is required' });
    }

    // Validate Ethereum address format
    if (!web3.utils.isAddress(adminAddress)) {
      return res.status(400).json({ 
        error: 'Invalid Ethereum address format. Address must be 42 characters long (0x + 40 hex chars)' 
      });
    }

    // Check if address is already an admin
    try {
      const isCurrentlyAdmin = await votingContract.methods.isAdmin(adminAddress).call();
      if (isCurrentlyAdmin) {
        return res.status(409).json({ error: 'Address is already an admin' });
      }
    } catch (error) {
      console.error('Error checking admin status:', error);
    }

    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const gasEstimate = await votingContract.methods.addAdmin(adminAddress).estimateGas({ from: adminAccount });
    
    const receipt = await votingContract.methods.addAdmin(adminAddress).send({
      from: adminAccount,
      gas: gasEstimate
    });

    res.json({
      success: true,
      transactionHash: receipt.transactionHash,
      adminAddress: adminAddress
    });
  } catch (error) {
    console.error('Error adding admin:', error);
    
    // Provide more specific error messages
    let errorMessage = 'Failed to add admin';
    if (error.message.includes('revert')) {
      if (error.message.includes('already an admin')) {
        errorMessage = 'Address is already an admin';
      } else if (error.message.includes('Only admin')) {
        errorMessage = 'Only existing admins can add new admins';
      } else {
        errorMessage = 'Contract rejected the transaction: ' + error.message;
      }
    } else if (error.message.includes('validator') || error.message.includes('validation')) {
      errorMessage = 'Invalid address format. Please check the address and try again.';
    }
    
    res.status(500).json({ error: errorMessage });
  }
});

app.get('/api/election/:id/results-data', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    
    if (!votingContract) {
      return res.status(500).json({ success: false, error: 'Contract not initialized' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const currentTime = Math.floor(Date.now() / 1000);
    const endTime = parseInt(electionInfo[4].toString());
    const isElectionEnded = currentTime > endTime;
    
    console.log(`Election ${electionId} - Current time: ${currentTime}, End time: ${endTime}, Is ended: ${isElectionEnded}`);

    const candidateCount = parseInt(electionInfo[6].toString());
    const totalVotes = parseInt(electionInfo[7].toString());
    
    const candidates = [];
    for (let i = 0; i < candidateCount; i++) {
      try {
        const candidate = await votingContract.methods.getCandidate(electionId, i).call();
        candidates.push({
          id: i,
          name: candidate[0],
          voteCount: parseInt(candidate[1].toString())
        });
      } catch (error) {
        console.error(`Error getting candidate ${i}:`, error);
      }
    }

    candidates.sort((a, b) => b.voteCount - a.voteCount);

    res.json({
      success: true,
      results: candidates,
      totalVotes: totalVotes,
      electionInfo: {
        title: electionInfo[0],
        name: electionInfo[1],
        description: electionInfo[2],
        startTime: parseInt(electionInfo[3].toString()),
        endTime: endTime,
        totalCandidates: candidateCount
      }
    });
    
  } catch (error) {
    console.error('Error getting election results:', error);
    res.status(500).json({ success: false, error: 'Failed to get election results' });
  }
});

app.get('/api/election/:id/results', async (req, res) => {
  try {
    const electionId = parseInt(req.params.id);
    
    if (!votingContract) {
      return res.status(500).json({ error: 'Contract not initialized' });
    }

    const electionInfo = await votingContract.methods.getElectionInfo(electionId).call();
    const currentTime = Math.floor(Date.now() / 1000);
    const endTime = parseInt(electionInfo[4].toString());
    
    if (currentTime <= endTime) {
      return res.status(400).json({ 
        success: false, 
        error: 'Election has not ended yet. Results can only be downloaded after election ends.' 
      });
    }

    const candidateCount = parseInt(electionInfo[6].toString());
    const totalVotes = parseInt(electionInfo[7].toString());
    
    const candidates = [];
    for (let i = 0; i < candidateCount; i++) {
      try {
        const candidate = await votingContract.methods.getCandidate(electionId, i).call();
        candidates.push({
          id: i,
          name: candidate[0],
          votes: parseInt(candidate[1].toString()),
          percentage: totalVotes > 0 ? ((parseInt(candidate[1].toString()) / totalVotes) * 100).toFixed(2) : 0
        });
      } catch (error) {
        console.error(`Error getting candidate ${i}:`, error);
      }
    }

    candidates.sort((a, b) => b.votes - a.votes);
    const csvHeaders = 'Rank,Candidate Name,Votes Received,Percentage\n';
    const csvRows = candidates.map((candidate, index) => 
      `${index + 1},"${candidate.name}",${candidate.votes},${candidate.percentage}%`
    ).join('\n');
    
    const csvContent = csvHeaders + csvRows;
    const startTime = parseInt(electionInfo[3].toString());
    const startDate = new Date(startTime * 1000).toLocaleString();
    const endDate = new Date(endTime * 1000).toLocaleString();
    
    const summary = `Election Results Summary\n` +
                   `========================\n` +
                   `Election Title: ${electionInfo[0]}\n` +
                   `Election Name: ${electionInfo[1]}\n` +
                   `Description: ${electionInfo[2]}\n` +
                   `Start Time: ${startDate}\n` +
                   `End Time: ${endDate}\n` +
                   `Total Candidates: ${candidateCount}\n` +
                   `Total Votes Cast: ${totalVotes}\n` +
                   `Results Generated: ${new Date().toLocaleString()}\n\n` +
                   `Detailed Results:\n` +
                   `================\n${csvContent}\n\n` +
                   `Winner: ${candidates.length > 0 ? candidates[0].name : 'No votes cast'}\n` +
                   `Winning Votes: ${candidates.length > 0 ? candidates[0].votes : 0}\n` +
                   `Winning Percentage: ${candidates.length > 0 ? candidates[0].percentage : 0}%`;

    const filename = `election-${electionId}-results-${Date.now()}.txt`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/plain');
    
    res.send(summary);
    
  } catch (error) {
    console.error('Error generating election results:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate election results' 
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    contractInitialized: !!votingContract,
    contractAddress: contractAddress || 'Not initialized'
  });
});

// 🧾 CRYPTOGRAPHIC RECEIPT ENDPOINTS
app.get('/api/receipts/:receiptId', async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    if (!verificationSystem) {
      return res.status(500).json({ 
        success: false, 
        error: 'Verification system not initialized' 
      });
    }

    console.log(`🔍 Retrieving receipt: ${receiptId}`);
    
    const receipt = await verificationSystem.getStoredReceipt(receiptId);
    
    if (!receipt) {
      return res.status(404).json({ 
        success: false, 
        error: 'Receipt not found' 
      });
    }

    res.json({
      success: true,
      receipt: receipt
    });

  } catch (error) {
    console.error('❌ Error retrieving receipt:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve receipt: ' + error.message 
    });
  }
});

app.post('/api/receipts/:receiptId/verify', async (req, res) => {
  try {
    const { receiptId } = req.params;
    
    if (!verificationSystem) {
      return res.status(500).json({ 
        success: false, 
        error: 'Verification system not initialized' 
      });
    }

    console.log(`🔒 Verifying receipt: ${receiptId}`);
    
    const receipt = await verificationSystem.getStoredReceipt(receiptId);
    
    if (!receipt) {
      return res.status(404).json({ 
        success: false, 
        error: 'Receipt not found' 
      });
    }

    const verification = await verificationSystem.verifyReceipt(receipt);
    
    res.json({
      success: true,
      verification: verification,
      receipt: receipt
    });

  } catch (error) {
    console.error('❌ Error verifying receipt:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to verify receipt: ' + error.message 
    });
  }
});

app.post('/api/receipts/:receiptId/update-merkle', async (req, res) => {
  try {
    const { receiptId } = req.params;
    const { voteHash, merkleProof, voteIndex } = req.body;
    
    if (!verificationSystem) {
      return res.status(500).json({ 
        success: false, 
        error: 'Verification system not initialized' 
      });
    }

    if (!voteHash || !merkleProof || voteIndex === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: 'Vote hash, merkle proof, and vote index are required' 
      });
    }

    console.log(`🌳 Updating receipt with Merkle proof: ${receiptId}`);
    
    // Create a mock merkle tree for demonstration
    const MerkleTree = require('merkletreejs');
    const crypto = require('crypto');
    
    // In a real implementation, this would be the actual election merkle tree
    const leaves = [voteHash, ...Array(10).fill().map(() => crypto.randomBytes(32))];
    const tree = new MerkleTree(leaves, crypto.createHash('sha256'));
    
    const updatedReceipt = await verificationSystem.updateReceiptWithMerkleProof(
      receiptId,
      voteHash,
      tree,
      voteIndex
    );
    
    res.json({
      success: true,
      receipt: updatedReceipt,
      merkleRoot: tree.getRoot().toString('hex')
    });

  } catch (error) {
    console.error('❌ Error updating receipt with Merkle proof:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update receipt: ' + error.message 
    });
  }
});

async function startServer() {
  await initializeContract();
  
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

// 🛡️ GDPR COMPLIANCE ENDPOINTS
app.get('/api/gdpr/data/:address', async (req, res) => {
  try {
    const { address } = req.params;
    
    if (!gdprModule) {
      return res.status(500).json({ 
        success: false, 
        error: 'GDPR module not initialized' 
      });
    }

    console.log(`📊 Processing subject access request for: ${address}`);
    
    const accessReport = await gdprModule.processSubjectAccessRequest(address);
    
    res.json({
      success: true,
      accessReport: accessReport
    });

  } catch (error) {
    console.error('❌ Error processing subject access request:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process subject access request: ' + error.message 
    });
  }
});

app.post('/api/gdpr/erasure', async (req, res) => {
  try {
    const { address, requestId, reason } = req.body;
    
    if (!address || !requestId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Address and request ID are required' 
      });
    }
    
    if (!gdprModule) {
      return res.status(500).json({ 
        success: false, 
        error: 'GDPR module not initialized' 
      });
    }

    console.log(`🗑️ Processing erasure request for: ${address}`);
    
    const erasureResults = await gdprModule.processErasureRequest(address, requestId, reason);
    
    res.json({
      success: true,
      erasureResults: erasureResults
    });

  } catch (error) {
    console.error('❌ Error processing erasure request:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process erasure request: ' + error.message 
    });
  }
});

app.post('/api/gdpr/portability', async (req, res) => {
  try {
    const { address, format } = req.body;
    
    if (!address) {
      return res.status(400).json({ 
        success: false, 
        error: 'Address is required' 
      });
    }
    
    if (!gdprModule) {
      return res.status(500).json({ 
        success: false, 
        error: 'GDPR module not initialized' 
      });
    }

    const exportFormat = format || 'json';
    console.log(`📤 Processing portability request for: ${address} in ${exportFormat} format`);
    
    const portabilityResults = await gdprModule.processPortabilityRequest(address, exportFormat);
    
    const filename = `data-export-${address.slice(0, 8)}-${Date.now()}.${exportFormat}`;
    
    if (exportFormat === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.json(portabilityResults.exportData);
    } else if (exportFormat === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(portabilityResults.exportData);
    } else if (exportFormat === 'xml') {
      res.setHeader('Content-Type', 'application/xml');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(portabilityResults.exportData);
    } else {
      res.json({
        success: true,
        portabilityResults: portabilityResults
      });
    }

  } catch (error) {
    console.error('❌ Error processing portability request:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to process portability request: ' + error.message 
    });
  }
});

app.post('/api/gdpr/consent', async (req, res) => {
  try {
    const { address, consentType, granted } = req.body;
    
    if (!address || !consentType || granted === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: 'Address, consent type, and granted status are required' 
      });
    }
    
    if (!gdprModule) {
      return res.status(500).json({ 
        success: false, 
        error: 'GDPR module not initialized' 
      });
    }

    console.log(`✅ Managing consent for: ${address}, type: ${consentType}, granted: ${granted}`);
    
    const consentResult = await gdprModule.manageConsent(address, consentType, granted);
    
    res.json({
      success: true,
      consentResult: consentResult
    });

  } catch (error) {
    console.error('❌ Error managing consent:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to manage consent: ' + error.message 
    });
  }
});

app.get('/api/gdpr/analytics/:type', async (req, res) => {
  try {
    const { type } = req.params;
    
    if (!gdprModule) {
      return res.status(500).json({ 
        success: false, 
        error: 'GDPR module not initialized' 
      });
    }

    console.log(`📈 Generating privacy-preserving analytics for: ${type}`);
    
    const analytics = await gdprModule.generatePrivacyPreservingAnalytics(type);
    
    res.json({
      success: true,
      analytics: analytics
    });

  } catch (error) {
    console.error('❌ Error generating privacy analytics:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate privacy analytics: ' + error.message 
    });
  }
});

// 🔐 SECURITY MONITORING ENDPOINTS
app.get('/api/security/dashboard', async (req, res) => {
  try {
    if (!securityMonitoring) {
      return res.status(500).json({ 
        success: false, 
        error: 'Security monitoring not initialized' 
      });
    }

    console.log('🔍 Getting security monitoring dashboard...');
    
    const dashboard = securityMonitoring.getMonitoringDashboard();
    
    res.json({
      success: true,
      dashboard: dashboard
    });

  } catch (error) {
    console.error('❌ Error getting security dashboard:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get security dashboard: ' + error.message 
    });
  }
});

app.get('/api/security/alerts', async (req, res) => {
  try {
    const { level, limit } = req.query;
    
    if (!securityMonitoring) {
      return res.status(500).json({ 
        success: false, 
        error: 'Security monitoring not initialized' 
      });
    }

    console.log(`🚨 Getting security alerts - Level: ${level || 'all'}, Limit: ${limit || 'all'}`);
    
    const alerts = securityMonitoring.getSecurityAlerts(level, limit ? parseInt(limit) : undefined);
    
    res.json({
      success: true,
      alerts: alerts
    });

  } catch (error) {
    console.error('❌ Error getting security alerts:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get security alerts: ' + error.message 
    });
  }
});

app.post('/api/security/monitor-transaction', async (req, res) => {
  try {
    const { transaction, metadata } = req.body;
    
    if (!transaction) {
      return res.status(400).json({ 
        success: false, 
        error: 'Transaction data is required' 
      });
    }
    
    if (!securityMonitoring) {
      return res.status(500).json({ 
        success: false, 
        error: 'Security monitoring not initialized' 
      });
    }

    console.log('🔒 Monitoring transaction for security threats...');
    
    const securityAnalysis = await securityMonitoring.monitorVotingTransaction(transaction, metadata || {});
    
    // Generate alert if high risk
    if (securityAnalysis.riskScore >= 75) {
      await securityMonitoring.generateSecurityAlert('HIGH', {
        type: 'high_risk_transaction',
        riskScore: securityAnalysis.riskScore,
        threatLevel: securityAnalysis.threatLevel,
        transaction: transaction,
        timestamp: Date.now()
      });
    }
    
    res.json({
      success: true,
      securityAnalysis: securityAnalysis
    });

  } catch (error) {
    console.error('❌ Error monitoring transaction:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to monitor transaction: ' + error.message 
    });
  }
});

app.get('/api/security/threats', async (req, res) => {
  try {
    if (!securityMonitoring) {
      return res.status(500).json({ 
        success: false, 
        error: 'Security monitoring not initialized' 
      });
    }

    console.log('⚠️ Getting threat intelligence data...');
    
    const threatData = securityMonitoring.getThreatIntelligence();
    
    res.json({
      success: true,
      threatData: threatData
    });

  } catch (error) {
    console.error('❌ Error getting threat data:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get threat data: ' + error.message 
    });
  }
});

app.get('/api/enterprise/security-report/:electionId', async (req, res) => {
  try {
    const { electionId } = req.params;
    
    if (!enterpriseOrchestrator) {
      return res.status(500).json({ 
        success: false, 
        error: 'Enterprise orchestrator not initialized' 
      });
    }

    console.log(`📊 Generating enterprise security report for election: ${electionId}`);
    
    const securityReport = await enterpriseOrchestrator.generateEnterpriseSecurityReport(electionId);
    
    res.json({
      success: true,
      securityReport: securityReport
    });

  } catch (error) {
    console.error('❌ Error generating security report:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate security report: ' + error.message 
    });
  }
});

startServer();