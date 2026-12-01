import { useWatch } from 'react-hook-form';

import { HiddenNumericalValue } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { getResourceGain } from '@suite-common/wallet-core';
import { Column, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { TronResourceAmount } from '../TronResourceAmount';
import { useTronStakeContext } from '../TronStakeContext';
import { getCurrentResource } from './unstakeUtils';

export const TronUnstakeResourceReduction = () => {
    const { account, form } = useTronStakeContext();

    const { control } = form.methods;

    const amount = useWatch({ control, name: 'amount' });
    const resourceType = useWatch({ control, name: 'resourceType' });

    if (account.networkType !== 'tron') {
        return null;
    }

    const { tronResources } = account.misc;

    const currentResource = getCurrentResource(account, resourceType);

    const gain = getResourceGain(amount, resourceType, tronResources);
    const reduction = Math.min(gain !== null ? Math.round(gain) : 0, currentResource);

    const newResource = new BigNumber(currentResource).minus(reduction).toNumber();

    return (
        <Row justifyContent="space-between" alignItems="center">
            <Text typographyStyle="body-md">
                <Translation id="TR_EARN_TRON_RESOURCE_REDUCTION" />
            </Text>
            <Column alignItems="flex-end" gap={2}>
                <Text
                    typographyStyle="body-md"
                    data-testid="@staking/tron-unstake/resource-reduction"
                >
                    <TronResourceAmount resourceType={resourceType} count={reduction} isReduction />
                </Text>
                <Text
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                    data-testid="@staking/tron-unstake/resource-change"
                >
                    <HiddenNumericalValue value={`${currentResource} → ${newResource}`} />
                </Text>
            </Column>
        </Row>
    );
};
