import styled from 'styled-components';

import { type TransactionDisplayAsset } from '@suite-common/wallet-core';
import { Icon } from '@trezor/components';
import { CoinVerticalFilledIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

const LOGO_SIZE = 16;
const RING_SIZE = 22;
const CIRCLE_OVERLAP = 6;

// The ring has the colour of the card the row sits on, so the badge reads as cut out of the circle.
const Ring = styled.div`
    position: absolute;
    right: -${CIRCLE_OVERLAP}px;
    bottom: -${CIRCLE_OVERLAP}px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: ${RING_SIZE}px;
    height: ${RING_SIZE}px;
    border-radius: 50%;
    background: ${({ theme }) => theme.surfaceFillRaised};
`;

type TransactionAssetBadgeProps = {
    asset: TransactionDisplayAsset;
};

export const TransactionAssetBadge = ({ asset }: TransactionAssetBadgeProps) => (
    <Ring data-testid="@transaction-icon/asset-badge">
        <TokenIcon
            networkSymbol={asset.networkSymbol}
            contractAddress={asset.contractAddress}
            size={LOGO_SIZE}
            // Shows the coin a network settles in (ETH on Base). The badge is too small for the
            // network icon TokenIcon would otherwise add to it.
            showNetworkIcon
            isBordered={false}
            // The badge is always a logo: a token without one gets a generic token icon, never
            // the initial of its symbol.
            fallbackIcon={
                <Icon
                    as={CoinVerticalFilledIcon}
                    size={LOGO_SIZE}
                    intent="neutral"
                    priority="secondary"
                    data-testid="@transaction-icon/asset-badge/generic"
                />
            }
        />
    </Ring>
);
