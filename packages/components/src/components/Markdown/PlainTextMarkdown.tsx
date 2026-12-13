import { useEffect } from 'react';
import type { Options } from 'react-markdown';

import styled from 'styled-components';

const PlainText = styled.p`
    white-space: pre-wrap;
`;

export type PlainTextMarkdownProps = Readonly<Options> & {
    onLoadFailure: () => void;
};

/**
 * Stand-in rendered when `react-markdown` fails to load. Re-arms the loader in an effect
 * (after commit, not inside the loader's rejection handler) so this mount stays plain text across
 * re-renders while the next mount retries.
 */
export const PlainTextMarkdown = ({ children, onLoadFailure }: PlainTextMarkdownProps) => {
    useEffect(() => {
        onLoadFailure();
    }, [onLoadFailure]);

    return <PlainText>{children}</PlainText>;
};
