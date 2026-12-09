import { type WalletKitTypes } from '@reown/walletkit';
import type { ProposalTypes } from '@walletconnect/types';

import { type RequestPopupCallDep } from '@suite-common/connect-popup';
import { type DeviceRootState, selectDevices, selectSelectedDevice } from '@suite-common/device';
import { getNetwork, networksCollection } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getAccountIdentity, getUnusedChangeAddress } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect, { type ComposeOutput } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import type { Bip43Path } from '@trezor/crypto-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { throwError } from '@trezor/utils';

import { pickSigningAccountAndDevice } from './pickSigningAccountAndDevice';
import { WALLETCONNECT_MODULE } from '../walletConnectConstants';
import { type WalletConnectStateRootState, selectSessionByTopic } from '../walletConnectReducer';
import {
    type PendingConnectionProposalNetwork,
    type WalletConnectAdapter,
    type WalletConnectNamespace,
} from '../walletConnectTypes';
import { isWalletConnectSupportedAccount } from '../walletConnectUtils';

const methods = [
    'sendTransfer',
    'signMessage',
    'getAccountAddresses',
    // 'signPsbt' is not supported currently
];

const hasFirstAddress = (account: Account, firstAddress: string) => {
    if (!isWalletConnectSupportedAccount(account)) return false;

    const usedAddresses = account.addresses?.used.map(a => a.address) ?? [];
    const unusedAddresses = account.addresses?.unused.map(a => a.address) ?? [];

    return usedAddresses.includes(firstAddress) || unusedAddresses.includes(firstAddress);
};

export type BitcoinRequestThunkState = DeviceRootState &
    AccountsRootState &
    WalletConnectStateRootState;

export type BitcoinRequestThunkDeps = WithServices<RequestPopupCallDep>;

const bitcoinRequestThunk = createThunk<
    | { address: string; publicKey: string; path: Bip43Path }[]
    | { address: string; signature: string }
    | { txid: string }
    | undefined,
    {
        event: WalletKitTypes.SessionRequest;
    },
    { state: BitcoinRequestThunkState; extra: BitcoinRequestThunkDeps }
>(`${WALLETCONNECT_MODULE}/bitcoinRequest`, async ({ event }, { getState, extra }) => {
    const getSigningAccountAndDevice = (firstAddress: string) =>
        pickSigningAccountAndDevice(
            selectDevices(getState()),
            selectAccounts(getState()).filter(account => hasFirstAddress(account, firstAddress)),
            selectSelectedDevice(getState()),
        ) ?? throwError('Account not found');

    const session = selectSessionByTopic(getState(), event.topic);
    if (!session) {
        throw new Error('WalletConnect Session not found');
    }
    const popupCallCommonParams = {
        source: {
            type: 'walletconnect' as const,
            origin: event.verifyContext.verified.origin,
            manifest: {
                appName: session.peer.metadata.name,
                appIcon: session.peer.metadata.icons?.[0],
            },
        },
    };
    switch (event.params.request.method) {
        case 'getAccountAddresses': {
            const { account: firstAddress } = event.params.request.params;
            const accounts = selectAccounts(getState());
            const account = accounts.find(item => hasFirstAddress(item, firstAddress));
            if (!account?.addresses) return;

            return [
                ...account.addresses.used,
                ...account.addresses.change,
                ...account.addresses.unused,
            ].flatMap(a => ({
                address: a.address,
                publicKey: account.descriptor,
                path: account.path,
            }));
        }
        case 'signMessage': {
            const { account: firstAddress, message, address } = event.params.request.params;
            const { account, device } = getSigningAccountAndDevice(firstAddress);
            if (!account.addresses) throw new Error('Account not found or addresses not loaded');
            const addressInfo = [
                ...account.addresses.used,
                ...account.addresses.change,
                ...account.addresses.unused,
            ].find(a => a.address === address || !address);
            if (!addressInfo) throw new Error('Address not found');
            const response = await extra.services.requestPopupCall({
                method: 'signMessage',
                payload: {
                    path: addressInfo.path,
                    coin: asCoinSymbol(account.symbol),
                    message,
                    hex: true,
                    device,
                },
                ...popupCallCommonParams,
            });
            if (!response.success) {
                console.error('signMessage error', response);
                throw new Error('signMessage error');
            }

            return { signature: response.payload.signature, address: response.payload.address };
        }
        case 'sendTransfer': {
            const {
                account: firstAddress,
                recipientAddress,
                amount,
                changeAddress,
                memo,
            } = event.params.request.params;
            const { account, device } = getSigningAccountAndDevice(firstAddress);

            const outputs: ComposeOutput[] = [
                { type: 'payment', address: recipientAddress, amount },
            ];
            if (memo) {
                outputs.push({
                    type: 'opreturn',
                    dataHex: memo,
                });
            }
            if (changeAddress) {
                outputs.push({
                    type: 'send-max',
                    address: changeAddress,
                });
            }
            const feeLevels = await TrezorBlockchain.estimateFeeLevels({
                coin: asCoinSymbol(account.symbol),
                identity: getAccountIdentity(account),
                request: {
                    feeLevels: 'smart',
                },
            });
            if (!feeLevels.success) {
                console.error('TrezorBlockchain.estimateFee error', feeLevels);
                throw new Error('TrezorBlockchain.estimateFee error');
            }

            const precomposedTransaction = await TrezorConnect.composeTransaction({
                outputs,
                coin: asCoinSymbol(account.symbol),
                path: account.path,
                utxo: account.utxo!,
                // The account change address stays unused when the dApp passes its own
                // changeAddress, which is added as a send-max output that takes the rest.
                changeAddress: getUnusedChangeAddress(account.addresses?.change),
                feeLevels: feeLevels.payload.levels,
            });
            if (!precomposedTransaction.success) {
                console.error('composeTransaction error', precomposedTransaction);
                throw new Error('composeTransaction error');
            }
            const { payload: precomposedPayload } = precomposedTransaction;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const firstResult: (typeof precomposedPayload)[number] = precomposedPayload[0];
            if (firstResult.type !== 'final') {
                console.error('composeTransaction error', precomposedTransaction);
                throw new Error('composeTransaction error');
            }
            const signResponse = await extra.services.requestPopupCall({
                method: 'signTransaction',
                payload: {
                    inputs: firstResult.inputs,
                    outputs: firstResult.outputs,
                    account: {
                        addresses: account.addresses!,
                    },
                    coin: asCoinSymbol(account.symbol),
                    chunkify: true,
                    unlockPath: account.unlockPath,
                    version: 2,
                    device,
                },
                ...popupCallCommonParams,
            });
            if (!signResponse.success) {
                console.error('signTransaction error', signResponse);
                throw new Error('signTransaction error');
            }

            const pushResponse = await TrezorBlockchain.pushTransaction({
                coin: asCoinSymbol(account.symbol),
                identity: getAccountIdentity(account),
                tx: signResponse.payload.serializedTx,
            });
            if (!pushResponse.success) {
                console.error('eth_sendTransaction push error', pushResponse);
                throw new Error('eth_sendTransaction push error');
            }

            return { txid: pushResponse.payload.txid };
        }
    }
});

