import type { Options } from 'react-markdown';

import styled from 'styled-components';

import { RetryableLazy, createRetryableLazy } from '@trezor/lazy-loading';
import { typography } from '@trezor/theme';

const PlainText = styled.p`
    white-space: pre-wrap;
`;

/**
 * Lazy load because `react-markdown` pulls in the whole unified/remark/micromark parser,
 * which only articles, release notes and changelogs need.
 * A failed chunk load shows the source as plain text instead of crashing the app.
 */
const reactMarkdownLoader = createRetryableLazy(
    () => import(/* webpackExports: ['default'] */ 'react-markdown'),
);

const StyledMarkdown = styled.div`
    ${typography['body-sm']}

    color: currentcolor;

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        color: currentcolor;
    }

    h1 {
        margin: 8px 0 16px;
        ${typography['headline-sm']}
    }

    h2 {
        margin: 8px 0 12px;
        ${typography['body-md-strong']}
    }

    h3,
    h4,
    h5,
    h6 {
        margin: 4px 0 12px;
        ${typography['body-sm-strong']}
    }

    p,
    ul,
    ol {
        margin: 4px 0 12px;
    }

    ul,
    ol {
        padding: 0 0 0 24px;
        list-style: revert;
    }

    li {
        margin: 0 0 8px;
    }

    a {
        color: ${({ theme }) => theme.contentBrand};

        &:hover {
            text-decoration: underline;
        }
    }

    section[data-testid='guide-banner'] {
        p {
            margin: 0;
        }

        a {
            color: inherit;
        }
    }

    img {
        max-width: 100%;
    }

    strong {
        font-weight: bold;
    }
`;

export const Markdown = (options: Readonly<Options>) => (
    <StyledMarkdown data-component="Markdown">
        <RetryableLazy
            loader={reactMarkdownLoader}
            componentProps={options}
            errorFallback={<PlainText>{options.children}</PlainText>}
        />
    </StyledMarkdown>
);
