import { Translation } from '@suite/intl';
import { getCallSourceName, selectConnectPopupCall } from '@suite-common/connect-popup';
import { CALL_SOURCE_WALLETCONNECT } from '@suite-common/connect-popup/src/connectPopupTypes';
import { Row, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { ConnectAppIcon } from './ConnectAppIcon';

type ConnectCallSourceProps = {
    'data-testid'?: string;
};

export const ConnectCallSource = ({ 'data-testid': dataTestId }: ConnectCallSourceProps = {}) => {
    const connectPopupCall = useSelector(selectConnectPopupCall);
    if (
        connectPopupCall?.state !== 'ongoing' &&
        connectPopupCall?.state !== 'call-error' &&
        connectPopupCall?.state !== 'address-confirmation' &&
        connectPopupCall?.state !== 'select-account' &&
        connectPopupCall?.state !== 'tx-simulation'
    )
        return null;

    return (
        <Row gap={8} alignItems="center">
            <ConnectAppIcon
                src={connectPopupCall.source?.manifest?.appIcon}
                size={20}
                type={
                    connectPopupCall.source?.type === CALL_SOURCE_WALLETCONNECT
                        ? 'walletConnect'
                        : 'trezorConnect'
                }
            />
            <Text
                data-testid={dataTestId}
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
            >
                <Translation id="TR_CONNECTED_TO" />
                {': '}
                <Text intent="neutral" overflowWrap="anywhere">
                    {getCallSourceName(connectPopupCall.source)}
                </Text>
                {connectPopupCall.source?.manifest?.appName && (
                    <Text intent="neutral" priority="secondary" overflowWrap="anywhere">
                        {' '}
                        {connectPopupCall.source.origin}
                    </Text>
                )}
            </Text>
        </Row>
    );
};
