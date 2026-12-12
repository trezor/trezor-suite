import {
    decodeFunctionData,
    erc20Abi,
    erc4626Abi,
    getAddress,
    isHex,
    parseAbi,
    parseTransaction,
    parseUnits,
    toFunctionSelector,
    zeroAddress,
} from 'viem';

import { BlockbookMock } from './blockBookMock';
import { ETH_MOCKED_ACCOUNT } from './eth-endpoints';
import {
    USDC_CONTRACT,
    YIELD_CLAIMED_MORPHO_TOKEN,
    YIELD_MERKL_CLAIM_REWARD,
    YIELD_MERKL_PROOFS,
    YIELD_NEW_BLOCK,
    YIELD_USDC_VAULT_SHARE_TOKEN,
    YIELD_WETH_TOKEN,
    YIELD_WETH_VAULT_SHARE_TOKEN,
} from './yieldMock';
import ETH_BASE_TX from '../../fixtures/staking/eth-base-tx.json';
import ETH_STAKE_CONFIRMED_TX from '../../fixtures/staking/eth-stake-confirmed-tx.json';
import { expect } from '../testExtends/customMatchers';

const owner = ETH_MOCKED_ACCOUNT.address;
const usdc = ETH_MOCKED_ACCOUNT.tokens.find(token => token.contract === USDC_CONTRACT);
if (!usdc) {
    throw new Error('Missing USDC account token');
}

const usdcPositionTokens = (payout = 0n, sharesBurned = 0n) => [
    ...ETH_MOCKED_ACCOUNT.tokens.map(token =>
        token.contract === USDC_CONTRACT
            ? { ...token, balance: (990000000n + payout).toString() }
            : token,
    ),
    {
        ...YIELD_USDC_VAULT_SHARE_TOKEN,
        balance: (BigInt(YIELD_USDC_VAULT_SHARE_TOKEN.balance) - sharesBurned).toString(),
    },
];

const initialPosition = {
    txs: 3,
    nonce: '2',
    balance: ETH_MOCKED_ACCOUNT.balance,
    transactions: [ETH_STAKE_CONFIRMED_TX, ETH_BASE_TX],
};

export const usdcPosition = { ...initialPosition, tokens: usdcPositionTokens() };
export const wethPosition = {
    ...initialPosition,
    tokens: [...ETH_MOCKED_ACCOUNT.tokens, YIELD_WETH_VAULT_SHARE_TOKEN],
};

type Token = {
    symbol: string;
    contract: string;
    decimals: number;
    name: string;
};

const transfer = (token: Token, from: string, to: string, value: bigint) => ({
    type: 'ERC20',
    standard: 'ERC20',
    contract: token.contract,
    name: token.name,
    symbol: token.symbol,
    decimals: token.decimals,
    from,
    to,
    value: value.toString(),
});

const readSignedCall = (blockbookMock: BlockbookMock, contract: string, value = 0n) => {
    const raw = blockbookMock.lastBroadcastHex;
    if (!isHex(raw)) {
        throw new Error('Missing signed Ethereum transaction');
    }
    const tx = parseTransaction(raw);
    expect(tx.chainId).toBe(1);
    expect(tx.to?.toLowerCase()).toBe(contract.toLowerCase());
    expect(tx.value ?? 0n).toBe(value);
    const gasPrice = tx.gasPrice ?? tx.maxFeePerGas;
    if (!tx.data || !tx.to || !tx.gas || !gasPrice) {
        throw new Error('Expected a signed contract call with a gas price');
    }

    return {
        data: tx.data,
        to: tx.to,
        gas: tx.gas,
        gasPrice,
        nonce: tx.nonce,
        value: value.toString(),
    };
};

const confirmedTransaction = (
    txid: string,
    call: ReturnType<typeof readSignedCall>,
    tokenTransfers: ReturnType<typeof transfer>[],
    ethPayout = 0n,
) => ({
    txid,
    vin: [{ n: 0, addresses: [owner], isAddress: true, isOwn: true }],
    vout: [{ n: 0, addresses: [call.to], isAddress: true, value: call.value }],
    blockHeight: YIELD_NEW_BLOCK.height,
    blockHash: YIELD_NEW_BLOCK.hash,
    confirmations: 1,
    blockTime: Math.floor(Date.now() / 1000),
    value: call.value,
    fees: (call.gas * call.gasPrice).toString(),
    ethereumSpecific: {
        status: 1,
        nonce: call.nonce,
        gasLimit: Number(call.gas),
        gasUsed: Number(call.gas),
        gasPrice: call.gasPrice.toString(),
        data: call.data,
        internalTransfers:
            ethPayout > 0n
                ? [{ type: 0, from: call.to, to: owner, value: ethPayout.toString() }]
                : [],
    },
    tokenTransfers,
});

