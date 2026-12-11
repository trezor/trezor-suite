import React from 'react';
import { useSelector } from 'react-redux';

import { injectQueryClient, tradingQueryKeys } from '@suite-common/react-query';
import { type TradeServerEnvironment, tradeApi } from '@suite-common/trading';
import { Select, type SelectItemType } from '@suite-native/atoms';
import { selectTradingEnvironment, tradingActions } from '@suite-native/trading-shared';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

const tradingEnvironmentItems: SelectItemType<TradeServerEnvironment>[] = Object.keys(
    tradeApi.SERVERS,
).map(env => ({
    value: env as TradeServerEnvironment,
    label: env,
}));

export const TradingEnvironmentSelect = () => {
    const selectedTradingEnvironment = useSelector(selectTradingEnvironment);
    const { dispatch, queryClient } = useServices(injectDispatch, injectQueryClient);

    const handleSelectEnvironment = (environment: TradeServerEnvironment) => {
        queryClient.cancelQueries({ queryKey: tradingQueryKeys.all() });
        dispatch(tradingActions.setTradingEnvironment(environment));
        queryClient.resetQueries({ queryKey: tradingQueryKeys.all() });
    };

    return (
        <Select<TradeServerEnvironment>
            title="Environment"
            items={tradingEnvironmentItems}
            value={selectedTradingEnvironment}
            onSelectItem={handleSelectEnvironment}
            labelType="innerLabel"
        />
    );
};
