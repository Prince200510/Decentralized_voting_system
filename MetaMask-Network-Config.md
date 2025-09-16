# MetaMask Network Configuration

## Problem

The Chain ID returned by Ganache doesn't match what MetaMask expects. This is causing the network mismatch error.

## Solution

Configure MetaMask with these EXACT settings:

### Network Details for MetaMask:

1. **Network Name**: `Ganache Local Network`
2. **New RPC URL**: `http://127.0.0.1:7545`
3. **Chain ID**: `1337`
4. **Currency Symbol**: `ETH`
5. **Block Explorer URL**: (leave empty)

### Steps to Fix:

1. Open MetaMask
2. Click on the network dropdown (currently showing the network name)
3. Click "Add Network" or "Custom Network"
4. Enter the details above EXACTLY as shown
5. Save the network
6. Switch to this network

### Import the Admin Account:

**IMPORTANT**: You must use the admin account to access admin features.

**Admin Account**: `0x418Ab6BCF1A483E40308c3E2cc838BacA5a60737`

To import this account:

1. In Ganache GUI, find this account and click the key icon
2. Copy the private key
3. In MetaMask: Account menu → Import Account → Paste private key

### Alternative: Quick Add Network Button

You can also use the "Add Ganache Network to MetaMask" button in the app.

### Verify Connection:

After setup, the app should connect successfully and you should see your Ganache account balance (100 ETH).
