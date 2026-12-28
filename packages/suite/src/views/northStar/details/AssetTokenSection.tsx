import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceRootState } from '@suite-common/device';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type ExplorerState,
    selectDeviceAccounts,
    selectExplorer,
} from '@suite-common/wallet-core';
import { getTokenExplorerUrl } from '@suite-common/wallet-utils';
import { Button, Column, Paragraph, Row, TextButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { CopyButton } from './CopyButton';
import { DetailsRow } from './DetailsRow';
import { DetailsSection } from './DetailsSection';
import { useDetailsToast } from './useDetailsToast';

type AssetTokenSectionProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress;
    /** A hidden token is no longer among the account's assets, so the panel says so itself. */
    isHidden: boolean;
};

/** The contract behind a token, with Suite's warning, and the switch that hides or shows it. */
export const AssetTokenSection = ({
    networkSymbol,
    contractAddress,
    isHidden: isInitiallyHidden,
}: AssetTokenSectionProps) => {
    const explorer = useSelector((state: ExplorerState) => selectExplorer(state, networkSymbol));
    const tokenInfo = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceAccounts(state)
            .filter(account => account.symbol === networkSymbol)
            .flatMap(account => account.tokens ?? [])
            .find(token => token.contract.toLowerCase() === contractAddress.toLowerCase()),
    );
    const [isHidden, setIsHidden] = useState(isInitiallyHidden);
    const [lastListedAsHidden, setLastListedAsHidden] = useState(isInitiallyHidden);

    // "Undo" in the toast shows the token again from outside this panel.
    if (isInitiallyHidden !== lastListedAsHidden) {
        setLastListedAsHidden(isInitiallyHidden);
        setIsHidden(isInitiallyHidden);
    }
    const { dispatch } = useServices(injectDispatch);
    const showToast = useDetailsToast();

    // The explorer link depends on the token's standard, which only the account's own record of
    // the token carries.
    const explorerUrl =
        explorer === undefined || tokenInfo === undefined
            ? undefined
            : getTokenExplorerUrl(explorer, getNetwork(networkSymbol).networkType, tokenInfo);

    const toggleHidden = () => {
        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol: networkSymbol,
                contractAddress,
                status: isHidden ? TokenManagementAction.SHOW : TokenManagementAction.HIDE,
                type: DefinitionType.COIN,
            }),
        );

        if (isHidden) {
            showToast('TR_NS_TOKEN_SHOWN');
        } else {
            showToast('TR_NS_TOKEN_HIDDEN', { kind: 'show-token', networkSymbol, contractAddress });
        }

        setIsHidden(!isHidden);
    };

    return (
        <DetailsSection
            title={<Translation id="TR_NS_TOKEN" />}
            data-testid="@north-star/asset-details/token"
        >
            <Column gap={12} alignItems="stretch">
                <DetailsRow label={<Translation id="TR_NS_CONTRACT_ADDRESS" />}>
                    <Row gap={4} justifyContent="flex-end" alignItems="flex-start">
                        {contractAddress}
                        <CopyButton
                            value={contractAddress}
                            data-testid="@north-star/asset-details/copy-contract"
                        />
                    </Row>
                </DetailsRow>
                <Paragraph typographyStyle="body-sm" color="contentCritical">
                    <Translation id="TR_COPY_ADDRESS_CONTRACT" />
                </Paragraph>
                <Row gap={16} justifyContent="space-between">
                    {explorerUrl !== undefined && (
                        <TextButton
                            href={explorerUrl}
                            target="_blank"
                            data-testid="@north-star/asset-details/explorer"
                        >
                            <Translation id="TR_VIEW_IN_EXPLORER" />
                        </TextButton>
                    )}
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        onClick={toggleHidden}
                        data-testid="@north-star/asset-details/toggle-token"
                    >
                        <Translation id={isHidden ? 'TR_NS_SHOW_TOKEN' : 'TR_NS_HIDE_TOKEN'} />
                    </Button>
                </Row>
            </Column>
        </DetailsSection>
    );
};
