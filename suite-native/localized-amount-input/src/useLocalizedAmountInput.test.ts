import type { TextInputSelectionChangeEvent } from 'react-native';

import { act, renderHook } from '@suite-native/test-utils';

import { useLocalizedAmountInput } from './useLocalizedAmountInput';

const renderLocalizedAmountInput = async (rawAmount: string) => {
    const onRawAmountChange = jest.fn();
    const hook = await renderHook(
        ({ rawAmount: currentRawAmount }: { rawAmount: string }) =>
            useLocalizedAmountInput({
                rawAmount: currentRawAmount,
                locale: 'en-US',
                onRawAmountChange,
            }),
        { initialProps: { rawAmount } },
    );

    const changeText = (nextDisplayedAmount: string) =>
        act(() => {
            hook.result.current.onChangeText(nextDisplayedAmount);
        });

    return { ...hook, onRawAmountChange, changeText };
};

describe('useLocalizedAmountInput', () => {
    it('should keep a keypad decimal separator typed before the amount is re-rendered', async () => {
        const { onRawAmountChange, changeText } = await renderLocalizedAmountInput('1');

        await changeText('1,');
        await changeText('1,5');

        expect(onRawAmountChange).toHaveBeenLastCalledWith('1.5');
    });

    it('should keep editing the reported text while the amount is partially re-rendered', async () => {
        const { onRawAmountChange, changeText, rerender } = await renderLocalizedAmountInput('1');

        await changeText('1,');
        await changeText('1,5');
        await rerender({ rawAmount: '1.' });
        await changeText('1,50');

        expect(onRawAmountChange).toHaveBeenLastCalledWith('1.50');
    });

    it('should edit the rendered amount once it caught up with the reported edits', async () => {
        const { result, onRawAmountChange, changeText, rerender } =
            await renderLocalizedAmountInput('1');

        await changeText('1,');
        await rerender({ rawAmount: '1.' });
        await changeText('1.5');

        expect(result.current.value).toBe('1.');
        expect(onRawAmountChange).toHaveBeenLastCalledWith('1.5');
    });

    it('should keep typed digits while the amount is re-rendered with a group separator', async () => {
        const { onRawAmountChange, changeText, rerender } = await renderLocalizedAmountInput('123');

        await changeText('1234');
        await changeText('12345');
        await rerender({ rawAmount: '1234' });
        await changeText('123456');

        expect(onRawAmountChange).toHaveBeenLastCalledWith('123456');
    });

    it('should edit an amount set from outside instead of the reported text', async () => {
        const { onRawAmountChange, changeText, rerender } = await renderLocalizedAmountInput('1');

        await changeText('1,');
        await rerender({ rawAmount: '7' });
        await changeText('75');

        expect(onRawAmountChange).toHaveBeenLastCalledWith('75');
    });

    it.each([
        ['an empty amount', '', '5', '7'],
        ['a previous amount', '1', '12', '13'],
    ])(
        'should edit %s restored from outside after the reported edit was rendered',
        async (_, restoredRawAmount, reportedText, nextText) => {
            const { onRawAmountChange, changeText, rerender } =
                await renderLocalizedAmountInput(restoredRawAmount);

            await changeText(reportedText);
            await rerender({ rawAmount: reportedText });
            await rerender({ rawAmount: restoredRawAmount });
            await changeText(nextText);

            expect(onRawAmountChange).toHaveBeenLastCalledWith(nextText);
        },
    );

    it('should replace the whole selected amount', async () => {
        const { result, onRawAmountChange, changeText } = await renderLocalizedAmountInput('12');
        const selectAll = {
            nativeEvent: { selection: { start: 0, end: 2 } },
        } as TextInputSelectionChangeEvent;

        await act(() => {
            result.current.onSelectionChange(selectAll);
        });
        await changeText('5');

        expect(onRawAmountChange).toHaveBeenLastCalledWith('5');
    });

    it('should not report a rejected edit', async () => {
        const { onRawAmountChange, changeText } = await renderLocalizedAmountInput('1');

        await changeText('1a');

        expect(onRawAmountChange).not.toHaveBeenCalled();
    });
});
