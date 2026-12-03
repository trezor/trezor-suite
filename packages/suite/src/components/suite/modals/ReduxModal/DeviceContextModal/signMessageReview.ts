type ParsedTypedData = {
    primaryType?: unknown;
    domain?: unknown;
    message?: unknown;
};

const parse = (message: string): ParsedTypedData | undefined => {
    try {
        const parsed: unknown = JSON.parse(message);

        return typeof parsed === 'object' && parsed !== null
            ? (parsed as ParsedTypedData)
            : undefined;
    } catch {
        return undefined;
    }
};

/**
 * What the sign-message review shows. The request type comes from the Connect method; only an
 * older Connect build that does not send it falls back to the shape of the message.
 */
export const getSignMessageReview = ({
    requestType,
    message,
}: {
    requestType?: string;
    message: string;
}) => {
    const parsed = parse(message);
    const looksLikeTypedData = !!(parsed?.primaryType && parsed?.domain && parsed?.message);
    const isTypedData =
        requestType === 'ethereumSignTypedData' ||
        (requestType === undefined && looksLikeTypedData);

    return {
        isTypedData,
        // Values are shown exactly as they are signed, punctuation included.
        domainText:
            isTypedData && parsed?.domain ? JSON.stringify(parsed.domain, null, 2) : undefined,
        messageText:
            isTypedData && parsed?.message ? JSON.stringify(parsed.message, null, 2) : message,
    };
};
