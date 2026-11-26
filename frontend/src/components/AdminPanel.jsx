import { useState, useEffect } from 'react'
import { useMetaMask } from '../context/MetaMaskContext'
import MetaMaskConnector from './MetaMaskConnector'

const API_BASE = 'http://localhost:5000/api'

function AdminPanel() {
  const { currentAccount, currentNetwork } = useMetaMask()
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminAccounts, setAdminAccounts] = useState([])
  const [elections, setElections] = useState([])
  const [selectedElection, setSelectedElection] = useState(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [electionTitle, setElectionTitle] = useState('')
  const [electionName, setElectionName] = useState('')
  const [electionDescription, setElectionDescription] = useState('')
  const [startDateTime, setStartDateTime] = useState('')
  const [endDateTime, setEndDateTime] = useState('')
  const [candidates, setCandidates] = useState([''])
  const [newAdminAddress, setNewAdminAddress] = useState('')
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalElections: 0,
    activeElections: 0,
    totalVotes: 0,
    totalVoters: 0
  })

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

  useEffect(() => {
    const now = new Date()
    const startTime = new Date(now.getTime() + 5 * 60000) 
    const endTime = new Date(now.getTime() + 65 * 60000) 
    
    setStartDateTime(startTime.toISOString().slice(0, 16))
    setEndDateTime(endTime.toISOString().slice(0, 16))
  }, [])

  useEffect(() => {
    fetchAdmins()
    // Only fetch elections initially if currentAccount is available
    if (currentAccount) {
      fetchElections()
    }
    
    const interval = setInterval(() => {
      // Only fetch elections in interval if currentAccount is available
      if (currentAccount) {
        fetchElections()
      }
    }, 10000)
    
    return () => clearInterval(interval)
  }, [currentAccount]) // Add currentAccount as dependency

  useEffect(() => {
    if (currentAccount && adminAccounts.length > 0) {
      checkIfAdmin(currentAccount)
      // Fetch elections when currentAccount becomes available
      fetchElections()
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
      // Only use admin-specific endpoint if currentAccount is available
      let response;
      if (currentAccount && currentAccount !== 'null' && currentAccount !== 'undefined') {
        // Use admin-specific endpoint to get only elections created by current admin
        response = await fetch(`${API_BASE}/admin/my-elections?adminAddress=${currentAccount}`)
      } else {
        // Fallback to regular elections endpoint if no current account
        response = await fetch(`${API_BASE}/elections`)
      }
      
      const data = await response.json()
      if (data.success) {
        const adminElections = data.elections || []
        setElections(adminElections)
        
        const currentTime = Math.floor(Date.now() / 1000)
        const activeElections = adminElections.filter(election => 
          election.startTime <= currentTime && election.endTime > currentTime
        ).length
        
        const totalVotes = adminElections.reduce((sum, election) => {
          return sum + (election.totalVotes || 0)
        }, 0)
        
        setStats({
          totalElections: adminElections.length,
          activeElections: activeElections,
          totalVotes: totalVotes,
          totalVoters: 0 
        })
      } else {
        console.error('Failed to fetch admin elections:', data.error)
        setElections([])
      }
    } catch (error) {
      console.error('Error fetching elections:', error)
      setElections([])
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
      setMessage('Please enter a valid Ethereum address starting with 0x')
      return
    }

    // Validate address length (should be exactly 42 characters: 0x + 40 hex chars)
    if (newAdminAddress.length !== 42) {
      setMessage('Invalid address length. Ethereum addresses must be exactly 42 characters (0x + 40 hex characters)')
      return
    }

    // Validate hex characters
    const hexRegex = /^0x[a-fA-F0-9]{40}$/
    if (!hexRegex.test(newAdminAddress)) {
      setMessage('Invalid address format. Address must contain only hexadecimal characters (0-9, a-f, A-F)')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`${API_BASE}/addAdmin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminAddress: newAdminAddress.toLowerCase() })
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
    if (loading) {
      setMessage('Please wait, election creation is in progress...')
      return
    }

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

    const startTime = Math.floor(new Date(startDateTime).getTime() / 1000)
    const endTime = Math.floor(new Date(endDateTime).getTime() / 1000)
    const currentTime = Math.floor(Date.now() / 1000)

    if (startTime < currentTime - 300) { 
      setMessage('Start time cannot be more than 5 minutes in the past')
      return
    }

    if (endTime <= startTime) {
      setMessage('End time must be after start time')
      return
    }

    if (endTime - startTime < 300) { 
      setMessage('Election duration must be at least 5 minutes')
      return
    }

    setLoading(true)
    setMessage('Creating election...')

    try {
      try {
        const duplicateCheckResponse = await fetch(`${API_BASE}/admin/election-stats`)
        if (duplicateCheckResponse.ok) {
          const statsData = await duplicateCheckResponse.json()
          if (statsData.success) {
            const existingTitles = statsData.elections.map(e => e.title.toLowerCase())
            if (existingTitles.includes(electionTitle.toLowerCase())) {
              throw new Error(`An election with title "${electionTitle}" already exists. Please use a different title.`)
            }
          }
        }
      } catch (duplicateError) {
        console.warn('Could not check for duplicates:', duplicateError.message)
      }

      setMessage('Creating election on blockchain...')
      const electionResponse = await fetch(`${API_BASE}/createElection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          electionTitle: electionTitle.trim(),
          electionName: electionName.trim(),
          electionDescription: electionDescription ? electionDescription.trim() : '',
          startTime,
          endTime
        })
      })

      const electionData = await electionResponse.json()
      
      if (!electionResponse.ok || !electionData.success) {
        throw new Error(electionData.error || `HTTP ${electionResponse.status}: ${electionResponse.statusText}`)
      }

      const electionId = electionData.electionId
      console.log('Election created successfully:', electionData)
      setMessage(`Election created with ID ${electionId}! Adding candidates...`)

      let successfulCandidates = 0
      for (let i = 0; i < validCandidates.length; i++) {
        try {
          setMessage(`Adding candidate ${i + 1}/${validCandidates.length}: ${validCandidates[i]}...`)
          
          const candidateResponse = await fetch(`${API_BASE}/election/${electionId}/addCandidate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ candidateName: validCandidates[i].trim() })
          })

          const candidateData = await candidateResponse.json()
          
          if (!candidateResponse.ok || !candidateData.success) {
            console.error(`Failed to add candidate ${validCandidates[i]}:`, candidateData)
            setMessage(`Warning: Failed to add candidate "${validCandidates[i]}": ${candidateData.error}`)
          } else {
            successfulCandidates++
            console.log(`Candidate ${validCandidates[i]} added successfully`)
          }
        } catch (candidateError) {
          console.error(`Error adding candidate ${validCandidates[i]}:`, candidateError)
          setMessage(`Warning: Error adding candidate "${validCandidates[i]}": ${candidateError.message}`)
        }
      }

      if (successfulCandidates > 0) {
        setMessage(`✅ Election "${electionTitle}" created successfully with ${successfulCandidates}/${validCandidates.length} candidates!`)
        setElectionTitle('')
        setElectionName('')
        setElectionDescription('')
        setStartDateTime('')
        setEndDateTime('')
        setCandidates(['', ''])
        
        await fetchElections()
      } else {
        throw new Error('Failed to add any candidates to the election')
      }

    } catch (error) {
      console.error('Error creating election:', error)
      setMessage(`❌ Error: ${error.message}`)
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
      const statusResponse = await fetch(`${API_BASE}/election/${electionId}/voter-status/${voterAddress}`)
      const statusData = await statusResponse.json()
      
      if (statusData.success && statusData.isEligible) {
        setMessage(`Voter ${voterAddress} is already registered for election ${electionId}`)
        return
      }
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

  const registerVoterSilent = async (electionId, voterAddress) => {
    if (!voterAddress || !voterAddress.startsWith('0x')) {
      throw new Error('Invalid Ethereum address')
    }

    const statusResponse = await fetch(`${API_BASE}/election/${electionId}/voter-status/${voterAddress}`)
    const statusData = await statusResponse.json()
    
    if (statusData.success && statusData.isEligible) {
      return // Already registered, skip silently
    }

    const response = await fetch(`${API_BASE}/election/${electionId}/registerVoter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voterAddress })
    })
    const data = await response.json()
    
    if (!data.success) {
      throw new Error(data.error || 'Registration failed')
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
      
      const contentDisposition = response.headers.get('content-disposition')
      let filename = `election-${electionId}-results.txt`
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      const blob = await response.blob()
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

  if (!currentAccount || currentNetwork !== 1337) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative p-6">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/5 to-indigo-600/10"></div>
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Admin Panel</h1>
            </div>
            <p className="text-gray-600 text-lg">Connect to MetaMask to access admin features</p>
          </div>
          
          <div className="bg-white/80 backdrop-blur-lg border border-gray-200 rounded-3xl p-8 text-center shadow-xl">
            <MetaMaskConnector onConnected={onMetaMaskConnected} requiredNetwork={1337} />
            {message && (
              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-amber-800">{message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (currentAccount && !isAdmin && adminAccounts.length > 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-rose-900 relative p-6">
        <div className="absolute inset-0 bg-gradient-to-r from-red-600/10 via-rose-600/5 to-pink-600/10"></div>
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-rose-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-rose-600 bg-clip-text text-transparent">Access Denied</h1>
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-lg border border-gray-200 rounded-3xl p-8 shadow-xl">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">Unauthorized Access</h2>
              <div className="space-y-4 text-left max-w-2xl mx-auto">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border">
                  <span className="font-medium text-gray-700">Connected Account:</span>
                  <span className="text-gray-900 font-mono text-sm bg-gray-100 px-3 py-1 rounded">{currentAccount}</span>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl border">
                  <span className="font-medium text-gray-700 block mb-3">Admin Accounts:</span>
                  <div className="space-y-2">
                    {adminAccounts.map((admin, index) => (
                      <div key={index} className="text-gray-900 font-mono text-sm flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                        {admin} {index === 0 && <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">(Primary)</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-center">
              <p className="text-gray-600 mb-6">This account is not authorized as admin. Please connect with an admin account.</p>
              <MetaMaskConnector onConnected={onMetaMaskConnected} requiredNetwork={1337} />
            </div>
            
            {message && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-700">{message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen deep-blue-gradient">
      <div className="relative z-10">
      <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50 shadow-2xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center">
                <img src="/logo.png" alt="Nirnay Logo" className="w-25 h-20" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Nirnay</h1>
                <p className="text-white/70 text-sm">Blockchain Election Management</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white/50 text-xs">Connected as Admin</div>
              <div className="text-white font-mono text-sm bg-white/10 backdrop-blur-sm px-3 py-1 rounded-lg border border-white/20">
                {currentAccount.slice(0, 6)}...{currentAccount.slice(-4)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Dashboard Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Admin Dashboard</h2>
            <button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-3 rounded-xl transition-all duration-300 flex items-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>Create Election</span>
            </button>
          </div>
          <p className="text-white/70 text-lg mb-8">Manage elections and monitor voting activity</p>
        </div>

        {/* Professional Stats Cards - Horizontal Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Total Elections Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center">
                  <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-white mb-1">{stats.totalElections}</h3>
                  <p className="text-white/70 text-sm font-medium">Total Elections</p>
                </div>
              </div>
            </div>
          </div>

          {/* Active Elections Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center">
                  <svg className="w-10 h-10 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-white mb-1">{stats.activeElections}</h3>
                  <p className="text-white/70 text-sm font-medium">Active Elections</p>
                </div>
              </div>
            </div>
          </div>

          {/* Total Votes Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center">
                  <svg className="w-10 h-10 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-white mb-1">{stats.totalVotes}</h3>
                  <p className="text-white/70 text-sm font-medium">Total Votes</p>
                </div>
              </div>
            </div>
          </div>

          {/* Total Candidates Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center">
                  <svg className="w-10 h-10 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-white mb-1">
                    {elections.reduce((total, election) => total + (election.candidateCount || 0), 0)}
                  </h3>
                  <p className="text-white/70 text-sm font-medium">Total Candidates</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <svg className="w-7 h-7 mr-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div 
              className="group bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 cursor-pointer"
              onClick={() => setShowCreateForm(!showCreateForm)}
            >
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Create Election</h3>
              <p className="text-white/70 text-sm">Start a new voting campaign with candidates</p>
            </div>

            <div 
              className="group bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 cursor-pointer"
              onClick={() => setShowAdminPanel(!showAdminPanel)}
            >
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Manage Admins</h3>
              <p className="text-white/70 text-sm">Add or view administrator accounts</p>
            </div>

            <div className="group bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/20 transition-all duration-300 cursor-pointer">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Voter Management</h3>
              <p className="text-white/70 text-sm">Register voters for specific elections</p>
            </div>
          </div>
        </div>

        {showAdminPanel && (
          <div className="bg-white/80 backdrop-blur-lg border border-gray-200 rounded-3xl p-8 mb-8 shadow-xl animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                <svg className="w-8 h-8 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Admin Management
              </h2>
              <button 
                onClick={() => setShowAdminPanel(false)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl transition-all duration-300 border"
              >
                Close
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Admins ({adminAccounts.length})</h3>
                <div className="space-y-3">
                  {adminAccounts.map((admin, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border hover:shadow-md transition-all duration-300">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center shadow-md">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <div>
                          <div className="font-mono text-sm text-gray-900 bg-gray-100 px-2 py-1 rounded">{admin}</div>
                          {index === 0 && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full mt-1 inline-block">
                              Primary Admin
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Admin</h3>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Enter admin address (0x...)"
                    value={newAdminAddress}
                    onChange={(e) => setNewAdminAddress(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 bg-white/70"
                  />
                  <button 
                    onClick={addAdmin} 
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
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
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700">
                      💡 Note: First Ganache account is always admin by default
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* All Elections Section - List Style */}
        <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-3xl overflow-hidden">
          {/* Header */}
          <div className="bg-white/10 backdrop-blur-sm border-b border-white/20 px-8 py-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white flex items-center">
                <svg className="w-6 h-6 mr-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                All Elections
              </h2>
              <button 
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-3 rounded-xl transition-all duration-300 flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>New Election</span>
              </button>
            </div>
          </div>

          {elections.length === 0 ? (
            <div className="text-center py-16 px-8">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">No elections created yet</h3>
              <p className="text-white/70 mb-6">Create your first election to get started!</p>
              <button 
                onClick={() => setShowCreateForm(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium px-6 py-3 rounded-xl transition-all duration-300 shadow-lg"
              >
                <svg className="w-5 h-5 mr-2 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create First Election
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {elections.map((election, index) => (
                <div key={election.id} className="px-8 py-6 hover:bg-white/5 transition-all duration-300">
                  <div className="flex items-center justify-between">
                    {/* Left side - Election Info */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-xl font-bold text-white">{election.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          (() => {
                            const currentTime = Math.floor(Date.now() / 1000);
                            if (currentTime > election.endTime) {
                              return 'bg-red-500/20 text-red-300 border border-red-500/30';
                            } else if (election.isActive && currentTime >= election.startTime && currentTime <= election.endTime) {
                              return 'bg-green-500/20 text-green-300 border border-green-500/30';
                            } else if (election.isActive && currentTime < election.startTime) {
                              return 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30';
                            } else {
                              return 'bg-gray-500/20 text-gray-300 border border-gray-500/30';
                            }
                          })()
                        }`}>
                          {getStatusText(election)}
                        </span>
                      </div>
                      <p className="text-white/70 mb-3">
                        {election.description || "Choose the best candidate for this important position. Your vote matters."}
                      </p>
                      <div className="flex items-center space-x-6 text-sm text-white/60">
                        <span>Type: civic</span>
                        <span>Candidates: {election.candidateCount || 0}</span>
                        <span>Votes: {election.totalVotes || 0}</span>
                        <span>Period: {new Date(election.startTime * 1000).toLocaleDateString()} to {new Date(election.endTime * 1000).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Right side - Action Buttons */}
                    <div className="flex items-center space-x-3 ml-6">
                      {(() => {
                        const currentTime = Math.floor(Date.now() / 1000);
                        const isEnded = currentTime > election.endTime;
                        return isEnded ? (
                          <button 
                            onClick={() => downloadElectionResults(election.id)} 
                            disabled={loading}
                            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg border border-white/20 transition-all duration-300 flex items-center space-x-2"
                            title="Download Results"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Audit Log</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setSelectedElection(selectedElection === election.id ? null : election.id)}
                            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg border border-white/20 transition-all duration-300 flex items-center space-x-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>Manage</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Expandable Management Section */}
                  {selectedElection === election.id && (
                    <div className="mt-6 p-6 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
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
                          <div className="space-y-3">
                            {/* Single Address Input */}
                            <div className="flex space-x-2">
                              <input
                                type="text"
                                placeholder="Enter voter address (0x...)"
                                className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-white placeholder-white/50"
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
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl transition-all duration-300"
                              >
                                Register
                              </button>
                            </div>
                            
                            {/* File Upload Option */}
                            <div className="border-t border-white/20 pt-3">
                              <p className="text-sm text-white/70 mb-2">Or upload a .txt file with addresses (one per line):</p>
                              <div className="flex space-x-2">
                                <input
                                  type="file"
                                  accept=".txt"
                                  className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-white file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                                  onChange={async (e) => {
                                    const file = e.target.files[0]
                                    if (file) {
                                      try {
                                        const text = await file.text()
                                        const addresses = text.split('\n')
                                          .map(addr => addr.trim())
                                          .filter(addr => addr && addr.startsWith('0x'))
                                        
                                        if (addresses.length === 0) {
                                          setMessage('No valid addresses found in the file. Make sure each address starts with 0x and is on a separate line.')
                                          return
                                        }
                                        
                                        setMessage(`Found ${addresses.length} addresses in file. Starting bulk registration...`)
                                        let successCount = 0
                                        let errorCount = 0
                                        
                                        for (let i = 0; i < addresses.length; i++) {
                                          try {
                                            setMessage(`Registering ${i + 1}/${addresses.length}: ${addresses[i]}...`)
                                            await registerVoterSilent(election.id, addresses[i])
                                            successCount++
                                          } catch (error) {
                                            console.error(`Failed to register ${addresses[i]}:`, error)
                                            errorCount++
                                          }
                                        }
                                        
                                        setMessage(`Bulk registration complete! ✅ ${successCount} successful, ❌ ${errorCount} failed`)
                                        e.target.value = '' // Clear file input
                                      } catch (error) {
                                        setMessage('Error reading file: ' + error.message)
                                      }
                                    }
                                  }}
                                />
                                <button 
                                  onClick={() => {
                                    // Trigger file input click
                                    const fileInput = document.querySelector('input[type="file"]')
                                    fileInput?.click()
                                  }}
                                  disabled={loading}
                                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all duration-300 flex items-center space-x-2"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                  </svg>
                                  <span>Upload</span>
                                </button>
                              </div>
                            </div>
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
                              className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 text-white placeholder-white/50"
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
                      
                      <div className="mt-4 p-3 bg-blue-500/20 rounded-lg border border-blue-500/30">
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

        {showCreateForm && (
          <div className="bg-white/80 backdrop-blur-lg border border-gray-200 rounded-3xl p-8 mb-8 shadow-xl animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Create New Election</h2>
              <button 
                onClick={() => setShowCreateForm(false)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Election Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Presidential Election 2025"
                    value={electionTitle}
                    onChange={(e) => setElectionTitle(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Election Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., PRES2025"
                    value={electionName}
                    onChange={(e) => setElectionName(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    placeholder="Describe the purpose and details of this election..."
                    value={electionDescription}
                    onChange={(e) => setElectionDescription(e.target.value)}
                    rows="4"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 resize-none"
                  />
                </div>
              </div>
              
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Schedule & Candidates</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={startDateTime}
                    onChange={(e) => setStartDateTime(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Must be within 5 minutes of current time or in the future
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={endDateTime}
                    onChange={(e) => setEndDateTime(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Must be after start time (minimum 5 minutes duration)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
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
                          className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                        />
                        {candidates.length > 1 && (
                          <button 
                            onClick={() => removeCandidateField(index)}
                            className="px-3 py-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors duration-200"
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
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-xl transition-all duration-300"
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

            <div className="flex justify-center space-x-4 mt-8 pt-6 border-t border-gray-200">
              <button 
                onClick={createElectionWithCandidates} 
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium px-8 py-3 rounded-xl transition-all duration-300 shadow-lg"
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

        {message && (
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl p-6 shadow-lg animate-fade-in mt-8">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-400/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border border-blue-400/30">
                <svg className="w-4 h-4 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
    </div>
  )
}

export default AdminPanel