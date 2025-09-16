# Quick Fix for MetaMask Network Issue

## The Problem

MetaMask has conflicting network configurations. It's trying to use Chain ID 5777 but Ganache is running on 1337.

## Manual Solution (Recommended)

### Step 1: Clean Up MetaMask

1. Open MetaMask
2. Go to Settings → Networks
3. **DELETE** any existing "Ganache" or "Local" networks
4. Make sure no network with Chain ID 1337 or 5777 exists

### Step 2: Add Fresh Network

Click "Add Network" and enter these EXACT values:

- **Network Name**: `Ganache-1337`
- **New RPC URL**: `http://127.0.0.1:7545`
- **Chain ID**: `1337`
- **Currency Symbol**: `ETH`
- **Block Explorer URL**: (leave empty)

### Step 3: Import Admin Account

1. Open Ganache GUI
2. Find account: `0x418Ab6BCF1A483E40308c3E2cc838BacA5a60737`
3. Click the key icon and copy the private key
4. In MetaMask: Account dropdown → Import Account → Enter private key

### Step 4: Test

1. Switch to the new "Ganache-1337" network
2. Refresh the React app
3. Connect with MetaMask
4. You should see admin access granted

## If Still Having Issues

Try restarting:

1. Close MetaMask extension completely
2. Restart browser
3. Retry the connection

## Verify Connection

- Connected Account should be: `0x418Ab6BCF1A483E40308c3E2cc838BacA5a60737`
- Current Network should be: `1337`
- Should see "Admin access granted!" message
