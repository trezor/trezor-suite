import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEvmNonceInfo, getEvmNonceInfoFromConfirmedNonce, isSignedByAccount } from './evmNonce';

const ethSymbol = asNetworkSymbol('eth');
const ACCOUNT_DESCRIPTOR = '0x37567E60ab231b7D7f26B5b34FDD719098E4Ee1b';
// A stranger who signed (and paid for) a transaction that blockbook indexes against the account
// because one of its token transfers names the account as the sender.
const FOREIGN_SIGNER = '0x0F6666bC699aec39b846E898473e9CAec5a6b821';

type EvmTransactionParams = {
    nonce: number;
    blockHeight?: number;
    type?: WalletAccountTransaction['type'];
    txid?: string;
};

// Nonce derivation keys off authorship, so an EVM fixture has to say who signed it. `isAccountOwned`
// is set exactly as enhanceVinVout would set it at transform time.
const getEvmTransaction = (
    signer: string,
    { nonce, blockHeight = 100, type = 'sent', txid = '0xtx' }: EvmTransactionParams,
): WalletAccountTransaction =>
    ({
        descriptor: asAccountDescriptor(ACCOUNT_DESCRIPTOR),
        symbol: ethSymbol,
        type,
        blockHeight,
        txid,
        ethereumSpecific: { nonce },
        details: {
            vin: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: [signer],
                    isAccountOwned: signer === ACCOUNT_DESCRIPTOR || undefined,
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
    }) as unknown as WalletAccountTransaction;

const getOwnEvmTransaction = (params: EvmTransactionParams) =>
    getEvmTransaction(ACCOUNT_DESCRIPTOR, params);

const getForeignEvmTransaction = (params: EvmTransactionParams) =>
    getEvmTransaction(FOREIGN_SIGNER, params);

describe('evmNonce', () => {
    describe('isSignedByAccount', () => {
        const withVin = (vin: WalletAccountTransaction['details']['vin']) =>
            ({
                descriptor: asAccountDescriptor(ACCOUNT_DESCRIPTOR),
                details: { vin },
            }) as Pick<WalletAccountTransaction, 'details' | 'descriptor'>;

        it('an input flagged as owned by the account means the account signed it', () => {
            expect(
                isSignedByAccount(withVin([{ n: 0, isAddress: true, isAccountOwned: true }])),
            ).toBe(true);
        });

        it('matches the descriptor regardless of EIP-55 casing', () => {
            expect(
                isSignedByAccount(
                    withVin([
                        {
                            n: 0,
                            isAddress: true,
                            addresses: [ACCOUNT_DESCRIPTOR.toLowerCase()],
                        },
                    ]),
                ),
            ).toBe(true);
        });

        it('matches when only one of several inputs belongs to the account', () => {
            expect(
                isSignedByAccount(
                    withVin([
                        { n: 0, isAddress: true, addresses: [FOREIGN_SIGNER] },
                        { n: 1, isAddress: true, addresses: [ACCOUNT_DESCRIPTOR] },
                    ]),
                ),
            ).toBe(true);
        });

        it('a transaction signed by somebody else does not belong to the account', () => {
            const foreignVin = [{ n: 0, isAddress: true, addresses: [FOREIGN_SIGNER] }];
            expect(isSignedByAccount(withVin(foreignVin))).toBe(false);
        });

        it('no inputs means no proof of authorship', () => {
            expect(isSignedByAccount(withVin([]))).toBe(false);
        });
    });

    describe('getEvmNonceInfo', () => {
        const pendingSentTx = (nonce: number) => getOwnEvmTransaction({ nonce, blockHeight: -1 });

        it('no pending txs: nextNonce = accountNonce', () => {
            expect(getEvmNonceInfo(41, [])).toEqual({
                confirmedNonce: 41,
                nextNonce: 41,
                pendingNonces: [],
                confirmedNonces: [],
            });
        });

        it('contiguous pending txs: nextNonce advances past all of them', () => {
            const pending = [pendingSentTx(41), pendingSentTx(42), pendingSentTx(43)];
            expect(getEvmNonceInfo(41, pending)).toEqual({
                confirmedNonce: 41,
                nextNonce: 44,
                pendingNonces: [41, 42, 43],
                confirmedNonces: [],
            });
        });

        it('gap in pending: nextNonce stops at the gap, confirmedNonce at the lowest pending nonce', () => {
            const pending = [pendingSentTx(41), pendingSentTx(43)];
            expect(getEvmNonceInfo(41, pending)).toEqual({
                confirmedNonce: 41,
                nextNonce: 42,
                pendingNonces: [41, 43],
                confirmedNonces: [],
            });
        });

        it('accountNonce is blockbook pending count (higher than actual confirmed): uses lowest local pending nonce as confirmedNonce', () => {
            // misc.nonce = 44 (node saw txs 41-43 in mempool), but locally only 41 and 43 are known.
            // confirmedNonce must be 41 (the lowest locally-known pending nonce), not 44.
            const pending = [pendingSentTx(41), pendingSentTx(43)];
            expect(getEvmNonceInfo(44, pending)).toEqual({
                confirmedNonce: 41,
                nextNonce: 42,
                pendingNonces: [41, 43],
                confirmedNonces: [],
            });
        });

        it('accountNonce is blockbook pending count with no gap: nextNonce equals accountNonce', () => {
            // misc.nonce = 44 (all of 41-43 are in the mempool, all locally known too)
            const pending = [pendingSentTx(41), pendingSentTx(42), pendingSentTx(43)];
            expect(getEvmNonceInfo(44, pending)).toEqual({
                confirmedNonce: 41,
                nextNonce: 44,
                pendingNonces: [41, 42, 43],
                confirmedNonces: [],
            });
        });

        it('single pending tx above accountNonce (gap at the bottom): nextNonce = accountNonce', () => {
            // Pending tx at 43 but confirmed nonce is 41 — gap at 41 and 42
            const pending = [pendingSentTx(43)];
            expect(getEvmNonceInfo(41, pending)).toEqual({
                confirmedNonce: 41,
                nextNonce: 41,
                pendingNonces: [43],
                confirmedNonces: [],
            });
        });

        it('stale pending record superseded by a locally-confirmed tx at the same nonce is ignored', () => {
            // nonce 41's replacement (e.g. a speed-up) confirmed locally, but the original pending
            // record for 41 was never swept — it must not count toward the pending nonce pool.
            const confirmedTx41 = getOwnEvmTransaction({ nonce: 41 });
            const transactions = [confirmedTx41, pendingSentTx(41), pendingSentTx(42)];
            expect(getEvmNonceInfo(41, transactions)).toEqual({
                confirmedNonce: 42,
                nextNonce: 43,
                pendingNonces: [42],
                confirmedNonces: [41],
            });
        });

        it('locally-confirmed nonces raise the floor only contiguously', () => {
            // 41 and 42 are ours and confirmed, so the true nonce is at least 43. An own tx at 90 is
            // not contiguous with them (a corrupted record, or the list is missing 43-89), so the
            // floor must stop at 43 instead of jumping to the maximum.
            const transactions = [
                getOwnEvmTransaction({ nonce: 41 }),
                getOwnEvmTransaction({ nonce: 42 }),
                getOwnEvmTransaction({ nonce: 90 }),
            ];
            expect(getEvmNonceInfo(41, transactions)).toMatchObject({
                confirmedNonce: 43,
                nextNonce: 43,
            });
        });

        it("a foreign signer's nonce cannot inflate the fallback nonce", () => {
            // The 2026-08-02 incident on the fallback path: a fake-token airdrop signed by a
            // stranger at their nonce 288130 emits a transfer *out of* the account, so it is
            // labelled 'sent' and indexed against the account. Keying off the label offered
            // nonce 288131, which can never be mined.
            const transactions = [
                getForeignEvmTransaction({ nonce: 288130 }),
                getForeignEvmTransaction({ nonce: 45 }),
            ];
            expect(getEvmNonceInfo(45, transactions)).toEqual({
                confirmedNonce: 45,
                nextNonce: 45,
                pendingNonces: [],
                confirmedNonces: [],
            });
        });
    });

    describe('getEvmNonceInfoFromConfirmedNonce', () => {
        const pendingSentTx = (nonce: number) => getOwnEvmTransaction({ nonce, blockHeight: -1 });

        it('no pending txs: nextNonce = confirmedNonce', () => {
            expect(getEvmNonceInfoFromConfirmedNonce(1418, [])).toEqual({
                confirmedNonce: 1418,
                nextNonce: 1418,
                pendingNonces: [],
                confirmedNonces: [],
            });
        });

        it('contiguous pending txs: nextNonce advances past all of them', () => {
            const pending = [pendingSentTx(1418), pendingSentTx(1419)];
            expect(getEvmNonceInfoFromConfirmedNonce(1418, pending)).toEqual({
                confirmedNonce: 1418,
                nextNonce: 1420,
                pendingNonces: [1418, 1419],
                confirmedNonces: [],
            });
        });

        it('gap in pending: nextNonce stops at the gap', () => {
            const pending = [pendingSentTx(1421)];
            expect(getEvmNonceInfoFromConfirmedNonce(1418, pending)).toEqual({
                confirmedNonce: 1418,
                nextNonce: 1418,
                pendingNonces: [1421],
                confirmedNonces: [],
            });
        });

        it('a bogus/corrupted locally-confirmed nonce does not override the trusted confirmedNonce', () => {
            // Regression: getEvmNonceInfo's local-data reconciliation (a floor derived from the
            // highest locally-confirmed nonce) must NOT apply here — a single malformed/corrupted
            // local tx record with a huge nonce must not push a trusted, backend-fetched
            // confirmedNonce upward.
            const corruptedConfirmedTx = getOwnEvmTransaction({ nonce: 335753 });
            expect(getEvmNonceInfoFromConfirmedNonce(1418, [corruptedConfirmedTx])).toEqual({
                confirmedNonce: 1418,
                nextNonce: 1418,
                pendingNonces: [],
                confirmedNonces: [335753],
            });
        });

        it('stale pending record superseded by a locally-confirmed tx at the same nonce is ignored', () => {
            const confirmedTx1418 = getOwnEvmTransaction({ nonce: 1418 });
            const transactions = [confirmedTx1418, pendingSentTx(1418), pendingSentTx(1419)];
            expect(getEvmNonceInfoFromConfirmedNonce(1419, transactions)).toEqual({
                confirmedNonce: 1419,
                nextNonce: 1420,
                pendingNonces: [1419],
                confirmedNonces: [1418],
            });
        });

        it('a locally-confirmed tx contiguous with a stale confirmedNonce bridges the just-confirmed slot', () => {
            // Transient while a tx confirms: fetchAndUpdateAccountThunk records the lowest pending tx
            // (nonce 1418) as confirmed in the tx list before it re-fetches account.misc.nonce, so the
            // backend confirmedNonce still lags at 1418. The just-confirmed slot must still advance
            // nextNonce past the contiguous pending 1419/1420, otherwise those higher pending txs
            // would momentarily read as a nonce gap and flash a false warning in the tx list.
            const confirmedTx1418 = getOwnEvmTransaction({ nonce: 1418 });
            const transactions = [confirmedTx1418, pendingSentTx(1419), pendingSentTx(1420)];
            expect(getEvmNonceInfoFromConfirmedNonce(1418, transactions)).toEqual({
                confirmedNonce: 1418,
                nextNonce: 1421,
                pendingNonces: [1419, 1420],
                confirmedNonces: [1418],
            });
        });

        it('a confirmed tx signed by somebody else does not occupy a nonce slot', () => {
            // The 2026-08-02 incident: a fake-USDC airdrop signed by a stranger at *their* nonce 45
            // emits a transfer out of the account, so blockbook indexes it against the account and
            // Suite labels it 'sent'. Counting it made Suite offer 46 while 45 was free, stranding
            // the send in a permanent nonce gap.
            const foreignTxAtNonce45 = getForeignEvmTransaction({ nonce: 45 });
            expect(getEvmNonceInfoFromConfirmedNonce(45, [foreignTxAtNonce45])).toEqual({
                confirmedNonce: 45,
                nextNonce: 45,
                pendingNonces: [],
                confirmedNonces: [],
            });
        });

        it('a pending tx signed by somebody else does not occupy a nonce slot', () => {
            // Same vector from the mempool: a transferFrom(account, …) call whose `from` argument
            // blockbook takes at face value, indexed against the account with the caller's nonce.
            const foreignPendingTx = getForeignEvmTransaction({ nonce: 45, blockHeight: -1 });
            expect(getEvmNonceInfoFromConfirmedNonce(45, [foreignPendingTx])).toEqual({
                confirmedNonce: 45,
                nextNonce: 45,
                pendingNonces: [],
                confirmedNonces: [],
            });
        });

        it("the account's own failed tx occupies its nonce", () => {
            // isTxFailed rewrites type to 'failed', which the old type-based filter dropped — but a
            // reverted tx consumes its nonce like any other.
            const ownFailedTx = getOwnEvmTransaction({ nonce: 45, type: 'failed' });
            expect(getEvmNonceInfoFromConfirmedNonce(45, [ownFailedTx])).toEqual({
                confirmedNonce: 45,
                nextNonce: 46,
                pendingNonces: [],
                confirmedNonces: [45],
            });
        });

        it("the account's own contract deployment occupies its nonce", () => {
            const ownContractTx = getOwnEvmTransaction({ nonce: 45, type: 'contract' });
            expect(getEvmNonceInfoFromConfirmedNonce(45, [ownContractTx])).toEqual({
                confirmedNonce: 45,
                nextNonce: 46,
                pendingNonces: [],
                confirmedNonces: [45],
            });
        });
    });
});
