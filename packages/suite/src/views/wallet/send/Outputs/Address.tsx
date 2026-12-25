import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { useBitcoinAmountUnit } from '@suite/amount';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { selectIsDebugModeActive } from '@suite/debug';
import { useDevice } from '@suite/device';
import { InputError, type InputErrorProps } from '@suite/form';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { Labeling } from '@suite/labeling';
import { selectIsMetadataEnabled } from '@suite/metadata';
import { openDeferredModal } from '@suite/modal';
import { RecipientHistoryNote, useRecipientHistoryNote } from '@suite/recipient-history';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { selectDesktopSuiteSyncInteraction } from '@suite/suite-sync';
import {
    checkAddressChecksum,
    isAddressDeprecated,
    isEvmAddress,
    toChecksumAddress,
} from '@suite-common/address';
import {
    injectAddressValidator,
    injectGetNamedAddressSupport,
    selectNetworkSymbolForProtocol,
} from '@suite-common/networks';
import { useQueryClient } from '@suite-common/react-query';
import { notificationsActions } from '@suite-common/toast-notifications';
import { isAmountPresent, parseTransferUri } from '@suite-common/transfer-uri';
import {
    ADDRESS_MAX_LENGTH,
    NAMED_ADDRESS_RESOLVE_DEBOUNCE_MS,
    getResolveNamedAddressQueryOptions,
    useResolveNamedAddress,
} from '@suite-common/wallet-core';
import {
    checkIsAddressNotUsedNotChecksummed,
    convertAmountSubunitsToUnits,
    convertAmountUnitsToSubunits,
    isProgramDerivedAccount,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { BottomText, Column, Icon, IconButton, Input, Link, Row, Text } from '@trezor/components';
import { asCoinSymbol } from '@trezor/connect-common';
import { useServices } from '@trezor/dependency-injection';
import { CheckIcon, InfoIcon, QrCodeIcon, WarningCircleIcon, XIcon } from '@trezor/icons';
import type {
    AddressCorrectionType,
    AppliedAddressCorrection,
    Output,
} from '@trezor/network-module-suite-common-types';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';
import {
    ALL_URLS,
    HELP_CENTER_EVM_ADDRESS_CHECKSUM,
    HELP_CENTER_EVM_SEND_TO_CONTRACT_URL,
    HELP_CENTER_SOLANA_HELP_URL,
} from '@trezor/urls';
import { capitalizeFirstLetter } from '@trezor/utils';

import { AccountLabelForOwnAddress } from '#src/components/suite/labeling/AccountLabelForOwnAddress';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useReportEnsResolutionToAnalytics } from '#src/hooks/wallet/useReportEnsResolutionToAnalytics';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';
import { captureSentryMessage } from '#src/utils/suite/sentry';

import { DevAddressBook } from './DevAddressBook';

const autocorrectTranslationKeys: Record<AddressCorrectionType, TranslationKey> = {
    lowercase: 'TR_CONVERTED_TO_LOWERCASE',
    bchPrefix: 'TR_ADDED_BITCOINCASH_PREFIX',
    hexPrefix: 'TR_CONVERTED_HEX_PREFIX_TO_LOWERCASE',
};

type AddressProps = {
    outputId: number;
    outputsCount: number;
    output: Partial<Output>;
};

