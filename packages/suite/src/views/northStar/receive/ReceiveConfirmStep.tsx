import { useId } from 'react';
import { useSelector } from 'react-redux';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Modal } from '@trezor/components';

import { ReceiveNoticeLine } from './ReceiveNoticeLine';
import { ReceiveStepBody } from './ReceiveStepBody';
import {
    findOtherNetworksHoldingAsset,
    getReceiveNotices,
    isReceiveBlocked,
} from './receiveNotices';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { useWalletStatus } from '../status/useWalletStatus';

type ReceiveConfirmStepProps = {
    /** The network account the address will come from. */
    networkAccount: Account;
    contractAddress: TokenAddress | undefined;
    /** How many address types of this network the multi-chain account holds. */
    addressTypeCount: number;
    onConfirm: () => void;
    onBack?: () => void;
    onClose: () => void;
};

/**
 * The step before Suite's receive flow: it says which network the address is on, because an asset
 * sent on another network does not arrive. The address itself, and its check on the device, stay
 * in Suite's flow.
 */
export const ReceiveConfirmStep = ({
    networkAccount,
    contractAddress,
    addressTypeCount,
    onConfirm,
    onBack,
    onClose,
}: ReceiveConfirmStepProps) => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );

    const { deviceReadiness } = useWalletStatus();

    const titleId = useId();

    const network = getNetwork(networkAccount.symbol);
    const token =
        contractAddress === undefined
            ? undefined
            : networkAccount.tokens?.find(
                  ({ contract }) => contract.toLowerCase() === contractAddress.toLowerCase(),
              );
    const holdings = multichainAccounts.flatMap(({ assets }) =>
        assets.map(asset => ({
            networkSymbol: asset.networkSymbol,
            symbol: asset.tokenSymbol ?? getNetwork(asset.networkSymbol).displaySymbol,
        })),
    );
    // A token the wallet does not hold yet has no symbol to compare by.
    const comparableSymbol = contractAddress === undefined ? network.displaySymbol : token?.symbol;
    const notices = getReceiveNotices({
        networkType: network.networkType,
        contractAddress,
        account: networkAccount,
        addressTypeCount,
        otherNetworkSymbols:
            comparableSymbol === undefined
                ? []
                : findOtherNetworksHoldingAsset({
                      holdings,
                      asset: { networkSymbol: network.symbol, symbol: comparableSymbol },
                  }),
    });
    const symbol = <AssetSymbol networkSymbol={network.symbol} contractAddress={contractAddress} />;

    return (
        <Modal
            heading={
                <span id={titleId}>
                    <Translation
                        id="TR_NS_RECEIVE_CONFIRM_HEADING"
                        values={{ symbol, network: network.name }}
                    />
                </span>
            }
            onCancel={onClose}
            onBackClick={onBack}
            data-testid="@north-star/receive/confirm"
            bottomContent={
                <>
                    <Modal.Button
                        onClick={onConfirm}
                        isDisabled={isReceiveBlocked(notices)}
                        data-testid="@north-star/receive/confirm/show-address"
                    >
                        <Translation id="TR_NS_RECEIVE_SHOW_ADDRESS" />
                    </Modal.Button>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onClose}>
                        <Translation id="TR_NS_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <ReceiveStepBody labelledBy={titleId}>
                {notices.map(notice => (
                    <ReceiveNoticeLine
                        key={notice.kind}
                        notice={notice}
                        network={network}
                        symbol={symbol}
                    />
                ))}
                {/* Suite's own flow still shows the address; it only cannot be checked. */}
                {deviceReadiness !== 'ready' && deviceReadiness !== 'locked' && (
                    <div role="status">
                        <Banner
                            intent="warning"
                            description={<Translation id="TR_NS_RECEIVE_DEVICE_NOTE" />}
                            data-testid="@north-star/receive/confirm/device-note"
                        />
                    </div>
                )}
            </ReceiveStepBody>
        </Modal>
    );
};
