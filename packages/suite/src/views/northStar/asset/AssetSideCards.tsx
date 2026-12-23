import { useEffect, useState } from 'react';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Box } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { FileTextIcon, RepeatIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { TradingFormEmbed } from '#src/views/wallet/trading/common/TradingFormEmbed/TradingFormEmbed';

import { AssetSideCard } from './AssetSideCard';
import { SidePanelContent } from '../sidePanel/SidePanelContent';
import { useCloseSidePanelOnEscape } from '../sidePanel/useCloseSidePanelOnEscape';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { northStarActions } from '../state/northStarSlice';

export const ASSET_SIDE_COLUMN_WIDTH = 380;

// The column follows the page down and never grows taller than what is on screen.
const Column = styled.aside`
    position: sticky;
    top: 0;
    display: flex;
    flex: 0 0 ${ASSET_SIDE_COLUMN_WIDTH}px;
    flex-direction: column;
    gap: 12px;
    width: ${ASSET_SIDE_COLUMN_WIDTH}px;
    max-height: calc(100dvh - 190px);
    align-self: flex-start;
`;

type AssetSideCardsProps = {
    /** The network account the swap starts from. */
    account: Account;
};

type OpenCard = 'swap' | 'details';

/**
 * The right column of the asset page. Swap is always there; opening a transaction or Asset
 * details adds a second card below it and folds Swap to a bar. Exactly one card is open, and a
 * transaction and Asset details share the second card, so one replaces the other.
 */
export const AssetSideCards = ({ account }: AssetSideCardsProps) => {
    const { sidePanel, closeSidePanel } = useSidePanel();
    const [openCard, setOpenCard] = useState<OpenCard>('swap');
    const { dispatch } = useServices(injectDispatch);

    const hasDetails = sidePanel !== null;

    // While this column is on the page, it shows what the layout's side panel would show.
    useEffect(() => {
        dispatch(northStarActions.setIsSidePanelHostedByPage(true));

        return () => {
            dispatch(northStarActions.setIsSidePanelHostedByPage(false));
        };
    }, [dispatch]);

    // Whatever is newly opened comes to the front; once it is closed, Swap opens again.
    useEffect(() => {
        setOpenCard(hasDetails ? 'details' : 'swap');
    }, [hasDetails, sidePanel]);

    useCloseSidePanelOnEscape({ isOpen: hasDetails, onClose: closeSidePanel });

    return (
        <Column data-testid="@north-star/asset-page/side">
            <AssetSideCard
                isOpen={openCard === 'swap'}
                icon={RepeatIcon}
                label={<Translation id="TR_NS_SWAP" />}
                onOpen={() => setOpenCard('swap')}
                data-testid="@north-star/asset-page/swap-card"
            >
                <Box padding={16}>
                    <TradingFormEmbed type="exchange" account={account} />
                </Box>
            </AssetSideCard>
            {sidePanel !== null && (
                <AssetSideCard
                    isOpen={openCard === 'details'}
                    icon={FileTextIcon}
                    label={
                        <Translation
                            id={
                                sidePanel.kind === 'transaction'
                                    ? 'TR_NS_TX_DETAILS'
                                    : 'TR_NS_ASSET_DETAILS'
                            }
                        />
                    }
                    onOpen={() => setOpenCard('details')}
                    data-testid="@north-star/asset-page/details-card"
                >
                    <SidePanelContent content={sidePanel} onClose={closeSidePanel} />
                </AssetSideCard>
            )}
        </Column>
    );
};
