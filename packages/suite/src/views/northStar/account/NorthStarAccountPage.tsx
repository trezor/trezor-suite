import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type RouterRootState, selectRouterParams } from '@suite/router';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { Button, Column, Paragraph, Row, Text, TextButton } from '@trezor/components';
import { ArrowDownIcon } from '@trezor/icons';

import { ActionButtons } from '../actions/ActionButtons';
import { useRequestFlow } from '../actions/useRequestFlow';
import { BalanceSummary } from '../common/BalanceSummary';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import { MultichainAssetRow } from '../common/MultichainAssetRow';
import { SectionHeading } from '../common/SectionHeading';
import { RecentTransactions } from '../history/RecentTransactions';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { getMultichainAccountId } from '../multichainAccounts/multichainAccountUtils';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { useSidePanel } from '../sidePanel/useSidePanel';

const ACTIVITY_LIMIT = 6;

/** One multi-chain account: its balance, the four actions, every asset and the latest activity. */
export const NorthStarAccountPage = () => {
    const params = useSelector((state: RouterRootState) => selectRouterParams(state));
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const accountNumber =
        params !== undefined && 'accountNumber' in params ? params.accountNumber : undefined;
    const multichainAccountId =
        deviceState === null || typeof accountNumber !== 'number'
            ? undefined
            : getMultichainAccountId(deviceState, accountNumber - 1);
    const account = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const { openSidePanel } = useSidePanel();
    const { openHistoryForAccount } = useNorthStarNavigation();
    const requestFlow = useRequestFlow();

    if (account === undefined || account.isArchived) {
        return (
            <Paragraph typographyStyle="body-md" color="contentSecondary">
                <Translation id="TR_NS_ACCOUNT_NOT_FOUND" />
            </Paragraph>
        );
    }

    const isEmpty = account.assets.length === 0;

    return (
        <Column gap={32} alignItems="stretch" data-testid="@north-star/account-page">
            <Row justifyContent="space-between" gap={16} alignItems="flex-start">
                <Row gap={16} minWidth={0}>
                    <MultichainAccountTile icon={account.icon} colour={account.colour} size={48} />
                    <Column alignItems="flex-start" minWidth={0}>
                        <Text
                            as="h1"
                            typographyStyle="headline-sm"
                            margin={{ top: 0, bottom: 0 }}
                            ellipsisLineCount={1}
                        >
                            {account.name}
                        </Text>
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            <Translation
                                id="TR_NS_ASSET_COUNT"
                                values={{ count: account.assets.length }}
                            />
                        </Text>
                    </Column>
                </Row>
                <Button
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    onClick={() =>
                        openSidePanel({ kind: 'account-details', multichainAccountId: account.id })
                    }
                    data-testid="@north-star/account-page/details"
                >
                    <Translation id="TR_NS_ACCOUNT_DETAILS" />
                </Button>
            </Row>
            <Column gap={24} alignItems="flex-start">
                <BalanceSummary
                    label={<Translation id="TR_NS_ACCOUNT_BALANCE" />}
                    fiatValue={account.totals.fiatValue}
                    weekChange={account.totals.weekChange}
                    weekChangePercent={account.totals.weekChangePercent}
                    data-testid="@north-star/account-page/balance"
                />
                <ActionButtons multichainAccountId={account.id} />
            </Column>
            {isEmpty ? (
                <Column gap={16} alignItems="flex-start">
                    <Paragraph typographyStyle="body-md" color="contentSecondary">
                        <Translation id="TR_NS_EMPTY_ACCOUNT" values={{ name: account.name }} />
                    </Paragraph>
                    <Button
                        iconLeft={ArrowDownIcon}
                        onClick={() =>
                            requestFlow({ kind: 'receive', multichainAccountId: account.id })
                        }
                    >
                        <Translation id="TR_NS_RECEIVE" />
                    </Button>
                </Column>
            ) : (
                <>
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading count={account.assets.length}>
                            <Translation id="TR_NS_ASSETS" />
                        </SectionHeading>
                        {/* Every asset, with no "show more": this is the account's full list. */}
                        <Column alignItems="stretch">
                            {account.assets.map(({ key }) => (
                                <MultichainAssetRow key={key} assetKey={key} />
                            ))}
                        </Column>
                    </Column>
                    <Column gap={8} alignItems="stretch">
                        <SectionHeading
                            action={
                                <TextButton
                                    onClick={() => openHistoryForAccount(account.id)}
                                    data-testid="@north-star/account-page/see-all"
                                >
                                    <Translation id="TR_NS_SEE_ALL" />
                                </TextButton>
                            }
                        >
                            <Translation id="TR_NS_ACTIVITY" />
                        </SectionHeading>
                        <RecentTransactions
                            key={account.accountKeys.join('|')}
                            accountKeys={account.accountKeys}
                            limit={ACTIVITY_LIMIT}
                        />
                    </Column>
                </>
            )}
        </Column>
    );
};
