import { parseAbi } from 'viem';

// Only the functions read here, see https://github.com/everstake/wallet-sdk/blob/main/ethereum/src/abi.ts
export const EVERSTAKE_ACCOUNTING_ABI = parseAbi([
    'function pendingBalanceOf(address account) view returns (uint256)',
    'function pendingDepositedBalanceOf(address account) view returns (uint256)',
    'function depositedBalanceOf(address account) view returns (uint256)',
    'function withdrawRequest(address staker) view returns (uint256, uint256)',
    'function restakedRewardOf(address account) view returns (uint256)',
    'function autocompoundBalanceOf(address account) view returns (uint256 autocompoundBalance)',
]);
