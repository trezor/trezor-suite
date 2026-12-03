import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import { InfoItem, Skeleton, Text } from '@trezor/components';

import { type TradingGetProvidersInfoProps } from '#src/types/trading/trading';
import { TradingProviderInfo } from '#src/views/wallet/trading/common/TradingProviderInfo';

type TradingProviderInfoItemProps = {
    exchange: string | undefined;
    providers: TradingGetProvidersInfoProps;
};

export const TradingProviderInfoItem = ({ exchange, providers }: TradingProviderInfoItemProps) => {
    const shouldAnimateSkeleton = useSelector(selectShouldAnimateLoadingSkeleton);
    const isProviderLoading = !!exchange && !providers?.[exchange];

    return (
        <InfoItem label={<Translation id="TR_BUY_PROVIDER" />} direction="row">
            {isProviderLoading ? (
                <Skeleton width={100} height={20} animate={shouldAnimateSkeleton} />
            ) : (
                <Text typographyStyle="body-sm" as="div">
                    <TradingProviderInfo exchange={exchange} providers={providers} />
                </Text>
            )}
        </InfoItem>
    );
};
