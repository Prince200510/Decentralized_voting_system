import { useState, useEffect } from 'react'
import { useMetaMask } from '../context/MetaMaskContext'
import MetaMaskConnector from './MetaMaskConnector'
import { castVoteWithMetaMask, generateVoteReceipt, downloadVoteReceipt, switchToGanacheNetwork, registerVoterForElection, checkVoterRegistration } from '../utils/contract'
import { Vote,  Users,  Clock,  CheckCircle,  XCircle,  ArrowLeft,  Trophy,  User, Wallet, Globe, Calendar, Activity} from 'lucide-react'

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

  useEffect(() => {
    fetchElections()
  }, [])

  useEffect(() => {
    if (currentAccount && selectedElection) {
      checkVoterRegistrationStatus(selectedElection.id)
      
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
    setSelectedElection(election)
    setSelectedCandidate('')
    setMessage('')
    setCandidates([]) 
    setIsRegisteredVoter(false)
    setRegistrationChecked(false)
    
    console.log('Selected election:', election)
    
    if (election.status === 'live') {
      if (currentAccount) {
        await checkVoterRegistrationStatus(election.id)
      } else {
        setMessage('Please connect your MetaMask wallet to check eligibility.')
      }
    } else {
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
    if (!currentAccount || !electionId) return
    
    setMessage('Checking your registration status...')
    
    try {
      const registrationStatus = await checkVoterRegistration(electionId, currentAccount)
      
      if (registrationStatus.success) {
        setIsRegisteredVoter(registrationStatus.isRegistered)
        setHasVoted(registrationStatus.hasVoted || false)
        setRegistrationChecked(true)
        
        if (registrationStatus.isRegistered) {
          if (registrationStatus.hasVoted) {
            setMessage('✅ You are registered for this election but have already voted.')
            // Don't fetch candidates if already voted
          } else {
            setMessage('✅ You are registered for this election and can vote.')
            await fetchCandidatesForElection(electionId)
          }
        } else {
          setMessage('❌ You are not registered for this election. Please contact the administrator to register you.')
        }
      } else {
        setMessage('❌ Unable to check registration status. Please try again.')
      }
    } catch (error) {
      console.error('Error checking voter registration:', error)
      setMessage('❌ Error checking registration: ' + error.message)
      setRegistrationChecked(true)
      setIsRegisteredVoter(false)
    }
  }

  const fetchCandidatesForElection = async (electionId) => {
    const id = electionId || selectedElection?.id
    if (!id) {
      console.log('No election ID available for fetching candidates')
      return
    }
    
    console.log('Fetching candidates for election ID:', id)
    
    try {
      const response = await fetch(`${API_BASE}/election/${id}/candidates`)
      console.log('Candidates response status:', response.status)
      
      const data = await response.json()
      console.log('Candidates API response:', data)
      
      if (data.success) {
        console.log('Setting candidates:', data.candidates)
        setCandidates(data.candidates || [])
      } else {
        console.log('API returned success=false:', data)
        setCandidates([])
        setMessage('No candidates found for this election')
      }
    } catch (error) {
      console.error('Error fetching candidates:', error)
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
    setMessage('Processing your vote...')
    
    try {
      console.log('Casting vote:', {
        electionId: selectedElection.id,
        candidateId: parseInt(selectedCandidate),
        userAddress: currentAccount
      })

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
        
        setMessage(`✅ Vote cast successfully! Transaction: ${result.transactionHash.substring(0, 10)}...`)
        setSelectedCandidate('')
        await checkVoterRegistrationStatus(selectedElection.id)
        await fetchElections()
      } else {
        throw new Error('Failed to cast vote')
      }
      
    } catch (error) {
      console.error('Error casting vote:', error)
      setMessage(`❌ Error: ${error.message}`)
    } finally {
      setLoading(false)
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
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">Available Elections</h2>
              <div className="h-px bg-gradient-to-r from-white/20 to-transparent flex-1"></div>
            </div>

            {elections.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 shadow-2xl p-12 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-500 to-gray-700 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Clock className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">No Active Elections</h3>
                <p className="text-white/80 text-lg mb-2">There are currently no live elections available.</p>
                <p className="text-white/70">Please check back later or contact the administrator for more information.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {elections.map((election) => {
                  const statusConfig = {
                    live: { 
                      color: 'text-emerald-400', 
                      bgColor: 'bg-emerald-500/20', 
                      borderColor: 'border-emerald-500/40',
                      buttonBg: 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 shadow-lg hover:shadow-emerald-500/25',
                      buttonText: 'Vote Now',
                      icon: CheckCircle
                    },
                    upcoming: { 
                      color: 'text-amber-400', 
                      bgColor: 'bg-amber-500/20', 
                      borderColor: 'border-amber-500/40',
                      buttonBg: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-lg hover:shadow-amber-500/25',
                      buttonText: 'View Details',
                      icon: Clock
                    },
                    'not-started': { 
                      color: 'text-gray-400', 
                      bgColor: 'bg-gray-500/20', 
                      borderColor: 'border-gray-500/40',
                      buttonBg: 'bg-gray-600 cursor-not-allowed opacity-60',
                      buttonText: 'Not Started',
                      icon: Clock,
                      disabled: true
                    },
                    ended: { 
                      color: 'text-red-400', 
                      bgColor: 'bg-red-500/20', 
                      borderColor: 'border-red-500/40',
                      buttonBg: 'bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 shadow-lg hover:shadow-red-500/25',
                      buttonText: 'View Results',
                      icon: XCircle
                    }
                  }
                  
                  const config = statusConfig[election.status] || statusConfig.ended
                  const StatusIcon = config.icon

                  return (
                    <div key={election.id} className="group bg-white/10 backdrop-blur-md rounded-3xl border border-white/20 shadow-2xl p-8 hover:bg-white/15 transition-all duration-500 transform hover:scale-[1.02] hover:shadow-3xl">
                      <div className="flex items-start justify-between mb-6">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                          <Vote className="w-7 h-7 text-white" />
                        </div>
                        <div className={`px-4 py-2 rounded-full ${config.bgColor} ${config.borderColor} border-2 flex items-center space-x-2 shadow-lg`}>
                          <StatusIcon className={`w-5 h-5 ${config.color}`} />
                          <span className={`text-sm font-bold ${config.color} tracking-wide`}>
                            {election.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="mb-6">
                        <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors duration-300">{election.title}</h3>
                        <p className="text-white/90 font-semibold text-lg mb-3">{election.name}</p>
                        {election.description && (
                          <p className="text-white/70 text-base leading-relaxed line-clamp-2">{election.description}</p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/20 hover:bg-white/15 transition-colors duration-300">
                          <div className="flex items-center justify-center space-x-2 mb-2">
                            <Users className="w-5 h-5 text-blue-400" />
                            <span className="text-white/80 text-sm font-semibold">Candidates</span>
                          </div>
                          <div className="text-white font-bold text-2xl">{election.candidateCount}</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/20 hover:bg-white/15 transition-colors duration-300">
                          <div className="flex items-center justify-center space-x-2 mb-2">
                            <Trophy className="w-5 h-5 text-yellow-400" />
                            <span className="text-white/80 text-sm font-semibold">Votes</span>
                          </div>
                          <div className="text-white font-bold text-2xl">{election.totalVotes}</div>
                        </div>
                      </div>
                      <div className="mb-8 space-y-3">
                        <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-white/80 flex items-center space-x-2 font-medium">
                            <Calendar className="w-4 h-4 text-emerald-400" />
                            <span>Start Date</span>
                          </span>
                          <span className="text-white font-semibold">
                            {new Date(election.startTime * 1000).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-white/80 flex items-center space-x-2 font-medium">
                            <Calendar className="w-4 h-4 text-red-400" />
                            <span>End Date</span>
                          </span>
                          <span className="text-white font-semibold">
                            {new Date(election.endTime * 1000).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {election.status === 'ended' && electionWinners[election.id] && (
                        <div className="mb-6 p-4 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-xl border border-yellow-500/30">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                              <Trophy className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-yellow-400 font-semibold text-sm">🎉 Winner</p>
                              <p className="text-white font-bold text-lg">{electionWinners[election.id].name}</p>
                              <p className="text-white/70 text-sm">{electionWinners[election.id].voteCount} votes</p>
                            </div>
                          </div>
                        </div>
                      )}
                      <button 
                        onClick={() => !config.disabled && selectElection(election)}
                        disabled={config.disabled}
                        className={`w-full ${config.buttonBg} text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 transform ${!config.disabled ? 'hover:scale-105' : ''} text-lg tracking-wide uppercase`}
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,_rgba(120,119,198,0.3),_transparent_50%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,_rgba(255,255,255,0.1),_transparent_50%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_40%,_rgba(120,119,198,0.2),_transparent_50%)]"></div>
      </div>
      <div className="relative z-10 container mx-auto px-4 py-6">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-xl mb-6">
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <button 
                onClick={goBackToElections}
                className="flex items-center space-x-2 text-white/90 hover:text-white transition-colors duration-200 bg-white/10 px-3 py-2 rounded-lg border border-white/20"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm">Back to Elections</span>
              </button>
              <div className="text-right">
                <div className="text-white/70 text-xs mb-2">Connected Voter</div>
                <div className="bg-white/15 backdrop-blur-sm px-3 py-2 rounded-lg border border-white/30 shadow-lg">
                  <div className="flex items-center space-x-2 mb-1">
                    <Wallet className="w-3 h-3 text-blue-400" />
                    <span className="text-white/90 text-xs font-medium">Wallet Address</span>
                  </div>
                  <div className="text-white font-mono text-xs break-all bg-black/30 px-2 py-1 rounded border border-white/20">
                    {currentAccount}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-600 rounded-lg flex items-center justify-center">
                <Vote className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">{selectedElection.title}</h1>
                <p className="text-white/80 text-sm">{selectedElection.name}</p>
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
                  {isRegisteredVoter ? '✅ Registered for this Election' : '❌ Not Registered for this Election'}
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
              <div className="flex items-center justify-center space-x-4 text-sm text-white/70">
                <span className="flex items-center space-x-1">
                  <span className="font-medium">Type:</span>
                  <span>{selectedElection.name}</span>
                </span>
                <span>•</span>
                <span className="flex items-center space-x-1">
                  <span className="font-medium">Ends:</span>
                  <span>{new Date(selectedElection.endTime * 1000).toLocaleDateString()}</span>
                </span>
              </div>
            </div>
            <div className="mb-8">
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
                            {selectedElection.status === 'live' && (
                              <div className="text-white/60 text-sm mt-1">
                                Current Votes: {candidate.voteCount || 0}
                              </div>
                            )}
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
                      <p className="text-white/90 font-semibold mb-1">Privacy Protected</p>
                      <p className="text-white/70 text-sm leading-relaxed">
                        Your vote is encrypted and anonymous. Only you will receive a receipt to verify your vote was counted.
                      </p>
                    </div>
                  </div>
                </div>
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

        <div className="bg-red-500/20 backdrop-blur-xl rounded-2xl border border-red-500/40 shadow-xl p-6 mb-6">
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
        </div>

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
      </div>
    </div>
  )
}

export default VotePage