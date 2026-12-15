import { useSelector } from 'react-redux';

import { useEarnMissingRateTickersQuery } from '@suite-common/earn';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type EarnListRootState,
    type YieldListItem,
    selectYieldListItems,
    useYieldOpportunities,
} from '@suite-common/wallet-core';

import { EarnPositionsList } from '../EarnPositionsList';
import { YieldPositionCard } from './YieldPositionCard';

type YieldPositionsProps = {
    deviceKey: DeviceKey | undefined;
};

export const YieldPositions = ({ deviceKey }: YieldPositionsProps) => {
    const { yieldOpportunities, isLoading, isError, refetch } = useYieldOpportunities();

    useEarnMissingRateTickersQuery(deviceKey);

    const positions = useSelector((state: EarnListRootState) =>
        selectYieldListItems(state, yieldOpportunities, deviceKey),
    );

    const render = (position: YieldListItem) => (
        <YieldPositionCard key={position.id} position={position} />
    );

    if (positions.length === 0 && !isLoading && !isError) {
        return null;
    }

    return (
        <EarnPositionsList
            translationId="TR_EARN_DEFI_YIELD"
            items={positions}
            render={render}
            isLoading={isLoading}
            isError={isError}
            refetch={refetch}
        />
    );
};
