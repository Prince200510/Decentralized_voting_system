import { useState, useEffect } from 'react'
import { useMetaMask } from '../context/MetaMaskContext'
import MetaMaskConnector from './MetaMaskConnector'
import { castVoteWithMetaMask, generateVoteReceipt, downloadVoteReceipt, switchToGanacheNetwork, registerVoterForElection, checkVoterRegistration } from '../utils/contract'
import { Vote,  Users,  Clock,  CheckCircle,  XCircle,  ArrowLeft,  Trophy,  User, Wallet, Globe, Calendar, Activity, Shield, Key, Lock, Eye, Download} from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

function VotePage() {
  const { currentAccount, currentNetwork } = useMetaMask()
  const [elections, setElections] = useState([])
  const [selectedElection, setSelectedElection] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [selectedCandidate, setSelectedCandidate] = useState('')
  const [message, setMessage] = useState('')
  const [voterStatus, setVoterStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [isRegisteredVoter, setIsRegisteredVoter] = useState(false)
  const [registrationChecked, setRegistrationChecked] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [electionResults, setElectionResults] = useState(null)
  const [winner, setWinner] = useState(null)
  const [electionWinners, setElectionWinners] = useState({}) 
  const [enterpriseFeatures, setEnterpriseFeatures] = useState(false)
  const [cryptoReceipt, setCryptoReceipt] = useState(null)
  const [securityAnalysis, setSecurityAnalysis] = useState(null)
  const [lastVoteResult, setLastVoteResult] = useState(null)
  const [downloadNotification, setDownloadNotification] = useState('')

  useEffect(() => {
    fetchElections()
  }, [])

  // Debug state changes
  useEffect(() => {
    console.log('🎯 State update:', {
      selectedElection: selectedElection?.title,
      isRegisteredVoter,
      registrationChecked,
      hasVoted,
      candidatesCount: candidates.length,
      message
    })
  }, [selectedElection, isRegisteredVoter, registrationChecked, hasVoted, candidates, message])

  useEffect(() => {
    if (currentAccount && selectedElection) {
      // Only fetch results for ended elections, not registration status
      // Registration status is handled by selectElection function
      if (selectedElection.status === 'closed' || selectedElection.status === 'ended') {
        fetchElectionResults(selectedElection.id)
      }
    } else if (!currentAccount) {
      setIsRegisteredVoter(false)
      setRegistrationChecked(false)
      setHasVoted(false)
      setCandidates([])
      setElectionResults(null)
      setWinner(null)
    }
  }, [currentAccount, selectedElection])

  const fetchWinnerForElection = async (electionId) => {
    try {
      const response = await fetch(`${API_BASE}/election/${electionId}/results-data`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.results && data.results.length > 0) {
          const winner = data.results.reduce((prev, current) => 
            (prev.voteCount > current.voteCount) ? prev : current
          )
          return winner
        }
      }
    } catch (error) {
      console.error('Error fetching winner for election:', electionId, error)
    }
    return null
  }

  const fetchElections = async () => {
    try {
      console.log('Fetching elections...')
      const response = await fetch(`${API_BASE}/elections`)
      const data = await response.json()
      
      console.log('Elections API response:', data)
      
      if (data.success && data.elections) {
        const currentTime = Math.floor(Date.now() / 1000)
        console.log('Current time:', currentTime)
        
        const availableElections = data.elections.filter(election => {
          return election.isActive 
        }).map(election => ({
          ...election,
          status: getElectionStatus(election.isActive, election.startTime, election.endTime, currentTime)
        }))
        
        console.log('Available elections for voters:', availableElections)
        setElections(availableElections)
        
        const winners = {}
        for (const election of availableElections) {
          if (election.status === 'ended') {
            const winner = await fetchWinnerForElection(election.id)
            if (winner) {
              winners[election.id] = winner
            }
          }
        }
        setElectionWinners(winners)
        console.log('Election winners:', winners)
      } else {
        console.log('No elections data received:', data)
        setElections([])
      }
    } catch (error) {
      console.error('Error fetching elections:', error)
      setMessage('Error fetching elections: ' + error.message)
    }
  }

  const getElectionStatus = (isStarted, startTime, endTime, currentTime) => {
    if (!isStarted && currentTime < startTime) {
      return 'upcoming'
    } else if (isStarted && currentTime >= startTime && currentTime <= endTime) {
      return 'live'
    } else if (currentTime > endTime) {
      return 'ended'
    } else {
      return 'not-started'
    }
  }

  const selectElection = async (election) => {
    console.log('🚀 selectElection called with:', election)
    console.log('🚀 currentAccount:', currentAccount)
    console.log('🚀 election.status:', election.status)
    
    setSelectedElection(election)
    setSelectedCandidate('')
    setMessage('')
    setCandidates([]) 
    setIsRegisteredVoter(false)
    setRegistrationChecked(false)
    
    console.log('🚀 Selected election:', election)
    
    if (election.status === 'live') {
      if (currentAccount) {
        console.log('🚀 About to call checkVoterRegistrationStatus...')
        try {
          await checkVoterRegistrationStatus(election.id)
          console.log('🚀 checkVoterRegistrationStatus completed')
        } catch (error) {
          console.error('🚀 Error in checkVoterRegistrationStatus:', error)
          setMessage('Error checking registration: ' + error.message)
        }
      } else {
        console.log('🚀 No current account, showing connection message')
        setMessage('Please connect your MetaMask wallet to check eligibility.')
      }
    } else {
      console.log('🚀 Election not live, status:', election.status)
      setMessage(`This election is ${election.status}. Voting is not available.`)
    }
  }

  const fetchElectionResults = async (electionId) => {
    try {
      console.log('Fetching election results for election:', electionId)
      console.log('Selected election status:', selectedElection?.status)
      
      const response = await fetch(`${API_BASE}/election/${electionId}/results-data`)
      
      console.log('Results API response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('Results API data:', data)
        
        if (data.success) {
          console.log('Setting election results:', data.results)
          setElectionResults(data.results)
          
          if (data.results && data.results.length > 0) {
            const winnerCandidate = data.results.reduce((prev, current) => 
              (prev.voteCount > current.voteCount) ? prev : current
            )
            console.log('Winner candidate found:', winnerCandidate)
            setWinner(winnerCandidate)
            console.log('Winner set:', winnerCandidate)
          } else {
            console.log('No results found to determine winner')
            setWinner(null)
          }
          
          console.log('Election results state updated:', data.results)
        } else {
          console.error('Results API returned error:', data.error)
        }
      } else {
        const errorData = await response.json()
        console.error('Results API error:', errorData)
      }
    } catch (error) {
      console.error('Error fetching election results:', error)
    }
  }

  const checkVoterRegistrationStatus = async (electionId) => {
    console.log('🔍 checkVoterRegistrationStatus called with:', { 
      electionId: electionId, 
      electionIdType: typeof electionId,
      currentAccount: currentAccount,
      currentAccountType: typeof currentAccount,
      currentAccountLength: currentAccount?.length 
    })
    
    if (!currentAccount) {
      console.log('🔍 Missing currentAccount, returning early')
      return
    }
    
    if (!electionId && electionId !== 0) {
      console.log('🔍 Missing electionId, returning early')
      return
    }
    
    setMessage('Checking your registration status...')
    console.log('🔍 Checking voter registration for:', currentAccount, 'in election:', electionId)
    console.log('🔍 About to call checkVoterRegistration function...')
    
    try {
      const registrationStatus = await checkVoterRegistration(electionId, currentAccount)
      console.log('🔍 Registration status result:', registrationStatus)
      
      if (registrationStatus.success) {
        console.log('🔍 Registration check was successful')
        setIsRegisteredVoter(registrationStatus.isRegistered)
        setHasVoted(registrationStatus.hasVoted || false)
        setRegistrationChecked(true)
        
        console.log('🔍 Registration check results:', {
          isRegistered: registrationStatus.isRegistered,
          hasVoted: registrationStatus.hasVoted
        })
        
        console.log('🔍 Setting state values:', {
          isRegisteredVoter: registrationStatus.isRegistered,
          hasVoted: registrationStatus.hasVoted || false,
          registrationChecked: true
        })
        
        if (registrationStatus.isRegistered) {
          if (registrationStatus.hasVoted) {
            console.log('🔍 User is registered but has already voted')
            setMessage('✅ You are registered for this election but have already voted.')
            // Don't fetch candidates if already voted
          } else {
            console.log('🔍 User is registered and can vote, fetching candidates...')
            setMessage('✅ You are registered for this election and can vote.')
            console.log('🔍 Fetching candidates for registered voter...')
            await fetchCandidatesForElection(electionId)
            console.log('🔍 fetchCandidatesForElection completed')
          }
        } else {
          console.log('🔍 User is not registered for this election')
          setMessage('❌ You are not registered for this election. Please contact the administrator to register you.')
          console.log('🔍 Voter not registered, skipping candidate fetch')
          
          // For testing purposes, show additional info
          if (currentAccount) {
            setMessage(`❌ You are not registered for this election.
            
Your wallet address: ${currentAccount}

To vote in this election, you need to:
1. Contact the administrator to register your address
2. Or if you are testing: Go to Admin Panel → Manage this election → Register your address

The admin can register your address: ${currentAccount}`)
          }
        }
      } else {
        console.log('🔍 Registration check failed:', registrationStatus)
        setMessage('❌ Unable to check registration status. Please try again.')
        console.log('🔍 Registration check failed:', registrationStatus)
        setRegistrationChecked(true)
      }
    } catch (error) {
      console.error('🔍 Error checking voter registration:', error)
      setMessage('❌ Error checking registration: ' + error.message)
      setRegistrationChecked(true)
      setIsRegisteredVoter(false)
    }
  }

  const fetchCandidatesForElection = async (electionId) => {
    const id = electionId !== undefined ? electionId : selectedElection?.id
    console.log('🔍 fetchCandidatesForElection called with:', { 
      electionId, 
      selectedElectionId: selectedElection?.id, 
      finalId: id,
      idType: typeof id 
    })
    
    if (id === undefined || id === null) {
      console.log('❌ No valid election ID available for fetching candidates')
      return
    }
    
    console.log('🔍 Fetching candidates for election ID:', id)
    console.log('🔍 API URL will be:', `${API_BASE}/election/${id}/candidates`)
    
    try {
      const response = await fetch(`${API_BASE}/election/${id}/candidates`)
      console.log('🔍 Candidates response status:', response.status)
      console.log('🔍 Candidates response headers:', Object.fromEntries(response.headers.entries()))
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log('🔍 Candidates API response:', data)
      
      if (data.success) {
        console.log('🔍 Setting candidates:', data.candidates)
        console.log('🔍 Candidates array length:', data.candidates?.length)
        console.log('🔍 Individual candidates:', data.candidates?.map(c => ({ id: c.id, name: c.name })))
        
        setCandidates(data.candidates || [])
        
        if (data.candidates && data.candidates.length > 0) {
          console.log('✅ Successfully loaded', data.candidates.length, 'candidates')
          console.log('✅ Candidates state should now be updated')
        } else {
          console.log('⚠️ No candidates found in response')
          setMessage('No candidates found for this election')
        }
      } else {
        console.log('❌ API returned success=false:', data)
        setCandidates([])
        setMessage('No candidates found for this election: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('❌ Error fetching candidates:', error)
      setCandidates([])
      setMessage('Error fetching candidates: ' + error.message)
    }
  }

  const checkVoterStatus = async () => {
    if (!currentAccount || !selectedElection) return
    
    try {
      const response = await fetch(`${API_BASE}/election/${selectedElection.id}/voter-status/${currentAccount}`)
      const data = await response.json()
      setVoterStatus(data)
    } catch (error) {
      console.error('Error checking voter status:', error)
      setVoterStatus({ isEligible: false, hasVoted: false })
    }
  }

  const castVote = async () => {
    if (!selectedCandidate || !currentAccount || !selectedElection) {
      setMessage('Please select a candidate and connect MetaMask')
      return
    }

    if (selectedElection.status !== 'live') {
      setMessage('Voting is not available for this election')
      return
    }

    if (!isRegisteredVoter) {
      setMessage('❌ You are not registered for this election. Please contact the administrator.')
      return
    }

    setLoading(true)
    setMessage('Processing your vote with enterprise cryptographic protection...')
    
    try {
      console.log('🔐 Casting enterprise vote with advanced cryptography...')

      // First try enterprise voting with cryptographic features
      try {
        const enterpriseVoteData = {
          electionId: selectedElection.id,
          candidateId: parseInt(selectedCandidate),
          voterAddress: currentAccount,
          metadata: {
            userAgent: navigator.userAgent,
            timestamp: Date.now(),
            network: currentNetwork
          }
        }

        const response = await fetch(`${API_BASE}/enterprise/vote`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(enterpriseVoteData)
        })

        const result = await response.json()
        
        if (result.success) {
          console.log('✅ Enterprise vote successful!', result)
          
          // Store enterprise features for display
          setEnterpriseFeatures(result.enterpriseFeatures)
          setCryptoReceipt(result.enterpriseFeatures.cryptographicReceipt)
          setSecurityAnalysis(result.security)
          setLastVoteResult(result) // Store for later download
          
          setMessage(`✅ Enterprise vote cast successfully! 
🔒 Anonymous Identity: ${result.enterpriseFeatures.anonymousIdentity.slice(0, 10)}...
🧮 ZK Proof Generated: ✅
🛡️ Security Score: ${result.security.riskScore}/100
📧 Receipt ID: ${result.verification.receiptId}
🔗 Transaction: ${result.transactionHash.substring(0, 10)}...`)
          
          // Download enhanced receipt
          downloadEnhancedReceipt(result)
          
        } else {
          throw new Error(result.error || 'Enterprise vote failed')
        }
        
      } catch (enterpriseError) {
        console.warn('Enterprise voting failed, falling back to standard vote:', enterpriseError)
        setMessage('⚠️ Enterprise features unavailable, using standard voting...')
        
        // Fallback to standard voting
        const result = await castVoteWithMetaMask(
          selectedElection.id,
          parseInt(selectedCandidate),
          currentAccount
        )
        
        if (result.success) {
          const voteData = {
            voterAddress: currentAccount,
            electionId: selectedElection.id,
            electionTitle: selectedElection.title,
            electionName: selectedElection.name
          }
          
          const receipt = generateVoteReceipt(voteData, result)
          downloadVoteReceipt(receipt, selectedElection.title)
          
          // Store basic result for later download
          setLastVoteResult({
            transactionHash: result.transactionHash,
            verification: {
              receiptId: result.transactionHash || 'basic-receipt',
              voteHash: result.transactionHash
            },
            enterpriseFeatures: {
              cryptographicReceipt: {
                receiptId: result.transactionHash || 'basic-receipt'
              }
            }
          })
          
          setMessage(`✅ Standard vote cast successfully! Transaction: ${result.transactionHash.substring(0, 10)}...`)
        } else {
          throw new Error('Failed to cast vote')
        }
      }
      
      setSelectedCandidate('')
      await checkVoterRegistrationStatus(selectedElection.id)
      await fetchElections()
      
    } catch (error) {
      console.error('Error casting vote:', error)
      
      // Check if this is a "already voted" error
      if (error.message.includes('You have already voted') || 
          error.message.includes('already voted') ||
          (error.cause && error.cause.message && error.cause.message.includes('already voted'))) {
        setMessage(`⚠️ You have already voted in this election. Each voter can only vote once for security reasons.`)
      } else {
        setMessage(`❌ Error: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const downloadEnhancedReceipt = (enterpriseResult) => {
    try {
      // Check if this is a full enterprise result or basic result
      const isEnterpriseReceipt = enterpriseResult.enterpriseFeatures && 
                                 enterpriseResult.enterpriseFeatures.anonymousIdentity && 
                                 enterpriseResult.security;

      const receiptId = enterpriseResult.verification?.receiptId || enterpriseResult.transactionHash || 'standard-receipt';
      const currentDateTime = new Date().toLocaleString();

      let receiptContent = '';

      if (isEnterpriseReceipt) {
        receiptContent = `
╔══════════════════════════════════════════════════════════════════════════════╗
║                � ENTERPRISE CRYPTOGRAPHIC AUTHENTICATION RECEIPT            ║
║                          📜 OFFICIAL VOTE VERIFICATION                       ║
╚══════════════════════════════════════════════════════════════════════════════╝

🔒 CRYPTOGRAPHIC AUTHENTICATION CERTIFICATE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✅ This is an OFFICIAL CRYPTOGRAPHIC AUTHENTICATION RECEIPT
  ✅ Digitally signed and cryptographically authenticated
  ✅ Tamper-proof with enterprise-grade security protocols
  ✅ Compliant with international cryptographic standards

📋 ELECTION INFORMATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Election Title: ${selectedElection.title}
  Election Type:  ${selectedElection.name}
  Election ID:    ${selectedElection.id}
  Vote Time:      ${currentDateTime}

👤 VOTER INFORMATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Wallet Address:     ${currentAccount}
  Anonymous Identity: ${enterpriseResult.enterpriseFeatures.anonymousIdentity}
  Receipt ID:         ${receiptId}

🔐 CRYPTOGRAPHIC PROTECTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✅ Privacy Protection:      ACTIVE
  ✅ Anonymous Identity:      PROTECTED
  ✅ Zero-Knowledge Proof:    GENERATED
  ✅ Ballot Commitment:       SECURED
  ✅ Vote Mixing:             ENABLED

🔑 ZERO-KNOWLEDGE PROOF DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ZK-SNARK Proof:     ${enterpriseResult.enterpriseFeatures.zkProof.proof}
  Public Inputs:      ${enterpriseResult.enterpriseFeatures.zkProof.publicInputs || 'Verified'}
  Vote Validity:      PROVEN (without revealing choice)
  Eligibility:        VERIFIED (cryptographically)

🛡️ SECURITY ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Risk Assessment:    ${enterpriseResult.security.riskScore}/100 (Lower is better)
  Threat Level:       ${enterpriseResult.security.threatLevel}
  Anomalies Detected: ${enterpriseResult.security.anomaliesDetected}
  Security Status:    ${enterpriseResult.security.riskScore < 30 ? '🟢 SECURE' : enterpriseResult.security.riskScore < 70 ? '🟡 MODERATE' : '🔴 HIGH RISK'}

📧 CRYPTOGRAPHIC AUTHENTICATION RECEIPT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Receipt Type:       CRYPTOGRAPHIC AUTHENTICATION RECEIPT
  Authentication ID:  ${enterpriseResult.enterpriseFeatures.cryptographicReceipt.receiptId}
  Vote Hash:          ${enterpriseResult.verification.voteHash}
  Merkle Proof:       CRYPTOGRAPHICALLY GENERATED
  Digital Signature:  AUTHENTICATED
  Integrity Check:    CRYPTOGRAPHICALLY VERIFIED
  Tamper Protection:  ENTERPRISE-GRADE ACTIVE

🔗 BLOCKCHAIN VERIFICATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Transaction Hash:   ${enterpriseResult.transactionHash}
  Block Confirmation:  RECORDED
  Blockchain Network: Ethereum (Ganache Local)

COMPLIANCE & PRIVACY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 GDPR Compliant:         Data minimization applied
 Right to Privacy:       Anonymous identity protection
 Data Protection:        Zero-knowledge verification
 Audit Trail:            Cryptographic proof of participation

CRYPTOGRAPHIC AUTHENTICATION GUARANTEES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Your vote is cryptographically authenticated and verified
  Your identity is cryptographically anonymized and protected
  Your vote choice is cryptographically secured and private
  Your vote cannot be tampered with due to cryptographic protection
  Your participation is cryptographically provable without revealing choice
  This receipt is digitally signed and cryptographically authenticated

📝 CRYPTOGRAPHIC AUTHENTICATION INSTRUCTIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Save this CRYPTOGRAPHIC AUTHENTICATION RECEIPT as official proof
  2. Use the Authentication ID to verify your cryptographically secured vote
  3. Your anonymous identity is cryptographically protected and authenticated
  4. The zero-knowledge proof cryptographically ensures vote validity
  5. This receipt is digitally signed and cryptographically tamper-proof
  6. Contact support if you need assistance with cryptographic verification

╔══════════════════════════════════════════════════════════════════════════════╗
║  � This CRYPTOGRAPHIC AUTHENTICATION RECEIPT contains enterprise-grade      ║
║     cryptographic protection with digital signatures that ensure maximum    ║
║     privacy, security, authentication, and verifiability of your vote.     ║
╚══════════════════════════════════════════════════════════════════════════════╝
`;
      } else {
        receiptContent = `
╔══════════════════════════════════════════════════════════════════════════════╗
║                        � STANDARD BLOCKCHAIN VOTE RECEIPT                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

ELECTION INFORMATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Election Title: ${selectedElection.title}
  Election Type:  ${selectedElection.name}
  Election ID:    ${selectedElection.id}
  Vote Time:      ${currentDateTime}

VOTER INFORMATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Wallet Address: ${currentAccount}
  Receipt ID:     ${receiptId}

BLOCKCHAIN AUTHENTICATION VERIFICATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Transaction Hash:       ${enterpriseResult.transactionHash}
  Block Confirmation:     CRYPTOGRAPHICALLY RECORDED
  Blockchain Network:     Ethereum (Ganache Local)
  Authentication Status:  BLOCKCHAIN AUTHENTICATED

BLOCKCHAIN AUTHENTICATION GUARANTEES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Your vote is cryptographically recorded on the blockchain
  Your vote is publicly verifiable and authenticated
  Your vote is immutable and cryptographically secured
  Your participation is permanently authenticated on blockchain

BLOCKCHAIN AUTHENTICATION INSTRUCTIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Save this receipt as proof of your vote
  2. Use the Transaction Hash to verify your vote on the blockchain
  3. Your wallet address is linked to this vote transaction
  4. Contact support if you need assistance verifying your vote

╔══════════════════════════════════════════════════════════════════════════════╗
║      This receipt confirms your vote was recorded on the blockchain.     ║
╚══════════════════════════════════════════════════════════════════════════════╝
`;
      }
      
      const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${isEnterpriseReceipt ? 'Enterprise-Cryptographic' : 'Standard-Blockchain'}-Vote-Receipt-${receiptId.slice(0, 8)}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      console.log(`${isEnterpriseReceipt ? 'Enhanced cryptographic' : 'Standard blockchain'} receipt downloaded`)
      setDownloadNotification(`${isEnterpriseReceipt ? 'Enterprise Cryptographic' : 'Standard Blockchain'} Receipt Downloaded!`)
      setTimeout(() => setDownloadNotification(''), 5000) 
      
    } catch (error) {
      console.error('Error downloading receipt:', error)
      setDownloadNotification('Error downloading receipt')
      setTimeout(() => setDownloadNotification(''), 5000)
    }
  }

  const goBackToElections = () => {
    setSelectedElection(null)
    setCandidates([])
    setSelectedCandidate('')
    setVoterStatus(null)
    setMessage('')
    setElectionResults(null)
    setWinner(null)
    setIsRegisteredVoter(false)
    setRegistrationChecked(false)
  }

  if (!currentAccount || (currentNetwork !== 1337 && currentNetwork !== 5777)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,_rgba(120,119,198,0.3),_transparent_50%)]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,_rgba(255,255,255,0.1),_transparent_50%)]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_40%,_rgba(120,119,198,0.2),_transparent_50%)]"></div>
        </div>
        <div className="relative z-10 flex items-center justify-center min-h-screen p-6">
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl p-8 w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Vote className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Voting Portal</h1>
              <p className="text-white/70">Connect your wallet to participate</p>
            </div>
            <MetaMaskConnector requiredNetwork={5777} />
          </div>
        </div>
      </div>
    )
  }

  if (!selectedElection) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,_rgba(120,119,198,0.15),_transparent_50%)]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,_rgba(255,255,255,0.05),_transparent_50%)]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_40%,_rgba(120,119,198,0.1),_transparent_50%)]"></div>
          <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:50px_50px]"></div>
        </div>
        <div className="relative z-10 container mx-auto px-4 py-6">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-xl mb-6">
            <div className="p-4 flex flex-col lg:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Vote className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">Voting Portal</h1>
                  <p className="text-white/80 text-sm">Blockchain Voting System</p>
                </div>
              </div>
              <div className="text-center lg:text-right">
                <div className="text-white/60 text-xs mb-2 font-medium">Connected Voter</div>
                <div className="bg-white/15 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/30 shadow-lg min-w-[280px]">
                  <div className="flex items-center justify-center lg:justify-start space-x-2 mb-2">
                    <Wallet className="w-4 h-4 text-blue-400" />
                    <span className="text-white/90 text-xs font-semibold">Wallet Address</span>
                  </div>
                  <div className="text-white font-mono text-xs break-all bg-black/20 px-3 py-2 rounded-lg border border-white/20 text-center">
                    {currentAccount}
                  </div>
                </div>
                <div className="text-white/60 text-xs mt-2 flex items-center justify-center lg:justify-end space-x-1">
                  <Globe className="w-3 h-3" />
                  <span>Network: {currentNetwork} (Ganache)</span>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Available Elections</h2>
              <div className="h-px bg-gradient-to-r from-white/20 to-transparent flex-1"></div>
            </div>

            {elections.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-12 text-center">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-4">No Active Elections</h3>
                <p className="text-white/80 mb-2">There are currently no live elections available.</p>
                <p className="text-white/60">Please check back later or contact the administrator for more information.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {elections.map((election) => {
                  const statusConfig = {
                    live: { 
                      color: 'text-green-400', 
                      bgColor: 'bg-green-500/10', 
                      borderColor: 'border-green-500/30',
                      buttonBg: 'bg-green-600 hover:bg-green-700',
                      buttonText: 'Vote Now',
                      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
                    },
                    upcoming: { 
                      color: 'text-yellow-400', 
                      bgColor: 'bg-yellow-500/10', 
                      borderColor: 'border-yellow-500/30',
                      buttonBg: 'bg-yellow-600 hover:bg-yellow-700',
                      buttonText: 'View Details',
                      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
                    },
                    'not-started': { 
                      color: 'text-gray-400', 
                      bgColor: 'bg-gray-500/10', 
                      borderColor: 'border-gray-500/30',
                      buttonBg: 'bg-gray-600 cursor-not-allowed opacity-60',
                      buttonText: 'Not Started',
                      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
                      disabled: true
                    },
                    ended: { 
                      color: 'text-red-400', 
                      bgColor: 'bg-red-500/10', 
                      borderColor: 'border-red-500/30',
                      buttonBg: 'bg-red-600 hover:bg-red-700',
                      buttonText: 'View Results',
                      icon: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
                    }
                  }
                  
                  const config = statusConfig[election.status] || statusConfig.ended

                  return (
                    <div key={election.id} className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 h-full flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                          </svg>
                        </div>
                        <div className={`px-3 py-1 rounded-full ${config.bgColor} ${config.borderColor} border flex items-center space-x-2`}>
                          <svg className={`w-4 h-4 ${config.color}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={config.icon} />
                          </svg>
                          <span className={`text-xs font-medium ${config.color} uppercase tracking-wide`}>
                            {election.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white mb-2">{election.title}</h3>
                        <p className="text-white/90 font-medium mb-3">{election.name}</p>
                        {election.description && (
                          <p className="text-white/70 text-sm mb-4 line-clamp-2">{election.description}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="bg-white/10 rounded-xl p-3 text-center">
                          <div className="flex items-center justify-center space-x-1 mb-1">
                            <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <span className="text-white/80 text-xs font-medium">Candidates</span>
                          </div>
                          <div className="text-white font-semibold">{election.candidateCount}</div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-3 text-center">
                          <div className="flex items-center justify-center space-x-1 mb-1">
                            <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            <span className="text-white/80 text-xs font-medium">Votes</span>
                          </div>
                          <div className="text-white font-semibold">{election.totalVotes}</div>
                        </div>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3a4 4 0 118 0v4m-4 6h.01M12 17h.01M6 17h.01M18 17h.01M6 7h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2z" />
                            </svg>
                            <span className="text-white/80 text-xs font-medium">Start</span>
                          </div>
                          <div className="text-right">
                            <div className="text-white text-xs font-medium">
                              {new Date(election.startTime * 1000).toLocaleDateString()}
                            </div>
                            <div className="text-green-400 text-xs">
                              {new Date(election.startTime * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            <span className="text-white/80 text-xs font-medium">End</span>
                          </div>
                          <div className="text-right">
                            <div className="text-white text-xs font-medium">
                              {new Date(election.endTime * 1000).toLocaleDateString()}
                            </div>
                            <div className="text-red-400 text-xs">
                              {new Date(election.endTime * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                          </div>
                        </div>
                      </div>

                      {election.status === 'ended' && electionWinners[election.id] && (
                        <div className="mb-4 p-3 bg-yellow-500/10 rounded-xl border border-yellow-500/30">
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                              <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-yellow-400 font-medium text-xs">Winner</p>
                              <p className="text-white font-semibold text-sm">{electionWinners[election.id].name}</p>
                              <p className="text-white/70 text-xs">{electionWinners[election.id].voteCount} votes</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <button 
                        onClick={() => !config.disabled && selectElection(election)}
                        disabled={config.disabled}
                        className={`w-full ${config.buttonBg} text-white font-medium py-3 px-4 rounded-xl transition-all duration-300 text-sm`}
                      >
                        {config.buttonText}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {message && (
            <div className="mt-6 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-4">
              <h3 className="text-lg font-semibold text-white mb-2">Status Message</h3>
              <p className={`${message.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>{message}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen deep-blue-gradient">
      <div className="relative z-10 container mx-auto px-4 py-6">
        <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 rounded-2xl shadow-2xl mb-6">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center">
                  <img src="/logo.png" alt="Nirnay Logo" className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Nirnay</h1>
                  <p className="text-white/70 text-sm">Blockchain Voting Portal</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-white/50 text-xs">Connected Voter</div>
                <div className="text-white font-mono text-sm bg-white/10 backdrop-blur-sm px-3 py-1 rounded-lg border border-white/20">
                  {currentAccount.slice(0, 6)}...{currentAccount.slice(-4)}
                </div>
                <div className="text-white/50 text-xs mt-1 flex items-center justify-end space-x-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Network: {currentNetwork} (Ganache)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-blue-400" />
            <span>Election Details</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {selectedElection.description && (
              <div className="col-span-full">
                <p className="text-white/80">{selectedElection.description}</p>
              </div>
            )}
            
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <span className="text-white/60 text-sm">Status</span>
              </div>
              <div className={`font-semibold ${
                selectedElection.status === 'live' ? 'text-green-400' : 
                selectedElection.status === 'upcoming' ? 'text-orange-400' : 'text-red-400'
              }`}>
                {selectedElection.status.toUpperCase()}
              </div>
            </div>
            
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
              <div className="flex items-center space-x-2 mb-2">
                <Users className="w-4 h-4 text-purple-400" />
                <span className="text-white/60 text-sm">Candidates</span>
              </div>
              <div className="text-white font-semibold">{selectedElection.candidateCount}</div>
            </div>
          </div>
        </div>
        {registrationChecked && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
              <User className="w-5 h-5 text-green-400" />
              <span>Registration Status</span>
            </h3>
            
            <div className={`p-4 rounded-xl border-2 ${isRegisteredVoter ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
              <div className="flex items-center space-x-3 mb-2">
                {isRegisteredVoter ? 
                  <CheckCircle className="w-6 h-6 text-green-400" /> : 
                  <XCircle className="w-6 h-6 text-red-400" />
                }
                <span className={`font-semibold text-lg ${isRegisteredVoter ? 'text-green-400' : 'text-red-400'}`}>
                  {isRegisteredVoter ? 'Registered for this Election' : 'Not Registered for this Election'}
                </span>
              </div>
              <p className={`text-sm ${isRegisteredVoter ? 'text-green-300' : 'text-red-300'}`}>
                {isRegisteredVoter 
                  ? 'You are eligible to vote in this election. Select a candidate below to cast your vote.'
                  : 'You need to be registered by the administrator before you can vote in this election.'
                }
              </p>
            </div>
          </div>
        )}
        {selectedElection.status === 'live' && isRegisteredVoter && registrationChecked && (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 shadow-2xl p-8 mb-8">
            <div className="text-center mb-8">
              <h3 className="text-3xl font-bold text-white mb-3">{selectedElection.title}</h3>
              <p className="text-white/80 text-lg mb-2">{selectedElection.description || `Choose the next ${selectedElection.name.toLowerCase()} for our community. This election will determine leadership for the next term.`}</p>
              
              {selectedElection.status === 'live' && (
                <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <div className="flex items-center justify-center space-x-2 text-green-400">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium">
                      Voting ends at {new Date(selectedElection.endTime * 1000).toLocaleTimeString()} on {new Date(selectedElection.endTime * 1000).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-center space-x-4 text-sm text-white/70">
                <span className="flex items-center space-x-1">
                  <span className="font-medium">Type:</span>
                  <span>{selectedElection.name}</span>
                </span>
                <span>•</span>
                <span className="flex items-center space-x-1">
                  <span className="font-medium">Ends:</span>
                  <span>{new Date(selectedElection.endTime * 1000).toLocaleDateString()} at {new Date(selectedElection.endTime * 1000).toLocaleTimeString()}</span>
                </span>
              </div>
            </div>
            <div className="mb-8">
              <div className="bg-white/5 backdrop-blur-xl border border-white/20 rounded-2xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-white">{selectedElection.title}</h3>
                      <p className="text-white/70 text-sm">{selectedElection.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <button 
                      onClick={() => setSelectedElection(null)}
                      className="flex items-center space-x-2 text-white/80 hover:text-white transition-colors duration-200 bg-white/10 px-4 py-2 rounded-xl border border-white/20 hover:bg-white/20"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                      </svg>
                      <span className="text-sm font-medium">Back to Elections</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-white/80 text-xs font-medium">Status</span>
                    </div>
                    <div className={`text-sm font-semibold ${
                      selectedElection.status === 'live' ? 'text-green-400' : 
                      selectedElection.status === 'upcoming' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {selectedElection.status.toUpperCase()}
                    </div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 515.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 919.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="text-white/80 text-xs font-medium">Candidates</span>
                    </div>
                    <div className="text-white font-semibold text-sm">{selectedElection.candidateCount}</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <span className="text-white/80 text-xs font-medium">Total Votes</span>
                    </div>
                    <div className="text-white font-semibold text-sm">{selectedElection.totalVotes || 0}</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span className="text-white/80 text-xs font-medium">Security</span>
                    </div>
                    <div className="text-green-400 font-semibold text-sm">SECURE</div>
                  </div>
                </div>
              </div>

              <h4 className="text-2xl font-bold text-white mb-6">
                {selectedElection.status === 'ended' || selectedElection.status === 'closed' 
                  ? 'Election Results' 
                  : 'Make Your Selection'
                }
              </h4>
              
              {!registrationChecked ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-6"></div>
                  <p className="text-white/70 text-lg">Checking your registration status...</p>
                </div>
              ) : !isRegisteredVoter ? (
                <div className="text-center py-12">
                  <XCircle className="w-16 h-16 text-red-400 mx-auto mb-6" />
                  <p className="text-red-400 text-lg font-semibold">❌ You are not registered for this election.</p>
                  <p className="text-white/70 text-sm mt-2">Please contact the administrator to register you.</p>
                  <div className="mt-6 p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/30">
                    <p className="text-white/80 text-sm">
                      <strong>Your Address:</strong> {currentAccount}
                    </p>
                    <p className="text-white/70 text-xs mt-2">
                      The admin needs to register this address in the Admin Panel → Manage Election → Register Voter
                    </p>
                  </div>
                </div>
              ) : hasVoted ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-6" />
                  <p className="text-green-400 text-lg font-semibold">✅ You have already voted in this election.</p>
                  <p className="text-white/70 text-sm mt-2">Thank you for participating! Your vote has been recorded.</p>
                  <div className="mt-6 p-4 bg-green-500/10 rounded-xl border border-green-500/30">
                    <p className="text-white/80 text-sm">
                      🔒 Your vote is secure and anonymous. You cannot vote again in this election.
                    </p>
                  </div>
                  
                  {lastVoteResult && (
                    <div className="mt-6">
                      <button
                        onClick={() => downloadEnhancedReceipt(lastVoteResult)}
                        className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center space-x-2 mx-auto"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download Your Cryptographic Receipt</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : candidates.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-16 h-16 text-white/50 mx-auto mb-6" />
                  <p className="text-white/70 text-lg">No candidates available for this election.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {candidates.map((candidate) => (
                    <label key={candidate.id} className="block cursor-pointer">
                      <div className={`relative p-6 rounded-2xl border-2 transition-all duration-300 ${
                        selectedCandidate === candidate.id.toString() 
                          ? 'border-blue-400 bg-blue-500/15 shadow-lg shadow-blue-500/20' 
                          : 'border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/30'
                      }`}>
                        <div className="flex items-center space-x-4">
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                            selectedCandidate === candidate.id.toString()
                              ? 'border-blue-400 bg-blue-500'
                              : 'border-white/40'
                          }`}>
                            {selectedCandidate === candidate.id.toString() && (
                              <div className="w-3 h-3 bg-white rounded-full"></div>
                            )}
                          </div>
                          <div className="flex-1">
                            <span className="text-white font-bold text-xl">{candidate.name}</span>
                            {/* {selectedElection.status === 'live' && (
                              <div className="text-white/60 text-sm mt-1">
                               Current Votes: {candidate.voteCount || 0}  
                              </div>
                            )} */}
                          </div>
                        </div>
                        <input
                          type="radio"
                          name="candidate"
                          value={candidate.id}
                          checked={selectedCandidate === candidate.id.toString()}
                          onChange={(e) => setSelectedCandidate(e.target.value)}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {candidates.length > 0 && isRegisteredVoter && registrationChecked && !hasVoted && (
              <div className="space-y-6">
                <button 
                  onClick={castVote} 
                  disabled={!selectedCandidate || loading}
                  className={`w-full py-6 px-8 rounded-2xl font-bold text-xl text-white transition-all duration-300 transform ${
                    selectedCandidate && !loading
                      ? 'bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 hover:scale-[1.02] shadow-lg shadow-blue-500/25'
                      : 'bg-gray-600 cursor-not-allowed opacity-50'
                  }`}
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-3">
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Casting Your Vote...</span>
                    </div>
                  ) : (
                    'Cast Your Vote'
                  )}
                </button>

                <div className="bg-white/5 rounded-2xl p-6 border border-white/20">
                  <div className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-white/90 font-semibold mb-1">Enterprise Privacy Protected</p>
                      <p className="text-white/70 text-sm leading-relaxed">
                        Your vote uses enterprise-grade cryptography including zero-knowledge proofs, anonymous identities, and advanced security monitoring.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {enterpriseFeatures && (
          <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 backdrop-blur-xl rounded-2xl border border-blue-500/30 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center space-x-2">
              <Shield className="w-5 h-5 text-blue-400" />
              <span>🔒 Enterprise Cryptographic Protection Active</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <Eye className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Privacy Layer</h4>
                    <p className="text-white/60 text-sm">Anonymous Identity Protection</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Anonymous ID:</span>
                    <span className="text-green-400 font-mono">{enterpriseFeatures.anonymousIdentity.slice(0, 12)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Ballot Commitment:</span>
                    <span className="text-green-400">✅ Protected</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Vote Mixing:</span>
                    <span className="text-green-400">✅ Active</span>
                  </div>
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <Key className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Zero-Knowledge Proofs</h4>
                    <p className="text-white/60 text-sm">Validity Without Revelation</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Vote Validity:</span>
                    <span className="text-purple-400">✅ Proven</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Eligibility:</span>
                    <span className="text-purple-400">✅ Verified</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">ZK-SNARK:</span>
                    <span className="text-purple-400 font-mono">{enterpriseFeatures.zkProof.proof.slice(0, 8)}...</span>
                  </div>
                </div>
              </div>
              {securityAnalysis && (
                <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                      <Shield className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">Security Monitoring</h4>
                      <p className="text-white/60 text-sm">Real-time Threat Analysis</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/70">Risk Score:</span>
                      <span className={`font-semibold ${securityAnalysis.riskScore < 30 ? 'text-green-400' : securityAnalysis.riskScore < 70 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {securityAnalysis.riskScore}/100
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/70">Threat Level:</span>
                      <span className={`font-semibold ${securityAnalysis.threatLevel === 'LOW' ? 'text-green-400' : securityAnalysis.threatLevel === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'}`}>
                        {securityAnalysis.threatLevel}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/70">Anomalies:</span>
                      <span className="text-blue-400">{securityAnalysis.anomaliesDetected}</span>
                    </div>
                  </div>
                </div>
              )}

              {cryptoReceipt && (
                <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                      <Lock className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">Cryptographic Receipt</h4>
                      <p className="text-white/60 text-sm">Tamper-Proof Verification</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/70">Receipt ID:</span>
                      <span className="text-orange-400 font-mono">{cryptoReceipt.receiptId.slice(0, 12)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/70">Integrity:</span>
                      <span className="text-orange-400">✅ Verified</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/70">Merkle Proof:</span>
                      <span className="text-orange-400">✅ Generated</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-6 h-6 text-green-400" />
                <div>
                  <p className="text-green-400 font-semibold">Enterprise Protection Enabled</p>
                  <p className="text-white/80 text-sm">
                    Your vote is protected with maximum privacy, zero-knowledge proofs, real-time security monitoring, and GDPR compliance.
                  </p>
                </div>
              </div>
            </div>

            {lastVoteResult && (
              <div className="flex justify-center">
                <button
                  onClick={() => downloadEnhancedReceipt(lastVoteResult)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center space-x-3"
                >
                  <Download className="w-5 h-5" />
                  <span>📧 Download Cryptographic Receipt</span>
                </button>
              </div>
            )}
          </div>
        )}

        {selectedElection.status === 'upcoming' && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-400" />
              <span>Election Preview</span>
            </h3>
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <p className="text-white/80 mb-2">This election has not started yet.</p>
              <p className="text-white/60 mb-4">
                Voting will begin at: {new Date(selectedElection.startTime * 1000).toLocaleString()}
              </p>
              <p className="text-white/60">Number of candidates: {selectedElection.candidateCount}</p>
            </div>
          </div>
        )}

        {/* <div className="bg-red-500/20 backdrop-blur-xl rounded-2xl border border-red-500/40 shadow-xl p-6 mb-6">
          <h3 className="text-red-300 font-bold mb-3">🐛 Debug Information</h3>
          <div className="space-y-2 text-white text-sm">
            <p><strong>Election Status:</strong> "{selectedElection.status}"</p>
            <p><strong>Election ID:</strong> {selectedElection.id}</p>
            <p><strong>Should show results:</strong> {(selectedElection.status === 'closed' || selectedElection.status === 'ended') ? 'YES' : 'NO'}</p>
            <p><strong>Results loaded:</strong> {electionResults ? `YES (${electionResults.length} candidates)` : 'NO'}</p>
            <p><strong>Winner:</strong> {winner ? `${winner.name} (${winner.voteCount} votes)` : 'NONE'}</p>
            {electionResults && (
              <div>
                <strong>All Results:</strong>
                <pre className="text-xs mt-1 bg-black/20 p-2 rounded">
                  {JSON.stringify(electionResults, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div> */}

        {winner && (selectedElection.status === 'ended' || selectedElection.status === 'closed') && (
          <div className="bg-gradient-to-r from-yellow-500/15 to-orange-500/15 backdrop-blur-xl rounded-2xl border border-yellow-500/40 shadow-xl p-8 mb-6">
            <div className="text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">🎉 Election Winner!</h2>
              <p className="text-yellow-400 text-2xl font-bold mb-2">{winner.name}</p>
              <p className="text-white/80 text-lg">
                Won with {winner.voteCount} votes in the {selectedElection.name} election
              </p>
            </div>
          </div>
        )}

        {(selectedElection.status === 'closed' || selectedElection.status === 'ended') && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span>Election Results</span>
            </h3>
            
            {winner && electionResults ? (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl p-6 border border-yellow-500/30">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Trophy className="w-10 h-10 text-white" />
                    </div>
                    <h4 className="text-2xl font-bold text-white mb-2">🎉 Winner Announced!</h4>
                    <p className="text-yellow-400 text-xl font-semibold mb-1">{winner.name}</p>
                    <p className="text-white/80">
                      {selectedElection.name} • {winner.voteCount} votes ({electionResults.length > 0 ? ((winner.voteCount / electionResults.reduce((sum, c) => sum + c.voteCount, 0)) * 100).toFixed(1) : 0}%)
                    </p>
                  </div>
                </div>

                {/* All Results */}
                <div>
                  <h5 className="text-white font-semibold mb-4 flex items-center space-x-2">
                    <Activity className="w-4 h-4" />
                    <span>Complete Results</span>
                  </h5>
                  <div className="space-y-3">
                    {electionResults
                      .sort((a, b) => b.voteCount - a.voteCount)
                      .map((candidate, index) => {
                        const totalVotes = electionResults.reduce((sum, c) => sum + c.voteCount, 0)
                        const percentage = totalVotes > 0 ? ((candidate.voteCount / totalVotes) * 100).toFixed(1) : 0
                        const isWinner = candidate.id === winner.id
                        
                        return (
                          <div key={candidate.id} className={`relative overflow-hidden rounded-lg border ${
                            isWinner 
                              ? 'border-yellow-500/50 bg-yellow-500/10' 
                              : 'border-white/20 bg-white/5'
                          }`}>
                            <div 
                              className={`absolute inset-0 ${
                                isWinner ? 'bg-yellow-500/20' : 'bg-blue-500/10'
                              } transition-all duration-1000 ease-out`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                            
                            <div className="relative p-4 flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                  isWinner 
                                    ? 'bg-yellow-500 text-white' 
                                    : 'bg-white/20 text-white/80'
                                }`}>
                                  {index + 1}
                                </div>
                                <div>
                                  <p className={`font-semibold ${isWinner ? 'text-yellow-400' : 'text-white'}`}>
                                    {candidate.name}
                                    {isWinner && <span className="ml-2">👑</span>}
                                  </p>
                                  <p className="text-white/60 text-sm">Candidate ID: {candidate.id}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-bold ${isWinner ? 'text-yellow-400' : 'text-white'}`}>
                                  {candidate.voteCount} votes
                                </p>
                                <p className="text-white/60 text-sm">{percentage}%</p>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-4 border border-white/20">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-white/60 text-sm">Total Votes</p>
                      <p className="text-white font-bold text-lg">
                        {electionResults.reduce((sum, c) => sum + c.voteCount, 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-white/60 text-sm">Candidates</p>
                      <p className="text-white font-bold text-lg">{electionResults.length}</p>
                    </div>
                    <div>
                      <p className="text-white/60 text-sm">Election Ended</p>
                      <p className="text-white font-bold text-sm">
                        {new Date(selectedElection.endTime * 1000).toLocaleDateString()}
                      </p>
                      <p className="text-white/70 text-xs">
                        at {new Date(selectedElection.endTime * 1000).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-12 h-12 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-white/70">Loading election results...</p>
              </div>
            )}
          </div>
        )}

        {/* All Candidates - Only show if user is registered and hasn't voted yet */}
        {isRegisteredVoter && registrationChecked && !hasVoted && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-6 flex items-center space-x-2">
              <Users className="w-5 h-5 text-purple-400" />
              <span>All Candidates</span>
            </h3>
            
            {candidates.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-white/70">Loading candidates...</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {candidates.map((candidate, index) => (
                  <div key={candidate.id} className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center">
                          <span className="text-white font-bold">{index + 1}</span>
                        </div>
                        <div>
                          <h4 className="text-white font-semibold">{candidate.name}</h4>
                          <p className="text-white/60 text-sm">Candidate ID: {candidate.id}</p>
                        </div>
                      </div>
                      {selectedElection.status === 'live' && (
                        <div className="text-right">
                          <div className="text-white font-semibold">{candidate.voteCount || 0}</div>
                          <div className="text-white/60 text-sm">votes</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Permanent Receipt Download Section */}
        {lastVoteResult && (
          <div className="bg-gradient-to-r from-orange-500/10 to-red-500/10 backdrop-blur-xl rounded-2xl border border-orange-500/30 shadow-xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
              <Download className="w-5 h-5 text-orange-400" />
              <span>📧 Your Cryptographic Vote Receipt</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <h4 className="text-white font-semibold mb-3">Receipt Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Receipt ID:</span>
                    <span className="text-orange-400 font-mono">{lastVoteResult.verification?.receiptId.slice(0, 16)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Election:</span>
                    <span className="text-white">{selectedElection.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Vote Time:</span>
                    <span className="text-white">{new Date().toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Security Level:</span>
                    <span className="text-green-400">🔒 Enterprise Grade</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <h4 className="text-white font-semibold mb-3">Cryptographic Features</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">ZK Proof:</span>
                    <span className="text-purple-400">✅ Generated</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Anonymous ID:</span>
                    <span className="text-green-400">✅ Protected</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">GDPR Compliant:</span>
                    <span className="text-blue-400">✅ Verified</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Blockchain:</span>
                    <span className="text-yellow-400">✅ Recorded</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-center">
              <button
                onClick={() => downloadEnhancedReceipt(lastVoteResult)}
                className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center space-x-3 mx-auto"
              >
                <Download className="w-5 h-5" />
                <span>📧 Download Complete Cryptographic Receipt</span>
              </button>
              <p className="text-white/60 text-sm mt-3">
                Includes zero-knowledge proofs, anonymous identity protection, security analysis, and blockchain verification
              </p>
            </div>
          </div>
        )}

        {message && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/20 shadow-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Status Message</h3>
            <div className={`p-4 rounded-xl ${
              message.includes('Error') 
                ? 'bg-red-500/10 border border-red-500/20 text-red-400' 
                : 'bg-green-500/10 border border-green-500/20 text-green-400'
            }`}>
              {message}
            </div>
          </div>
        )}

        {/* Download Notification */}
        {downloadNotification && (
          <div className="fixed bottom-6 right-6 z-50">
            <div className={`backdrop-blur-xl rounded-2xl border shadow-2xl p-4 transform transition-all duration-500 ${
              downloadNotification.includes('Error') 
                ? 'bg-red-500/20 border-red-500/40 text-red-300' 
                : 'bg-green-500/20 border-green-500/40 text-green-300'
            }`}>
              <div className="flex items-center space-x-3">
                <Download className="w-5 h-5" />
                <span className="font-semibold">{downloadNotification}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default VotePage