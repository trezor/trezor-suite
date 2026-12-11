import { selectTradeServerEnvironment, suiteSettingsActions } from '@suite/settings';
import { injectQueryClient, tradingQueryKeys } from '@suite-common/react-query';
import { type TradeServerEnvironment, tradeApi } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

export const TradeApi = () => {
    const tradeServerEnvironment = useSelector(selectTradeServerEnvironment);
    const { dispatch, queryClient } = useServices(injectDispatch, injectQueryClient);

    const tradeApiServerOptions = Object.entries(tradeApi.SERVERS).map(([environment, server]) => ({
        label: server,
        value: environment as TradeServerEnvironment,
    }));
    const selectedTradeApiServer =
        tradeApiServerOptions.find(s => s.value === tradeServerEnvironment) ||
        tradeApiServerOptions[0];

    const handleChange = (item: { value: TradeServerEnvironment; label: string }) => {
        queryClient.cancelQueries({ queryKey: tradingQueryKeys.all() });
        dispatch(suiteSettingsActions.setDebugMode({ tradeServerEnvironment: item.value }));
        queryClient.resetQueries({ queryKey: tradingQueryKeys.all() });
    };

    return (
        <SectionItem
            title="API server"
            description="Set the server url for buy and exchange features"
            actions={
                <SectionItem.Select
                    onChange={handleChange}
                    value={selectedTradeApiServer}
                    options={tradeApiServerOptions}
                />
            }
        />
    );
};
