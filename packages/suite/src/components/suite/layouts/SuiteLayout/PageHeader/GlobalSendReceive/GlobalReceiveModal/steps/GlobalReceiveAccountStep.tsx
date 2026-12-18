import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type TradingAssetOption } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { CardList, Column, Modal, Text } from '@trezor/components';

import { GlobalSendReceiveAssetDescription } from '../../components/GlobalSendReceiveAssetDescription';
import { GlobalReceiveAccountListItem } from '../components/GlobalReceiveAccountListItem';
import { GLOBAL_RECEIVE_MODAL_HEIGHT } from '../constants';

type GlobalReceiveAccountStepProps = {
    accounts: Account[];
    heading: ReactNode;
    asset: TradingAssetOption | undefined;
    onAccountClick: (account: Account) => void;
    onBack?: () => void;
    onCancel: () => void;
};

export const GlobalReceiveAccountStep = ({
    accounts,
    heading,
    asset,
    onAccountClick,
    onBack,
    onCancel,
}: GlobalReceiveAccountStepProps) => (
    <Modal
        width={600}
        heading={heading}
        description={<GlobalSendReceiveAssetDescription asset={asset} />}
        onBackClick={onBack}
        onCancel={onCancel}
        maxHeight={GLOBAL_RECEIVE_MODAL_HEIGHT}
        data-testid="@global-receive/modal"
    >
        <Column gap={8}>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id="TR_GLOBAL_RECEIVE_SELECT_ACCOUNT" />
            </Text>
            <CardList>
                {accounts.map(account => (
                    <GlobalReceiveAccountListItem
                        key={account.key}
                        account={account}
                        asset={asset}
                        iconSize={24}
                        onClick={onAccountClick}
                        variant="card"
                    />
                ))}
            </CardList>
        </Column>
    </Modal>
);
