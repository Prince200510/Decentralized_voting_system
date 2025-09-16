import { useState, useEffect } from 'react'
import { useMetaMask } from '../context/MetaMaskContext'
import MetaMaskConnector from './MetaMaskConnector'

const API_BASE = 'http://localhost:5000/api'

function AdminPanel() {
  // MetaMask connection state
  const { currentAccount, currentNetwork } = useMetaMask()
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminAccounts, setAdminAccounts] = useState([])
  
  // Election management state
  const [elections, setElections] = useState([])
  const [selectedElection, setSelectedElection] = useState(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  
  // Election creation state
  const [electionTitle, setElectionTitle] = useState('')
  const [electionName, setElectionName] = useState('')
  const [electionDescription, setElectionDescription] = useState('')
  const [startDateTime, setStartDateTime] = useState('')
  const [endDateTime, setEndDateTime] = useState('')
  const [candidates, setCandidates] = useState([''])
  
  // Admin management state
  const [newAdminAddress, setNewAdminAddress] = useState('')
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  
  // UI state
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  // Helper functions for UI
  const getStatusIcon = (election) => {
    const currentTime = Math.floor(Date.now() / 1000);
    if (currentTime > election.endTime) {
      return (
        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
      );
    } else if (election.isActive && currentTime >= election.startTime && currentTime <= election.endTime) {
      return (
        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
      );
    } else if (election.isActive && currentTime < election.startTime) {
      return (
        <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
      );
    } else {
      return (
        <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
      );
    }
  };

  const getStatusBadge = (election) => {
    const currentTime = Math.floor(Date.now() / 1000);
    if (currentTime > election.endTime) {
      return 'status-ended';
    } else if (election.isActive && currentTime >= election.startTime && currentTime <= election.endTime) {
      return 'status-active';
    } else {
      return 'status-pending';
    }
  };

  const getStatusText = (election) => {
    const currentTime = Math.floor(Date.now() / 1000);
    if (currentTime > election.endTime) {
      return 'Ended';
    } else if (election.isActive && currentTime >= election.startTime && currentTime <= election.endTime) {
      return 'Live';
    } else if (election.isActive && currentTime < election.startTime) {
      return 'Upcoming';
    } else {
      return 'Created';
    }
  };

  // Set default times when component mounts
  useEffect(() => {
    const now = new Date()
    const startTime = new Date(now.getTime() + 5 * 60000) // 5 minutes from now
    const endTime = new Date(now.getTime() + 65 * 60000) // 1 hour 5 minutes from now
    
    setStartDateTime(startTime.toISOString().slice(0, 16))
    setEndDateTime(endTime.toISOString().slice(0, 16))
  }, [])

  useEffect(() => {
    fetchAdmins()
    fetchElections()
  }, [])

  useEffect(() => {
    if (currentAccount && adminAccounts.length > 0) {
      checkIfAdmin(currentAccount)
    }
  }, [currentAccount, adminAccounts])

  const fetchAdmins = async () => {
    try {
      const response = await fetch(`${API_BASE}/admins`)
      const data = await response.json()
      if (data.success) {
        setAdminAccounts(data.admins || [])
      }
    } catch (error) {
      console.error('Error fetching admins:', error)
    }
  }

  const fetchElections = async () => {
    try {
      const response = await fetch(`${API_BASE}/elections`)
      const data = await response.json()
      if (data.success) {
        setElections(data.elections || [])
      }
    } catch (error) {
      console.error('Error fetching elections:', error)
    }
  }

  const checkIfAdmin = (accountAddress) => {
    if (adminAccounts.length > 0 && accountAddress) {
      const isAdminUser = adminAccounts.some(admin => 
        admin.toLowerCase() === accountAddress.toLowerCase()
      )
      setIsAdmin(isAdminUser)
      if (!isAdminUser) {
        setMessage('This account is not an admin. Please connect with an admin account.')
      } else {
        setMessage('Admin access granted!')
      }
    }
  }

  const onMetaMaskConnected = (account) => {
    if (adminAccounts.length > 0) {
      checkIfAdmin(account)
    }
  }

  const addAdmin = async () => {
    if (!newAdminAddress || !newAdminAddress.startsWith('0x')) {
      setMessage('Please enter a valid Ethereum address')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`${API_BASE}/addAdmin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminAddress: newAdminAddress })
      })
      const data = await response.json()
      if (data.success) {
        setMessage(`Admin ${newAdminAddress} added successfully!`)
        setNewAdminAddress('')
        fetchAdmins()
      } else {
        setMessage('Error: ' + data.error)
      }
    } catch (error) {
      setMessage('Error adding admin: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const addCandidateField = () => {
    setCandidates([...candidates, ''])
  }

  const removeCandidateField = (index) => {
    if (candidates.length > 1) {
      setCandidates(candidates.filter((_, i) => i !== index))
    }
  }

  const updateCandidate = (index, value) => {
    const newCandidates = [...candidates]
    newCandidates[index] = value
    setCandidates(newCandidates)
  }

  const createElectionWithCandidates = async () => {
    if (!currentAccount || !isAdmin) {
      setMessage('Please connect MetaMask with admin account first')
      return
    }

    if (!electionTitle || !electionName || !startDateTime || !endDateTime) {
      setMessage('Please fill all required fields')
      return
    }

    const validCandidates = candidates.filter(name => name.trim() !== '')
    if (validCandidates.length < 2) {
      setMessage('Please add at least 2 candidates')
      return
    }

    // Validate times
    const startTime = Math.floor(new Date(startDateTime).getTime() / 1000)
    const endTime = Math.floor(new Date(endDateTime).getTime() / 1000)
    const currentTime = Math.floor(Date.now() / 1000)

    if (startTime < currentTime - 300) { // 5 minutes tolerance
      setMessage('Start time cannot be more than 5 minutes in the past')
      return
    }

    if (endTime <= startTime) {
      setMessage('End time must be after start time')
      return
    }

    if (endTime - startTime < 300) { // At least 5 minutes duration
      setMessage('Election duration must be at least 5 minutes')
      return
    }

    setLoading(true)
    setMessage('Creating election and adding candidates...')

    try {
      // Create election
      const electionResponse = await fetch(`${API_BASE}/createElection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          electionTitle,
          electionName,
          electionDescription,
          startTime,
          endTime
        })
      })

      const electionData = await electionResponse.json()
      if (!electionData.success) {
        throw new Error(electionData.error)
      }

      const electionId = electionData.electionId
      setMessage(`Election created with ID ${electionId}! Adding candidates...`)

      // Add all candidates to this specific election
      for (let i = 0; i < validCandidates.length; i++) {
        const candidateResponse = await fetch(`${API_BASE}/election/${electionId}/addCandidate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateName: validCandidates[i] })
        })

        const candidateData = await candidateResponse.json()
        if (!candidateData.success) {
          throw new Error(`Failed to add candidate ${validCandidates[i]}: ${candidateData.error}`)
        }
      }

      setMessage(`Election "${electionTitle}" created successfully with ${validCandidates.length} candidates!`)
      
      // Reset form
      setElectionTitle('')
      setElectionName('')
      setElectionDescription('')
      const now = new Date()
      const newStartTime = new Date(now.getTime() + 5 * 60000)
      const newEndTime = new Date(now.getTime() + 65 * 60000)
      setStartDateTime(newStartTime.toISOString().slice(0, 16))
      setEndDateTime(newEndTime.toISOString().slice(0, 16))
      setCandidates([''])
      setShowCreateForm(false)
      
      fetchElections()
    } catch (error) {
      setMessage('Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const startElection = async (electionId) => {
    if (!currentAccount || !isAdmin) {
      setMessage('Please connect MetaMask with admin account first')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`${API_BASE}/election/${electionId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await response.json()
      if (data.success) {
        setMessage(`Election ${electionId} started successfully!`)
        fetchElections()
      } else {
        setMessage('Error: ' + data.error)
      }
    } catch (error) {
      setMessage('Error starting election: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const registerVoter = async (electionId, voterAddress) => {
    if (!voterAddress || !voterAddress.startsWith('0x')) {
      setMessage('Please enter a valid Ethereum address')
      return
    }

    try {
      setLoading(true)
      
      // First check if voter is already registered
      const statusResponse = await fetch(`${API_BASE}/election/${electionId}/voter-status/${voterAddress}`)
      const statusData = await statusResponse.json()
      
      if (statusData.success && statusData.isEligible) {
        setMessage(`Voter ${voterAddress} is already registered for election ${electionId}`)
        return
      }
      
      // If not registered, proceed with registration
      const response = await fetch(`${API_BASE}/election/${electionId}/registerVoter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterAddress })
      })
      const data = await response.json()
      if (data.success) {
        setMessage(`Voter ${voterAddress} registered successfully for election ${electionId}!`)
      } else {
        setMessage('Error: ' + data.error)
      }
    } catch (error) {
      setMessage('Error registering voter: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadElectionResults = async (electionId) => {
    try {
      setLoading(true)
      setMessage('Generating election results...')
      
      const response = await fetch(`${API_BASE}/election/${electionId}/results`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to download results')
      }
      
      // Get the filename from the response headers
      const contentDisposition = response.headers.get('content-disposition')
      let filename = `election-${electionId}-results.txt`
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      // Get the file content
      const blob = await response.blob()
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      setMessage(`Election results downloaded successfully: ${filename}`)
    } catch (error) {
      setMessage('Error downloading results: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  // If not connected to MetaMask or wrong network
  if (!currentAccount || currentNetwork !== 1337) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-600 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold text-white">Admin Panel</h1>
            </div>
            <p className="text-white/70 text-lg">Connect to MetaMask to access admin features</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-3xl p-8 text-center">
            <MetaMaskConnector onConnected={onMetaMaskConnected} requiredNetwork={1337} />
            {message && (
              <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-xl">
                <p className="text-yellow-200">{message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // If connected but not admin
  if (currentAccount && !isAdmin && adminAccounts.length > 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-slate-900 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold text-white">Access Denied</h1>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-white mb-4">Unauthorized Access</h2>
              <div className="space-y-4 text-left max-w-2xl mx-auto">
                <div className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                  <span className="font-medium text-white/80">Connected Account:</span>
                  <span className="text-white font-mono text-sm">{currentAccount}</span>
                </div>
                <div className="p-4 bg-white/10 rounded-xl">
                  <span className="font-medium text-white/80 block mb-3">Admin Accounts:</span>
                  <div className="space-y-2">
                    {adminAccounts.map((admin, index) => (
                      <div key={index} className="text-white font-mono text-sm flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                        {admin} {index === 0 && <span className="ml-2 text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded-full">(Primary)</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-center">
              <p className="text-white/70 mb-6">This account is not authorized as admin. Please connect with an admin account.</p>
              <MetaMaskConnector onConnected={onMetaMaskConnected} requiredNetwork={1337} />
            </div>
            
            {message && (
              <div className="mt-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl">
                <p className="text-red-200">{message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Main admin interface
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-sm border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
                <p className="text-white/60">Multi-Election Management System</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white/60 text-sm">Connected as Admin</div>
              <div className="text-white font-mono text-sm bg-white/10 px-3 py-1 rounded-lg">
                {currentAccount.slice(0, 6)}...{currentAccount.slice(-4)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
            <h3 className="text-3xl font-bold text-white mb-1">{elections.length}</h3>
            <p className="text-white/60 text-sm">Total Elections</p>
          </div>

          <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <h3 className="text-3xl font-bold text-white mb-1">
              {elections.filter(e => {
                const currentTime = Math.floor(Date.now() / 1000);
                return e.isActive && currentTime >= e.startTime && currentTime <= e.endTime;
              }).length}
            </h3>
            <p className="text-white/60 text-sm">Active Elections</p>
          </div>

          <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <h3 className="text-3xl font-bold text-white mb-1">
              {elections.reduce((total, election) => total + (election.totalVotes || 0), 0)}
            </h3>
            <p className="text-white/60 text-sm">Total Votes</p>
          </div>

          <div className="bg-gradient-to-br from-orange-500/20 to-yellow-500/20 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-yellow-500 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            <h3 className="text-3xl font-bold text-white mb-1">
              {elections.reduce((total, election) => total + (election.candidateCount || 0), 0)}
            </h3>
            <p className="text-white/60 text-sm">Total Candidates</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div 
              className="group bg-gradient-to-br from-blue-500/10 to-cyan-500/10 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:border-blue-500/50 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/25 cursor-pointer"
              onClick={() => setShowCreateForm(!showCreateForm)}
            >
              <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Create Election</h3>
              <p className="text-white/60 text-sm">Start a new voting campaign with candidates</p>
            </div>

            <div 
              className="group bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-500 hover:shadow-2xl hover:shadow-purple-500/25 cursor-pointer"
              onClick={() => setShowAdminPanel(!showAdminPanel)}
            >
              <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Manage Admins</h3>
              <p className="text-white/60 text-sm">Add or view administrator accounts</p>
            </div>

            <div className="group bg-gradient-to-br from-green-500/10 to-emerald-500/10 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:border-green-500/50 transition-all duration-500 hover:shadow-2xl hover:shadow-green-500/25 cursor-pointer">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Voter Management</h3>
              <p className="text-white/60 text-sm">Register voters for specific elections</p>
            </div>
          </div>
        </div>

        {/* Admin Management Section */}
        {showAdminPanel && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-3xl p-8 mb-8 animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Admin Management</h2>
              <button 
                onClick={() => setShowAdminPanel(false)}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl transition-all duration-300"
              >
                Close
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Current Admins */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Current Admins ({adminAccounts.length})</h3>
                <div className="space-y-3">
                  {adminAccounts.map((admin, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-white/10 rounded-xl">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <div>
                          <div className="font-mono text-sm text-white">{admin}</div>
                          {index === 0 && (
                            <span className="text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded-full">
                              Primary Admin
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Add New Admin */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Add New Admin</h3>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Enter admin address (0x...)"
                    value={newAdminAddress}
                    onChange={(e) => setNewAdminAddress(e.target.value)}
                    className="input-modern"
                  />
                  <button 
                    onClick={addAdmin} 
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-300"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Adding...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                        </svg>
                        <span>Add Admin</span>
                      </div>
                    )}
                  </button>
                  <p className="text-sm text-white/60">
                    💡 Note: First Ganache account is always admin by default
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Elections Overview */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-3xl p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Elections Overview ({elections.length})</h2>
            <button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium px-6 py-3 rounded-xl transition-all duration-300"
            >
              <svg className="w-5 h-5 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              {showCreateForm ? 'Cancel' : 'New Election'}
            </button>
          </div>
          
          {elections.length === 0 ? (
            <div className="text-center py-16">
              <svg className="w-16 h-16 text-white/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <h3 className="text-xl font-semibold text-white mb-2">No elections created yet</h3>
              <p className="text-white/60 mb-6">Create your first election to get started!</p>
              <button 
                onClick={() => setShowCreateForm(true)}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium px-6 py-3 rounded-xl transition-all duration-300"
              >
                <svg className="w-5 h-5 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create First Election
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {elections.map((election, index) => (
                <div 
                  key={election.id} 
                  className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(election)}
                      <div>
                        <div className="font-semibold text-white text-lg">{election.title}</div>
                        <div className="text-sm text-white/60">{election.name} • ID: {election.id}</div>
                        {election.description && (
                          <div className="text-xs text-white/40 mt-1 max-w-md">
                            {election.description}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{election.candidateCount || 0}</div>
                        <div className="text-xs text-white/60">Candidates</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-white">{election.totalVotes || 0}</div>
                        <div className="text-xs text-white/60">Votes</div>
                      </div>
                      <div className="text-center">
                        <span className={getStatusBadge(election)}>
                          {getStatusText(election)}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => setSelectedElection(
                            selectedElection === election.id ? null : election.id
                          )}
                          className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors duration-200"
                          title="Manage Election"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        
                        {!election.started && (
                          <button 
                            onClick={() => startElection(election.id)} 
                            disabled={loading}
                            className="p-2 text-green-400 hover:bg-green-500/20 rounded-lg transition-colors duration-200"
                            title="Start Election"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </button>
                        )}
                        
                        {/* Download Results button for ended elections */}
                        {(() => {
                          const currentTime = Math.floor(Date.now() / 1000);
                          return currentTime > election.endTime && (
                            <button 
                              onClick={() => downloadElectionResults(election.id)} 
                              disabled={loading}
                              className="p-2 text-purple-400 hover:bg-purple-500/20 rounded-lg transition-colors duration-200"
                              title="Download complete election results"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  
                  {/* Election Details Panel */}
                  {selectedElection === election.id && (
                    <div className="mt-6 p-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl border border-blue-500/20">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white">
                          Manage Voters - {election.title}
                        </h4>
                        <button 
                          onClick={() => setSelectedElection(null)}
                          className="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-lg text-sm transition-all duration-300"
                        >
                          Close
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-white/80 mb-2">
                            Register Voter
                          </label>
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              placeholder="Enter voter address (0x...)"
                              className="input-modern flex-1"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  registerVoter(election.id, e.target.value)
                                  e.target.value = ''
                                }
                              }}
                            />
                            <button 
                              onClick={(e) => {
                                const input = e.target.parentElement.querySelector('input')
                                registerVoter(election.id, input.value)
                                input.value = ''
                              }}
                              disabled={loading}
                              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-4 py-2 rounded-xl transition-all duration-300"
                            >
                              Register
                            </button>
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-white/80 mb-2">
                            Check Voter Status
                          </label>
                          <div className="flex space-x-2">
                            <input
                              type="text"
                              placeholder="Enter address to check..."
                              className="input-modern flex-1"
                            />
                            <button 
                              onClick={async (e) => {
                                const input = e.target.parentElement.querySelector('input')
                                const address = input.value.trim()
                                if (!address) {
                                  setMessage('Please enter an address to check')
                                  return
                                }
                                try {
                                  const response = await fetch(`${API_BASE}/election/${election.id}/voter-status/${address}`)
                                  const data = await response.json()
                                  if (data.success) {
                                    setMessage(`Address ${address}: ${data.isEligible ? '✅ Registered' : '❌ Not registered'}, ${data.hasVoted ? '🗳️ Already voted' : '⏳ Not voted'}`)
                                  } else {
                                    setMessage('Error checking voter status')
                                  }
                                } catch (error) {
                                  setMessage('Error: ' + error.message)
                                }
                              }}
                              disabled={loading}
                              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl transition-all duration-300"
                            >
                              Check
                            </button>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-4 p-3 bg-blue-500/20 rounded-lg">
                        <p className="text-sm text-blue-200">
                          💡 Tip: Use addresses from your Ganache accounts for testing
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create New Election Form */}
        {showCreateForm && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-3xl p-8 mb-8 animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Create New Election</h2>
              <button 
                onClick={() => setShowCreateForm(false)}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Basic Information */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white">Basic Information</h3>
                
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Election Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Presidential Election 2025"
                    value={electionTitle}
                    onChange={(e) => setElectionTitle(e.target.value)}
                    className="input-modern"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Election Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., PRES2025"
                    value={electionName}
                    onChange={(e) => setElectionName(e.target.value)}
                    className="input-modern"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Description
                  </label>
                  <textarea
                    placeholder="Describe the purpose and details of this election..."
                    value={electionDescription}
                    onChange={(e) => setElectionDescription(e.target.value)}
                    rows="4"
                    className="input-modern resize-none"
                  />
                </div>
              </div>
              
              {/* Schedule & Candidates */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-white">Schedule & Candidates</h3>
                
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={startDateTime}
                    onChange={(e) => setStartDateTime(e.target.value)}
                    className="input-modern"
                  />
                  <p className="text-xs text-white/50 mt-1">
                    Must be within 5 minutes of current time or in the future
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    End Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={endDateTime}
                    onChange={(e) => setEndDateTime(e.target.value)}
                    className="input-modern"
                  />
                  <p className="text-xs text-white/50 mt-1">
                    Must be after start time (minimum 5 minutes duration)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Candidates
                  </label>
                  <div className="space-y-3">
                    {candidates.map((candidate, index) => (
                      <div key={index} className="flex space-x-3">
                        <input
                          type="text"
                          placeholder={`Candidate ${index + 1} name`}
                          value={candidate}
                          onChange={(e) => updateCandidate(index, e.target.value)}
                          className="input-modern flex-1"
                        />
                        {candidates.length > 1 && (
                          <button 
                            onClick={() => removeCandidateField(index)}
                            className="px-3 py-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors duration-200"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                    <button 
                      onClick={addCandidateField}
                      className="w-full bg-white/10 hover:bg-white/20 text-white px-4 py-3 rounded-xl transition-all duration-300"
                    >
                      <svg className="w-4 h-4 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Add Another Candidate
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center space-x-4 mt-8 pt-6 border-t border-white/10">
              <button 
                onClick={createElectionWithCandidates} 
                disabled={loading}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium px-8 py-3 rounded-xl transition-all duration-300"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating Election...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Create Election</span>
                  </div>
                )}
              </button>
              <button 
                onClick={() => setShowCreateForm(false)}
                className="bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Status Messages */}
        {message && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-6 animate-fade-in">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Status Update</h3>
                <p className="text-white/80 leading-relaxed">{message}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminPanel