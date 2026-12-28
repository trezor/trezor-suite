import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { AssetFiatValue } from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, useTranslation } from '@suite/intl';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Button, Column, Icon, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { TrendBadge } from '#src/components/suite/Ticker/TrendBadge';

import { MultichainAccountAssets } from './MultichainAccountAssets';
import { MultichainAccountRowMenu } from './MultichainAccountRowMenu';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import { NORTH_STAR_EASING } from '../layout/northStarLayoutConstants';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
    selectMultichainAccountIds,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import {
    type NorthStarRootState,
    northStarActions,
    selectIsAccountOpen,
} from '../state/northStarSlice';

const OPEN_MS = 260;
const CLOSE_MS = 200;
const TILE_SIZE = 40;
const OPEN_TILE_SIZE = 24;

// The row and its assets share one soft background while the account is open.
const Container = styled.div<{ $isOpen: boolean }>`
    border-radius: 16px;
    background: ${({ $isOpen, theme }) => ($isOpen ? theme.surfaceFillSunken : 'transparent')};

    @media (prefers-reduced-motion: no-preference) {
        transition: background ${({ $isOpen }) => ($isOpen ? OPEN_MS : CLOSE_MS)}ms
            ${NORTH_STAR_EASING};
    }
`;

const Header = styled.div`
    display: flex;
    align-items: center;
    gap: 12px;
    padding-right: 12px;
`;

const Toggle = styled.button`
    display: flex;
    flex: 1;
    align-items: center;
    gap: 12px;
    min-width: 0;
    min-height: 64px;
    padding: 12px 0 12px 12px;
    border: 0;
    border-radius: 16px;
    background: transparent;
    cursor: pointer;
    text-align: left;

    &:focus-visible {
        outline: 2px solid ${({ theme }) => theme.elementBorderFocusRing};
        outline-offset: -2px;
    }
`;

const Chevron = styled.span`
    display: flex;
    width: 32px;
    justify-content: center;
`;

// Animating the grid row from 0fr to 1fr opens the list to its own height without measuring it.
const Collapsible = styled.div<{ $isOpen: boolean }>`
    display: grid;
    grid-template-rows: ${({ $isOpen }) => ($isOpen ? '1fr' : '0fr')};

    @media (prefers-reduced-motion: no-preference) {
        transition: grid-template-rows ${({ $isOpen }) => ($isOpen ? OPEN_MS : CLOSE_MS)}ms
            ${NORTH_STAR_EASING};
    }
`;

const CollapsibleContent = styled.div`
    min-height: 0;
    overflow: hidden;
`;

// Assets line up with the account's icon above them.
const Assets = styled.div`
    padding: 0 0 8px 4px;
`;

type MultichainAccountRowProps = {
    multichainAccountId: MultichainAccountId;
};

/**
 * An account on Home. Closed it is one row; clicking it opens its assets in place. Several
 * accounts can be open at once, and "Open" leads to the account's page.
 */
export const MultichainAccountRow = ({ multichainAccountId }: MultichainAccountRowProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const isOpen = useSelector((state: NorthStarRootState) =>
        selectIsAccountOpen(state, multichainAccountId),
    );
    const hasSeveralAccounts = useSelector(
        (state: MultichainAccountsRootState) => selectMultichainAccountIds(state).length > 1,
    );
    // The assets stay mounted while the account closes, and are removed once it has: a closed
    // account must not leave rows behind for the keyboard or a screen reader to reach.
    const [areAssetsMounted, setAreAssetsMounted] = useState(isOpen);
    // The grid opens one frame after its content mounts, otherwise there is nothing to animate from.
    const [isExpanded, setIsExpanded] = useState(isOpen);
    const { dispatch } = useServices(injectDispatch);
    const { openAccount } = useNorthStarNavigation();
    const { translationString } = useTranslation();

    useEffect(() => {
        if (isOpen) {
            setAreAssetsMounted(true);
            const frame = requestAnimationFrame(() => setIsExpanded(true));

            return () => cancelAnimationFrame(frame);
        }

        setIsExpanded(false);
        const timeout = setTimeout(() => setAreAssetsMounted(false), CLOSE_MS);

        return () => clearTimeout(timeout);
    }, [isOpen]);

    if (account === undefined) {
        return null;
    }

    const assetCount = account.assets.length;
    const hasAssets = assetCount > 0;
    const tokenCount = hasAssets ? (
        <Translation id="TR_NS_ASSET_COUNT" values={{ count: assetCount }} />
    ) : (
        <Translation id="TR_NS_READY_TO_RECEIVE" />
    );
    const assetsId = `north-star-account-assets-${account.index}`;

    return (
        <Container $isOpen={isOpen} data-testid={`@north-star/account/${account.number}`}>
            <Header>
                <Toggle
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={assetsId}
                    onClick={() => dispatch(northStarActions.toggleAccountOpen(account.id))}
                    data-testid={`@north-star/account/${account.number}/toggle`}
                >
                    <MultichainAccountTile
                        icon={account.icon}
                        colour={account.colour}
                        size={isOpen ? OPEN_TILE_SIZE : TILE_SIZE}
                    />
                    <Column flex="1" minWidth={0} alignItems="flex-start">
                        <Row gap={6} width="100%" minWidth={0}>
                            <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                                {account.name}
                            </Text>
                            {isOpen && (
                                <Text
                                    typographyStyle="body-sm"
                                    color="contentSecondary"
                                    textWrap="nowrap"
                                >
                                    · {tokenCount}
                                </Text>
                            )}
                        </Row>
                        {!isOpen && (
                            <Text typographyStyle="body-sm" color="contentSecondary">
                                {tokenCount}
                            </Text>
                        )}
                    </Column>
                    <Column alignItems="flex-end">
                        <Text typographyStyle="body-md">
                            <AssetFiatValue
                                amount={asBaseCurrencyAmount(account.totals.fiatValue)}
                            />
                        </Text>
                        {!isOpen && hasAssets && account.totals.weekChangePercent !== undefined && (
                            <HiddenPlaceholder>
                                <TrendBadge
                                    valueInFraction={account.totals.weekChangePercent.toNumber()}
                                />
                            </HiddenPlaceholder>
                        )}
                    </Column>
                    {!isOpen && (
                        <Chevron>
                            <Icon
                                as={CaretDownIcon}
                                size={16}
                                intent="neutral"
                                priority="secondary"
                            />
                        </Chevron>
                    )}
                </Toggle>
                {isOpen && (
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        aria-label={translationString('TR_NS_OPEN_ACCOUNT', {
                            name: account.name,
                        })}
                        onClick={() => openAccount(account.id)}
                        data-testid={`@north-star/account/${account.number}/open`}
                    >
                        <Translation id="TR_NS_OPEN" />
                    </Button>
                )}
                <MultichainAccountRowMenu
                    multichainAccountId={account.id}
                    accountName={account.name}
                    accountNumber={account.number}
                    canMove={hasSeveralAccounts && hasAssets}
                />
            </Header>
            <Collapsible $isOpen={isExpanded} id={assetsId}>
                <CollapsibleContent>
                    {areAssetsMounted && (
                        <Assets>
                            <MultichainAccountAssets
                                assetKeys={account.assets.map(({ key }) => key)}
                            />
                        </Assets>
                    )}
                </CollapsibleContent>
            </Collapsible>
        </Container>
    );
};
