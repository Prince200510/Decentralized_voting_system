import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Eye, CheckCircle, Users, BarChart3, ArrowRight, Wallet, User, Settings, MessageCircle, X } from 'lucide-react';
import { useMetaMask } from '../context/MetaMaskContext'
import { connectWallet } from '../utils/metamask'
import VoteBot from './Votebot';

const Homepage = () => {
   const { currentAccount, isConnecting, setCurrentAccount, setIsConnecting } = useMetaMask()
    const [activeElections, setActiveElections] = useState(0)
    const [totalVotes, setTotalVotes] = useState(0)
    const [elections, setElections] = useState([])
    const [loading, setLoading] = useState(true)
    const [isChatbotOpen, setIsChatbotOpen] = useState(false)
    const API_BASE = 'http://localhost:5000/api'

    useEffect(() => {
      const fetchElectionData = async () => {
        try {
          setLoading(true)
          
          const electionsResponse = await fetch(`${API_BASE}/elections`)
          const electionsData = await electionsResponse.json()
          
          if (electionsData.success) {
            const allElections = electionsData.elections || []
            const currentTime = Math.floor(Date.now() / 1000)
            const activeElectionsList = allElections.filter(election => 
              election.startTime <= currentTime && election.endTime > currentTime
            )
            
            const totalVotesCount = allElections.reduce((sum, election) => {
              return sum + (election.totalVotes || 0)
            }, 0)
            
            setElections(allElections)
            setActiveElections(activeElectionsList.length)
            setTotalVotes(totalVotesCount)
          }
        } catch (error) {
          console.error('Error fetching election data:', error)
          setActiveElections(0)
          setTotalVotes(0)
          setElections([])
        } finally {
          setLoading(false)
        }
      }

      fetchElectionData()
      const interval = setInterval(fetchElectionData, 30000)
      
      return () => clearInterval(interval)
    }, [])
  
    const handleConnectWallet = async () => {
      setIsConnecting(true)
      try {
        const account = await connectWallet()
        setCurrentAccount(account)
      } catch (error) {
        console.error('Failed to connect wallet:', error)
      } finally {
        setIsConnecting(false)
      }
    }

    const shortenAddress = (address) => {
      if (!address) return ''
      return `${address.slice(0, 6)}...${address.slice(-4)}`
    }

  return (
    <div className="min-h-screen deep-blue-gradient">
      <nav className="fixed top-0 w-full z-50 bg-white/10 backdrop-blur-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg backdrop-blur-sm">
                <img src="/logo.png" alt="Nirnay Logo" className="h-12 w-12" />
              </div>
              <span className="text-white font-bold text-xl">Nirnay</span>
            </div>
            <div className="flex items-center space-x-6">
              {currentAccount ? (
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/20">
                  <Wallet className="h-4 w-4 text-green-400" />
                  <span className="text-white text-sm font-medium">
                    {shortenAddress(currentAccount)}
                  </span>
                </div>
              ) : (
                <button
                  onClick={handleConnectWallet}
                  disabled={isConnecting}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-300"
                >
                  <Wallet className="h-4 w-4" />
                  <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
                </button>
              )}

              <Link
                to="/admin"
                className="flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all duration-300 backdrop-blur-sm border border-white/20"
              >
                <Settings className="h-4 w-4" />
                <span>Admin</span>
              </Link>
              <Link
                to="/vote"
                className="flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all duration-300 backdrop-blur-sm border border-white/20"
              >
                <User className="h-4 w-4" />
                <span>Vote</span>
              </Link>
              <Link
                to="/VoterGuidePage"
                className="flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all duration-300 backdrop-blur-sm border border-white/20"
              >
                <User className="h-4 w-4" />
                <span>How to use</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="p-3 bg-blue-500/20 rounded-full backdrop-blur-sm">
                <img src="/logo.png" alt="Nirnay Logo" className="h-12 w-12" />
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
              Secure, Transparent &<br />
              <span className="text-blue-400">Anonymous Blockchain</span><br />
              Voting
            </h1>
            <p className="text-xl text-white/80 mb-8 max-w-3xl mx-auto leading-relaxed">
              Experience the future of democratic participation with our revolutionary blockchain-based 
              voting platform that ensures election integrity while protecting voter privacy.
            </p>
            <div className="grid md:grid-cols-3 gap-6 mb-12 max-w-4xl mx-auto">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <Lock className="h-8 w-8 text-blue-400 mx-auto mb-4" />
                <h3 className="font-semibold text-white mb-2">Immutable Records</h3>
                <p className="text-white/70 text-sm">Every vote is cryptographically secured on the blockchain</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <Eye className="h-8 w-8 text-blue-400 mx-auto mb-4" />
                <h3 className="font-semibold text-white mb-2">Complete Privacy</h3>
                <p className="text-white/70 text-sm">Anonymous voting with zero-knowledge proof verification</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <CheckCircle className="h-8 w-8 text-blue-400 mx-auto mb-4" />
                <h3 className="font-semibold text-white mb-2">Fully Auditable</h3>
                <p className="text-white/70 text-sm">Public verification without compromising voter anonymity</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/vote"
                className="group bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl hover:scale-105"
              >
                <span>I am a Voter → Vote Now</span>
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/admin"
                className="group bg-white/10 hover:bg-white/20 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-300 backdrop-blur-sm border border-white/20 flex items-center justify-center space-x-2 hover:scale-105"
              >
                <span>I am an Admin → Manage Election</span>
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-8 text-center">Live Platform Statistics</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <Users className="h-12 w-12 text-blue-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-2">
                  {loading ? (
                    <div className="inline-block w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    activeElections
                  )}
                </div>
                <div className="text-white/70">Active Elections</div>
              </div>
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <BarChart3 className="h-12 w-12 text-green-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-2">
                  {loading ? (
                    <div className="inline-block w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    totalVotes.toLocaleString()
                  )}
                </div>
                <div className="text-white/70">Total Votes Cast</div>
              </div>
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <Shield className="h-12 w-12 text-purple-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-2">100%</div>
                <div className="text-white/70">Security Uptime</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {!loading && activeElections > 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-8 text-center">Current Active Elections</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {elections
                .filter(election => {
                  const currentTime = Math.floor(Date.now() / 1000)
                  return election.startTime <= currentTime && election.endTime > currentTime
                })
                .map((election) => (
                <div key={election.id} className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 hover:bg-white/20 transition-all duration-300">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-semibold text-white">{election.title || election.name}</h3>
                    <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded-full text-xs font-medium">
                      LIVE
                    </span>
                  </div>
                  <p className="text-white/70 mb-4">{election.description || 'Active blockchain election'}</p>
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-white/60">
                      {election.totalVotes || 0} votes cast
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-xs text-white/50">
                        Ends: {new Date(election.endTime * 1000).toLocaleDateString()}
                      </div>
                      <Link
                        to={`/results/${election.id}`}
                        className="text-blue-400 hover:text-blue-300 font-medium text-sm flex items-center space-x-1"
                      >
                        <span>View Details</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {!loading && activeElections === 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 border border-white/20">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <img src="/logo.png" alt="Nirnay Logo" className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">No Active Elections</h3>
              <p className="text-white/70 mb-6">
                There are currently no active elections. Check back later or contact your administrator to create new elections.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300"
              >
                <Settings className="h-5 w-5" />
                <span>Admin Panel</span>
              </Link>
            </div>
          </div>
        </section>
      )}
      {loading && (
        <section className="py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 border border-white/20">
              <div className="w-12 h-12 border-3 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
              <h3 className="text-xl font-semibold text-white mb-2">Loading Election Data...</h3>
              <p className="text-white/70">Fetching real-time data from blockchain</p>
            </div>
          </div>
        </section>
      )}

      {/* Floating Chatbot Widget */}
      <div className="fixed bottom-6 right-6 z-50">
        {isChatbotOpen ? (
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 h-[600px] flex flex-col overflow-hidden">
            {/* Chatbot Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-semibold">VoteBot Assistant</h3>
                  <p className="text-xs text-blue-100">Ask me about voting & elections</p>
                </div>
              </div>
              <button
                onClick={() => setIsChatbotOpen(false)}
                className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-1 transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Chatbot Content */}
            <div className="flex-1 overflow-hidden">
              <VoteBot />
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsChatbotOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 group"
          >
            <MessageCircle className="w-6 h-6 group-hover:animate-pulse" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
          </button>
        )}
      </div>
    </div>
  );
};

export default Homepage;