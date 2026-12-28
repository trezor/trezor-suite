import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Divider } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountDetailsHeader } from './AccountDetailsHeader';
import { AccountNetworksSection } from './AccountNetworksSection';
import { ArchiveAccountSection } from './ArchiveAccountSection';
import { NetworkDetailsPanel } from './NetworkDetailsPanel';
import { type DetailsRootState, selectMultichainAccountNetworks } from './detailsSelectors';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';
import { NotInWalletState } from '../status/NotInWalletState';

type AccountDetailsPanelProps = {
    multichainAccountId: MultichainAccountId;
    networkSymbol?: NetworkSymbol;
    onClose: () => void;
};

/** Name, networks and archiving of one multi-chain account. A network opens one level deeper. */
export const AccountDetailsPanel = ({
    multichainAccountId,
    networkSymbol,
    onClose,
}: AccountDetailsPanelProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const networkCount = useSelector(
        (state: DetailsRootState) =>
            selectMultichainAccountNetworks(state, multichainAccountId).filter(
                ({ isHidden }) => !isHidden,
            ).length,
    );

    if (networkSymbol !== undefined) {
        return (
            <NetworkDetailsPanel
                multichainAccountId={multichainAccountId}
                networkSymbol={networkSymbol}
                onClose={onClose}
            />
        );
    }

    return (
        <SidePanelFrame
            shouldFocusOnOpen
            title={<Translation id="TR_NS_ACCOUNT_DETAILS" />}
            onClose={onClose}
            data-testid="@north-star/account-details"
        >
            {account === undefined ? (
                <NotInWalletState subject="account" placement="panel" />
            ) : (
                <>
                    <AccountDetailsHeader
                        multichainAccountId={multichainAccountId}
                        name={account.name}
                        icon={account.icon}
                        colour={account.colour}
                        number={account.number}
                        networkCount={networkCount}
                    />
                    <Divider margin={0} />
                    <AccountNetworksSection multichainAccountId={multichainAccountId} />
                    <Divider margin={0} />
                    <ArchiveAccountSection
                        multichainAccountId={multichainAccountId}
                        accountIndex={account.index}
                        isMainAccount={account.index === 0}
                        onArchived={onClose}
                    />
                </>
            )}
        </SidePanelFrame>
    );
};
