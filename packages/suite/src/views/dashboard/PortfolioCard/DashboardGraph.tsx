import { memo, useCallback, useEffect, useState } from 'react';

import { getUnixTime } from 'date-fns';
import styled from 'styled-components';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { calcTicks, calcTicksFromData } from '@suite-common/suite-utils';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO } from '@suite-common/wallet-utils';
import { Box, Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { RepeatIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { typography } from '@trezor/theme';

import { updateGraphDataThunk } from '#src/actions/wallet/graphActions';
import { TransactionsGraphLoader } from '#src/components/suite/graph/TransactionsGraph/TransactionsGraphLoader';
import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectGraph,
    selectGraphError,
    selectGraphSelectedRange,
    selectIsGraphLoading,
} from '#src/selectors/wallet/graphSelectors';
import { type AggregatedDashboardHistory } from '#src/types/wallet/graph';
import { getMinMaxValueFromData } from '#src/utils/wallet/graph/utils';
import { prepareGraphDataAsync } from '#src/utils/wallet/graph/utilsWorker';

const Wrapper = styled.div`
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
`;

const GraphWrapper = styled(HiddenPlaceholder)`
    display: flex;
    flex: 1 1 auto;
    height: 320px;
`;

const ErrorMessage = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 20px;
    align-items: center;
    justify-content: center;
    color: ${({ theme }) => theme.contentSecondary};
    ${typography['body-sm']}
    text-align: center;
`;

type DashboardGraphProps = {
    accounts: Account[];
    deviceKey: DeviceKey | undefined;
};

export const DashboardGraph = memo(({ accounts, deviceKey }: DashboardGraphProps) => {
    const graph = useSelector(selectGraph);
    const selectedRange = useSelector(selectGraphSelectedRange);
    const graphError = useSelector(selectGraphError);
    const isGraphLoading = useSelector(selectIsGraphLoading);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const { dispatch } = useServices(injectDispatch);

    const [data, setData] = useState<AggregatedDashboardHistory[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [xTicks, setXticks] = useState<number[]>([]);

    const selectedDeviceState = selectedDevice?.state?.staticSessionId;
    const failedAccounts = graphError?.filter(a => a.deviceState === selectedDeviceState);
    const allFailed =
        failedAccounts !== undefined &&
        accounts.every(a => failedAccounts.some(fa => fa.descriptor === a.descriptor));

    const onRefresh = useCallback(
        () => dispatch(updateGraphDataThunk({ accounts })).unwrap(),
        [accounts, dispatch],
    );

    const receivedValueFn = useCallback(
        (sourceData: AggregatedDashboardHistory) => sourceData.receivedFiat[baseCurrencyCode],
        [baseCurrencyCode],
    );

    const sentValueFn = useCallback(
        (sourceData: AggregatedDashboardHistory) => sourceData.sentFiat[baseCurrencyCode],
        [baseCurrencyCode],
    );

    const balanceValueFn = useCallback(
        (sourceData: AggregatedDashboardHistory) => sourceData.balanceFiat?.[baseCurrencyCode],
        [baseCurrencyCode],
    );

    const minMaxValues = getMinMaxValueFromData(
        data,
        'dashboard',
        sentValueFn,
        receivedValueFn,
        () => BASE_CURRENCY_ZERO,
    );

    useEffect(() => {
        if (!isGraphLoading) {
            setIsProcessing(true);

            prepareGraphDataAsync({ graph, deviceState: selectedDeviceState }).then(
                aggregatedData => {
                    const graphTicks =
                        selectedRange.label === 'all'
                            ? calcTicksFromData(aggregatedData).map(getUnixTime)
                            : calcTicks(selectedRange.startDate, selectedRange.endDate).map(
                                  getUnixTime,
                              );

                    setData(aggregatedData);
                    setXticks(graphTicks);
                    setIsProcessing(false);
                },
            );
        }
    }, [graph, isGraphLoading, selectedRange, selectedDeviceState]);

    return (
        <Wrapper data-testid="@dashboard/graph">
            <GraphWrapper>
                {allFailed ? (
                    <ErrorMessage>
                        <Translation id="TR_COULD_NOT_RETRIEVE_DATA" />
                        <Button
                            onClick={onRefresh}
                            iconLeft={RepeatIcon}
                            intent="neutral"
                            priority="secondary"
                        >
                            <Translation id="TR_RETRY" />
                        </Button>
                    </ErrorMessage>
                ) : (
                    <Box width="100%" height="100%">
                        <TransactionsGraphLoader
                            variant="all-assets"
                            onRefresh={onRefresh}
                            isLoading={isGraphLoading || isProcessing}
                            localCurrency={baseCurrencyCode}
                            xTicks={xTicks}
                            minMaxValues={[minMaxValues[0].toNumber(), minMaxValues[1].toNumber()]}
                            data={data}
                            selectedRange={selectedRange}
                            receivedValueFn={receivedValueFn}
                            sentValueFn={sentValueFn}
                            balanceValueFn={balanceValueFn}
                        />
                    </Box>
                )}
            </GraphWrapper>
        </Wrapper>
    );
});
