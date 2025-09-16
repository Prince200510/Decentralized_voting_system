import Web3 from 'web3'

// Contract configuration
// Contract configuration
const CONTRACT_ADDRESS = '0xF3D5d87B7e3D80C0870da5F5Db9202b79015e7AE'
const CONTRACT_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "address",
        "name": "admin",
        "type": "address"
      }
    ],
    "name": "AdminAdded",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
{
  "indexed": false,
  "internalType": "uint256",
  "name": "electionId",
  "type": "uint256"
},
      {
        "indexed": false,
        "internalType": "string",
        "name": "candidateName",
        "type": "string"
      }
    ],
    "name": "CandidateAdded",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "electionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "title",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "name",
        "type": "string"
      }
    ],
    "name": "ElectionCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "electionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      }
    ],
    "name": "VoterRegistered",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "electionId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "candidateId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "voter",
        "type": "address"
      }
    ],
    "name": "VoteCast",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_name",
        "type": "string"
      }
    ],
    "name": "addCandidate",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "_title",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_name",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_description",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "_startTime",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_endTime",
        "type": "uint256"
      }
    ],
    "name": "createElection",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "electionCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "elections",
    "outputs": [
      {
        "internalType": "string",
        "name": "title",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "name",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "description",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "startTime",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "endTime",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "isActive",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "candidateCount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "totalVotes",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "creator",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_candidateId",
        "type": "uint256"
      }
    ],
    "name": "getCandidate",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      }
    ],
    "name": "getElectionInfo",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_address",
        "type": "address"
      }
    ],
    "name": "isAdmin",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "_voter",
        "type": "address"
      }
    ],
    "name": "registerVoter",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_candidateId",
        "type": "uint256"
      }
    ],
    "name": "vote",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_electionId",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "_voter",
        "type": "address"
      }
    ],
    "name": "voterStatus",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
]

// Initialize Web3 and contract
export const initializeWeb3 = () => {
  if (typeof window.ethereum !== 'undefined') {
    // Use MetaMask provider directly instead of creating new Web3 instance
    const web3 = new Web3(window.ethereum)
    const contract = new web3.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS)
    return { web3, contract }
  }
  throw new Error('MetaMask not found')
}

// Switch to Ganache network automatically
export const switchToGanacheNetwork = async () => {
  try {
    if (typeof window.ethereum !== 'undefined') {
      // Try to switch to Ganache network
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x539' }], // 1337 in hex
      })
      return true
    }
    return false
  } catch (error) {
    if (error.code === 4902) {
      // Network not added, try to add it
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x539', // 1337 in hex
            chainName: 'Ganache Local',
            rpcUrls: ['http://127.0.0.1:7545'],
            nativeCurrency: {
              name: 'Ether',
              symbol: 'ETH',
              decimals: 18
            },
            blockExplorerUrls: []
          }]
        })
        return true
      } catch (addError) {
        console.error('Failed to add Ganache network:', addError)
        return false
      }
    }
    console.error('Failed to switch network:', error)
    return false
  }
}

// Register voter for an election
export const registerVoterForElection = async (electionId, voterAddress) => {
  try {
    const { web3, contract } = initializeWeb3()
    
    console.log('Registering voter:', { electionId, voterAddress })
    
    // Get accounts to use as admin account
    const accounts = await web3.eth.getAccounts()
    if (accounts.length === 0) {
      throw new Error('No accounts available')
    }
    
    // Use the first account as admin (in real app, this would be the admin account)
    const adminAddress = accounts[0]
    
    // Register the voter
    const result = await contract.methods.registerVoter(electionId, voterAddress).send({
      from: adminAddress,
      gas: 100000
    })
    
    console.log('Voter registration result:', result)
    
    return {
      success: true,
      transactionHash: result.transactionHash
    }
  } catch (error) {
    console.error('Error registering voter:', error)
    
    if (error.message.includes('You are not an admin')) {
      throw new Error('Only admin can register voters')
    } else if (error.message.includes('already registered')) {
      throw new Error('Voter is already registered for this election')
    } else {
      throw new Error('Failed to register voter: ' + error.message)
    }
  }
}

// Check if voter is registered for a specific election
export const checkVoterRegistration = async (electionId, voterAddress) => {
  try {
    console.log('Checking voter registration via API:', { electionId, voterAddress })
    
    // Use the backend API instead of direct contract call
    const response = await fetch(`http://localhost:5000/api/election/${electionId}/voter-status/${voterAddress}`)
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    
    if (data.success) {
      console.log('Voter registration status:', { 
        isRegistered: data.isEligible, 
        hasVoted: data.hasVoted 
      })
      
      return {
        success: true,
        isRegistered: data.isEligible, // Use isEligible as registration status
        hasVoted: data.hasVoted
      }
    } else {
      throw new Error(data.error || 'Failed to check voter status')
    }
  } catch (error) {
    console.error('Error checking voter registration:', error)
    return {
      success: false,
      isRegistered: false,
      hasVoted: false,
      error: error.message
    }
  }
}