type AccountState = {
    txs: number;
    nonce: string;
    balance: string;
    transactions: { txid: string }[];
};

const afterConfirmation = (
    account: AccountState,
    confirmed: ReturnType<typeof confirmedTransaction>,
    ethPayout = 0n,
) => {
    const nonce = Number(account.nonce);
    expect(confirmed.ethereumSpecific.nonce).toBe(nonce);

    return {
        txs: account.txs + 1,
        nonce: (nonce + 1).toString(),
        balance: (
            BigInt(account.balance) +
            ethPayout -
            BigInt(confirmed.value) -
            BigInt(confirmed.fees)
        ).toString(),
        transactions: [confirmed, ...account.transactions],
    };
};

type VaultExit = {
    txid: string;
    method: 'withdraw' | 'redeem';
    shares: string;
    payout: string;
};

const buildVaultExit = (
    blockbookMock: BlockbookMock,
    vault: Token,
    asset: Token,
    { txid, method, shares, payout }: VaultExit,
) => {
    const call = readSignedCall(blockbookMock, vault.contract);
    const sharesBurned = parseUnits(shares, vault.decimals);
    const assets = parseUnits(payout, asset.decimals);
    expect(decodeFunctionData({ abi: erc4626Abi, data: call.data })).toEqual({
        functionName: method,
        args: [method === 'withdraw' ? assets : sharesBurned, getAddress(owner), getAddress(owner)],
    });

    const confirmed = confirmedTransaction(txid, call, [
        transfer(vault, owner, zeroAddress, sharesBurned),
        transfer(asset, vault.contract, owner, assets),
    ]);

    return { confirmed, sharesBurned, assets };
};

export const confirmUsdcExit = (blockbookMock: BlockbookMock, exit: VaultExit) => {
    const { confirmed, sharesBurned, assets } = buildVaultExit(
        blockbookMock,
        YIELD_USDC_VAULT_SHARE_TOKEN,
        usdc,
        exit,
    );

    blockbookMock.updateAccountState({
        ...afterConfirmation(usdcPosition, confirmed),
        tokens: usdcPositionTokens(assets, sharesBurned),
    });
};

export const confirmMorphoClaim = (blockbookMock: BlockbookMock, txid: string) => {
    const distributor = '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae';
    const reward = YIELD_MERKL_CLAIM_REWARD;
    const call = readSignedCall(blockbookMock, distributor);
    const decoded = decodeFunctionData({
        abi: parseAbi(['function claim(address[],address[],uint256[],bytes32[][])']),
        data: call.data,
    });
    expect(decoded.args).toEqual([
        [getAddress(owner)],
        [getAddress(reward.token.address)],
        [BigInt(reward.amount)],
        [YIELD_MERKL_PROOFS],
    ]);
    const confirmed = confirmedTransaction(txid, call, [
        transfer(YIELD_CLAIMED_MORPHO_TOKEN, distributor, owner, BigInt(reward.claimable)),
    ]);

    blockbookMock.updateAccountState({
        ...afterConfirmation(usdcPosition, confirmed),
        tokens: [...usdcPosition.tokens, YIELD_CLAIMED_MORPHO_TOKEN],
    });
};

export const confirmWethWithdrawal = (blockbookMock: BlockbookMock, exit: VaultExit) => {
    const { confirmed, sharesBurned, assets } = buildVaultExit(
        blockbookMock,
        YIELD_WETH_VAULT_SHARE_TOKEN,
        YIELD_WETH_TOKEN,
        exit,
    );
    const shares = {
        ...YIELD_WETH_VAULT_SHARE_TOKEN,
        transfers: 2,
        balance: (BigInt(YIELD_WETH_VAULT_SHARE_TOKEN.balance) - sharesBurned).toString(),
    };
    const account = afterConfirmation(wethPosition, confirmed);
    blockbookMock.updateAccountState({
        ...account,
        tokens: [
            ...ETH_MOCKED_ACCOUNT.tokens,
            { ...YIELD_WETH_TOKEN, balance: assets.toString(), transfers: 1 },
            shares,
        ],
    });

    return { account, shares, assets };
};

