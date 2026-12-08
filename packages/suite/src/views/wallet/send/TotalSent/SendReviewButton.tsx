import { useWatch } from 'react-hook-form';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { ReviewButton } from '@suite/send';
import { selectAreFeesLoading } from '@suite-common/wallet-core';
import { isLowAnonymityWarning } from '@suite-common/wallet-utils';
import { Banner, Checkbox, H4, Link, List } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

export const SendReviewButton = () => {
    const { device, isLocked } = useDevice();
    const {
        account: { networkType, symbol },
        control,
        formState: { errors },
        online,
        isLoading: isSendFormLoading,
        signTransaction,
        toggleOption,
        composedLevels,
        utxoSelection: {
            anonymityWarningChecked,
            isCoinControlEnabled,
            isLowAnonymityUtxoSelected,
            toggleAnonymityWarning,
        },
    } = useSendFormContext();
    const areFeesLoading = useSelector(state => selectAreFeesLoading(state, symbol));
    const options = useWatch({ control, name: 'options' }) ?? [];
    const selectedFee = useWatch({ control, name: 'selectedFee' });
    const destinationTag = useWatch({ control, name: 'destinationTag' });

    const isDeviceConnected = device?.connected && device?.available;
    const coinControlOpen = options.includes('utxoSelection');
    const requireDestinationTag =
        (networkType === 'ripple' || networkType === 'stellar') &&
        options.includes('destinationTag') &&
        destinationTag === '';

    const composedTx = composedLevels ? composedLevels[selectedFee || 'normal'] : undefined;
    const isLowAnonymity =
        Array.isArray(errors.outputs) &&
        errors.outputs.some(output => isLowAnonymityWarning(output));
    const possibleToSubmit =
        composedTx?.type === 'final' &&
        online &&
        !isLowAnonymity &&
        !errors.feeLimit &&
        (isDeviceConnected ? !isLocked() : true);

    const confirmationRequired =
        possibleToSubmit && isLowAnonymityUtxoSelected && !anonymityWarningChecked;
    const showCoinControlWarning = possibleToSubmit && isLowAnonymityUtxoSelected;
    const broadcastEnabled = options.includes('broadcast');

    const notAnonymizedTextId = broadcastEnabled
        ? 'TR_SEND_NOT_ANONYMIZED_COINS'
        : 'TR_SIGN_WITH_NOT_ANONYMIZED_COINS';
    const anonymizeTextId = isCoinControlEnabled
        ? 'TR_YOU_SHOULD_ANONYMIZE'
        : 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS';

    const tooltip =
        isLowAnonymity || confirmationRequired ? (
            <>
                <H4>
                    <Translation id="TR_NOT_ENOUGH_ANONYMIZED_FUNDS_TOOLTIP" />
                </H4>
                <List listStyleType="disc" gap={0}>
                    <List.Item>
                        <Translation id="TR_ANONYMIZATION_OPTION_1" />
                    </List.Item>
                    <List.Item>
                        <Translation
                            id="TR_ANONYMIZATION_OPTION_2"
                            values={{
                                button: chunks =>
                                    coinControlOpen ? (
                                        chunks
                                    ) : (
                                        <Link onClick={() => toggleOption('utxoSelection')}>
                                            {chunks}
                                        </Link>
                                    ),
                            }}
                        />
                    </List.Item>
                    <List.Item>
                        <Translation id="TR_ANONYMIZATION_OPTION_3" />
                    </List.Item>
                </List>
            </>
        ) : null;

    return (
        <ReviewButton
            isBroadcastEnabled={broadcastEnabled}
            isDisabled={requireDestinationTag || !possibleToSubmit || confirmationRequired}
            isLoading={isSendFormLoading || areFeesLoading}
            onReview={signTransaction}
            intent={anonymityWarningChecked ? 'critical' : 'brand'}
            textId={showCoinControlWarning ? notAnonymizedTextId : undefined}
            secondaryTextId={isLowAnonymity || showCoinControlWarning ? anonymizeTextId : undefined}
            tooltip={tooltip}
            warning={
                showCoinControlWarning && (
                    <Banner
                        intent="critical"
                        description={
                            <Checkbox
                                isChecked={anonymityWarningChecked}
                                onChange={toggleAnonymityWarning}
                            >
                                <Translation id="TR_BREAKING_ANONYMITY_CHECKBOX" />
                            </Checkbox>
                        }
                    />
                )
            }
        />
    );
};
