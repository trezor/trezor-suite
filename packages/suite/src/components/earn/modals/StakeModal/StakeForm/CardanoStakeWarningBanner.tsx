import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

type CardanoStakeWarningBannerProps = {
    account: Account;
};

export const CardanoStakeWarningBanner = ({ account }: CardanoStakeWarningBannerProps) => {
    const { symbol } = account;

    return (
        <Banner
            intent="critical"
            icon={WarningIcon}
            description={
                <Translation
                    id="TR_STAKE_NOT_ENOUGH_FUNDS_WARNING"
                    values={{
                        networkDisplaySymbol: <AssetSymbol networkSymbol={symbol} />,
                    }}
                />
            }
        />
    );
};
