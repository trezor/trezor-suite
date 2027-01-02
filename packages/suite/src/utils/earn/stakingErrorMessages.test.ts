import { getStakingErrorMessageId } from './stakingErrorMessages';

describe(getStakingErrorMessageId.name, () => {
    it.each([
        ['signing-expired', 'TR_TX_EXPIRED_MODAL_TITLE'],
        ['transaction-expired', 'TR_TX_EXPIRED_MODAL_TITLE'],
        ['nonce-too-low', 'TR_EARN_YIELD_ERROR_GENERIC'],
        ['Failure_FirmwareError', 'TR_EARN_YIELD_ERROR_GENERIC'],
    ])('names the code %s with %s', (code, messageId) => {
        expect(getStakingErrorMessageId(code)).toBe(messageId);
    });
});
