import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { Column, Text } from '@trezor/components';

import { AllocationBar } from './AllocationBar';
import { AllocationLegendItem } from './AllocationLegendItem';
import { AllocationObservationText } from './AllocationObservationText';
import { getAccountAllocation } from './accountAllocationUtils';
import { SectionHeading } from '../common/SectionHeading';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const Legend = styled.ul`
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin: 0;
    padding: 0;
    list-style: none;
`;

type AccountAllocationProps = {
    multichainAccountId: MultichainAccountId;
};

/**
 * How the account's value is spread over its assets: one bar, a legend that names every part,
 * and at most two plain observations. It shows shares only, never amounts, and gives no advice.
 * An account with fewer than two priced assets has no spread, so nothing is shown.
 */
export const AccountAllocation = ({ multichainAccountId }: AccountAllocationProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );

    const allocation =
        account === undefined
            ? undefined
            : getAccountAllocation(
                  account.assets.map(asset => ({
                      key: asset.key,
                      networkSymbol: asset.networkSymbol,
                      contractAddress: asset.contractAddress,
                      symbol:
                          asset.contractAddress === undefined
                              ? getNetworkDisplaySymbol(asset.networkSymbol)
                              : (asset.tokenSymbol ?? ''),
                      fiatValue: asset.fiatValue,
                  })),
              );

    if (allocation === undefined) {
        return null;
    }

    return (
        <Column gap={12} alignItems="stretch" data-testid="@north-star/allocation">
            <SectionHeading>
                <Translation id="TR_NS_ALLOCATION" />
            </SectionHeading>
            <AllocationBar segments={allocation.segments} />
            <Legend>
                {allocation.segments.map((segment, position) => (
                    <AllocationLegendItem key={segment.key} segment={segment} position={position} />
                ))}
            </Legend>
            {allocation.observations.length > 0 && (
                <Column gap={4} alignItems="flex-start">
                    {allocation.observations.map(observation => (
                        <Text
                            key={observation.kind}
                            typographyStyle="body-sm"
                            color="contentSecondary"
                        >
                            <AllocationObservationText observation={observation} />
                        </Text>
                    ))}
                </Column>
            )}
        </Column>
    );
};
