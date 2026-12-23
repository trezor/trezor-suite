import { useSelector } from 'react-redux';

import { AssetFiatValue } from '@suite/assets';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { GhostContainer, Row, Text } from '@trezor/components';

import { MultichainAccountTile } from './MultichainAccountTile';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type AccountChoiceRowProps = {
    multichainAccountId: MultichainAccountId;
    onClick: () => void;
    'data-testid'?: string;
};

/** A multi-chain account as one line to pick from: tile, name, total. */
export const AccountChoiceRow = ({
    multichainAccountId,
    onClick,
    'data-testid': dataTest,
}: AccountChoiceRowProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );

    if (account === undefined) {
        return null;
    }

    return (
        <GhostContainer
            width="100%"
            borderRadius={10}
            padding={{ vertical: 12, horizontal: 8 }}
            onClick={onClick}
            data-testid={dataTest}
        >
            <Row gap={12} justifyContent="space-between">
                <Row gap={12} minWidth={0}>
                    <MultichainAccountTile icon={account.icon} colour={account.colour} />
                    <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                        {account.name}
                    </Text>
                </Row>
                <Text typographyStyle="body-md">
                    <AssetFiatValue amount={asBaseCurrencyAmount(account.totals.fiatValue)} />
                </Text>
            </Row>
        </GhostContainer>
    );
};
