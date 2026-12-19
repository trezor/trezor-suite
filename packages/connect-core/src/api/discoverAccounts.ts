// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/GetAccountInfo.js

import { getAddress } from 'viem';

import {
    ACCOUNT_TYPES,
    type AccountTypeItem,
    type AccountTypeKey,
    CARDANO_DERIVATIONS,
    type CoinInfo,
    type DiscoverAccountsProgress,
    ERRORS,
    EVM_ACCOUNT_TYPES,
    type EntropyCheckResult,
    type FirmwareRange,
    UI_EVENTS,
    UI_REQUESTS,
    UI_RESPONSE,
    createUiEventMessage,
    createUiRequestMessage,
} from '@trezor/connect-common';
import { arrayPartition, getSynchronize, versionUtils } from '@trezor/utils';

import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getCoinInfoOrThrow } from '../data/coinInfo';
import { ENTROPY_CHECK_ETHEREUM_XPUB_PATH } from '../data/config';
import type { AccountDescriptor } from '../device/DeviceCommands';
import {
    ETHEREUM_XPUB_ADDRESS_N,
    deriveEthereumAddressFromXpub,
    getEthereumRelativePath,
} from '../utils/ethereumAddressUtils';
import { validatePath } from '../utils/pathUtils';
import { getFirmwareRange, validateParams } from './common/paramsValidator';
import { checkXPubWithHashes } from './firmware/calculateXPubHash';

const ACCOUNT_LIMIT = 10;

type CardanoDerivation = (typeof CARDANO_DERIVATIONS)[keyof typeof CARDANO_DERIVATIONS];

type Request = {
    account: AccountTypeItem;
    derivation?: CardanoDerivation;
    firmwareRange: FirmwareRange;
    coinInfo: CoinInfo;
    offset: number;
    skip: number;
    minAddressIndex?: number | null;
};
// Internal representation of parameters after transformation, see types/api file for the external type interface.
type DiscoverAccountsLocalParams = { coins: Request[]; entropyCheckResult?: EntropyCheckResult };

type CardanoTypeItem = Extract<AccountTypeItem, { symbol: 'ada' }>;

type CardanoRequest = Request & { account: CardanoTypeItem };

