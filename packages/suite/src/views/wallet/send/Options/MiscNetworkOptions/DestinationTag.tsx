import { useEffect } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { U_INT_32 } from '@suite-common/wallet-constants';
import { findToken, isInteger, isStellarContractToken } from '@suite-common/wallet-utils';
import { Banner, Button, Card, Column, Input, Note, Row, Switch } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { RIPPLE_DESTINATION_TAG_MAX_DIGITS } from '@trezor/network-ripple/constants';
import { STELLAR_TEXT_MEMO_MAX_BYTES } from '@trezor/network-stellar/constants';
import { BigNumber } from '@trezor/utils';

import { useGuideOpenNode } from '#src/hooks/guide/useGuideOpenNode';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

export const DESTINATION_TAG_GUIDE_PATH =
    '/3_send-and-receive/transactions-in-depth/destination-tags.md';

interface DestinationTagProps {
    networkSymbol: NetworkSymbol;
}

export const DestinationTag = ({ networkSymbol }: DestinationTagProps) => {
    // React Compiler: `getDefaultValue` reads the form imperatively, so a compiled render-time read
    // of it freezes as soon as its own identity is stable. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const {
        account,
        watch,
        register,
        getDefaultValue,
        toggleOption,
        formState: { errors },
        composeTransaction,
        resetDefaultValue,
    } = useSendFormContext();

    const { translationString } = useTranslation();
    const { openNodeById } = useGuideOpenNode();

    const { networkType, name } = getNetwork(networkSymbol);

    const options = getDefaultValue('options', []);
    const destinationEnabled = options.includes('destinationTag');

    const selectedToken = findToken(account.tokens, watch('outputs.0.token'));
    // A contract token moves in a Soroban transaction, which the network rejects with a memo.
    const isSorobanTransfer =
        networkType === 'stellar' && !!selectedToken && isStellarContractToken(selectedToken);

    useEffect(() => {
        if (isSorobanTransfer && destinationEnabled) {
            resetDefaultValue('destinationTag');
            toggleOption('destinationTag');
            composeTransaction();
        }
    }, [
        isSorobanTransfer,
        destinationEnabled,
        resetDefaultValue,
        toggleOption,
        composeTransaction,
    ]);

    if (networkType !== 'ripple' && networkType !== 'stellar') {
        return null;
    }

    const inputName = 'destinationTag';
    const inputValue = getDefaultValue(inputName) || '';
    const error = errors[inputName];
    const { ref: inputRef, ...inputField } = register(inputName, {
        onChange: () => composeTransaction(inputName),
        required: translationString('DESTINATION_TAG_NOT_SET'),
        validate: (value = '') => {
            if (networkType === 'ripple') {
                const amountBig = new BigNumber(value);
                if (amountBig.isNaN()) {
                    return translationString('DESTINATION_TAG_IS_NOT_NUMBER');
                }
                if (!isInteger(value) || amountBig.lt(0) || amountBig.gt(U_INT_32)) {
                    return translationString('DESTINATION_TAG_IS_NOT_VALID');
                }
            }
        },
    });

    const handleToggleOption = () => {
        if (destinationEnabled) {
            resetDefaultValue('destinationTag');
        }

        toggleOption('destinationTag');
        composeTransaction();
    };

    const handleOpenGuide = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        openNodeById(DESTINATION_TAG_GUIDE_PATH);
    };

    const memoInput = (
        <>
            <Input
                hasError={!!error}
                data-testid={inputName}
                defaultValue={inputValue}
                maxLength={
                    networkType === 'ripple'
                        ? RIPPLE_DESTINATION_TAG_MAX_DIGITS
                        : STELLAR_TEXT_MEMO_MAX_BYTES
                }
                label={<Translation id="DESTINATION_TAG" />}
                bottomText={error?.message || null}
                innerRef={inputRef}
                {...inputField}
            />
            <Note gap={8}>
                <Translation id="DESTINATION_TAG_NOTE" />
            </Note>
        </>
    );

    const memoField = isSorobanTransfer ? (
        <Note gap={8}>
            <Translation id="TR_STELLAR_CONTRACT_TOKEN_MEMO_UNAVAILABLE" />
        </Note>
    ) : (
        <Banner
            intent="warning"
            icon={WarningIcon}
            description={
                <Translation id="DESTINATION_TAG_BANNER_SEND" values={{ networkName: name }} />
            }
        />
    );

    return (
        <Card>
            <Column gap={16}>
                <Row justifyContent="space-between">
                    <Switch
                        isChecked={destinationEnabled}
                        isDisabled={isSorobanTransfer}
                        onChange={handleToggleOption}
                        label={<Translation id="DESTINATION_TAG_SWITCH" />}
                    />
                    <Button
                        intent="neutral"
                        priority="secondary"
                        type="button"
                        size="small"
                        onClick={handleOpenGuide}
                    >
                        <Translation id="DESTINATION_TAG_GUIDE_LINK" />
                    </Button>
                </Row>
                {destinationEnabled && !isSorobanTransfer ? memoInput : memoField}
            </Column>
        </Card>
    );
};
