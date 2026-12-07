import { useLayoutEffect, useRef } from 'react';

import { useTheme } from 'styled-components';

import { useFormatters } from '@suite-common/formatters';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

interface CommonProps {
    setWidth: (n: number) => void;
    [k: string]: any;
}

type GraphYAxisTickProps =
    | ({ localCurrency: string; symbol?: never } & CommonProps)
    | ({ symbol: NetworkSymbol; localCurrency?: never } & CommonProps);

export const GraphYAxisTick = ({
    x,
    y,
    payload,
    setWidth,
    localCurrency,
    symbol,
}: GraphYAxisTickProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    const theme = useTheme();
    const ref = useRef<SVGGElement>(null);

    useLayoutEffect(() => {
        if (ref.current) {
            const rect = ref.current.getBoundingClientRect();
            setWidth(rect.width);
        }
    }, [ref, setWidth]);

    return (
        <g ref={ref} transform={`translate(${x},${y})`}>
            <text
                x={0}
                y={0}
                dy={2}
                textAnchor="start"
                fill={theme.contentSecondary}
                style={{ fontVariantNumeric: 'tabular-nums' }}
            >
                {localCurrency && (
                    <BaseCurrencyAmountFormatter
                        value={payload.value}
                        currency={localCurrency}
                        minimumFractionDigits={0}
                    />
                )}

                {symbol && (
                    <FormattedCryptoAmount
                        value={payload.value}
                        networkSymbol={symbol}
                        isRawString
                    />
                )}
            </text>
        </g>
    );
};
