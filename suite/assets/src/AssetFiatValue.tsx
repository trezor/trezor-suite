import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';

import { UNAVAILABLE_ASSET_VALUE } from './assetConstants';

type AssetFiatValueProps = {
    amount: BaseCurrencyAmount | null;
};

export const AssetFiatValue = ({ amount }: AssetFiatValueProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    if (amount === null) return UNAVAILABLE_ASSET_VALUE;

    return (
        <HiddenPlaceholder>
            <BaseCurrencyAmountFormatter value={amount} />
        </HiddenPlaceholder>
    );
};
