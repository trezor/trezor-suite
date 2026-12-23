import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Column, Paragraph, Row, TextButton } from '@trezor/components';

import { NewAccountButton } from './NewAccountButton';
import { MultichainAssetRow } from '../common/MultichainAssetRow';
import { SectionHeading } from '../common/SectionHeading';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { useSidePanel } from '../sidePanel/useSidePanel';

type HomeSingleAccountProps = {
    multichainAccountId: MultichainAccountId;
};

/** With one account there is no account level to show: Home lists its assets directly. */
export const HomeSingleAccount = ({ multichainAccountId }: HomeSingleAccountProps) => {
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const { openSidePanel } = useSidePanel();

    if (account === undefined) {
        return null;
    }

    return (
        <Column gap={8} alignItems="stretch" data-testid="@north-star/home/single-account">
            <SectionHeading
                count={account.assets.length}
                action={
                    <Row gap={16}>
                        <TextButton
                            onClick={() =>
                                openSidePanel({ kind: 'account-details', multichainAccountId })
                            }
                            data-testid="@north-star/home/account-details"
                        >
                            <Translation id="TR_NS_ACCOUNT_DETAILS" />
                        </TextButton>
                        <NewAccountButton />
                    </Row>
                }
            >
                <Translation id="TR_NS_ASSETS" />
            </SectionHeading>
            {account.assets.length === 0 ? (
                <Paragraph typographyStyle="body-md" color="contentSecondary">
                    <Translation id="TR_NS_EMPTY_WALLET" />
                </Paragraph>
            ) : (
                <Column alignItems="stretch">
                    {account.assets.map(({ key }) => (
                        <MultichainAssetRow key={key} assetKey={key} />
                    ))}
                </Column>
            )}
        </Column>
    );
};
