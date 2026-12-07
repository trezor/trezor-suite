import { type AccountKey } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { OnUpgradeFunc } from '@trezor/suite-storage';

import type { SuiteDBSchema } from '../../definitions';
import { updateAll } from '../utils';

export const migrationOfBnbNetwork: OnUpgradeFunc<SuiteDBSchema> = async (
    _db,
    _oldVersion,
    _newVersion,
    transaction,
) => {
    //  migrate bnb to bsc

    await updateAll(transaction, 'walletSettings', walletSettings => {
        // @ts-expect-error
        const indexOfBnb = walletSettings.enabledNetworks.indexOf('bnb');
        if (indexOfBnb !== -1) {
            walletSettings.enabledNetworks[indexOfBnb] = asNetworkSymbol('bsc');
        }

        return walletSettings;
    });

    await updateAll(transaction, 'suiteSettings', suiteSettings => {
        if (
            // @ts-expect-error
            typeof suiteSettings.evmSettings?.confirmExplanationModalClosed?.bnb == 'boolean'
        ) {
            suiteSettings.evmSettings.confirmExplanationModalClosed[asNetworkSymbol('bsc')] =
                // @ts-expect-error
                suiteSettings.evmSettings.confirmExplanationModalClosed.bnb;
            // @ts-expect-error
            delete suiteSettings.evmSettings.confirmExplanationModalClosed.bnb;
        }

        if (
            // @ts-expect-error
            typeof suiteSettings.evmSettings?.explanationBannerClosed?.bnb == 'boolean'
        ) {
            suiteSettings.evmSettings.explanationBannerClosed[asNetworkSymbol('bsc')] =
                // @ts-expect-error
                suiteSettings.evmSettings.explanationBannerClosed.bnb;
            // @ts-expect-error
            delete suiteSettings.evmSettings.explanationBannerClosed.bnb;
        }

        return suiteSettings;
    });

    const backendSettings = transaction.objectStore('backendSettings');
    // @ts-expect-error
    const bnbBackendSettings = await backendSettings.get('bnb');
    if (bnbBackendSettings) {
        backendSettings.add(bnbBackendSettings, asNetworkSymbol('bsc'));
        // @ts-expect-error
        backendSettings.delete('bnb');
    }

    // `tokenManagement` is created by the version 46 migration, so it is always present on a
    // consistently migrated database. It can be missing on one left half-migrated by an upgrade
    // that failed before this fix, and there is nothing to rename in that case anyway.
    if (transaction.objectStoreNames.contains('tokenManagement')) {
        const tokenManagement = transaction.objectStore('tokenManagement');
        const bnbTokenManagementShow = await tokenManagement.get('bnb-coin-show');
        if (bnbTokenManagementShow) {
            tokenManagement.add(bnbTokenManagementShow, 'bsc-coin-show');
            tokenManagement.delete('bnb-coin-show');
        }

        const bnbTokenManagementHide = await tokenManagement.get('bnb-coin-hide');
        if (bnbTokenManagementHide) {
            tokenManagement.add(bnbTokenManagementHide, 'bsc-coin-hide');
            tokenManagement.delete('bnb-coin-hide');
        }
    }

    const accounts = transaction.objectStore('accounts');
    let accountsCursor = await accounts.openCursor();
    while (accountsCursor) {
        const account = accountsCursor.value;
        if (account.symbol === 'bnb') {
            const newAccount = {
                ...account,
                symbol: asNetworkSymbol('bsc'),
                key: account.key.replace('bnb', 'bsc') as AccountKey,
            };
            await accountsCursor.delete();
            await accounts.add(newAccount);
        }

        accountsCursor = await accountsCursor.continue();
    }

    await updateAll(transaction, 'walletSettings', walletSettings => {
        // @ts-expect-error
        if (walletSettings.lastUsedFeeLevel['bnb']) {
            // @ts-expect-error
            walletSettings.lastUsedFeeLevel = {
                // @ts-expect-error
                ...walletSettings.lastUsedFeeLevel,
                // @ts-expect-error
                bsc: { ...walletSettings.lastUsedFeeLevel['bnb'] },
            };

            // @ts-expect-error
            delete walletSettings.lastUsedFeeLevel['bnb'];
        }

        return walletSettings;
    });

    await updateAll(transaction, 'txs', tx => {
        if (tx.tx.symbol === 'bnb') {
            tx.tx = { ...tx.tx, symbol: asNetworkSymbol('bsc') };
        }

        return tx;
    });

    const graphs = transaction.objectStore('graph');
    let graphCursor = await graphs.openCursor();
    while (graphCursor) {
        const graph = graphCursor.value;
        if (graph.account.symbol === 'bnb') {
            const newGraph = {
                ...graph,
                account: { ...graph.account, symbol: asNetworkSymbol('bsc') },
            };
            await graphCursor.delete();
            await graphs.add(newGraph);
        }

        graphCursor = await graphCursor.continue();
    }

    await updateAll(transaction, 'historicRates', rates => {
        const rate = Object.keys(rates).reduce((newRates, key) => {
            const newKey = key.replace('bnb', 'bsc');
            // @ts-expect-error
            newRates[newKey] = rates[key];

            return newRates;
        }, {});

        return rate;
    });

    const historicRates = transaction.objectStore('historicRates');
    const historicRatesKeys = await historicRates.getAllKeys();
    const historicRatesKeysWithBnb = historicRatesKeys.filter(key => key.includes('bnb'));

    historicRatesKeysWithBnb.forEach(async key => {
        const rate = await historicRates.get(key);
        if (rate) {
            historicRates.add(rate, key.replace('bnb', 'bsc'));
        }
        historicRates.delete(key);
    });

    const sendFormDrafts = transaction.objectStore('sendFormDrafts');
    const sendFormDraftsKeys = await sendFormDrafts.getAllKeys();
    const sendFormDraftsKeysWithBnb = sendFormDraftsKeys.filter(key => key.includes('bnb'));

    sendFormDraftsKeysWithBnb.forEach(async key => {
        const draft = await sendFormDrafts.get(key);
        if (draft) {
            sendFormDrafts.add(draft, key.replace('bnb', 'bsc') as AccountKey);
        }
        sendFormDrafts.delete(key);
    });

    const formDrafts = transaction.objectStore('formDrafts');
    const formDraftsKeys = await formDrafts.getAllKeys();
    const formDraftsKeysWithBnb = formDraftsKeys.filter(key => key.includes('bnb'));

    formDraftsKeysWithBnb.forEach(async key => {
        const draft = await formDrafts.get(key);
        if (draft) {
            formDrafts.add(draft, key.replace('bnb', 'bsc'));
        }
        formDrafts.delete(key);
    });

    // @ts-expect-error -coinmarketTrades doesn't exists anymore
    await updateAll(transaction, 'coinmarketTrades', (trade: Trade) => {
        if (trade.account.symbol === 'bnb') {
            trade.account.symbol = 'bsc';
        }
    });
};
