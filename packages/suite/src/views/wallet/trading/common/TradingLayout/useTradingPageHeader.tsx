import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { type Route, gotoThunk, selectRouteName, selectSettingsBackRoute } from '@suite/router';
import { leaveTradingFlowThunk } from '@suite/trading';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectTradingActiveSection } from '@suite-common/trading';
import { Box, Button, IconButton, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretLeftIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { PageHeader } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader';
import { BasicName } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageNames/BasicName';
import { useLayout } from '#src/hooks/suite/useLayout';
import { useSelector } from '#src/hooks/suite/useSelector';
import { TradingTransactionsExportButton } from '#src/views/wallet/trading/common/TradingTransactions/TradingTransactionsExportButton';

import {
    getBackRoute,
    getTradingHeaderTitle,
    isTradingTopLevelRoute,
    isTradingTransactionsRoute,
} from './tradingPageHeaderUtils';

type TradingPageHeaderProps = {
    title: TranslationKey;
};

const TradingPageHeader = ({ title }: TradingPageHeaderProps) => {
    const { dispatch } = useServices(injectDispatch);
    const currentRouteName = useSelector(selectRouteName);
    const previousRoute = useSelector(selectSettingsBackRoute);
    const activeSection = useSelector(selectTradingActiveSection);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const isTopLevelRoute = isTradingTopLevelRoute(currentRouteName);
    const isTransactionsRoute = isTradingTransactionsRoute(currentRouteName);

    const goToRoute = (route: Route['name']) => () => {
        dispatch(gotoThunk({ routeName: route, preserveParams: true }));
    };

    const goBack = () => {
        const backRoute = getBackRoute(currentRouteName, previousRoute.name, activeSection);
        const fallback = { routeName: backRoute, preserveParams: true };

        if (isTradingTopLevelRoute(backRoute)) {
            dispatch(leaveTradingFlowThunk({ fallback }));
        } else {
            dispatch(gotoThunk(fallback));
        }
    };

    return (
        <PageHeader>
            <Row width="100%" gap={16}>
                {!isTopLevelRoute && (
                    <IconButton
                        icon={CaretLeftIcon}
                        intent="neutral"
                        priority="secondary"
                        size="large"
                        onClick={goBack}
                        data-testid="@account-subpage/back"
                        tooltip={{ content: <Translation id="TR_BACK" /> }}
                    />
                )}
                <BasicName data-testid="@trading/page-header/title">
                    <Translation id={title} />
                </BasicName>
                {isTopLevelRoute && (
                    <Box margin={{ left: 'auto' }}>
                        <Button
                            intent="neutral"
                            priority="secondary"
                            margin={{ left: 'auto' }}
                            onClick={goToRoute('wallet-trading-transactions')}
                            data-testid="@trading/menu/wallet-trading-transactions"
                        >
                            <Translation id="TR_TRADING_LAST_TRANSACTIONS" />
                        </Button>
                    </Box>
                )}
                {isTransactionsRoute && (
                    <Box margin={{ left: 'auto' }}>
                        <TradingTransactionsExportButton deviceKey={selectedDeviceKey} />
                    </Box>
                )}
            </Row>
        </PageHeader>
    );
};

export const useTradingPageHeader = () => {
    const { translationString } = useTranslation();
    const currentRouteName = useSelector(selectRouteName);

    const title = getTradingHeaderTitle(currentRouteName);
    const pageTitle = `Trezor Suite | ${translationString(title)}`;

    useLayout(pageTitle, <TradingPageHeader title={title} />);
};
