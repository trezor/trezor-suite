import { type ReactNode } from 'react';

import { type AssetItemProps } from '../AssetItem/AssetItem';

export type AssetPickerRow<TValue> = Pick<
    AssetItemProps,
    'networkSymbol' | 'contractAddress' | 'balance' | 'badge' | 'isDisabled' | 'data-testid'
> & {
    value: TValue;
    tokenSymbol?: string;
    disabledTooltip?: ReactNode;
};

export type AssetPickerGroup<TValue> = {
    key: string;
    label: ReactNode;
    rows: readonly AssetPickerRow<TValue>[];
    'data-testid'?: string;
};

export type AssetPickerSection<TValue> = {
    label?: ReactNode;
    rows: readonly AssetPickerRow<TValue>[];
    groups?: readonly AssetPickerGroup<TValue>[];
};

export type AssetPickerItem<TValue> =
    | { type: 'label'; label: ReactNode }
    | { type: 'space' }
    | { type: 'row'; row: AssetPickerRow<TValue> }
    | { type: 'groups'; groups: readonly AssetPickerGroup<TValue>[] };
