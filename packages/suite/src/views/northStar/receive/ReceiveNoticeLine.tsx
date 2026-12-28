import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type Network, getNetwork } from '@suite-common/wallet-config';
import { getAccountTypeName } from '@suite-common/wallet-utils';
import { Banner, Paragraph } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { type ReceiveNotice } from './receiveNotices';

type ReceiveNoticeLineProps = {
    notice: ReceiveNotice;
    network: Network;
    /** The asset's symbol as Suite shows it. */
    symbol: ReactNode;
};

/** One thing to know before handing out the address, in plain words. */
export const ReceiveNoticeLine = ({ notice, network, symbol }: ReceiveNoticeLineProps) => {
    switch (notice.kind) {
        case 'onlyThisNetwork':
            return (
                <Banner
                    intent="info"
                    description={
                        <Translation
                            id="TR_NS_RECEIVE_ONLY_THIS_NETWORK"
                            values={{ network: network.name, symbol }}
                        />
                    }
                    data-testid="@north-star/receive/notice/network"
                />
            );
        case 'alsoOnOtherNetworks':
            return (
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation
                        id="TR_NS_RECEIVE_ALSO_ON"
                        values={{
                            symbol,
                            networks: notice.networkSymbols
                                .map(networkSymbol => getNetwork(networkSymbol).name)
                                .join(', '),
                        }}
                    />
                </Paragraph>
            );
        case 'addressType': {
            const typeName = getAccountTypeName({
                accountType: notice.accountType,
                networkType: network.networkType,
                path: notice.path,
            });

            return typeName === null ? null : (
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation
                        id="TR_NS_RECEIVE_ADDRESS_TYPE"
                        values={{ type: <Translation id={typeName} /> }}
                    />
                </Paragraph>
            );
        }
        case 'trustlineMissing':
            // This one stops the step, so it is read out as an alert.
            return (
                <div role="alert">
                    <Banner
                        intent="warning"
                        description={
                            <Translation
                                id="TR_NS_RECEIVE_TRUSTLINE_MISSING"
                                values={{ symbol, network: network.name }}
                            />
                        }
                        data-testid="@north-star/receive/notice/trustline"
                    />
                </div>
            );
        case 'activationMinimum':
            return (
                <Banner
                    intent="warning"
                    description={
                        <Translation
                            id="TR_NS_RECEIVE_ACTIVATION_MINIMUM"
                            values={{
                                network: network.name,
                                amount: notice.amount,
                                symbol: network.displaySymbol,
                            }}
                        />
                    }
                    data-testid="@north-star/receive/notice/activation"
                />
            );
        default:
            return exhaustive(notice);
    }
};
