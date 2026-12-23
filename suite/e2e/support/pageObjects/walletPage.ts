import { Locator, Page } from '@playwright/test';

import { isTestnet } from '@suite-common/wallet-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { step } from '../common';
import { getNetworkRowId } from './settings/coinsTab';
import { TradingAssetPicker } from './trading/assetsModal';
import { type TradingResponses } from '../mocks/trading/tradingResponses';
import { expect } from '../testExtends/customMatchers';

export type ExportType = 'pdf' | 'csv' | 'json';

type WalletParams = {
    symbol?: NetworkSymbol;
    type?: 'normal' | 'legacy' | 'segwit' | 'ledger';
    atIndex?: number;
};

type GetTokenBalanceParams = {
    symbol: NetworkSymbol;
    atIndex: number;
    tokenName: string;
};

type TokenWalletParams = WalletParams & { tokenName: string };

type SelectSendTokenParams = {
    networkSymbol: NetworkSymbol;
    tokenSymbol: string;
};

export class WalletPage {
    readonly transactionSearch: Locator;
    readonly accountSearch: Locator;
    readonly walletExtraDropDown: Locator;
    readonly openTradingGlobalButton: Locator;
    readonly openSellGlobalButton: Locator;
    readonly openSwapSidebarButton: Locator;
    readonly tradingDropdownBuyButton: Locator;
    readonly tokenBuyButton: Locator;
    readonly tokenSellButton: Locator;
    readonly tokenRow = (tokenName: string): Locator =>
        this.page.getByTestId(`@token-row/${tokenName}`);
    readonly tokenRowMoreButton = (tokenName: string): Locator =>
        this.tokenRow(tokenName).getByTestId('@trading/tokens/more-button');
    readonly tokenRowSwapButton = (tokenName: string): Locator =>
        this.tokenRow(tokenName).getByTestId('@trading/tokens/swap-button');
    readonly balanceOfAccount = (params: WalletParams) =>
        this.accountButton(params).getByTestId(`@wallet/coin-balance/value-${params.symbol}`);
    readonly accountError = (params: WalletParams) =>
        this.accountButton(params).getByTestId('@account-menu/account/error');
    readonly stakingBadge = (params: WalletParams) =>
        this.accountButton(params).getByTestId('@account-menu/staking/badge');
    readonly tokensTabButton: Locator;
    readonly accountDetailsTabButton: Locator;
    readonly accountDetails: Locator;
    readonly showPublicKeyButton: Locator;
    readonly copyPublicKeyButton: Locator;
    readonly openSendFormButton: Locator;
    readonly assetPicker: TradingAssetPicker;
    readonly sendTokenSelect: Locator;
    readonly selectedSendToken: Locator;
    readonly selectedSendTokenName: Locator;
    readonly selectedSendTokenContract: Locator;
    readonly transactionDetailTokenAmount = (contractAddress: string): Locator =>
        this.page.getByTestId(`@modal/tx-details/token-amount/${contractAddress}-with-symbol`);
    readonly transactionDetailAmount: Locator;
    readonly transactionDetailFee: Locator;
    readonly backendDisconnectedBanner: Locator;
    readonly pendingTransactionHeading: Locator;
    readonly sendForm: Locator;
    readonly sendFormHeader: Locator;
    readonly accountHeading = (name: string) =>
        this.page.getByRole('heading', { level: 2, name, exact: true });
    readonly totalSent: Locator;
    readonly receiveButton: Locator;
    readonly evmReceiveBanner: Locator;
    readonly verifyAddressButton: Locator;
    readonly copyAddressButton: Locator;
    readonly receiveAddress: Locator;
    readonly receiveQrCode: Locator;
    readonly showNextAddressButton: Locator;
    readonly addressCopiedModal: Locator;
    readonly addressCopiedModalVerifyButton: Locator;
    readonly addressCopiedModalSkipButton: Locator;
    readonly stakingButton: Locator;
    readonly signVerifyButton: Locator;
    readonly transactionSummaryTitle: Locator;
    readonly transactionItem: Locator;
    readonly transactionItemHeading = (index: number): Locator =>
        this.page.getByTestId(`@transaction-item/${index}/heading`);
    readonly transactionAddress: Locator;
    readonly fiatAmount: Locator;
    readonly evmAccountOverview: Locator;
    readonly evmNetworkFilter: Locator;
    readonly evmFilterOption = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@wallet/evm-filter/option/${symbol}`);
    readonly evmNetworkOption = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@wallet/evm-network/${symbol}`);
    readonly accountAssetBalance = (symbol: NetworkSymbol) =>
        this.page
            .getByTestId(`@wallet/account-asset/${symbol}/coin`)
            .getByTestId('@asset-table/crypto-balance');
    readonly walletFilter = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@account-menu/filter/${symbol}`);
    readonly accountRowsByType = (symbol: NetworkSymbol, type: string): Locator =>
        this.page.getByTestId(new RegExp(`^@account-menu/${symbol}/${type}/\\d+$`));
    readonly topPanelBalance: Locator;
    readonly topPanelBalanceWithSymbol: Locator;
    readonly manageAccountsButton: Locator;
    readonly addAccountButton: Locator;
    readonly addAccountConfirmButton: Locator;
    readonly addAccountNetworkSearchInput: Locator;
    readonly addAccountNetworkButton = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@settings/wallet/network/${getNetworkRowId(symbol)}/add-button`);
    readonly filterAccountsButton: Locator;
    readonly addAccountTypeSelectInput: Locator;
    readonly addAccountTypeSelectOption = (type: string) =>
        this.page.getByTestId(`@add-account-type/select/option/${type}`);
    readonly copyToCliboardToast: Locator;
    readonly verifyAddressErrorToast: Locator;
    readonly accountNotLoaded: Locator;
    readonly retryLoadingAccount: Locator;
    readonly emptyAccount: Locator;
    readonly buyButton: Locator;
    readonly swapButton: Locator;
    readonly overviewTabButton: Locator;
    readonly deviceConnectedStatus: Locator;
    readonly deviceDisconnectedStatus: Locator;
    readonly discoveryWarning: Locator;
    readonly usedAddress = (index: number) =>
        this.page.getByTestId(`@wallet/receive/used-address/${index}`);
    readonly usedAddressVerifyButton = (index: number) =>
        this.page.getByTestId(`@wallet/receive/used-address/${index}/verify-button`);
    readonly usedAddressCopyButton = (index: number) =>
        this.page.getByTestId(`@wallet/receive/used-address/${index}/copy-button`);

    constructor(
        private readonly page: Page,
        private readonly tradingResponses: TradingResponses,
    ) {
        this.transactionSearch = this.page.getByTestId('@wallet/accounts/search-icon');
        this.accountSearch = this.page.getByTestId('@account-menu/search-input');
        this.walletExtraDropDown = this.page.getByTestId('@wallet/menu/extra-dropdown');
        this.openTradingGlobalButton = this.page.getByTestId('@wallet/menu/wallet-trading-buy');
        this.openSellGlobalButton = this.page.getByTestId('@wallet/menu/wallet-trading-sell');
        this.openSwapSidebarButton = this.page.getByTestId('@suite/menu/wallet-trading-exchange');
        this.tradingDropdownBuyButton = this.page
            .getByRole('list')
            .getByTestId('@wallet/menu/wallet-trading-buy');
        this.tokenBuyButton = this.page.getByTestId('@trading/tokens/buy-button');
        this.tokenSellButton = this.page.getByTestId('@trading/tokens/sell-button');
        this.accountDetailsTabButton = this.page.getByTestId('@wallet/menu/wallet-details');
        this.accountDetails = this.page.getByTestId('@wallet/account-details');
        this.showPublicKeyButton = this.page.getByTestId('@wallets/details/show-xpub-button');
        this.copyPublicKeyButton = this.page.getByTestId('@metadata/copy-xpub-button');
        this.openSendFormButton = this.page.getByTestId('@wallet/menu/wallet-send');
        this.assetPicker = new TradingAssetPicker(page);
        this.sendTokenSelect = this.page.getByTestId('@wallet/send/token-select');
        this.selectedSendToken = this.page.getByTestId('outputs.0.token-with-symbol');
        this.selectedSendTokenName = this.page.getByTestId('@wallet/send/token-name/0');
        this.selectedSendTokenContract = this.page.getByTestId('@wallet/send/token-contract/0');
        this.transactionDetailAmount = this.page.getByTestId('@modal/tx-details/amount');
        this.transactionDetailFee = this.page.getByTestId('@modal/tx-details/fee');
        this.backendDisconnectedBanner = this.page.getByTestId(
            '@wallet/account-banner/backend-disconnected',
        );
        this.pendingTransactionHeading = this.page
            .getByTestId('@wallet/accounts/transaction-list/pending/group/0')
            .getByTestId('@wallet/transaction/unconfirmed-heading');
        this.sendForm = this.page.getByTestId('@wallet/send/outputs-and-options');
        this.sendFormHeader = this.page.getByTestId('@wallet/send-header');
        this.totalSent = this.page.getByTestId('@wallet/send/total-sent');
        this.evmReceiveBanner = this.page.getByTestId('@wallet/receive/evm-networks');
        this.receiveButton = this.page.getByTestId('@wallet/menu/wallet-receive');
        this.verifyAddressButton = this.page.getByTestId('@wallet/receive/verify-address-button');
        this.copyAddressButton = this.page.getByTestId('@wallet/receive/copy-address-button');
        this.receiveAddress = this.page.getByTestId('@wallet/receive/address');
        this.receiveQrCode = this.page.getByTestId('@wallet/receive/qr-code');
        this.showNextAddressButton = this.page.getByTestId(
            '@wallet/receive/show-next-address-button',
        );
        this.addressCopiedModal = this.page.getByTestId('@wallet/receive/address-copied-modal');
        this.addressCopiedModalVerifyButton = this.page.getByTestId(
            '@wallet/receive/address-copied-modal/verify-button',
        );
        this.addressCopiedModalSkipButton = this.page.getByTestId(
            '@wallet/receive/address-copied-modal/skip-button',
        );
        this.stakingButton = this.page.getByTestId('@wallet/menu/staking');
        this.signVerifyButton = this.page.getByTestId('@wallet/menu/wallet-sign-verify');
        this.transactionSummaryTitle = this.page.getByTestId(
            '@wallet/transactions/summary-card/title',
        );
        this.transactionItem = this.page.getByTestId('@wallet/transaction-item');
        this.transactionAddress = this.page.getByTestId('@wallet/transaction/target-address');
        this.evmNetworkFilter = this.page.getByTestId('@wallet/evm-filter/input');
        this.evmAccountOverview = this.page.getByTestId('@wallet/evm-account');
        this.fiatAmount = this.page.getByTestId('@wallet/account/fiat-amount').first();
        // The previous tab's balance stays in the DOM hidden while the route switches, so only the
        // visible balance is matched.
        this.topPanelBalance = this.page
            .getByTestId('@wallet/account/crypto-balance')
            .filter({ visible: true });
        this.topPanelBalanceWithSymbol = this.page
            .getByTestId('@wallet/account/crypto-balance-with-symbol')
            .filter({ visible: true });
        this.copyToCliboardToast = this.page.getByTestId('@toast/copy-to-clipboard');
        this.verifyAddressErrorToast = this.page.getByTestId('@toast/verify-address-error');
        this.manageAccountsButton = this.page.getByTestId('@account-menu/manage-accounts');
        this.addAccountButton = this.page.getByTestId('@manage-accounts/add-account');
        this.addAccountConfirmButton = this.page.getByTestId('@add-account');
        this.addAccountNetworkSearchInput = this.page.getByTestId(
            '@modal/account/network-search-input',
        );
        this.filterAccountsButton = this.page.getByTestId('@account-menu/filter-accounts');
        this.addAccountTypeSelectInput = this.page.getByTestId('@add-account-type/select/input');
        this.accountNotLoaded = this.page.getByTestId('@accounts/account-not-loaded');
        this.retryLoadingAccount = this.page.getByTestId(
            '@accounts/account-not-loaded/retry-button',
        );
        this.emptyAccount = this.page.getByTestId('@accounts/empty-account');
        this.buyButton = this.page.getByTestId('@accounts/empty-account/buy');
        this.swapButton = this.page.getByTestId('@trading/menu/wallet-trading-exchange');
        this.tokensTabButton = this.page.getByTestId('@wallet/menu/wallet-tokens');
        this.overviewTabButton = this.page.getByTestId('@wallet/menu/wallet-overview');
        this.deviceConnectedStatus = this.page
            .getByTestId('@menu/switch-device')
            .getByTestId('@deviceStatus-connected');
        this.deviceDisconnectedStatus = page
            .getByTestId('@menu/switch-device')
            .getByTestId('@deviceStatus-disconnected');
        this.discoveryWarning = this.page.getByTestId('@warning/trezorDiscovery');
    }

    get addAccountModal() {
        return this.page
            .locator('[data-testid="@modal"]')
            .filter({ has: this.addAccountNetworkSearchInput });
    }

    @step()
    async openAddAccountModal() {
        if (!(await this.addAccountButton.isVisible())) {
            await this.manageAccountsButton.click();
        }
        await this.addAccountButton.click();
    }

    @step()
    async closeAddAccountModal() {
        await this.addAccountModal.getByTestId('@modal/close-button').click();
        await expect(this.addAccountModal).toBeHidden();
    }

    accountButton = ({
        symbol = asNetworkSymbol('btc'),
        type = 'normal',
        atIndex = 0,
    }: WalletParams = {}): Locator =>
        this.page.getByTestId(`@account-menu/${symbol}/${type}/${atIndex}`);

    accountLabel = ({
        symbol = asNetworkSymbol('btc'),
        type = 'normal',
        atIndex = 0,
    }: WalletParams = {}): Locator =>
        this.page.getByTestId(`@account-menu/${symbol}/${type}/${atIndex}/label`);

    @step()
    async openAccount(params: WalletParams = {}) {
        await this.accountButton(params).click();

        if (params.symbol && getNetworkRowId(params.symbol) === 'evm') {
            await expect(this.evmAccountOverview).toBeVisible({ timeout: 25_000 });
        } else if (!params.symbol || !isTestnet(params.symbol)) {
            await expect(this.fiatAmount).toBeVisible({ timeout: 25_000 });
        }
    }

    @step()
    async filterEvmNetwork(symbol: NetworkSymbol) {
        await this.evmNetworkFilter.click();
        await this.evmFilterOption(symbol).click();
    }

    @step()
    async expectEmptyAccount(symbol: NetworkSymbol) {
        if (getNetworkRowId(symbol) === 'evm') {
            await this.page.expectReduxObjectToEqual('wallet.selectedAccount.account.empty', true);
            await expect(this.accountButton({ symbol })).toContainTranslation(
                'TR_EVM_TOKEN_COUNT',
                {
                    values: { count: 0 },
                },
            );
            await expect(this.accountAssetBalance(symbol)).toHaveCount(0);

            return;
        }

        await expect(this.emptyAccount).toContainTranslation('TR_ACCOUNT_IS_EMPTY_TITLE');
    }

    @step()
    async selectSendToken({ networkSymbol, tokenSymbol }: SelectSendTokenParams) {
        await this.sendTokenSelect.click();
        await this.assetPicker.searchAsset(tokenSymbol);
        await this.page
            .getByTestId(`@asset-picker/send-token/option/${networkSymbol}/${tokenSymbol}`)
            .click();
    }

    @step()
    async filterTransactions(transaction: string) {
        await this.transactionSearch.click();
        await this.transactionSearch.fill(transaction, { force: true });
    }

    @step()
    async getAccountsCount(symbol: NetworkSymbol) {
        return await this.page
            .locator(`[data-testid*="@account-menu/${symbol}"][tabindex]`)
            .count();
    }

    @step()
    async openTrading(params: WalletParams = {}) {
        await this.openAccount(params);
        await this.openTradingGlobalButton.click();
    }

    @step()
    async openBuyTradingOfToken({ tokenName, ...params }: TokenWalletParams) {
        await this.openAccount(params);
        await this.tokensTabButton.click();
        // The token's actions stay disabled until the coin info lists the token.
        await this.tradingResponses.info();
        await this.tokenRowMoreButton(tokenName).click();
        await this.tokenBuyButton.click();
    }

    @step()
    async openSellTradingOfToken({ tokenName, ...params }: TokenWalletParams) {
        await this.openAccount(params);
        await this.tokensTabButton.click();
        // The token's actions stay disabled until the coin info lists the token.
        await this.tradingResponses.info();
        await this.tokenRowMoreButton(tokenName).click();
        await this.tokenSellButton.click();
    }

    @step()
    async openSwapTradingOfToken({ tokenName, ...params }: TokenWalletParams) {
        await this.openAccount(params);
        await this.tokensTabButton.click();
        // The token's actions stay disabled until the coin info lists the token.
        await this.tradingResponses.info();
        await this.tokenRowSwapButton(tokenName).click();
    }

    @step()
    async openSwapTrading(params: WalletParams = {}) {
        await this.openAccount(params);
        await this.openSwapSidebarButton.click();
    }

    @step()
    async exportTransactions(typeOfExport: ExportType) {
        await this.page.getByTestId('@wallet/accounts/export-transactions/dropdown').click();
        await this.page.getByTestId(`@wallet/accounts/export-transactions/${typeOfExport}`).click();
    }

    @step()
    async toggleWalletFilter(symbol: NetworkSymbol) {
        const option = this.walletFilter(symbol);
        await this.filterAccountsButton.click();
        await option.click();
        await this.page.keyboard.press('Escape');
        await expect(option).toBeHidden();
    }

    @step()
    async searchAccounts(query: string) {
        const input = this.accountSearch.first();
        await input.click();
        await input.fill(query);
    }

    @step()
    async clearAccountSearch() {
        const input = this.accountSearch.first();
        await input.clear();
    }

    @step()
    async getTokenBalance({ symbol, atIndex, tokenName }: GetTokenBalanceParams) {
        await this.openAccount({ symbol, atIndex });
        await this.page.getByTestId('@wallet/menu/wallet-tokens').click();
        const tokenCryptoAmount = this.page.getByTestId(`@token-row/${tokenName}/crypto-amount`);
        await expect(tokenCryptoAmount).toBeVisible();
        const text = await tokenCryptoAmount.innerText();

        return parseFloat(text);
    }
}
