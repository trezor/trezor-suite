import { useSelector } from 'react-redux';

import { getSignerAddress, selectTradingExchangeSelectedQuote } from '@suite-common/trading';
import { Card, Text, VStack } from '@suite-native/atoms';
import { AddressFormatter } from '@suite-native/formatters';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { selectExchangeSelectedSendAccount } from '@suite-native/trading-state';
import {
    type TypedData,
    type TypedDataLine,
    getTypedDataStructLines,
    getTypedMessageLines,
} from '@trezor/network-ethereum-suite-common';

import { TypedDataField } from './TypedDataField';

type SignDataCardProps = {
    titleId: TxKeyPath;
    lines: TypedDataLine[];
};

const SignDataCard = ({ titleId, lines }: SignDataCardProps) => (
    <Card>
        <VStack spacing="sp12">
            <Text variant="body-sm-strong">
                <Translation id={titleId} />
            </Text>
            {lines.map((line, index) => (
                <TypedDataField key={index} {...line} />
            ))}
        </VStack>
    </Card>
);

// Connect refuses to sign typed data without `types`.
const isTypedData = (data: unknown): data is TypedData =>
    typeof data === 'object' && data !== null && 'types' in data && !!data.types;

export const SignDataMessageReview = () => {
    const quote = useSelector(selectTradingExchangeSelectedQuote);
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const signData = quote?.signData;

    if (signData?.type !== 'eip712-typed-data' || !isTypedData(signData.data)) {
        console.warn('SignDataMessageReview: signData is not eip712-typed-data', { signData });

        return null;
    }

    const typedData = signData.data;
    const messageLines = getTypedMessageLines(typedData);
    const signerAddress = getSignerAddress(sendAccount);

    return (
        <VStack spacing="sp12">
            <Text variant="body-md-strong">
                <Translation id="moduleTrading.tradingReviewOutputs.signData.heading" />
            </Text>
            {signerAddress && (
                <Card>
                    <VStack spacing="sp8">
                        <Text variant="body-sm-strong">
                            <Translation id="moduleTrading.tradingReviewOutputs.signData.address" />
                        </Text>
                        <AddressFormatter
                            value={signerAddress}
                            format="full"
                            variant="body-sm"
                            selectable
                        />
                    </VStack>
                </Card>
            )}
            <SignDataCard
                titleId="moduleTrading.tradingReviewOutputs.signData.domain"
                lines={getTypedDataStructLines(typedData.types, 'EIP712Domain', typedData.domain)}
            />
            {messageLines.length > 0 && (
                <SignDataCard
                    titleId="moduleTrading.tradingReviewOutputs.signData.message"
                    lines={messageLines}
                />
            )}
        </VStack>
    );
};
