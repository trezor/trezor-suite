import { AssetSymbol } from '@suite/assets';
import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { PuzzlePieceIcon } from '@trezor/icons';
import { BigNumber } from '@trezor/utils';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';

type ExternalStakingProviderCardProps = {
    symbol: NetworkSymbol;
    totalStaked: string;
};

export const ExternalStakingProviderCard = ({
    symbol,
    totalStaked,
}: ExternalStakingProviderCardProps) => {
    const displaySymbol = <AssetSymbol networkSymbol={symbol} />;
    const totalStakedInUnits = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(totalStaked || '0')),
        symbol,
    }).toString();

    return (
        <DashboardSection data-testid="@wallet/staking/outside-staking-card">
            <Banner
                icon={PuzzlePieceIcon}
                intent="neutral"
                title={<Translation id="TR_OUTSIDE_STAKING_CARD_TITLE" />}
                description={
                    <Translation
                        id="TR_OUTSIDE_STAKING_CARD_TEXT"
                        values={{
                            amount: <HiddenNumericalValue value={totalStakedInUnits} />,
                            displaySymbol,
                            fiat: <BaseCurrencyValue amount={totalStakedInUnits} symbol={symbol} />,
                        }}
                    />
                }
            />
        </DashboardSection>
    );
};
