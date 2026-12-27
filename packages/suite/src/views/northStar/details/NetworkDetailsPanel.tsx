import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Column, Divider, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { BitcoinAddressTypes } from './BitcoinAddressTypes';
import { HideNetworkSection } from './HideNetworkSection';
import { NetworkAccountDetails } from './NetworkAccountDetails';
import { NetworkLinks } from './NetworkLinks';
import {
    type DetailsRootState,
    selectMultichainAccountNetworks,
    selectMultichainNetworkAccounts,
} from './detailsSelectors';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';
import { northStarActions } from '../state/northStarSlice';

type NetworkDetailsPanelProps = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    onClose: () => void;
};

/**
 * The settings of one network inside a multi-chain account. It is one level deeper than account
 * or asset details, so Back returns to whichever of them opened it.
 */
export const NetworkDetailsPanel = ({
    multichainAccountId,
    networkSymbol,
    onClose,
}: NetworkDetailsPanelProps) => {
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const accounts = useSelector((state: DetailsRootState) =>
        selectMultichainNetworkAccounts(state, multichainAccountId, networkSymbol),
    );
    const networks = useSelector((state: DetailsRootState) =>
        selectMultichainAccountNetworks(state, multichainAccountId),
    );
    const { dispatch } = useServices(injectDispatch);

    const network = networks.find(entry => entry.networkSymbol === networkSymbol);
    const shownNetworkCount = networks.filter(({ isHidden }) => !isHidden).length;
    const failedAccount = accounts.find(account => account.failed === true);
    const isBitcoinLike = accounts.some(account => account.networkType === 'bitcoin');
    const hasFunds =
        multichainAccount?.assets.some(
            asset => asset.networkSymbol === networkSymbol && asset.amount !== '0',
        ) ?? false;

    return (
        <SidePanelFrame
            shouldFocusOnOpen
            title={
                <Translation
                    id="TR_NS_NETWORK_TITLE"
                    values={{ network: getNetwork(networkSymbol).name }}
                />
            }
            onClose={onClose}
            onBack={() => dispatch(northStarActions.setSidePanelNetwork(undefined))}
            data-testid="@north-star/network-details"
        >
            {failedAccount !== undefined && (
                <Paragraph typographyStyle="body-sm" color="contentCritical">
                    <Translation id="TR_NS_NETWORK_FAILED" />
                </Paragraph>
            )}
            <Column gap={20} alignItems="stretch" hasDivider>
                {accounts.map(account => (
                    <NetworkAccountDetails key={account.key} account={account} />
                ))}
            </Column>
            {isBitcoinLike && multichainAccount !== undefined && (
                <>
                    <Divider margin={0} />
                    <BitcoinAddressTypes
                        multichainAccountId={multichainAccountId}
                        accounts={accounts}
                        disabledAccountTypes={multichainAccount.disabledAccountTypes}
                    />
                </>
            )}
            <Divider margin={0} />
            <NetworkLinks networkSymbol={networkSymbol} accounts={accounts} />
            {multichainAccount !== undefined && network !== undefined && (
                <>
                    <Divider margin={0} />
                    <HideNetworkSection
                        multichainAccountId={multichainAccountId}
                        accountIndex={multichainAccount.index}
                        networkSymbol={networkSymbol}
                        hiddenNetworkSymbols={multichainAccount.hiddenNetworkSymbols}
                        isHidden={network.isHidden}
                        hasFunds={hasFunds}
                        isLastShownNetwork={!network.isHidden && shownNetworkCount <= 1}
                    />
                </>
            )}
        </SidePanelFrame>
    );
};
