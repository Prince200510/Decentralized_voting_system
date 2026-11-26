import React from 'react';
import { ShieldCheck, UserPlus, HelpCircle, HardDrive, Lock, Vote, Info } from 'lucide-react';

const VoterGuidePage = () => {
  return (
    <div className="min-h-screen bg-[#1c326b] text-slate-300 font-sans antialiased">
      <main className="max-w-4xl mx-auto p-6 md:p-10">
        
        <header className="text-center mb-12 border-b border-blue-900/50 pb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
            Nirnay Voter Guide
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Your step-by-step walkthrough for secure and anonymous blockchain voting.
          </p>
        </header>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-white mb-6 flex items-center">
            <Info className="w-6 h-6 mr-3 text-blue-400" />
            What You'll Need Before You Start
          </h2>
          <ul className="list-disc list-inside space-y-3 bg-slate-800/50 p-6 rounded-lg border border-slate-700">
            <li>A computer, tablet, or smartphone with an internet connection.</li>
            <li>Your cryptocurrency wallet address (e.g., 0x...) must be *pre-registered by the election organizer.*</li>
            <li>The MetaMask wallet browser extension installed and set up.</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-white mb-6 flex items-center">
            <HardDrive className="w-6 h-6 mr-3 text-blue-400" />
            Setting Up MetaMask (One-Time Setup)
          </h2>
          <div className="space-y-6">
            <p className="leading-relaxed">Think of MetaMask as your digital wallet. It acts as your secure key to vote privately on the blockchain without revealing your identity.</p>
            <div>
              <h3 className="text-lg font-semibold text-slate-100 mb-2">Step 1: Install MetaMask</h3>
              <ol className="list-decimal list-inside space-y-2 pl-4">
                <li>Go to the official website: <a href="https://metamask.io" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">metamask.io</a>.</li>
                <li>Click *"Download"* and add the extension to your browser (e.g., Chrome, Firefox).</li>
                <li>Look for the fox icon in your browser's toolbar.</li>
              </ol>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-100 mb-2">Step 2: Create Your Wallet</h3>
              <ol className="list-decimal list-inside space-y-2 pl-4">
                <li>Click the MetaMask icon and select *"Create a Wallet"*.</li>
                <li>Create a strong, unique password.</li>
                <li className="p-4 bg-yellow-900/20 border-l-4 border-yellow-500 rounded-r-md">
                  <span className="font-bold text-yellow-300">IMPORTANT:</span> Write down your 12-word recovery phrase on paper and store it in a safe, offline location. This is your master key; never share it with anyone.
                </li>
                <li>Confirm your recovery phrase to complete the setup.</li>
              </ol>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-100 mb-2">Step 3: Connect to the Voting Network</h3>
               <p className="text-sm text-slate-400 mb-2 pl-4">Note: The election organizer will provide these details if it's a private network.</p>
              <ol className="list-decimal list-inside space-y-2 pl-4">
                <li>In MetaMask, click the network dropdown (it usually says "Ethereum Mainnet").</li>
                <li>Click *"Add Network"* and enter the details provided (Network Name, RPC URL, Chain ID).</li>
                <li>Click *"Save"*.</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-white mb-6 flex items-center">
            <Vote className="w-6 h-6 mr-3 text-blue-400" />
            How to Vote: Step-by-Step
          </h2>
          <div className="space-y-6">
            <p>The process is designed to be straightforward. Follow these steps to cast your vote securely.</p>
            <div className="flex items-start space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold">1</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-100">Access the Voting Portal</h3>
                <p>Go to the Nirnay website and click the <code className="bg-blue-900/50 text-blue-300 font-mono px-2 py-1 rounded-md text-sm">I am a Voter → Vote Now</code> button.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold">2</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-100">Choose Your Election</h3>
                <p>On the "Available Elections" page, find your election and click the green <code className="bg-green-900/60 text-green-300 font-mono px-2 py-1 rounded-md text-sm">Vote Now</code> button.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold">3</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-100">Make Your Selection</h3>
                <p>On the ballot page, review the candidates and click the circle (○) next to your choice, then click *"Cast My Vote"*.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold">4</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-100">Confirm in MetaMask</h3>
                <p>A MetaMask pop-up will appear. Click *"Confirm"* to securely record your vote on the blockchain.</p>
              </div>
            </div>
             <div className="flex items-start space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold">5</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-100">Receive Confirmation</h3>
                <p>The page will display a success message, confirming your vote has been recorded. You are all done!</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-white mb-6 flex items-center">
            <HelpCircle className="w-6 h-6 mr-3 text-blue-400" />
            Troubleshooting & Help
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
              <h3 className="font-semibold text-slate-100 mb-2">"MetaMask not detected"</h3>
              <p>Ensure the MetaMask extension is installed and enabled in your browser, then refresh the page.</p>
            </div>
            <div className="bg-red-900/20 p-6 rounded-lg border border-red-700/50">
              <h3 className="font-semibold text-red-300 mb-2">"Not Registered for this Election" Error</h3>
              <p>This means your wallet address isn't on the approved voter list. You must contact your election organizer to have them register your address.</p>
            </div>
             <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
              <h3 className="font-semibold text-slate-100 mb-2">"Transaction failed"</h3>
              <p>Check that you're connected to the correct network in MetaMask. If it persists, contact technical support.</p>
            </div>
          </div>
        </section>
        
        <section className="mb-12">
           <h2 className="text-2xl font-semibold text-white mb-6 flex items-center">
            <ShieldCheck className="w-6 h-6 mr-3 text-blue-400" />
            Security & Privacy
          </h2>
           <p className="mb-6">Your vote on the Nirnay platform is:</p>
           <ul className="list-none space-y-3">
             <li className="flex items-center"><Lock className="w-4 h-4 mr-3 text-green-400"/>Anonymous - No one can trace your vote back to you.</li>
             <li className="flex items-center"><ShieldCheck className="w-4 h-4 mr-3 text-green-400"/>Secure - Protected by immutable blockchain technology.</li>
             <li className="flex items-center"><UserPlus className="w-4 h-4 mr-3 text-green-400"/>Verifiable - Your vote is part of a public, auditable record.</li>
           </ul>
        </section>

        <footer className="text-center pt-8 mt-12 border-t border-blue-900/50">
            <h3 className="font-semibold text-white">Contact Information</h3>
            <p className="text-sm text-slate-400 mt-2">For election questions, contact your organizer. For technical issues, email us.</p>
            <p className="mt-2 text-blue-400">princemaurya8879@gmail.com</p>
            <p className="mt-6 text-xs text-slate-500">Thank you for participating in secure, transparent democracy!</p>
        </footer>

      </main>
    </div>
  );
};

export default VoterGuidePage;