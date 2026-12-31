import React, { useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState } from '@suite-common/device';
import {
    injectAddressValidator,
    injectGetNamedAddressSupport,
    selectNetworkSymbolForProtocol,
} from '@suite-common/networks';
import { toTokenAddress } from '@suite-common/tokens';
import { parseTransferUri } from '@suite-common/transfer-uri';
import {
    ADDRESS_MAX_LENGTH,
    type AccountsRootState,
    selectAccountByKey,
    selectAccountNetworkSymbol,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { convertAmountSubunitsToUnits, findScannedToken } from '@suite-common/wallet-utils';
import { type NativeAccountsRootState, selectFreshAccountAddress } from '@suite-native/accounts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button, HStack, Text, VStack } from '@suite-native/atoms';
import { isDebugEnv } from '@suite-native/config';
import { TextInputField, useWatch } from '@suite-native/forms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import {
    type RootStackParamList,
    type SendStackParamList,
    SendStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import {
    AddressInfoMessage,
    QrCodeBottomSheetIcon,
    SendFormLabelEditable,
} from '@suite-native/send';
import { useServices } from '@trezor/dependency-injection';
import {
    type AddressCorrectionType,
    type AppliedAddressCorrection,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectGetState } from '@trezor/redux-utils';
import { HELP_CENTER_EVM_ADDRESS_CHECKSUM, HELP_CENTER_SOLANA_HELP_URL } from '@trezor/urls';

import { EnsResolutionMessage } from './EnsResolutionMessage';
import { useAddressValidationAlerts } from '../hooks/useAddressValidationAlerts/useAddressValidationAlerts';
import { useSolAssociatedTokenAddress } from '../hooks/useAddressValidationAlerts/useSolAssociatedTokenAddress';
import { useResolvedAddress } from '../hooks/useResolvedAddress';
import { useSendFormContext } from '../hooks/useSendFormContext';
import { getOutputFieldName } from '../utils';

const autocorrectMessageKeys: Record<AddressCorrectionType, TxKeyPath> = {
    lowercase: 'moduleSend.outputs.recipients.autocorrect.convertedToLowercase',
    bchPrefix: 'moduleSend.outputs.recipients.autocorrect.addedBitcoincashPrefix',
    hexPrefix: 'moduleSend.outputs.recipients.autocorrect.convertedHexPrefixToLowercase',
};

type AddressInputNavigationProp = StackToStackCompositeNavigationProps<
    SendStackParamList,
    SendStackRoutes.SendOutputs,
    RootStackParamList
>;

type AddressInputProps = {
    index: number;
    accountKey: AccountKey;
    onQrNetworkMismatch?: (qrNetworkSymbol: NetworkSymbol | null) => void;
};

export const AddressInput = ({ index, accountKey, onQrNetworkMismatch }: AddressInputProps) => {
    const addressFieldName = getOutputFieldName(index, 'address');
    const utxoLabelFieldName = getOutputFieldName(index, 'label');
    const tokenFieldName = getOutputFieldName(index, 'token');
    const { setValue, getValues, control, prefillAmount } = useSendFormContext();
    const { getState, analytics, addressValidator, getNamedAddressSupport } = useServices(
        injectGetState,
        injectNativeAnalytics,
        injectAddressValidator,
        injectGetNamedAddressSupport,
    );
    const symbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const namedAddress = getNamedAddressSupport(symbol);
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const deviceAccounts = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectVisibleDeviceAccounts(state),
    );
    const navigation = useNavigation<AddressInputNavigationProp>();

    const { checkSolAssociatedTokenAddress, isSolATA } = useSolAssociatedTokenAddress();

    const freshAccountAddress = useSelector((state: NativeAccountsRootState) =>
        selectFreshAccountAddress(state, accountKey),
    );

    const { isResolvingName, resolvedAddress, reverseResolvedName } = useResolvedAddress({
        inputIndex: index,
        accountKey,
    });
    const { wasAddressChecksummed } = useAddressValidationAlerts({
        inputIndex: index,
        resolvedAddress,
    });

    const [addressCorrection, setAddressCorrection] = useState<AppliedAddressCorrection | null>(
        null,
    );

    const correctAddress = (value: string): string => {
        if (!symbol) return value;

        const correction = addressValidator.autocorrectAddress(symbol, value);
        setAddressCorrection(correction.type === 'unchanged' ? null : correction);

        return correction.address;
    };

    const handleScanAddressQRCode = (qrCodeData: string) => {
        const parsed = parseTransferUri(qrCodeData, protocol =>
            selectNetworkSymbolForProtocol(getState(), protocol),
        );

        // The form pays the asset it was opened with, so another token needs a form of its own.
        // The account may no longer hold the token of the form either.
        const isOtherToken = (contract?: string) => {
            if (!contract) return false;

            const token = findScannedToken(account, contract);

            return !token || token !== findScannedToken(account, getValues(tokenFieldName));
        };
        // As with any other code that can't be used: the address field shows it as invalid.
        const refuseCode = () => setValue(addressFieldName, qrCodeData, { shouldValidate: true });

        // ERC-681 (Ethereum) — may switch to a matching account on another EVM network.
        const erc681 =
            parsed.success &&
            parsed.payload.format === 'erc681' &&
            account?.networkType === 'ethereum'
                ? parsed.payload
                : null;
        if (erc681) {
            const erc681Address = correctAddress(erc681.address);
            // Token amount is in subunits; convert it to display units using the holding
            // account's decimals (the target account when switching networks, see below).
            const toDisplayAmount = (tokenAccount: typeof account) => {
                if (!erc681.token || erc681.tokenAmount === undefined) return undefined;

                const token = findScannedToken(tokenAccount, erc681.token);

                return token
                    ? convertAmountSubunitsToUnits(erc681.tokenAmount, token.decimals)
                    : undefined;
            };

            const qrNetworkSymbol = erc681.networkSymbol ?? symbol;
            if (qrNetworkSymbol !== symbol || isOtherToken(erc681.token)) {
                // EVM accounts share the same address across networks, so descriptor matches.
                const matchingAccount = deviceAccounts.find(
                    a => a.symbol === qrNetworkSymbol && a.descriptor === account?.descriptor,
                );
                const token = findScannedToken(matchingAccount, erc681.token);
                if (matchingAccount && (token || !erc681.token)) {
                    navigation.replace(SendStackRoutes.SendOutputs, {
                        accountKey: matchingAccount.key,
                        tokenContract: token ? toTokenAddress(token.contract) : undefined,
                        initialAddress: erc681Address,
                        initialAmount: toDisplayAmount(matchingAccount),
                    });

                    return;
                }
                onQrNetworkMismatch?.(qrNetworkSymbol === symbol ? null : qrNetworkSymbol);
                if (erc681.token) {
                    refuseCode();

                    return;
                }
            } else {
                onQrNetworkMismatch?.(null);
            }
            setValue(addressFieldName, erc681Address, { shouldValidate: true });
            if (erc681.token) {
                setValue(tokenFieldName, erc681.token, { shouldDirty: true });
                const displayAmount = toDisplayAmount(account);
                if (displayAmount !== undefined) {
                    prefillAmount({ amount: displayAmount, recipientIndex: index });
                }
            }
            analytics.report({
                type: events.sendAddressFilledEvent.name,
                payload: { method: 'qr-erc681' },
            });

            return;
        }

        // BIP-321 (bitcoin & other coin transfer URIs)
        if (
            parsed.success &&
            parsed.payload.format === 'bip321' &&
            selectNetworkSymbolForProtocol(getState(), parsed.payload.scheme) === symbol
        ) {
            const bip321 = parsed.payload;
            onQrNetworkMismatch?.(null);
            if (isOtherToken(bip321.token)) {
                const token = findScannedToken(account, bip321.token);
                if (token) {
                    navigation.replace(SendStackRoutes.SendOutputs, {
                        accountKey,
                        tokenContract: toTokenAddress(token.contract),
                        initialAddress: correctAddress(bip321.address),
                        initialAmount: bip321.amount,
                    });
                } else {
                    refuseCode();
                }

                return;
            }
            setValue(addressFieldName, correctAddress(bip321.address), { shouldValidate: true });
            if (bip321.amount) {
                prefillAmount({ amount: bip321.amount, recipientIndex: index });
            }
            if (bip321.label) {
                setValue(utxoLabelFieldName, bip321.label, { shouldValidate: true });
            }
            analytics.report({
                type: events.sendAddressFilledEvent.name,
                payload: { method: 'qr' },
            });

            return;
        }

        onQrNetworkMismatch?.(null);
        const corrected = correctAddress(qrCodeData);
        setValue(addressFieldName, corrected, { shouldValidate: true });
        if (symbol && addressValidator.isAddressValid(symbol, corrected)) {
            analytics.report({
                type: events.sendAddressFilledEvent.name,
                payload: { method: 'qr' },
            });
        }
    };

    const handleChangeValue = (newValue: string) => {
        onQrNetworkMismatch?.(null);
        const corrected = correctAddress(newValue);
        if (corrected !== newValue) {
            setValue(addressFieldName, corrected, { shouldValidate: true });
        }
        if (symbol && addressValidator.isAddressValid(symbol, corrected)) {
            analytics.report({
                type: events.sendAddressFilledEvent.name,
                payload: { method: 'manual' },
            });
            checkSolAssociatedTokenAddress({
                value: corrected,
                symbol,
                fieldName: addressFieldName,
            });
        }
    };

    // Debug helper to fill opened account address.
    const fillSelfAddress = () => {
        if (freshAccountAddress)
            setValue(addressFieldName, freshAccountAddress.address, {
                shouldValidate: true,
            });
    };

    const utxoLabel = useWatch({ control, name: utxoLabelFieldName });
    const outputToken = useWatch({ control, name: tokenFieldName });
    const address = useWatch({ control, name: addressFieldName });

    return (
        <VStack spacing="sp12">
            <HStack alignItems="center" justifyContent="space-between" spacing="sp12">
                <Text variant="body-sm">
                    <Translation
                        id={
                            namedAddress.isSupported
                                ? 'moduleSend.outputs.recipients.addressOrEnsLabel'
                                : 'moduleSend.outputs.recipients.addressLabel'
                        }
                    />
                </Text>
                {/* Tokens labels wouldn't sync properly between desktop & mobile, so labeling is */}
                {/* turned off for tokens until it's fixed. */}
                {!outputToken && (
                    <SendFormLabelEditable
                        label={utxoLabel ?? null}
                        onLabelChange={newUtxoLabel => {
                            setValue(utxoLabelFieldName, newUtxoLabel, {
                                shouldValidate: true,
                            });
                        }}
                    />
                )}
            </HStack>
            {isDebugEnv() && (
                <Button
                    size="medium"
                    intent="neutral"
                    priority="secondary"
                    onPress={fillSelfAddress}
                >
                    DEV: self address
                </Button>
            )}
            <TextInputField
                multiline
                autoCorrect={false}
                autoCapitalize="none"
                name={addressFieldName}
                testID={addressFieldName}
                onChangeText={handleChangeValue}
                maxLength={ADDRESS_MAX_LENGTH}
                accessibilityLabel="address input"
                rightIcon={<QrCodeBottomSheetIcon onCodeScanned={handleScanAddressQRCode} />}
            />
            {wasAddressChecksummed && (
                <AddressInfoMessage
                    txId="moduleSend.outputs.recipients.checksum.label"
                    link={HELP_CENTER_EVM_ADDRESS_CHECKSUM}
                />
            )}
            {/* Shown until the address changes, so the user has time to read it. */}
            {addressCorrection?.address === address && (
                <AddressInfoMessage txId={autocorrectMessageKeys[addressCorrection.type]} />
            )}
            {isSolATA && (
                <AddressInfoMessage
                    type="warning"
                    txId="moduleSend.outputs.recipients.solAssociatedAccountAddress.label"
                    link={HELP_CENTER_SOLANA_HELP_URL}
                />
            )}
            <EnsResolutionMessage
                isResolving={isResolvingName}
                resolvedAddress={resolvedAddress}
                reverseResolvedName={reverseResolvedName}
            />
        </VStack>
    );
};