export const Address = ({ output, outputId, outputsCount }: AddressProps) => {
    // React Compiler: `watch` and `getDefaultValue` keep one identity for the form's whole life, so
    // a compiled render-time read of them freezes on the first render. Remove once these reads move
    // to `useWatch` or out of render.
    'use no memo';

    const [addressDeprecatedUrl, setAddressDeprecatedUrl] =
        useState<ReturnType<typeof isAddressDeprecated>>(undefined);
    const [hasAddressChecksummed, setHasAddressChecksummed] = useState<boolean | undefined>();
    const [addressCorrection, setAddressCorrection] = useState<AppliedAddressCorrection | null>(
        null,
    );
    const { device } = useDevice();
    const {
        account,
        network,
        removeOutput,
        composeTransaction,
        register,
        getDefaultValue,
        formState: { errors },
        setValue,
        watch,
        getValues,
        setDraftSaveRequest,
        trigger,
        clearErrors,
    } = useSendFormContext();
    const { translationString } = useTranslation();
    const { dispatch, getState, analytics, addressValidator, getNamedAddressSupport } = useServices(
        injectDispatch,
        injectGetState,
        injectDesktopAnalytics,
        injectAddressValidator,
        injectGetNamedAddressSupport,
    );
    const { descriptor, networkType, symbol } = account;
    const { shouldSendInSats } = useBitcoinAmountUnit(symbol);
    // Every backend call below rides the sending account's connection, so a recipient lookup
    // cannot be correlated across accounts through the shared default one.
    const identity = tryGetAccountIdentity(account);
    const namedAddress = getNamedAddressSupport(symbol);
    const inputName = `outputs.${outputId}.address` as const;
    // NOTE: compose errors are always associated with the amount.
    // If address is not valid then compose process will never be triggered,
    // however if address is changed compose process may return `AMOUNT_IS_NOT_ENOUGH` which should appear under the amount filed.
    const amountInputName = `outputs.${outputId}.amount` as const;
    const resolvedAddressInputName = `outputs.${outputId}.resolvedAddress` as const;
    const outputError = errors.outputs ? errors.outputs[outputId] : undefined;
    const addressError = outputError ? outputError.address : undefined;
    const addressValue = getDefaultValue(inputName, output.address || '');
    const recipientId = outputId + 1;
    const label = watch(`outputs.${outputId}.label`, '');
    const address = watch(inputName);
    const selectedToken = watch(`outputs.${outputId}.token`);
    const options = getDefaultValue('options', []);
    const broadcastEnabled = options.includes('broadcast');
    const isOnline = useSelector(selectIsSuiteOnline);
    const isDebug = useSelector(selectIsDebugModeActive);
    const isMetadataEnabled = useSelector(selectIsMetadataEnabled);
    const suiteSyncInteraction = useSelector(state =>
        account
            ? selectDesktopSuiteSyncInteraction(state, account.deviceState, isMetadataEnabled)
            : null,
    );

    const shouldShowLabelAction = suiteSyncInteraction === null || !!device?.connected;
    const queryClient = useQueryClient();
    const {
        mode: namedAddressMode,
        isResolving,
        isFetching: isFetchingNamedAddress,
        isSuccess: isNamedAddressSuccess,
        isError: isNamedAddressError,
        resolvedAddress: resolvedNamedAddress,
        reverseResolvedName,
    } = useResolveNamedAddress(address, symbol, identity);
    useReportEnsResolutionToAnalytics({
        symbol,
        mode: namedAddressMode,
        isFetching: isFetchingNamedAddress,
        isSuccess: isNamedAddressSuccess,
        isError: isNamedAddressError,
    });
    // Reverse resolution runs for every hex address typed; it is a bonus lookup, so it must not
    // announce itself or occupy the bottom text the way a name the user typed does.
    const isResolvingNamedAddress = namedAddressMode === 'forward' && isResolving;
    // A typed name belongs to an own account when the address it resolves to does.
    const recipientAddress = resolvedNamedAddress ?? address;
    const recipientHistoryNoteVariant = useRecipientHistoryNote({
        accountKey: account.key,
        recipientAddress,
    });

    const [isExternalAddressCheckWarningDismissed, setIsExternalAddressCheckWarningDismissed] =
        useState(false);

    const isExternalAddressCheckEnabled = ['ethereum', 'solana', 'tron'].includes(networkType);

    useEffect(() => {
        setIsExternalAddressCheckWarningDismissed(false);
    }, [address]);

    useEffect(() => {
        if (networkType === 'tron' && address) {
            trigger(inputName);
        }
    }, [selectedToken, networkType, inputName, trigger, address]);

    const handleQrClick = useCallback(async () => {
        const uri = await dispatch(openDeferredModal({ type: 'qr-reader' }));

        if (typeof uri !== 'string') {
            return;
        }

        const result = parseTransferUri(uri, protocol =>
            selectNetworkSymbolForProtocol(getState(), protocol),
        );

        let parsedScheme: string | undefined;
        if (result.success) {
            parsedScheme = result.payload.scheme;
        } else if (result.error.type === 'UNKNOWN_SCHEME') {
            parsedScheme = result.error.scheme;
        }

        if (parsedScheme !== undefined) {
            analytics.report({
                type: events.sendQrScanEvent.name,
                payload: {
                    scheme: parsedScheme,
                    isAmountPresent: result.success && isAmountPresent(result.payload),
                    networkSymbol: symbol,
                },
            });
        }

        if (!result.success) {
            if (result.error.type === 'UNKNOWN_SCHEME') {
                dispatch(
                    notificationsActions.addToast({
                        type: 'qr-unknown-scheme-protocol',
                        scheme: result.error.scheme,
                        error: 'Unknown protocol',
                    }),
                );

                captureSentryMessage(`QR code with unknown scheme: ${result.error.scheme}`);

                return;
            }

            if (addressValidator.isAddressValid(symbol, uri)) {
                setValue(inputName, uri, { shouldValidate: true });

                composeTransaction(inputName);
            } else {
                dispatch(notificationsActions.addToast({ type: 'qr-incorrect-address' }));
            }

            return;
        }

        const { scheme, address: parsedAddress } = result.payload;

        if (selectNetworkSymbolForProtocol(getState(), scheme) !== symbol) {
            dispatch(
                notificationsActions.addToast({
                    type: 'qr-incorrect-coin-scheme-protocol',
                    coin: capitalizeFirstLetter(scheme),
                }),
            );

            return;
        }

        setValue(inputName, parsedAddress, { shouldValidate: true });

        if (result.payload.format === 'erc681') {
            const { token, tokenAmount } = result.payload;

            if (token) {
                setValue(`outputs.${outputId}.token`, token, { shouldDirty: true });

                if (tokenAmount) {
                    const accountToken = account.tokens?.find(
                        t => t.contract.toLowerCase() === token.toLowerCase(),
                    );
                    if (accountToken) {
                        setValue(
                            amountInputName,
                            convertAmountSubunitsToUnits(tokenAmount, accountToken.decimals),
                            { shouldValidate: true },
                        );
                    }
                }
            }
        } else {
            if (result.payload.amount) {
                // BIP-21 amounts are always in whole coins; the field follows the sats setting.
                const amount = shouldSendInSats
                    ? convertAmountUnitsToSubunits(result.payload.amount, network.decimals)
                    : result.payload.amount;
                setValue(amountInputName, amount, { shouldValidate: true });
            }
            if (result.payload.label) {
                setValue(`outputs.${outputId}.label`, result.payload.label, {
                    shouldValidate: true,
                });
            }
        }

        composeTransaction(amountInputName);
    }, [
        account.tokens,
        amountInputName,
        analytics,
        composeTransaction,
        dispatch,
        inputName,
        network.decimals,
        outputId,
        setValue,
        shouldSendInSats,
        symbol,
        addressValidator,
        getState,
    ]);

    if (device?.state?.staticSessionId === undefined) {
        return;
    }

    const getInputErrorProps = (): {
        learnMoreUrl?: InputErrorProps['learnMoreUrl'];
        buttonProps?: InputErrorProps['buttonProps'];
    } => {
        switch (addressError?.type) {
            case 'deprecated':
                return {
                    learnMoreUrl: addressDeprecatedUrl ? ALL_URLS[addressDeprecatedUrl] : undefined,
                };
            case 'evmChecks': {
                // A name that did not resolve offers nothing to remediate: it is not a
                // mis-checksummed address to convert, and it is not a risk to knowingly
                // accept — dismissing the error would compose a transaction to nothing.
                const isUnresolvedName =
                    namedAddress.isSupported &&
                    namedAddress.isNameLike(address) &&
                    !resolvedNamedAddress;

                if (isUnresolvedName) {
                    return {};
                }

                // Only a hex address can be converted; `toChecksumAddress` throws on anything else.
                if (
                    networkType === 'ethereum' &&
                    isEvmAddress(address) &&
                    !checkAddressChecksum(address)
                ) {
                    return {
                        buttonProps: {
                            onClick: () => {
                                setValue(inputName, toChecksumAddress(address), {
                                    shouldValidate: true,
                                });

                                setHasAddressChecksummed(true);
                            },
                            text: translationString('TR_CONVERT_TO_CHECKSUM_ADDRESS'),
                        },
                    };
                }
                if (!isExternalAddressCheckWarningDismissed) {
                    return {
                        buttonProps: {
                            onClick: async () => {
                                setIsExternalAddressCheckWarningDismissed(true);
                                await trigger(inputName);
                                clearErrors(inputName);
                                composeTransaction();
                            },
                            text: translationString('TR_I_UNDERSTAND_THE_RISK'),
                        },
                        learnMoreUrl: HELP_CENTER_EVM_SEND_TO_CONTRACT_URL,
                    };
                }

                return {};
            }
            case 'solAssociatedAccountCheck':
                if (!isExternalAddressCheckWarningDismissed) {
                    return {
                        buttonProps: {
                            onClick: async () => {
                                setIsExternalAddressCheckWarningDismissed(true);
                                await trigger(inputName);
                                clearErrors(inputName);
                                composeTransaction();
                            },
                            text: translationString('TR_I_UNDERSTAND_THE_RISK'),
                        },
                        learnMoreUrl: HELP_CENTER_SOLANA_HELP_URL,
                    };
                }

                return {};

            default:
                return {};
        }
    };

    const { ref: inputRef, ...inputField } = register(inputName, {
        onChange: () => {
            // The error on screen belongs to the previous value: react-hook-form keeps it until
            // this value's validation settles, which for EVM is a backend round trip, two when
            // the checksum rewrite re-triggers it. An "Address isn't set" left by an emptied
            // field would otherwise sit next to the pasted address meanwhile.
            clearErrors(inputName);
            composeTransaction(amountInputName);
            setHasAddressChecksummed(false);
            setAddressCorrection(null);
            setValue(resolvedAddressInputName, undefined);
        },
        required: translationString('RECIPIENT_IS_NOT_SET'),
        validate: {
            deprecated: (value: string) => {
                const url = isAddressDeprecated({ addressValidator, address: value, symbol });
                if (url) {
                    setAddressDeprecatedUrl(url);

                    return translationString('TR_UNSUPPORTED_ADDRESS_FORMAT');
                }
            },
            addressCorrection: (value: string) => {
                const correction = addressValidator.autocorrectAddress(symbol, value);
                if (correction.type === 'unchanged') return;

                // The rules below still get the uncorrected value and skip it; `shouldValidate`
                // runs them again on the corrected one.
                setValue(inputName, correction.address, { shouldValidate: true });
                composeTransaction();
                setAddressCorrection(correction);

                return true;
            },
            valid: (value: string) => {
                if (getValues(inputName) !== value) return;

                // Named inputs (e.g. ENS) are validated asynchronously in evmChecks
                if (namedAddress.isSupported && namedAddress.isNameLike(value)) {
                    return;
                }
                if (!addressValidator.isAddressValid(symbol, value)) {
                    return translationString('RECIPIENT_IS_NOT_VALID');
                }
            },
            evmChecks: async (checkedAddress: string) => {
                if (networkType !== 'ethereum' && networkType !== 'tron') return;
                if (getValues(inputName) !== checkedAddress) return;

                // Every check below reads `checkedAddress`, never the `address` watch value:
                // `watch` is scoped to the last render, while validation runs with the value the
                // field holds now. Validating one value while querying the previous one sent an
                // empty descriptor to the backend on the first paste.
                const isNamedInput = namedAddress.isNameLike(checkedAddress);
                // Unsupported symbol + named input: let `valid:` surface the error.
                if (isNamedInput && !namedAddress.isSupported) return;

                if (!isOnline) {
                    return translationString('TR_ADDRESS_CANT_VERIFY_HISTORY');
                }

                if (isNamedInput) {
                    // Last batch decides if should validate.
                    await new Promise(resolve =>
                        setTimeout(resolve, NAMED_ADDRESS_RESOLVE_DEBOUNCE_MS),
                    );

                    if (getValues(inputName) !== checkedAddress) return;
                }

                // Named inputs resolve through the same query the bottom text reads, so
                // validating and displaying the hint share a single request.
                const resolvedAddress = isNamedInput
                    ? await queryClient
                          .ensureQueryData(
                              getResolveNamedAddressQueryOptions({
                                  getNamedAddressSupport,
                                  value: checkedAddress,
                                  symbol,
                                  identity,
                              }),
                          )
                          .catch(() => null)
                    : null;

                if (isNamedInput && !resolvedAddress) {
                    return translationString('TR_ENS_RESOLVE_FAILED');
                }

                const result = await TrezorBlockchain.getAccountInfo({
                    descriptor: resolvedAddress ?? checkedAddress,
                    coin: asCoinSymbol(symbol),
                    identity,
                });

                if (!result.success) {
                    return translationString('TR_ADDRESS_CANT_VERIFY_HISTORY');
                }

                // The awaits above can outlive the field. Writing now would attach this run's
                // resolution to whatever the user typed since — and signing prefers
                // `resolvedAddress` over `address`, so the transaction would go to the previous
                // recipient. The newer run started its awaits later and settles last.
                if (getValues(inputName) !== checkedAddress) return;

                const { payload } = result;

                if (resolvedAddress) {
                    // Recompose now that the onchain address is known. The checksum branch is
                    // skipped on purpose: resolver output is already canonical, and rewriting
                    // the input would replace the name the user typed.
                    setValue(resolvedAddressInputName, resolvedAddress);
                    composeTransaction(amountInputName);
                }

                // 1. Validate address checksum.
                // Eth addresses are valid without checksum but Trezor displays them as checksummed.
                if (
                    networkType === 'ethereum' &&
                    !resolvedAddress &&
                    !checkAddressChecksum(checkedAddress)
                ) {
                    const checksumAndUsageValidationResult = checkIsAddressNotUsedNotChecksummed(
                        checkedAddress,
                        payload.history,
                        checksummed => setValue(inputName, checksummed, { shouldValidate: true }),
                        setHasAddressChecksummed,
                    );
                    if (checksumAndUsageValidationResult) {
                        return translationString('TR_ETH_ADDRESS_NOT_USED_NOT_CHECKSUMMED');
                    }
                }

                if (!isExternalAddressCheckWarningDismissed && isExternalAddressCheckEnabled) {
                    const isContract = payload.misc?.contractInfo;
                    if (isContract) {
                        return translationString('TR_EVM_ADDRESS_IS_CONTRACT');
                    }
                }
            },
            solAssociatedAccountCheck: async (value: string) => {
                if (networkType === 'solana') {
                    if (!isOnline) {
                        return translationString('TR_ADDRESS_CANT_VERIFY_HISTORY');
                    }

                    const result = await TrezorBlockchain.getAccountInfo({
                        descriptor: value,
                        coin: asCoinSymbol(symbol),
                        identity,
                        details: 'basic',
                    });

                    if (!result.success) {
                        return translationString('TR_ADDRESS_CANT_VERIFY_HISTORY');
                    }

                    if (!isExternalAddressCheckWarningDismissed && isExternalAddressCheckEnabled) {
                        if (isProgramDerivedAccount(result.payload)) {
                            return translationString('TR_SOL_ADDRESS_IS_ASSOCIATED_ACCOUNT');
                        }
                    }
                }
            },
            noSelfTransfer: (value: string) => {
                if (
                    (networkType === 'ripple' || (networkType === 'tron' && !selectedToken)) &&
                    value === descriptor
                ) {
                    return translationString('RECIPIENT_CANNOT_SEND_TO_MYSELF');
                }
            },
        },
    });

    // Required for the correct functionality of bottom text in the input.
    const addressLabelComponent = (
        <AccountLabelForOwnAddress address={recipientAddress} knownOnly symbol={symbol} />
    );
    const isAddressWithLabel = !!addressLabelComponent.type({
        symbol,
        address: recipientAddress,
        knownOnly: true,
    });

    const getAddressHint = (): { text: ReactNode; icon?: ReactNode } | null => {
        if (addressError) {
            return {
                text: <InputError message={addressError.message} {...getInputErrorProps()} />,
                icon: <Icon as={WarningCircleIcon} size={16} intent="critical" />,
            };
        }

        if (hasAddressChecksummed) {
            return {
                text: (
                    <Translation
                        id="TR_CHECKSUM_CONVERSION_INFO"
                        values={{
                            a: chunks => (
                                <Link href={HELP_CENTER_EVM_ADDRESS_CHECKSUM}>{chunks}</Link>
                            ),
                        }}
                    />
                ),
                icon: <Icon as={CheckIcon} size={16} isDisabled={true} />,
            };
        }

        if (isResolvingNamedAddress) {
            return { text: <Translation id="TR_ENS_RESOLVING" /> };
        }

        // The own-account label outranks any name: it already tells the user whose address they
        // are sending to, so the resolved address or primary name would only repeat it.
        if (isAddressWithLabel) {
            return {
                text: addressLabelComponent,
                icon: <TokenIcon networkSymbol={symbol} size={16} />,
            };
        }

        if (resolvedNamedAddress) {
            return {
                text: (
                    <Translation
                        id="TR_ENS_WALLET_ADDRESS"
                        values={{ address: resolvedNamedAddress }}
                    />
                ),
            };
        }

        if (reverseResolvedName) {
            return {
                text: (
                    <Translation id="TR_ENS_PRIMARY_NAME" values={{ name: reverseResolvedName }} />
                ),
            };
        }

        // Shown until the address changes, so the user has time to read it; the hints above
        // say more about the recipient.
        if (addressCorrection?.address === address) {
            return {
                text: <Translation id={autocorrectTranslationKeys[addressCorrection.type]} />,
                icon: <Icon as={InfoIcon} size={16} intent="info" />,
            };
        }

        return null;
    };

    const addressHint = getAddressHint();
    const shouldShowRecipientHistoryNote =
        !!recipientHistoryNoteVariant && !addressError && !isAddressWithLabel;
    // Rows of their own, so the note never replaces what a name resolved to.
    const bottomText = (addressHint || shouldShowRecipientHistoryNote) && (
        <Column gap={4}>
            {addressHint && (
                <BottomText
                    hasError={!!addressError}
                    iconComponent={addressHint.icon}
                    data-testid="@send/address/hint"
                >
                    {addressHint.text}
                </BottomText>
            )}
            {shouldShowRecipientHistoryNote && (
                <RecipientHistoryNote variant={recipientHistoryNoteVariant} />
            )}
        </Column>
    );

    return (
        <Input
            hasError={!!addressError}
            rightContent={<Icon as={QrCodeIcon} onClick={handleQrClick} />}
            label={
                <Translation
                    id={namedAddress.isSupported ? 'RECIPIENT_ADDRESS_OR_ENS' : 'RECIPIENT_ADDRESS'}
                />
            }
            labelLeft={
                <Translation
                    id={outputsCount > 1 ? 'TR_SEND_RECIPIENT_ADDRESS' : 'TR_SEND_ADDRESS_SECTION'}
                    values={{ index: recipientId }}
                />
            }
            labelRight={
                <Row gap={16}>
                    {isDebug && <DevAddressBook outputId={outputId} account={account} />}
                    {shouldShowLabelAction && broadcastEnabled && (
                        <Text typographyStyle="body-sm" as="div">
                            <Labeling
                                deviceStaticSessionId={device.state.staticSessionId}
                                displayValue={
                                    <Text typographyStyle="body-sm-strong">
                                        <Translation id="TR_LABELING_ADD_LABEL" />
                                    </Text>
                                }
                                isAlwaysActive
                                gap={10}
                                placeholder={translationString('TR_LABELING_OUTPUT_LABEL')}
                                payload={{
                                    type: 'outputLabel',
                                    entityKey: account.key,
                                    // txid is not known at this moment. metadata is only saved
                                    // along with other sendForm data and processed in sendFormActions.
                                    txid: 'will-be-replaced',
                                    outputIndex: `${outputId}`,
                                    defaultValue: `${outputId}`,
                                    networkSymbol: symbol,
                                    accountDescriptor: descriptor,
                                }}
                                maxWidth={300}
                                onSubmit={value => {
                                    setValue(`outputs.${outputId}.label`, value || '');
                                    setDraftSaveRequest(true);

                                    return Promise.resolve(true);
                                }}
                            >
                                {label}
                            </Labeling>
                        </Text>
                    )}
                    {outputsCount > 1 && (
                        <IconButton
                            icon={XIcon}
                            intent="neutral"
                            size="small"
                            priority="secondary"
                            data-testid={`outputs.${outputId}.remove`}
                            onClick={() => {
                                removeOutput(outputId);
                                // compose by first Output
                                composeTransaction();
                            }}
                            tooltip={{ content: <Translation id="TR_REMOVE" /> }}
                        />
                    )}
                </Row>
            }
            bottomText={bottomText}
            data-testid={inputName}
            defaultValue={addressValue}
            maxLength={ADDRESS_MAX_LENGTH}
            innerRef={inputRef}
            {...inputField}
        />
    );
};
