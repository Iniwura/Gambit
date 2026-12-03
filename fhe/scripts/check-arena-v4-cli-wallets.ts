import { ethers, network } from 'hardhat';
import { formatEther, getAddress, keccak256 } from 'ethers';

const CHAIN_ID = 11155111n;
const CONTRACT = getAddress('0x5F9e0030233370a913780EC9CCb58183C4672c13');
const EXPECTED_RUNTIME = '0x6f58a369687239e1398f8f5d943825b59a1c47326fd450171ec78e150408544d';
const CHALLENGER = getAddress('0x7d567Fa1d5fe35737BbF045f47667e13298Ee176');
const DEFENDER = getAddress('0xcC427b61573EEE146fc735159292f06E13bc8B80');

const ABI = [
  'function nextMatchId() view returns (uint256)',
  'function matchStatus(uint256 id) view returns (address challenger,address defender,uint8 currentRound,bool complete,bool abandoned,uint16 cumulativeChallenger,uint16 cumulativeDefender)',
  'function roundStatus(uint256 id,uint8 round) view returns (uint64 openedAt,uint64 deadlineAt,bool challengerSealed,bool defenderSealed,bool resolved,bool finalized,uint8 packedScore)'
] as const;

function requireOk(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  const chain = await ethers.provider.getNetwork();
  requireOk(network.name === 'sepolia' && chain.chainId === CHAIN_ID,
    'Wrong network; this check is restricted to Ethereum Sepolia.');

  const code = await ethers.provider.getCode(CONTRACT);
  requireOk(code !== '0x' && keccak256(code).toLowerCase() === EXPECTED_RUNTIME.toLowerCase(),
    'Pinned Arena V4 runtime verification failed.');

  const signers = await ethers.getSigners();
  requireOk(signers.length >= 2,
    'Two Hardhat CLI signers are not configured. No wallet material was read or displayed.');

  const challenger = getAddress(await signers[0].getAddress());
  const defender = getAddress(await signers[1].getAddress());
  requireOk(challenger !== defender, 'The first two CLI signers resolve to the same address.');
  requireOk(challenger === CHALLENGER && defender === DEFENDER,
    'The first two CLI signers do not match the documented challenger/defender order.');

  const [challengerBalance, defenderBalance] = await Promise.all([
    ethers.provider.getBalance(challenger),
    ethers.provider.getBalance(defender)
  ]);
  requireOk(challengerBalance > 0n && defenderBalance > 0n,
    'One or both CLI accounts have no Sepolia ETH. No transaction was sent.');

  const contract = new ethers.Contract(CONTRACT, ABI, ethers.provider);
  const lastMatchId = BigInt(await contract.nextMatchId());
  requireOk(lastMatchId >= 1n, 'Expected the documented completed Match #1 to exist.');

  const match = await contract.matchStatus(1n);
  requireOk(getAddress(match.challenger) === CHALLENGER && getAddress(match.defender) === DEFENDER,
    'Historical Match #1 participant identities do not match the pinned pair.');
  requireOk(match.complete && !match.abandoned && Number(match.currentRound) === 5,
    'Historical Match #1 is not in the expected completed state.');

  const rounds = [];
  for (let round = 1; round <= 5; round++) {
    const status = await contract.roundStatus(1n, round);
    requireOk(status.challengerSealed && status.defenderSealed && status.resolved && status.finalized,
      `Historical Match #1 round ${round} is not fully finalized.`);
    rounds.push({ round, bothSealed: true, resolved: true, finalized: true });
  }

  console.log('GAMBIT_ARENA_V4_CLI_PREFLIGHT ' + JSON.stringify({
    network: 'Ethereum Sepolia',
    chainId: Number(chain.chainId),
    contract: CONTRACT,
    runtimeVerified: true,
    challenger: { address: challenger, balanceSepoliaETH: formatEther(challengerBalance) },
    defender: { address: defender, balanceSepoliaETH: formatEther(defenderBalance) },
    signerOrderVerified: true,
    historicalMatch1: {
      id: '1',
      complete: true,
      abandoned: false,
      currentRound: Number(match.currentRound),
      cumulativeChallenger: Number(match.cumulativeChallenger),
      cumulativeDefender: Number(match.cumulativeDefender),
      rounds
    },
    lastMatchId: lastMatchId.toString(),
    nextExpectedMatchId: (lastMatchId + 1n).toString(),
    walletSignatures: 0,
    transactionsSent: 0,
    privateKeysOrMnemonicDisplayed: false
  }));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error('GAMBIT_ARENA_V4_CLI_PREFLIGHT_STOPPED ' + message);
  process.exitCode = 1;
});
