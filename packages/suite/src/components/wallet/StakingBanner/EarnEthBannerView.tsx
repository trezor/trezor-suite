import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';
import { PiggyBankIcon, XIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

type EarnEthBannerViewProps = {
    networkSymbol: NetworkSymbol;
    apy: number | null;
    canStake: boolean;
    onExplore: () => void;
    onClose: () => void;
};

export const EarnEthBannerView = ({
    networkSymbol,
    apy,
    canStake,
    onExplore,
    onClose,
}: EarnEthBannerViewProps) => {
    const formatApyValue = useFormatApy();

    const displaySymbol = <AssetSymbol networkSymbol={networkSymbol} />;

    return (
        <Banner
            data-testid="@staking/eth/earn-banner"
            icon={PiggyBankIcon}
            intent="brand"
            title={
                apy === null ? (
                    <Translation
                        id="TR_STAKING_BANNER_ETH_EARN_TITLE_NO_RATE"
                        values={{ displaySymbol }}
                    />
                ) : (
                    <Translation
                        id="TR_STAKING_BANNER_ETH_EARN_TITLE"
                        values={{ apy: formatApyValue(apy), displaySymbol }}
                    />
                )
            }
            description={
                <Translation
                    id={
                        canStake
                            ? 'TR_STAKING_BANNER_ETH_EARN_TEXT'
                            : 'TR_EARN_TOKEN_YIELD_BANNER_TEXT'
                    }
                    values={{ displaySymbol }}
                />
            }
            rightContent={
                <>
                    <Banner.Button onClick={onExplore}>
                        <Translation id="TR_STAKING_BANNER_ETH_EARN_BUTTON" />
                    </Banner.Button>
                    <Banner.IconButton
                        priority="secondary"
                        icon={XIcon}
                        onClick={onClose}
                        tooltip={{ content: <Translation id="TR_DISMISS" /> }}
                    />
                </>
            }
        />
    );
};
