import { useWatch } from 'react-hook-form';

import styled from 'styled-components';

import { TotalSent } from '@suite/send';
import { selectAreFeesLoading } from '@suite-common/wallet-core';
import { calculateTronFeeBreakdown } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

import { CardanoSentTokenInfo } from './CardanoSentTokenInfo';
import { SendReviewButton } from './SendReviewButton';
import { TronFeeContent } from './TronFeeContent';

const Container = styled.div`
    position: sticky;
    top: 80px;
`;

export const SendTotalSent = () => {
    const {
        account: { symbol, networkType, misc },
        composedLevels,
        control,
    } = useSendFormContext();
    const areFeesLoading = useSelector(state => selectAreFeesLoading(state, symbol));
    const selectedFee = useWatch({ control, name: 'selectedFee' }) || 'normal';
    const token = useWatch({ control, name: 'outputs.0.token' });

    const transactionInfo = composedLevels ? composedLevels[selectedFee] : undefined;
    const transaction =
        transactionInfo !== undefined && transactionInfo.type !== 'error'
            ? transactionInfo
            : undefined;
    const tronResources = misc && 'tronResources' in misc ? misc.tronResources : undefined;

    return (
        <Container>
            <TotalSent
                symbol={symbol}
                transaction={transaction}
                isLoading={areFeesLoading}
                isTokenTransfer={networkType === 'ethereum' && !!token}
                isRentIncluded={networkType === 'solana'}
                totalSentExtra={<CardanoSentTokenInfo />}
                feeContent={
                    networkType === 'tron' ? (
                        <TronFeeContent
                            symbol={symbol}
                            tronFees={calculateTronFeeBreakdown(transaction, tronResources, symbol)}
                        />
                    ) : undefined
                }
            >
                <SendReviewButton />
            </TotalSent>
        </Container>
    );
};
