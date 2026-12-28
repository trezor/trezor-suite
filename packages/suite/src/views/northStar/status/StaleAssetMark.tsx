import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Icon, Tooltip } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type WalletStatusRootState, selectIsNetworkDown } from './walletStatusSelectors';

const Mark = styled.span`
    display: inline-flex;
    flex: none;
`;

type StaleAssetMarkProps = {
    networkSymbol: NetworkSymbol;
};

/**
 * A small warning next to a balance whose network does not answer, so a number that may be out
 * of date does not look current. It renders nothing while the network is fine.
 */
export const StaleAssetMark = ({ networkSymbol }: StaleAssetMarkProps) => {
    const isStale = useSelector((state: WalletStatusRootState) =>
        selectIsNetworkDown(state, networkSymbol),
    );
    const { translationString } = useTranslation();

    if (!isStale) {
        return null;
    }

    const label = translationString('TR_NS_STATUS_STALE_ASSET', {
        network: getNetwork(networkSymbol).name,
    });

    return (
        <Tooltip content={label}>
            <Mark role="img" aria-label={label} data-testid="@north-star/stale-asset">
                <Icon as={WarningIcon} size={16} intent="warning" />
            </Mark>
        </Tooltip>
    );
};
