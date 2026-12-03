import { Controller, useForm, useWatch } from 'react-hook-form';

import { yupResolver } from '@hookform/resolvers/yup';
import { type CoinExtraField, type CryptoId } from 'invity-api';

import { Form } from '@suite/form';
import { Translation, useTranslation } from '@suite/intl';
import { openDeferredModal } from '@suite/modal';
import { injectAddressValidator, selectNetworkSymbolForProtocol } from '@suite-common/networks';
import {
    cryptoIdToNetworkSymbol,
    isReceiveAddressValid,
    useTradingUtils,
} from '@suite-common/trading';
import { parseTransferUri } from '@suite-common/transfer-uri';
import { isNetworkSymbol } from '@suite-common/wallet-config';
import { Banner, Button, Column, Icon, Input, Modal, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { QrCodeIcon } from '@trezor/icons';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { ReceiveExtraField } from './ReceiveExtraField';
import {
    type ReceiveExternalAddressFormValues,
    getReceiveExternalAddressSchema,
} from './receiveExternalAddressSchema';
import { type TradingFormExternalReceiveChange } from '../../state/receive/receiveTypes';
import { useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveExternalAddressModalProps = {
    cryptoId: CryptoId;
    extraFieldDescription: CoinExtraField | undefined;
    defaultAddress: string | undefined;
    defaultExtraField: string | undefined;
    onConfirm: (change: TradingFormExternalReceiveChange) => void;
};

export const ReceiveExternalAddressModal = ({
    cryptoId,
    extraFieldDescription,
    defaultAddress,
    defaultExtraField,
    onConfirm,
}: ReceiveExternalAddressModalProps) => {
    const { translationString } = useTranslation();
    const { addressValidator, dispatch, getState } = useServices(
        injectAddressValidator,
        injectDispatch,
        injectGetState,
    );
    const { cryptoIdToNativeCoinSymbol } = useTradingUtils();
    const receiveContext = useReceiveContext();

    const symbol = cryptoIdToNetworkSymbol(cryptoId) ?? cryptoIdToNativeCoinSymbol(cryptoId);
    const networkSymbol = symbol !== undefined && isNetworkSymbol(symbol) ? symbol : undefined;
    const extraFieldName = extraFieldDescription?.name;

    const form = useForm<ReceiveExternalAddressFormValues>({
        mode: 'onChange',
        defaultValues: { address: defaultAddress ?? '', extraField: defaultExtraField ?? '' },
        resolver: yupResolver(
            getReceiveExternalAddressSchema({
                isAddressValid: address =>
                    !networkSymbol ||
                    isReceiveAddressValid(addressValidator, address, networkSymbol),
                extraFieldDescription,
                messages: {
                    addressRequired: translationString('TR_EXCHANGE_RECEIVING_ADDRESS_REQUIRED'),
                    addressInvalid: translationString('TR_EXCHANGE_RECEIVING_ADDRESS_INVALID'),
                    extraFieldRequired: translationString('TR_EXCHANGE_EXTRA_FIELD_REQUIRED', {
                        extraFieldName,
                    }),
                    extraFieldInvalid: translationString('TR_EXCHANGE_EXTRA_FIELD_INVALID', {
                        extraFieldName,
                    }),
                },
            }),
        ),
    });

    const { control, formState, handleSubmit, setValue } = form;
    const address = useWatch({ control, name: 'address' });

    const isConfirmDisabled = !!formState.errors.address || !address;

    const handleQrClick = async () => {
        const uri = await dispatch(openDeferredModal({ type: 'qr-reader' }));

        if (typeof uri !== 'string') {
            return;
        }

        const result = parseTransferUri(uri, protocol =>
            selectNetworkSymbolForProtocol(getState(), protocol),
        );

        setValue('address', result.success ? result.payload.address : uri, {
            shouldValidate: true,
        });
    };

    const handleConfirm = handleSubmit(values => {
        onConfirm({ address: values.address, extraField: values.extraField || undefined });
        receiveContext.close();
    });

    return (
        <Form form={form} formState={formState}>
            <Modal
                data-testid="@trading/receive-address-modal"
                heading={<Translation id="TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_TITLE" />}
                onCancel={receiveContext.close}
                onBackClick={() => receiveContext.open('accountModal')}
                width={480}
            >
                <Column gap={12}>
                    <Banner
                        icon
                        intent="warning"
                        title={
                            <Translation id="TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TITLE" />
                        }
                        description={
                            <Translation id="TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TEXT" />
                        }
                    />

                    <Controller
                        name="address"
                        control={control}
                        render={({ field, fieldState: { error } }) => (
                            <Input
                                {...field}
                                data-testid="@trading/receive-address-input"
                                label={
                                    <Translation id="TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_LABEL" />
                                }
                                rightContent={<Icon as={QrCodeIcon} onClick={handleQrClick} />}
                                hasError={!!error}
                                bottomText={error?.message || null}
                            />
                        )}
                    />

                    {!!extraFieldDescription && (
                        <ReceiveExtraField isDefaultEnabled={!!defaultExtraField} />
                    )}

                    <Row gap={8}>
                        <Button
                            data-testid="@trading/receive-address-modal/confirm-button"
                            onClick={handleConfirm}
                            isDisabled={isConfirmDisabled}
                        >
                            <Translation id="TR_CONFIRM" />
                        </Button>

                        <Button
                            data-testid="@trading/receive-address-modal/cancel-button"
                            intent="neutral"
                            priority="secondary"
                            onClick={receiveContext.close}
                        >
                            <Translation id="TR_CANCEL" />
                        </Button>
                    </Row>
                </Column>
            </Modal>
        </Form>
    );
};
