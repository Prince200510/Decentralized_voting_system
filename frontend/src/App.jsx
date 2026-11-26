import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { MetaMaskProvider } from './context/MetaMaskContext'
import Homepage from './components/Homepage'
import AdminPanel from './components/AdminPanel'
import VotePage from './components/VotePage'
import Results from './components/Results'
import VoterGuidePage from './components/VoterGuidePage'

function App() {
  return (
    <MetaMaskProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/vote" element={<VotePage />} />
          <Route path="/results" element={<Results />} />
          <Route path="/VoterGuidePage" element={<VoterGuidePage />} />
        </Routes>
      </Router>
    </MetaMaskProvider>
  )
}

export default App