// Simplified vote casting using backend API to avoid contract errors
export const castVoteViaBackend = async (electionId, candidateId, userAddress) => {
  try {
    console.log('Casting vote via backend API:', { electionId, candidateId, userAddress })
    
    const response = await fetch(`http://localhost:5000/api/election/${electionId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidateId: candidateId,
        voterAddress: userAddress
      })
    })

    const data = await response.json()
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}: ${response.statusText}`)
    }
    
    if (data.success) {
      console.log('Vote cast successfully via backend:', data.transactionHash)
      return {
        success: true,
        transactionHash: data.transactionHash,
        blockNumber: data.blockNumber || 'N/A',
        gasUsed: data.gasUsed || 'N/A'
      }
    } else {
      throw new Error(data.error || 'Failed to cast vote')
    }
  } catch (error) {
    console.error('Error casting vote via backend:', error)
    throw new Error(error.message || 'Failed to cast vote')
  }
}

// Simplified vote casting function - tries backend first, then MetaMask
export const castVoteSimple = async (electionId, candidateId, userAddress) => {
  try {
    console.log('Starting vote process:', { electionId, candidateId, userAddress })
    
    // First try using the backend API (most reliable)
    try {
      console.log('Attempting to vote via backend API...')
      const backendResult = await castVoteViaBackend(electionId, candidateId, userAddress)
      if (backendResult.success) {
        return backendResult
      }
    } catch (backendError) {
      console.warn('Backend voting failed, trying MetaMask:', backendError.message)
      
      // If backend fails, fall back to direct MetaMask transaction
      try {
        console.log('Attempting to vote via MetaMask...')
        
        // Initialize web3 and contract
        const { web3, contract } = initializeWeb3()
        
        // Check balance
        const balance = await web3.eth.getBalance(userAddress)
        const balanceInEth = web3.utils.fromWei(balance, 'ether')
        console.log('Account balance:', balanceInEth, 'ETH')
        
        if (parseFloat(balanceInEth) < 0.001) {
          throw new Error('Insufficient ETH for gas fees.')
        }
        
        // Cast vote directly
        const voteResult = await contract.methods.vote(electionId, candidateId).send({
          from: userAddress,
          gas: 200000
        })
        
        console.log('MetaMask vote successful:', voteResult.transactionHash)
        
        return {
          success: true,
          transactionHash: voteResult.transactionHash,
          blockNumber: Number(voteResult.blockNumber) || 'N/A',
          gasUsed: Number(voteResult.gasUsed) || 'N/A'
        }
        
      } catch (metamaskError) {
        console.error('MetaMask voting also failed:', metamaskError)
        throw new Error('Voting failed. Please ensure you are registered for this election and try again.')
      }
    }
    
  } catch (error) {
    console.error('Error in vote process:', error)
    throw new Error(error.message || 'An unexpected error occurred during voting.')
  }
}

// Keep the original function for backward compatibility
export const castVoteWithMetaMask = castVoteSimple

// Generate vote receipt content
export const generateVoteReceipt = (voteData, transactionDetails) => {
  const timestamp = new Date().toISOString()
  const receipt = {
    voterId: voteData.voterAddress,
    electionId: voteData.electionId,
    electionTitle: voteData.electionTitle || 'Unknown Election',
    electionName: voteData.electionName || 'Unknown Name',
    // candidateId: voteData.candidateId, // Hidden for privacy
    transactionHash: transactionDetails.transactionHash,
    blockNumber: transactionDetails.blockNumber || 'Pending',
    gasUsed: transactionDetails.gasUsed || 'Pending',
    timestamp: timestamp,
    verification: {
      message: 'This receipt proves your vote was cast and recorded on the blockchain.',
      note: 'Your vote choice remains private. This receipt only proves participation.',
      verifyUrl: `https://etherscan.io/tx/${transactionDetails.transactionHash}`
    }
  }
  
  return receipt
}

// Create downloadable receipt
export const downloadVoteReceipt = (receipt, electionTitle) => {
  const receiptContent = `
VOTE RECEIPT - ${receipt.electionTitle || electionTitle}
═══════════════════════════════════════════════

Election Title: ${receipt.electionTitle || electionTitle}
Election Name: ${receipt.electionName || 'N/A'}
Election ID: ${receipt.electionId}

Voter: ${receipt.voterId}
Transaction Hash: ${receipt.transactionHash}
Block Number: ${receipt.blockNumber}
Gas Used: ${receipt.gasUsed}
Timestamp: ${receipt.timestamp}

═══════════════════════════════════════════════
VERIFICATION
═══════════════════════════════════════════════
${receipt.verification.message}

${receipt.verification.note}

You can verify this transaction on the blockchain:
${receipt.verification.verifyUrl}

═══════════════════════════════════════════════
This receipt was generated automatically by the
Ignite Voting System.
  `
  
  const blob = new Blob([receiptContent], { type: 'text/plain' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `vote-receipt-${receipt.electionId}-${Date.now()}.txt`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}