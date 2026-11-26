import { useState, useEffect } from 'react'

const API_BASE = 'http://localhost:5000/api'

function Results() {
  const [results, setResults] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchResults()
  }, [])

  const fetchResults = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/results`)
      const data = await response.json()
      if (data.error) {
        setMessage('Error: ' + data.error)
      } else {
        setResults(data)
        setMessage('')
      }
    } catch (error) {
      setMessage('Error fetching results: ' + error.message)
    }
    setLoading(false)
  }

  const getWinner = () => {
    if (!results || !results.candidates || results.candidates.length === 0) {
      return null
    }

    let winner = results.candidates[0]
    for (let candidate of results.candidates) {
      if (candidate.voteCount > winner.voteCount) {
        winner = candidate
      }
    }
    return winner
  }

  const winner = getWinner()

  return (
    <div className="min-h-screen deep-blue-gradient">
      <div className="relative z-10 container mx-auto px-4 py-6">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-xl p-6">
          <h1 className="text-3xl font-bold text-white mb-6">Election Results</h1>

          <button 
            onClick={fetchResults} 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300 mb-6 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Refresh Results'}
          </button>

          {message && (
            <div className="bg-red-500/20 border border-red-400/30 rounded-xl p-4 mb-6">
              <h3 className="text-red-300 font-semibold mb-2">Message:</h3>
              <p className="text-red-200">{message}</p>
            </div>
          )}

          {results && (
            <div>
              <h2 className="text-2xl font-semibold text-white mb-4">Election: {results.electionName}</h2>
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-blue-300 font-medium">Total Votes Cast</p>
                  <p className="text-white text-2xl font-bold">{results.totalVotes}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-blue-300 font-medium">Total Candidates</p>
                  <p className="text-white text-2xl font-bold">{results.candidateCount}</p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-blue-300 font-medium">Participation</p>
                  <p className="text-white text-2xl font-bold">100%</p>
                </div>
              </div>

              {winner && results.totalVotes > 0 && (
                <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-400/30 rounded-xl p-6 mb-6">
                  <h3 className="text-green-300 font-semibold text-xl mb-2">🏆 Winner</h3>
                  <p className="text-white text-lg"><strong className="text-green-300">{winner.name}</strong> with {winner.voteCount} votes</p>
                </div>
              )}

              <h3 className="text-xl font-semibold text-white mb-4">All Candidates</h3>
              {results.candidates.length === 0 ? (
                <p className="text-white/70">No candidates found</p>
              ) : (
                <div className="bg-white/5 rounded-xl p-4">
                  {results.candidates
                    .sort((a, b) => b.voteCount - a.voteCount)
                    .map((candidate, index) => (
                      <div key={index} className="flex justify-between items-center py-3 border-b border-white/10 last:border-b-0">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                            <span className="text-blue-300 font-bold">{index + 1}</span>
                          </div>
                          <p className="text-white">
                            <strong className="text-blue-300">{candidate.name}</strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-white font-semibold">{candidate.voteCount} votes</p>
                          {results.totalVotes > 0 && (
                            <span className="text-green-300 text-sm">({((candidate.voteCount / results.totalVotes) * 100).toFixed(1)}%)</span>
                          )}
                        </div>
                      </div>
                    ))
                  }
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Results