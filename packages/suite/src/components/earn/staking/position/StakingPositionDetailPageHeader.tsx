import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import { goBackThunk } from '@suite/router';
import { Button, Column, IconButton, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretLeftIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingRouteAccount } from '#src/components/earn/utils/useStakingRouteAccount';
import { PageHeader } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader';
import { useGuideOpenNode } from '#src/hooks/guide/useGuideOpenNode';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

import { getStakingGuideLink } from '../../utils/getStakingGuideLink';

export const StakingPositionDetailPageHeader = () => {
    const { dispatch } = useServices(injectDispatch);
    const { isBelowMobile } = useLayoutSize();
    const { openNodeById } = useGuideOpenNode();
    const { account } = useStakingRouteAccount();

    const moreInfoLink = getStakingGuideLink(account?.networkType);

    const onBackClick = () => {
        dispatch(goBackThunk({ fallback: { routeName: 'suite-earn' } }));
    };

    const onMoreInfoClick = () => {
        if (!moreInfoLink) return;

        openNodeById(moreInfoLink);
    };

    return (
        <PageHeader>
            <Row width="100%" gap={16} alignItems="center" justifyContent="space-between">
                <Row alignItems="center" gap={16}>
                    <IconButton
                        icon={CaretLeftIcon}
                        intent="neutral"
                        priority="secondary"
                        size="large"
                        onClick={onBackClick}
                        data-testid="@account-subpage/back"
                        tooltip={{ content: <Translation id="TR_BACK" /> }}
                    />

                    {account ? (
                        <Row alignItems="center" gap={12} overflow="hidden">
                            <TokenIcon networkSymbol={account.symbol} size={32} />

                            <Column gap={2} overflow="hidden">
                                <Text
                                    typographyStyle="body-md-strong"
                                    ellipsisLineCount={isBelowMobile ? 0 : 1}
                                >
                                    <Translation id="TR_EARN_STAKING" />
                                </Text>

                                <AccountLabel
                                    account={account}
                                    showAccountTypeBadge
                                    accountTypeBadgeSize="small"
                                    intent="neutral"
                                    priority="secondary"
                                    typographyStyle="body-sm"
                                />
                            </Column>
                        </Row>
                    ) : (
                        <Text typographyStyle="body-md-strong">
                            <Translation id="TR_EARN_STAKING" />
                        </Text>
                    )}
                </Row>

                {moreInfoLink && (
                    <Button intent="neutral" priority="secondary" onClick={onMoreInfoClick}>
                        <Translation id="TR_LEARN_MORE" />
                    </Button>
                )}
            </Row>
        </PageHeader>
    );
};
