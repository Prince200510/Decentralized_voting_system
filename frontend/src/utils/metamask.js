// MetaMask utility functions
export const detectMetaMask = () => {
  return typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask
}

export const connectWallet = async () => {
  if (!detectMetaMask()) {
    throw new Error('MetaMask is not installed. Please install MetaMask to continue.')
  }

  try {
    const accounts = await window.ethereum.request({ 
      method: 'eth_requestAccounts' 
    })
    return accounts[0]
  } catch (error) {
    if (error.code === 4001) {
      throw new Error('User rejected the connection request')
    }
    throw new Error('Failed to connect to MetaMask: ' + error.message)
  }
}

export const getConnectedAccount = async () => {
  if (!detectMetaMask()) {
    return null
  }

  try {
    const accounts = await window.ethereum.request({ 
      method: 'eth_accounts' 
    })
    return accounts.length > 0 ? accounts[0] : null
  } catch (error) {
    console.error('Error getting connected account:', error)
    return null
  }
}

export const disconnectWallet = () => {
  // MetaMask doesn't have a disconnect method, but we can clear the connection state
  // The user needs to manually disconnect in MetaMask extension
  if (detectMetaMask()) {
    // This will trigger accountsChanged event with empty array
    window.location.reload()
  }
}

export const checkIfPreviouslyConnected = async () => {
  if (!detectMetaMask()) {
    return false
  }
  
  try {
    const accounts = await window.ethereum.request({ 
      method: 'eth_accounts' 
    })
    return accounts.length > 0
  } catch (error) {
    return false
  }
}

export const switchNetwork = async (chainId) => {
  if (!detectMetaMask()) {
    throw new Error('MetaMask is not installed')
  }

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${chainId.toString(16)}` }],
    })
  } catch (error) {
    if (error.code === 4902) {
      throw new Error('Please add the Ganache network to MetaMask manually')
    }
    throw error
  }
}

export const addGanacheNetwork = async () => {
  if (!detectMetaMask()) {
    throw new Error('MetaMask is not installed')
  }

  try {
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x539', 
        chainName: 'Ganache Local 1337',
        rpcUrls: ['http://127.0.0.1:7545'],
        nativeCurrency: {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18
        },
        blockExplorerUrls: []
      }]
    })
    
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0x539' }],
    })
  } catch (error) {
    if (error.code === -32602) {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x539' }],
        })
      } catch (switchError) {
        throw new Error('Network exists but failed to switch: ' + switchError.message)
      }
    } else {
      throw new Error('Failed to add/switch Ganache network: ' + error.message)
    }
  }
}

export const getCurrentNetwork = async () => {
  if (!detectMetaMask()) {
    return null
  }

  try {
    const chainId = await window.ethereum.request({ method: 'eth_chainId' })
    return parseInt(chainId, 16)
  } catch (error) {
    console.error('Error getting current network:', error)
    return null
  }
}

export const listenToAccountChanges = (callback) => {
  if (detectMetaMask()) {
    window.ethereum.on('accountsChanged', callback)
  }
}

export const listenToNetworkChanges = (callback) => {
  if (detectMetaMask()) {
    window.ethereum.on('chainChanged', (chainId) => {
      callback(parseInt(chainId, 16))
    })
  }
}

export const removeListeners = () => {
  if (detectMetaMask()) {
    window.ethereum.removeAllListeners('accountsChanged')
    window.ethereum.removeAllListeners('chainChanged')
  }
}