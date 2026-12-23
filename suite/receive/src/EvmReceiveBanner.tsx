import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { isEvmAccountNetwork, selectEnabledSupportedNetworks } from '@suite-common/wallet-core';
import { Banner, Row, Tooltip } from '@trezor/components';
import { useNetworkIconOptions } from '@trezor/product-components';

export const EvmReceiveBanner = () => {
    const networks = useSelector(selectEnabledSupportedNetworks).filter(isEvmAccountNetwork);
    const options = useNetworkIconOptions({ networks, iconSize: 20 });

    return (
        <Banner
            icon
            intent="info"
            data-testid="@wallet/receive/evm-networks"
            title={<Translation id="TR_EVM_RECEIVE_NETWORKS" values={{ count: networks.length }} />}
            description={<Translation id="TR_EVM_RECEIVE_DESCRIPTION" />}
            rightContent={
                <Row gap={8} flexWrap="wrap">
                    {options.map(({ symbol, name, icon }) => (
                        <Tooltip key={symbol} content={name} tabIndex={0}>
                            {icon}
                        </Tooltip>
                    ))}
                </Row>
            }
        />
    );
};
