import { transformAddress } from './testExtends/customMatchers';

// Device screens that look the same in several flows, for `toShowOnDisplay`.

export const bitcoinRecipientScreen = (address: string) => ({
    T3W1: {
        header: { title: 'Send' },
        body: [transformAddress(address, 'fourTetragrams')],
        actions: { right_button: 'Continue' },
    },
    T3T1: {
        header: { title: 'Address', subtitle: 'Recipient #1' },
    },
});

export const evmRecipientScreen = (address: string) => {
    const body = [transformAddress(address, 'evmTetragrams')];

    return {
        T3W1: {
            header: { title: 'Send' },
            body,
            actions: { right_button: 'Continue' },
        },
        T3T1: {
            header: { title: 'Address', subtitle: 'Recipient' },
            body,
        },
    };
};

export const evmSummaryScreen = (amount: string, maximumFeeLines: string[]) => {
    const body = [['Amount'], [amount], ['Maximum fee'], maximumFeeLines];

    return {
        T3W1: {
            header: { title: 'Send' },
            body,
            actions: { right_button: 'Hold to sign' },
        },
        T3T1: {
            header: { title: 'Summary' },
            body,
        },
    };
};

export const cardanoConfirmationScreen = (fee: string) => {
    const body = [['Transaction fee'], [fee], ['Network'], ['Mainnet'], ['Valid since'], ['n/a']];

    return {
        T3W1: {
            header: { title: 'Confirm transaction' },
            body: [...body, ['TTL'], [/\d{9}$/]],
            actions: { right_button: 'Hold to confirm' },
        },
        T3T1: { body },
    };
};
