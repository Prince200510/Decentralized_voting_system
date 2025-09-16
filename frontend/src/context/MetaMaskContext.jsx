import React, { createContext, useContext, useState, useEffect } from 'react'
import { 
  detectMetaMask, 
  getConnectedAccount, 
  getCurrentNetwork,
  listenToAccountChanges,
  listenToNetworkChanges,
  removeListeners 
} from '../utils/metamask'

const MetaMaskContext = createContext()

export const useMetaMask = () => {
  const context = useContext(MetaMaskContext)
  if (!context) {
    throw new Error('useMetaMask must be used within a MetaMaskProvider')
  }
  return context
}

export const MetaMaskProvider = ({ children }) => {
  const [isMetaMaskInstalled, setIsMetaMaskInstalled] = useState(false)
  const [currentAccount, setCurrentAccount] = useState(null)
  const [currentNetwork, setCurrentNetwork] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)

  useEffect(() => {
    setIsMetaMaskInstalled(detectMetaMask())
    const initializeConnection = async () => {
      if (detectMetaMask()) {
        try {
          const account = await getConnectedAccount()
          const network = await getCurrentNetwork()
          
          setCurrentAccount(account)
          setCurrentNetwork(network)
          
          if (account) {
            console.log('MetaMask auto-reconnected:', account)
          }
        } catch (error) {
          console.log('MetaMask not connected on page load')
        }
      }
    }

    initializeConnection()
    listenToAccountChanges((accounts) => {
      setCurrentAccount(accounts.length > 0 ? accounts[0] : null)
    })

    listenToNetworkChanges((networkId) => {
      setCurrentNetwork(networkId)
    })

    return () => {
      removeListeners()
    }
  }, [])

  const value = {
    isMetaMaskInstalled,
    currentAccount,
    currentNetwork,
    isConnecting,
    setIsConnecting,
    setCurrentAccount,
    setCurrentNetwork
  }

  return (
    <MetaMaskContext.Provider value={value}>
      {children}
    </MetaMaskContext.Provider>
  )
}