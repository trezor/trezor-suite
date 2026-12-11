import { Locator, Page } from '@playwright/test';

import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

type OffersFilter = 'all' | 'cex' | 'dex';

export class TradingQuotesSection {
    readonly list: Locator;
    readonly provider: Locator;
    readonly providerInList: Locator;
    readonly selectedProvider: Locator;
    readonly selectedProviderName: Locator;
    readonly offersModal: Locator;
    readonly offersFilter = (filter: OffersFilter) =>
        this.page.getByTestId(`@trading/offers/filter/${filter}`);
    readonly exchangeTypeInList: Locator;
    readonly emptyGroup: Locator;

    constructor(private readonly page: Page) {
        this.list = this.page.getByTestId('@trading/offers/quote');
        this.provider = this.page.getByTestId('@trading/offers/quote/provider');
        this.providerInList = this.list.getByTestId('@trading/offers/quote/provider');
        this.selectedProvider = this.page.getByTestId('@trading/selected-offer-provider');
        this.selectedProviderName = this.selectedProvider.getByTestId(
            '@trading/offers/quote/provider',
        );
        this.offersModal = this.page.getByTestId('@trading/offers/modal');
        this.exchangeTypeInList = this.list.getByTestId('@trading/offers/quote/exchange-type');
        this.emptyGroup = this.page.getByTestId('@trading/offers/group-empty');
    }

    @step()
    async selectOffersFilter(filter: OffersFilter) {
        await this.offersFilter(filter).click();
        await expect(this.list.or(this.emptyGroup).first()).toBeVisible();

        if (filter === 'all') {
            return;
        }

        const expectedType = filter === 'dex' ? 'TR_TRADING_DEX_TOOLTIP' : 'TR_TRADING_CEX_TOOLTIP';
        for (const exchangeType of await this.exchangeTypeInList.all()) {
            await expect(exchangeType).toHaveTranslation(expectedType);
        }
    }

    @step()
    async waitForSync() {
        await expect(this.selectedProviderName).not.toBeEmpty({ timeout: 30_000 });
    }

    //  When `provider` is given, that specific provider is selected(must be
    //  present in the list) Otherwise a random provider different from the currently
    //  selected one is picked. When only a single provider is available it re-selects it

    @step()
    async chooseDifferentOfferIfAvailable(provider?: string): Promise<void> {
        await expect(this.selectedProviderName).not.toBeEmpty();
        const initialProvider = await this.selectedProviderName.innerText();

        await this.selectedProvider.click();
        await expect(this.list.first()).toBeVisible();

        const offerProviderNames = await this.providerInList.allInnerTexts();

        let differentProvider: string | undefined;
        if (provider) {
            differentProvider = offerProviderNames.find(name => name === provider);
            if (!differentProvider) {
                throw new Error(
                    `Provider "${provider}" not found in offers. Available: ${offerProviderNames.join(', ')}`,
                );
            }
        } else {
            const candidates = offerProviderNames.filter(name => name && name !== initialProvider);
            differentProvider = candidates[Math.floor(Math.random() * candidates.length)];
        }

        const providerToSelect = differentProvider ?? initialProvider;
        await this.list
            .filter({ has: this.provider.filter({ hasText: providerToSelect }) })
            .first()
            .click();
        await expect(this.selectedProviderName).toHaveText(providerToSelect);
    }

    @step()
    async chooseCexOffer(): Promise<void> {
        await expect(this.selectedProviderName).not.toBeEmpty();
        await this.selectedProvider.click();
        await this.offersFilter('cex').click();
        await expect(this.list.first()).toBeVisible();

        const [cexProvider] = (await this.providerInList.allInnerTexts()).map(name => name.trim());
        if (!cexProvider) {
            throw new Error('No CEX offer available');
        }

        await this.list
            .filter({ has: this.provider.filter({ hasText: cexProvider }) })
            .first()
            .click();
        await expect(this.selectedProviderName).toHaveText(cexProvider);
    }
}