export const getNamespace = (accounts: Account[]): Record<string, WalletConnectNamespace> => {
    const bip122 = {
        chains: [],
        accounts: [],
        methods,
        events: ['accountsChanged'],
    } as WalletConnectNamespace;

    accounts.forEach(account => {
        const network = getNetwork(account.symbol);
        const { networkType } = network;

        if (!account.visible || networkType !== 'bitcoin' || !account.addresses) return;

        if (network.caipId) {
            if (!bip122.chains.includes(network.caipId)) {
                bip122.chains.push(network.caipId);
            }
            const firstAddress = [...account.addresses.used, ...account.addresses.unused].find(a =>
                a.path.endsWith('/0/0'),
            )?.address;
            bip122.accounts.push(`${network.caipId}:${firstAddress}`);
        }
    });

    if (bip122.chains.length === 0) {
        return {};
    }

    return { bip122 };
};
const processNamespaces = (
    accounts: Account[],
    networks: PendingConnectionProposalNetwork[],
    namespaces: ProposalTypes.RequiredNamespaces,
    required: boolean,
) =>
    Object.entries(namespaces).forEach(
        ([key, namespace]: [string, ProposalTypes.RequiredNamespace]) => {
            if (key === 'bip122') {
                namespace.chains?.forEach(chain => {
                    const alreadyAdded = networks.some(network => network.namespaceId === chain);
                    if (alreadyAdded) return;
                    const supported = networksCollection.find(nc => chain === nc.caipId);
                    const getStatus = () => {
                        if (!supported) return 'unsupported';
                        const hasAccounts = accounts.some(
                            account => account.symbol === supported?.symbol,
                        );
                        if (hasAccounts) return 'active';

                        return 'inactive';
                    };
                    networks.push({
                        namespaceId: chain,
                        symbol: supported?.symbol,
                        name: supported?.name ?? `Unknown (${chain})`,
                        status: getStatus(),
                        required,
                    });
                });
            }
        },
    );

export const bitcoinAdapter = {
    methods,
    networkType: 'bitcoin',
    namespaceId: 'bip122',
    requestThunk: bitcoinRequestThunk,
    getNamespace,
    processNamespaces,
} satisfies WalletConnectAdapter;
