import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { BuyTrade, SellFiatTrade } from 'invity-api';

import { type RequestedAmountShortfall } from '@suite-common/trading';
import { BottomSheetFlashList, type BottomSheetFlashListHandleProps } from '@suite-native/atoms';

import {
    ESTIMATED_HEADER_HEIGHT,
    SimpleSheetHeader,
    type SimpleSheetHeaderProps,
} from '../SimpleSheetHeader';
import { PAYMENT_METHOD_LIST_ITEM_HEIGHT, PaymentMethodListItem } from './PaymentMethodListItem';

export type PaymentMethodsSheetProps<T extends BuyTrade | SellFiatTrade> = {
    quotes: T[];
    isVisible: boolean;
    onClose: () => void;
    onQuoteSelect: (quote: T) => void;
    getQuoteShortfall: (quote: T) => RequestedAmountShortfall | null;
    selectedQuote?: T;
    title: SimpleSheetHeaderProps['title'];
};

const EXTRA_LIST_PADDING = 20;

const keyExtractor = (item: BuyTrade | SellFiatTrade) => item.orderId ?? '';
const getEstimatedListHeight = (itemsCount: number, insetBottom: number) =>
    itemsCount * PAYMENT_METHOD_LIST_ITEM_HEIGHT +
    ESTIMATED_HEADER_HEIGHT +
    EXTRA_LIST_PADDING +
    insetBottom;

export const PaymentMethodSheet = <T extends BuyTrade | SellFiatTrade>({
    quotes,
    isVisible,
    onClose,
    onQuoteSelect,
    getQuoteShortfall,
    selectedQuote,
    title,
}: PaymentMethodsSheetProps<T>) => {
    const { bottom: insetBottom } = useSafeAreaInsets();

    return (
        <BottomSheetFlashList<T>
            isVisible={isVisible}
            onClose={onClose}
            renderItem={({ item, index }, { closeSheet }) => (
                <PaymentMethodListItem
                    quote={item}
                    shortfall={getQuoteShortfall(item)}
                    onPress={() => {
                        onQuoteSelect(item);
                        closeSheet();
                    }}
                    isFirst={index === 0}
                    isLast={index === quotes.length - 1}
                />
            )}
            handleComponent={({ closeSheet }: BottomSheetFlashListHandleProps) => (
                <SimpleSheetHeader onClose={closeSheet} title={title} />
            )}
            data={quotes}
            estimatedListHeight={getEstimatedListHeight(quotes.length, insetBottom)}
            keyExtractor={keyExtractor}
            extraData={selectedQuote?.orderId}
        />
    );
};
