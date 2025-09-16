const Voting = artifacts.require("Voting");

module.exports = function (deployer, network, accounts) {
  deployer.deploy(Voting)
    .then(() => {
      console.log("Voting contract deployed successfully!");
      console.log("Contract address:", Voting.address);
      console.log("Admin account:", accounts[0]);
      console.log("Available test accounts:");
      accounts.forEach((account, index) => {
        console.log(`Account ${index}: ${account}`);
      });
    });
};