type GetDescriptorParams = {
    coinInfo: CoinInfo;
    bip43PathTemplate: string;
    derivationType: CardanoDerivation | undefined;
    index: number;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

const isCardano = (account: AccountTypeItem): account is CardanoTypeItem =>
    account.symbol === 'ada';

const isCardanoRequest = (request: Request): request is CardanoRequest =>
    isCardano(request.account);

const shouldSkipFirstAccountIndex = (account: AccountTypeItem, coinInfo: CoinInfo) =>
    (coinInfo.type === 'ethereum' || coinInfo.shortcut === 'TRX') && account.type === 'ledger';

const getAccountTypeKey = ({ symbol, type }: AccountTypeKey) => `${symbol}-${type}` as const;

// Account types with an index-less path (root path) have exactly one account.
const isSingleAccountType = (account: AccountTypeItem) => !account.path.includes('i');

// TODO use substituteBip43Path from wallet-utils somehow
const substituteBip43Path = (path: string, index: number) => path.replace('i', String(index));

type CheckEthereumEntropyParams = {
    address: string;
    addressN: number[];
    path: string;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

type EmitEntropyCheckParams = {
    success: boolean;
    path: string;
    sendCoreMessage: MethodContext['sendCoreMessage'];
};

export default class DiscoverAccounts extends AbstractMethod<
    'discoverAccounts',
    DiscoverAccountsLocalParams
> {
    disposed = false;

    constructor(message: MethodMessage<'discoverAccounts'>) {
        const { payload } = message;
        const { entropyCheckResult } = payload;

        // validate bundle type
        validateParams(payload, [
            { name: 'coins', type: 'array', required: true, allowEmpty: true },
            { name: 'entropyCheckResult', type: 'object' },
        ]);

        const coins: Request[] = payload.coins.flatMap(coin => {
            // validate incoming parameters
            validateParams(coin, [
                { name: 'symbol', type: 'string', required: true },
                { name: 'known', type: 'array', allowEmpty: true },
                { name: 'knownOnly', type: 'boolean' },
                { name: 'minAddressIndex', type: 'object' },
            ]);

            const { symbol, known: knownAccs, knownOnly } = coin;

            // validate coin info
            const coinInfo = getCoinInfoOrThrow(symbol);

            const firmwareRange = getFirmwareRange([payload.method], [coinInfo]);

            // Take all the defined account types based on requested coin symbol
            const symbolAccounts: AccountTypeItem[] = ACCOUNT_TYPES.filter(
                a => a.symbol === symbol,
            );
            const shared = new Map<AccountTypeItem['type'], number | null>();
            if (coinInfo.type === 'ethereum') {
                for (const account of EVM_ACCOUNT_TYPES) {
                    if (account.symbol !== symbol) continue;
                    const minIndex = coin.minAddressIndex?.[account.type];
                    if (coin.minAddressIndex && minIndex !== undefined) {
                        validateParams(coin.minAddressIndex, [
                            { name: account.type, type: 'uint' },
                        ]);
                        shared.set(account.type, minIndex);
                    } else if (!knownAccs?.some(known => known.type === account.type)) {
                        continue;
                    }
                    if (!symbolAccounts.includes(account)) symbolAccounts.push(account);
                }
            }

            knownAccs?.forEach(account => {
                validateParams(account, [
                    { name: 'type', type: 'string', required: true },
                    { name: 'skip', type: 'number' },
                ]);
                // Do not try to explicitly request account type which doesn't exist for requested coin
                if (!symbolAccounts.some(a => a.type === account.type)) {
                    throw new Error(`Unknown account type: ${symbol}/${account.type}`);
                }
            });

            return symbolAccounts
                .map(account => [account, knownAccs?.find(t => t.type === account.type)] as const) // Pair all coin accounts with possibly known account types
                .filter(([_, known]) => (known ? typeof known.skip === 'number' : !knownOnly)) // Include passed known accounts with skip param (the other ones are known completely) and unpassed accounts if knownOnly wasn't requested
                .map(([account, known]) => ({
                    coinInfo,
                    firmwareRange,
                    skip: known?.skip ?? 0, // Use the possibly passed skip param or fall back to zero
                    account,
                    minAddressIndex: shared.get(account.type),
                    offset: shouldSkipFirstAccountIndex(account, coinInfo) ? 1 : 0,
                    derivation: isCardano(account) ? CARDANO_DERIVATIONS[account.type] : undefined,
                }));
        });

        const params = { coins, entropyCheckResult };

        super(message, params);
    }
    private progress: Partial<{ [key in ReturnType<typeof getAccountTypeKey>]: number }> = {};
    private updateProgress(account: AccountTypeKey, done: number, last = false) {
        const progress = last ? 1 : done / Math.max(ACCOUNT_LIMIT, done + 1);
        const key = getAccountTypeKey(account);
        this.progress[key] = progress;
    }

    private sendProgress(
        response: DiscoverAccountsProgress,
        sendCoreMessage: MethodContext['sendCoreMessage'],
    ) {
        const progress =
            Object.values(this.progress).reduce((sum, typeProgress) => sum + typeProgress, 0) /
            // if no items in progress, divide by 1 instead of 0 as the numerator will be 0 anyway
            (Object.keys(this.progress).length || 1);

        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.BUNDLE_PROGRESS, {
                total: 100,
                progress: 100 * progress,
                response,
            }),
        );
    }

    async run(context: MethodContext) {
        const { sendCoreMessage } = context;
        const [unsupported, supported] = this.filterUnsupportedAccounts(this.params.coins);

        unsupported.forEach(({ account: { path: bip43, ...rest }, error, skip, offset }) => {
            const path = substituteBip43Path(bip43, skip + offset);
            this.sendProgress({ ...rest, index: skip, failed: true, error, path }, sendCoreMessage);
        });

        const [cardanoAccounts, otherAccounts] = arrayPartition(supported, isCardanoRequest);
        const [_, filteredCardanoAccounts] = await this.filterCardanoDerivations(
            cardanoAccounts,
            sendCoreMessage,
        );
        const accounts = [...otherAccounts, ...filteredCardanoAccounts];

        accounts.forEach(({ account, skip }) => this.updateProgress(account, skip));

        const [evm, independent] = arrayPartition(
            accounts,
            request => request.minAddressIndex !== undefined,
        );
        const groups = new Map<string, Request[]>();
        for (const request of evm) {
            const { path } = request.account;
            const group = groups.get(path) ?? [];
            group.push(request);
            groups.set(path, group);
        }
        const [evmCounts, otherCounts] = await Promise.all([
            Promise.all(
                Array.from(groups.values(), group => this.discoverEvmAccounts(group, context)),
            ),
            Promise.all(independent.map(account => this.discoverAccount(account, context))),
        ]);
        const counts = [...evmCounts.flat(), ...otherCounts];
        const empty = counts.reduce((sum, acc) => sum + acc.empty, 0);
        const nonempty = counts.reduce((sum, acc) => sum + acc.nonempty, 0);
        const failed = counts.filter(acc => acc.error).length;

        return { empty, nonempty, failed };
    }

    private filterUnsupportedAccounts(accounts: Request[]) {
        const version = this.getDevice().getVersion();
        const model = this.getDevice().features?.internal_model;

        if (!version || !model) return [[], accounts] as const;

        return arrayPartition(
            accounts.map(item => {
                const { min, max } = item.firmwareRange[model];

                let error;
                if (min === '0') {
                    error = UI_EVENTS.FIRMWARE_NOT_SUPPORTED;
                } else if (!versionUtils.isNewerOrEqual(version, min)) {
                    error = UI_EVENTS.FIRMWARE_OLD;
                } else if (max !== '0' && versionUtils.isNewer(version, max)) {
                    error = UI_EVENTS.FIRMWARE_NOT_COMPATIBLE;
                }

                return error ? { ...item, error } : item;
            }),
            item => 'error' in item,
        );
    }

    /** This should have zero overhead thanks to descriptor caching */
    private async filterCardanoDerivations(
        accounts: CardanoRequest[],
        sendCoreMessage: MethodContext['sendCoreMessage'],
    ) {
        const legacyRequest = accounts.find(a => a.account.type === 'legacy');
        const ledgerRequest = accounts.find(a => a.account.type === 'ledger');
        const filterableRequest = legacyRequest ?? ledgerRequest;

        const getDescriptor = (derivation: keyof typeof CARDANO_DERIVATIONS) =>
            filterableRequest &&
            this.getDescriptor({
                coinInfo: filterableRequest.coinInfo,
                bip43PathTemplate: filterableRequest.account.path,
                derivationType: CARDANO_DERIVATIONS[derivation],
                index: 0,
                sendCoreMessage,
            }).then(({ descriptor }) => descriptor);

        // normal descriptor or undefined when no legacy/ledger was requested as in that case it's useless
        const normalDescriptor = await getDescriptor('normal');

        // legacy omitted if it's requested and has the same descriptor as normal
        const omitLegacy = legacyRequest && (await getDescriptor('legacy')) === normalDescriptor;

        // ledger omitted if it's requested and has the same descriptor as normal,
        // but if legacy was already checked and not omitted, ledger won't be as well
        const omitLedger =
            ledgerRequest &&
            (!legacyRequest || omitLegacy) &&
            (await getDescriptor('ledger')) === normalDescriptor;

        return arrayPartition(
            accounts.map(item =>
                (item.account.type === 'legacy' && omitLegacy) ||
                (item.account.type === 'ledger' && omitLedger)
                    ? { ...item, error: 'ignored cardano derivation' as const }
                    : item,
            ),
            item => 'error' in item,
        );
    }

    private readonly descriptorLock = getSynchronize();
    private readonly descriptorCache: Record<string, AccountDescriptor | undefined> = {};
    private async getDescriptor({
        coinInfo,
        bip43PathTemplate,
        derivationType,
        index,
        sendCoreMessage,
    }: GetDescriptorParams) {
        const path = substituteBip43Path(bip43PathTemplate, index);

        const { address_n: _, ...descriptorRest } = await this.descriptorLock(async () => {
            const key = `${path}-${derivationType}`;
            if (!this.descriptorCache[key]) {
                // This works because descriptors returned from getAccountDescriptor depend only
                // on derivation path (plus type in case of Cardano). When there's a case where
                // we expect two different descriptors from the same path, this must be reworked.
                // Length 2 to allow root paths of single-account types.
                const address_n = validatePath(path, 2);
                const derived =
                    coinInfo.type === 'ethereum'
                        ? await this.deriveEthereumDescriptor(address_n)
                        : undefined;
                const descriptor =
                    derived ??
                    (await this.getDevice()
                        .getCommands()
                        .getAccountDescriptor(coinInfo, address_n, derivationType));
                this.descriptorCache[key] = descriptor;

                this.checkBitcoinEntropy({ xpub: descriptor.legacyXpub, path, sendCoreMessage });
                if (coinInfo.type === 'ethereum' && !derived) {
                    await this.checkEthereumEntropy({
                        address: descriptor.descriptor,
                        addressN: address_n,
                        path,
                        sendCoreMessage,
                    });
                }
            }

            return this.descriptorCache[key];
        });

        return { path, ...descriptorRest };
    }

    // Wallet creation only checks standard wallet, so the discovery check only makes sense for it.
    private isStandardWallet() {
        const isPassphraseEnabled = this.getDevice().features?.passphrase_protection;
        // If this feature is on, then useEmptyPassphrase is not a reliable indicator of empty wallet.
        const alwaysPassphrase = this.getDevice().features?.passphrase_always_on_device;

        return !isPassphraseEnabled || (this.useEmptyPassphrase && !alwaysPassphrase);
    }

    private emitEntropyCheck({ success, path, sendCoreMessage }: EmitEntropyCheckParams) {
        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.DISCOVERY_ENTROPY_CHECK, {
                device: this.getDevice().toMessageObject(),
                success,
                path,
            }),
        );
    }

    /**
     * Bitcoin discovery entropy check: compares the xpub with hashes known from the wallet creation entropy check.
     * The result is only reported via event and never interrupts the discovery; Suite handles failures.
     * Wallet creation only checks standard wallet, so this check also runs only if we're sure that it's standard.
     */
    private checkBitcoinEntropy({
        xpub,
        path,
        sendCoreMessage,
    }: {
        xpub: string | undefined;
        path: string;
        sendCoreMessage: MethodContext['sendCoreMessage'];
    }) {
        const knownXPubHashes = this.params.entropyCheckResult?.xpubHashes;
        if (!xpub || knownXPubHashes?.[path] === undefined || !this.isStandardWallet()) return;

        const success = checkXPubWithHashes({ xpub, path, knownXPubHashes });
        this.emitEntropyCheck({ success, path, sendCoreMessage });
    }

    private ethXPubPromise: Promise<string> | undefined;
    // Fetched at most once per discovery; a failure is cached too, so all accounts get the same result.
    private getOrFetchEthXPub() {
        this.ethXPubPromise ??= this.getDevice()
            .getCommands()
            .getPublicKey({ address_n: ETHEREUM_XPUB_ADDRESS_N })
            .then(({ xpub }) => xpub);

        return this.ethXPubPromise;
    }

    private getEthereumEntropyHashes() {
        const hashes = this.params.entropyCheckResult?.xpubHashes;

        return hashes?.[ENTROPY_CHECK_ETHEREUM_XPUB_PATH] !== undefined && this.isStandardWallet()
            ? hashes
            : undefined;
    }

    private async deriveEthereumDescriptor(
        addressN: number[],
    ): Promise<AccountDescriptor | undefined> {
        // The entropy check needs an address returned independently by the device.
        if (this.getEthereumEntropyHashes()) return;

        const device = this.getDevice();
        const path = getEthereumRelativePath(addressN);
        if (!path || !device.features?.capabilities?.includes('Capability_Ethereum')) return;

        // Stay within the normal and Legacy path ranges accepted by both firmware families.
        const index = path.at(-1);
        if (index === undefined) return;
        const isNormal = path.length === 2 && path[0] === 0 && index <= 1_000_000;
        const isLegacy = path.length === 1 && index <= 100;
        if ((!isNormal && !isLegacy) || !device.atLeast(['1.13.0', '2.6.0'])) return;

        const xpub = await this.getOrFetchEthXPub().catch(error => {
            // Fall back to the address command only for unsupported exports, never on cancellation.
            if (
                error instanceof ERRORS.TrezorError &&
                (error.code === 'Failure_DataError' || error.code === 'Failure_UnexpectedMessage')
            ) {
                return undefined;
            }

            throw error;
        });
        if (!xpub) return;

        return {
            descriptor: getAddress(deriveEthereumAddressFromXpub(xpub, path)),
            address_n: addressN,
        };
    }

    /**
     * Ethereum discovery entropy check: the xpub at `m/44'/60'/0'` must match the hash known from the
     * wallet creation entropy check, and the account address must match the one derived from that xpub.
     * Only accounts under that node with a non-hardened path can be checked, e.g. not Ledger accounts.
     * Like with bitcoin, the result is only reported via event and doesn't interrupt the discovery.
     */
    private async checkEthereumEntropy({
        address,
        addressN,
        path,
        sendCoreMessage,
    }: CheckEthereumEntropyParams) {
        const knownXPubHashes = this.getEthereumEntropyHashes();
        const relativePath = getEthereumRelativePath(addressN);
        if (!relativePath || !knownXPubHashes) return;

        let success: boolean;
        try {
            const xpub = await this.getOrFetchEthXPub();
            // Because the xpub is independently obtained by device call, we need to check both:
            // 1. the xpub matches the one generated during wallet creation (it uses the very same device call)
            // 2. the Eth address matches the xpub
            // → That proves the Eth address matches the xpub generated during wallet creation.
            success =
                checkXPubWithHashes({
                    xpub,
                    path: ENTROPY_CHECK_ETHEREUM_XPUB_PATH,
                    knownXPubHashes,
                }) &&
                deriveEthereumAddressFromXpub(xpub, relativePath).toLowerCase() ===
                    address.toLowerCase();
        } catch (error) {
            // Error handling like in resetDevice: any error means failure except transport errors (they occur without device interaction).
            if (error instanceof ERRORS.TransportError) return;
            success = false;
        }

        this.emitEntropyCheck({ success, path, sendCoreMessage });
    }

    private createAccountReader(
        request: Request,
        { sendCoreMessage, createUiPromise }: MethodContext,
    ) {
        // The caller reads the account from the backend and answers with the getAccountInfo response.
        return async (descriptor: string, details?: 'basic') => {
            const uiPromise = createUiPromise(
                UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO,
                this.getDevice(),
            );
            sendCoreMessage(
                createUiRequestMessage(
                    UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO,
                    { coin: request.account.symbol, descriptor, details },
                    { requestId: uiPromise.requestId },
                ),
            );
            const { payload: response } = await uiPromise.promise;
            if (!response.success) {
                throw new ERRORS.TrezorError(response.error.code, response.error.message);
            }

            return response.payload;
        };
    }

    private async discoverEvmAccounts(requests: Request[], context: MethodContext) {
        const { sendCoreMessage } = context;
        const chains = requests.map(request => ({
            request,
            empty: 0,
            nonempty: 0,
            error: undefined as string | undefined,
        }));
        const active = new Set(chains);
        const lastVisible = Math.max(...requests.map(request => request.minAddressIndex ?? -1));
        const firstIndex = Math.min(...requests.map(request => request.skip));

        // A chain with a shorter history must still check every address used on a sibling.
        // All networks reuse the same descriptor for a given path.
        const read = async (request: Request, index: number, details?: 'basic') => {
            const { path, ...key } = request.account;
            try {
                const descriptor = await this.getDescriptor({
                    coinInfo: request.coinInfo,
                    bip43PathTemplate: path,
                    derivationType: undefined,
                    index: index + request.offset,
                    sendCoreMessage,
                });
                const info = await this.createAccountReader(request, context)(
                    descriptor.descriptor,
                    details,
                );

                return { ...info, ...descriptor, ...key, index, failed: false as const };
            } catch (error) {
                return {
                    ...key,
                    index,
                    path: substituteBip43Path(path, index + request.offset),
                    failed: true as const,
                    error: error.message,
                    code: error.code,
                };
            }
        };

        const retries = new Map<Request, Awaited<ReturnType<typeof read>>>();
        for (let index = firstIndex; active.size > 0; index++) {
            const pending = Array.from(active).filter(({ request }) => request.skip <= index);
            const results = await Promise.all(
                pending.map(async chain => ({
                    chain,
                    result: retries.get(chain.request) ?? (await read(chain.request, index)),
                })),
            );
            retries.clear();

            const canStop =
                index > lastVisible &&
                pending.length === active.size &&
                results.every(({ result }) => result.failed || result.empty);
            let last = false;
            if (canStop) {
                // Only confirmed activity on a network should extend the scan past an empty address.
                // Retry failed probes once with full details and reuse the result if discovery continues.
                const probes = await Promise.all(
                    results.map(async ({ chain, result }) => {
                        if (result.failed) return true;
                        const probe = await read(chain.request, index + 1, 'basic');
                        if (!probe.failed) return probe.empty;

                        const retry = await read(chain.request, index + 1);
                        retries.set(chain.request, retry);

                        return retry.failed || retry.empty;
                    }),
                );
                last = probes.every(isEmpty => isEmpty);
            }

            for (const { chain, result } of results) {
                this.updateProgress(chain.request.account, index + 1, result.failed || last);
                if (result.failed) {
                    active.delete(chain);
                    chain.error = result.error;
                    this.sendProgress(result, sendCoreMessage);
                } else {
                    if (result.empty) {
                        chain.empty++;
                    } else {
                        chain.nonempty++;
                    }
                    this.sendProgress({ ...result, last }, sendCoreMessage);
                }
            }
            if (last) break;
        }

        return chains;
    }

    private async discoverAccount(
        request: Request,
        context: MethodContext,
    ): Promise<{ empty: number; nonempty: number; error?: string }> {
        const { sendCoreMessage } = context;
        const getAccountInfo = this.createAccountReader(request, context);
        const { coinInfo, derivation, offset, skip } = request;
        const { path: bip43, ...accountKey } = request.account;
        const singleAccount = isSingleAccountType(request.account);

        // The only account of a single-account type is already known; there is nothing to discover.
        if (singleAccount && skip > 0) {
            this.updateProgress(accountKey, skip, true);

            return { empty: 0, nonempty: 0 };
        }

        let index = skip;

        const sendProgress = (response: DiscoverAccountsProgress) =>
            this.sendProgress(response, sendCoreMessage);

        let empty = 0;

        let descPromise = this.getDescriptor({
            coinInfo,
            bip43PathTemplate: bip43,
            derivationType: derivation,
            index: offset + index,
            sendCoreMessage,
        });
        descPromise.catch(() => {});
        while (true) {
            try {
                const { descriptor, ...descRest } = await descPromise;
                descPromise = this.getDescriptor({
                    coinInfo,
                    bip43PathTemplate: bip43,
                    derivationType: derivation,
                    index: offset + index + 1,
                    sendCoreMessage,
                });
                descPromise.catch(() => {});

                const info = await getAccountInfo(descriptor);

                const last =
                    singleAccount ||
                    (info.empty &&
                        // Suite 25.9.x let users add and use an account right after an empty one.
                        (await descPromise
                            .then(nextDesc => getAccountInfo(nextDesc.descriptor, 'basic'))
                            .then(nextAccount => nextAccount.empty)
                            .catch(() => true)));

                this.updateProgress(accountKey, index + 1, last);
                sendProgress({
                    ...info,
                    descriptor,
                    ...descRest,
                    ...accountKey,
                    index,
                    failed: false,
                    last,
                });

                if (info.empty) empty++;

                if (last) {
                    await descPromise.catch(() => {});

                    return { empty, nonempty: index - skip - empty + 1 };
                }
            } catch (err) {
                const path = substituteBip43Path(bip43, offset + index);
                const { message: error, code } = err;
                const failed = true;
                this.updateProgress(accountKey, index + 1, true);
                sendProgress({ ...accountKey, index, failed, error, code, path });

                return { empty, nonempty: index - skip - empty, error };
            }

            index++;
        }
    }

    dispose() {
        this.disposed = true;
    }
}
