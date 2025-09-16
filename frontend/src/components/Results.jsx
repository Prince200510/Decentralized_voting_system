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
    <div>
      <h1>Election Results</h1>

      <button onClick={fetchResults} disabled={loading}>
        {loading ? 'Loading...' : 'Refresh Results'}
      </button>

      {message && (
        <div>
          <h3>Message:</h3>
          <p>{message}</p>
        </div>
      )}

      {results && (
        <div>
          <h2>Election: {results.electionName}</h2>
          <p>Total Votes Cast: {results.totalVotes}</p>
          <p>Total Candidates: {results.candidateCount}</p>

          {winner && results.totalVotes > 0 && (
            <div>
              <h3>Winner</h3>
              <p><strong>{winner.name}</strong> with {winner.voteCount} votes</p>
            </div>
          )}

          <h3>All Candidates</h3>
          {results.candidates.length === 0 ? (
            <p>No candidates found</p>
          ) : (
            <div>
              {results.candidates
                .sort((a, b) => b.voteCount - a.voteCount)
                .map((candidate, index) => (
                  <div key={index}>
                    <p>
                      <strong>{candidate.name}</strong>: {candidate.voteCount} votes
                      {results.totalVotes > 0 && (
                        <span> ({((candidate.voteCount / results.totalVotes) * 100).toFixed(1)}%)</span>
                      )}
                    </p>
                  </div>
                ))
              }
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Results