export const confirmWethUnwrap = (
    blockbookMock: BlockbookMock,
    txid: string,
    withdrawal: ReturnType<typeof confirmWethWithdrawal>,
) => {
    const call = readSignedCall(blockbookMock, YIELD_WETH_TOKEN.contract);
    const decoded = decodeFunctionData({
        abi: parseAbi(['function withdraw(uint256)']),
        data: call.data,
    });
    expect(decoded.args).toEqual([withdrawal.assets]);

    // WETH9 emits Withdrawal and sends ETH internally, without an ERC-20 Transfer to zero.
    const confirmed = confirmedTransaction(txid, call, [], withdrawal.assets);
    blockbookMock.updateAccountState({
        ...afterConfirmation(withdrawal.account, confirmed, withdrawal.assets),
        tokens: [
            ...ETH_MOCKED_ACCOUNT.tokens,
            { ...YIELD_WETH_TOKEN, balance: '0', transfers: 2 },
            withdrawal.shares,
        ],
    });
};

export const confirmEthWrap = (blockbookMock: BlockbookMock, txid: string, amount: string) => {
    const value = parseUnits(amount, YIELD_WETH_TOKEN.decimals);
    const call = readSignedCall(blockbookMock, YIELD_WETH_TOKEN.contract, value);
    expect(call.data).toBe(toFunctionSelector('deposit()'));

    // WETH9 emits Deposit and credits WETH without an ERC-20 Transfer.
    const confirmed = confirmedTransaction(txid, call, []);
    const account = {
        ...afterConfirmation(ETH_MOCKED_ACCOUNT, confirmed),
        tokens: [...ETH_MOCKED_ACCOUNT.tokens, { ...YIELD_WETH_TOKEN, balance: value.toString() }],
    };
    blockbookMock.updateAccountState(account);

    return account;
};

type ApprovalRequest = {
    txid: string;
    amount: string;
} & ({ asset: 'USDC' } | { asset: 'WETH'; wrappedAccount: ReturnType<typeof confirmEthWrap> });

export const confirmVaultApproval = (blockbookMock: BlockbookMock, request: ApprovalRequest) => {
    const account = request.asset === 'USDC' ? ETH_MOCKED_ACCOUNT : request.wrappedAccount;
    const token = request.asset === 'USDC' ? usdc : YIELD_WETH_TOKEN;
    const vault =
        request.asset === 'USDC' ? YIELD_USDC_VAULT_SHARE_TOKEN : YIELD_WETH_VAULT_SHARE_TOKEN;
    const assets = parseUnits(request.amount, token.decimals);
    const call = readSignedCall(blockbookMock, token.contract);
    expect(decodeFunctionData({ abi: erc20Abi, data: call.data })).toEqual({
        functionName: 'approve',
        args: [getAddress(vault.contract), assets],
    });

    const confirmed = confirmedTransaction(request.txid, call, []);
    const approved = { ...afterConfirmation(account, confirmed), tokens: account.tokens };
    blockbookMock.updateAccountState(approved);
    blockbookMock.updateAllowance(assets.toString());

    return { account: approved, token, vault, assets };
};

export const confirmVaultDeposit = (
    blockbookMock: BlockbookMock,
    txid: string,
    { account, token, vault, assets }: ReturnType<typeof confirmVaultApproval>,
) => {
    // Both vault fixtures mint their receipt balances for a deposit of ten underlying tokens.
    expect(assets).toBe(parseUnits('10', token.decimals));
    const call = readSignedCall(blockbookMock, vault.contract);
    expect(decodeFunctionData({ abi: erc4626Abi, data: call.data })).toEqual({
        functionName: 'deposit',
        args: [assets, getAddress(owner)],
    });

    const confirmed = confirmedTransaction(txid, call, [
        transfer(token, owner, vault.contract, assets),
        transfer(vault, zeroAddress, owner, BigInt(vault.balance)),
    ]);
    const tokens = account.tokens.map(entry =>
        entry.contract === token.contract
            ? {
                  ...entry,
                  balance: (BigInt(entry.balance) - assets).toString(),
                  transfers: entry.transfers + 1,
              }
            : entry,
    );
    blockbookMock.updateAllowance('0');
    blockbookMock.updateAccountState({
        ...afterConfirmation(account, confirmed),
        tokens: [...tokens, vault],
    });
};
