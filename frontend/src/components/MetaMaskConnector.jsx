import { useState, useEffect } from 'react'
import { useMetaMask } from '../context/MetaMaskContext'
import { 
  connectWallet, 
  addGanacheNetwork, 
  switchNetwork,
  checkIfPreviouslyConnected
} from '../utils/metamask'

const MetaMaskConnector = ({ onConnected, requiredNetwork = 1337 }) => {
  const { 
    isMetaMaskInstalled, 
    currentAccount, 
    currentNetwork, 
    isConnecting, 
    setIsConnecting,
    setCurrentAccount,
    setCurrentNetwork 
  } = useMetaMask()
  
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [wasPreviouslyConnected, setWasPreviouslyConnected] = useState(false)

  useEffect(() => {
    const checkPreviousConnection = async () => {
      const wasConnected = await checkIfPreviouslyConnected()
      setWasPreviouslyConnected(wasConnected)
    }
    checkPreviousConnection()
  }, [])

  const handleConnect = async () => {
    setError('')
    setSuccess('')
    setIsConnecting(true)

    try {
      if (!isMetaMaskInstalled) {
        throw new Error('MetaMask is not installed. Please install MetaMask extension.')
      }

      const account = await connectWallet()
      setCurrentAccount(account)
      setSuccess('MetaMask connected successfully!')
      
      if (currentNetwork !== requiredNetwork) {
        setError(`Please switch to Ganache network (Chain ID: ${requiredNetwork})`)
      } else if (onConnected) {
        onConnected(account)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsConnecting(false)
    }
  }

  const handleAddGanacheNetwork = async () => {
    setError('')
    try {
      await addGanacheNetwork()
      setSuccess('Ganache network added to MetaMask!')
      await switchNetwork(1337)
      setCurrentNetwork(1337)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSwitchNetwork = async () => {
    setError('')
    try {
      await switchNetwork(requiredNetwork)
      setCurrentNetwork(requiredNetwork)
      setSuccess(`Switched to network ${requiredNetwork}`)
    } catch (err) {
      setError(err.message)
    }
  }

  if (!isMetaMaskInstalled) {
    return (
      <div>
        <h2>MetaMask Required</h2>
        <p>This application requires MetaMask to function.</p>
        <p>Please install MetaMask browser extension and refresh this page.</p>
        <a 
          href="https://metamask.io/download/" 
          target="_blank" 
          rel="noopener noreferrer"
        >
          <button>Download MetaMask</button>
        </a>
        {error && <p style={{color: 'red'}}>{error}</p>}
      </div>
    )
  }

  if (!currentAccount) {
    return (
      <div>
        <h2>Connect MetaMask</h2>
        <p>🦊 Please connect your MetaMask wallet to continue.</p>
        {wasPreviouslyConnected && (
          <div style={{background: '#e8f4fd', padding: '10px', margin: '10px 0', border: '1px solid #bee5eb'}}>
            <p>💡 <strong>Reconnection needed:</strong> After page refresh, you need to reconnect MetaMask for security.</p>
          </div>
        )}
        <button onClick={handleConnect} disabled={isConnecting}>
          {isConnecting ? 'Connecting...' : '🔗 Connect MetaMask'}
        </button>
        {error && <p style={{color: 'red'}}>{error}</p>}
        {success && <p style={{color: 'green'}}>{success}</p>}
      </div>
    )
  }

  if (currentNetwork !== requiredNetwork) {
    return (
      <div>
        <h2>Wrong Network</h2>
        <p>Connected Account: {currentAccount}</p>
        <p><strong>Current Network: {currentNetwork || 'Unknown'}</strong></p>
        <p><strong>Required Network: {requiredNetwork} (Ganache)</strong></p>
        <div style={{background: '#fff3cd', padding: '10px', margin: '10px 0', border: '1px solid #ffeeba'}}>
          <h4>Quick Fix:</h4>
          <ol>
            <li>Go to MetaMask Settings → Networks</li>
            <li>DELETE any existing Ganache networks</li>
            <li>Add new network with Chain ID: 1337</li>
            <li>Use RPC URL: http://127.0.0.1:7545</li>
          </ol>
        </div>
        <div>
          <button onClick={handleSwitchNetwork}>
            Switch to Ganache Network
          </button>
          <button onClick={handleAddGanacheNetwork}>
            Add Ganache Network to MetaMask
          </button>
        </div>
        {error && <p style={{color: 'red'}}>{error}</p>}
        {success && <p style={{color: 'green'}}>{success}</p>}
      </div>
    )
  }

  return (
    <div>
      <h3>MetaMask Connected ✅</h3>
      <p>Account: {currentAccount}</p>
      <p>Network: {currentNetwork} (Ganache)</p>
      {success && <p style={{color: 'green'}}>{success}</p>}
    </div>
  )
}

export default MetaMaskConnector