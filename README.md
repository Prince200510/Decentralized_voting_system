# Ignite Voting Portal - Blockchain MVP

A full-stack blockchain-based voting system built with Ethereum smart contracts, Node.js backend, and React frontend.

## 🏗️ Project Structure

```
ignite-voting/
├── blockchain/          # Smart contracts and Truffle configuration
│   ├── contracts/       # Solidity smart contracts
│   ├── migrations/      # Truffle deployment scripts
│   ├── build/          # Compiled contract artifacts (auto-generated)
│   ├── truffle-config.js
│   └── package.json
├── backend/            # Node.js Express API server
│   ├── server.js       # Main server file with web3 integration
│   ├── .env           # Environment configuration
│   └── package.json
├── frontend/           # React application (minimal UI)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── VotePage.jsx
│   │   │   └── Results.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Git

### 1. Install Ganache CLI

```powershell
npm install -g ganache
```

### 2. Start Ganache Blockchain

Open a new terminal and run:

```powershell
cd "path\to\ignite-voting\blockchain"
npm run ganache
```

This will start Ganache on `http://127.0.0.1:8545` with 10 deterministic accounts.

**Important Ganache Accounts:**

- Account 0 (Admin): `0x90F79bf6EB2c4f870365E785982E1f101E93b906`
- Account 1-9: Available for voters

### 3. Compile and Deploy Smart Contracts

Open a new terminal:

```powershell
cd "path\to\ignite-voting\blockchain"
npm run compile
npm run migrate
```

This will:

- Compile the Voting.sol smart contract
- Deploy it to your local Ganache blockchain
- Display the contract address and available accounts

### 4. Start Backend API Server

Open a new terminal:

```powershell
cd "path\to\ignite-voting\backend"
npm start
```

Backend will run on `http://localhost:5000`

**API Health Check:** `http://localhost:5000/api/health`

### 5. Start Frontend Application

Open a new terminal:

```powershell
cd "path\to\ignite-voting\frontend"
npm run dev
```

Frontend will run on `http://localhost:3000`

## 🔧 Usage Guide

### Admin Panel (`/admin`)

1. **Create Election**: Enter election name and click "Create Election"
2. **Add Candidates**: Enter candidate names and click "Add Candidate"
3. **Register Voters**: Enter voter addresses (use accounts from Ganache) and click "Register Voter"
4. **Start Election**: Click "Start Election" when ready

### Vote Page (`/vote`)

1. **Select Voter**: Choose an account from the dropdown (must be registered)
2. **Select Candidate**: Choose a candidate from the list
3. **Cast Vote**: Click "Cast Vote" to submit

### Results Page (`/results`)

- View real-time election results
- See vote counts and percentages
- Identify the winner

## 📋 API Endpoints

### Election Management

- `GET /api/election-info` - Get election status
- `POST /api/createElection` - Create new election
- `POST /api/addCandidate` - Add candidate
- `POST /api/registerVoter` - Register voter
- `POST /api/startElection` - Start election

### Voting

- `POST /api/vote` - Cast a vote
- `GET /api/candidates` - Get all candidates
- `GET /api/voter-status/:address` - Check voter eligibility and status

### Results

- `GET /api/results` - Get election results
- `GET /api/accounts` - Get available blockchain accounts

### Utility

- `GET /api/health` - Health check and contract status

## 🔐 Smart Contract Features

### Voting.sol

- **Admin Controls**: Election creation, candidate management, voter registration
- **Voting Logic**: One vote per eligible address, immutable vote recording
- **Security**: Access control modifiers, input validation
- **Events**: VoteCast, CandidateAdded, ElectionCreated for transparency
- **Results**: Real-time vote tallying and winner calculation

### Key Functions

- `createElection(string _electionName)`
- `addCandidate(string _name)`
- `registerVoter(address _voter)`
- `vote(uint256 _candidateId)`
- `getResults()` - Returns complete election results

## 🧪 Test Accounts (Ganache Default)

```
Account 0: 0x90F79bf6EB2c4f870365E785982E1f101E93b906 (Admin)
Account 1: 0xFFcf8FDEE72ac11b5c542428B35EEF5769C409f0
Account 2: 0x22d491Bde2303f2f43325b2108D26f1eAbA1e32b
Account 3: 0xE11BA2b4D45Eaed5996Cd0823791E0C93114882d
Account 4: 0xd03ea8624C8C5987235048901fB614fDcA89b117
Account 5: 0x95cED938F7991cd0dFcb48F0a06a40FA1aF46EBC
Account 6: 0x3E5e9111Ae8eB78Fe1CC3bb8915d5D461F3Ef9A9
Account 7: 0x28a8746e75304c0780E011BEd21C72cD78cd535E
Account 8: 0xACa94ef8bD5ffEE41947b4585a84BdA5a3d3DA6E
Account 9: 0x1dF62f291b2E969fB0849d99D9Ce41e2F137006e
```

## 🔧 Development Commands

### Blockchain

```powershell
cd blockchain
npm run ganache     # Start Ganache
npm run compile     # Compile contracts
npm run migrate     # Deploy contracts
npm run test        # Run tests (if any)
```

### Backend

```powershell
cd backend
npm start          # Start server
npm run dev        # Start with nodemon
```

### Frontend

```powershell
cd frontend
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
```

## 🐛 Troubleshooting

### Common Issues

1. **Contract not initialized error**

   - Ensure Ganache is running
   - Verify contracts are compiled and migrated
   - Check contract deployment in terminal output

2. **Transaction failed**

   - Ensure voter is registered before voting
   - Check if election has started
   - Verify account has sufficient gas

3. **Connection refused**

   - Confirm Ganache is running on port 8545
   - Check backend is running on port 5000
   - Verify frontend is connecting to correct API URL

4. **Build artifacts not found**
   - Run `npm run compile` and `npm run migrate` in blockchain directory
   - Check that `build/contracts/Voting.json` exists

### Network Configuration

- Ganache: `http://127.0.0.1:8545`
- Network ID: 1337 (or \* for development)
- Gas Limit: 6721975
- Gas Price: 20000000000

## 🔒 Security Notes

- This is an MVP for development/testing only
- In production, implement proper authentication
- Add input sanitization and validation
- Use HTTPS for all communications
- Implement proper key management
- Add comprehensive error handling

## 📝 Next Steps for Production

1. **Security Enhancements**

   - MetaMask integration for wallet connections
   - Multi-signature admin controls
   - Input validation and sanitization

2. **UI/UX Improvements**

   - Professional styling and responsive design
   - Loading states and error handling
   - Real-time updates with WebSockets

3. **Scalability**

   - IPFS for candidate information storage
   - Layer 2 solutions for reduced gas costs
   - Database caching for API responses

4. **Testing**
   - Unit tests for smart contracts
   - Integration tests for API endpoints
   - End-to-end testing for user flows

## 📄 License

MIT License - see LICENSE file for details

---

**🎯 MVP Status: Complete**

- ✅ Smart contract with voting logic
- ✅ Backend API with web3 integration
- ✅ Frontend with basic functionality
- ✅ Complete setup documentation
- ✅ Test account configuration
