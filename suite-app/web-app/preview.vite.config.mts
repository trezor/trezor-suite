import { type Plugin, defineConfig } from 'vite';

import { getSecurityHeaders, getSecurityHeadersByPath } from './constants/webSecurityHeaders';

const PREVIEW_HEADERS = { 'Document-Policy': 'js-profiling' };

/**
 * Sets the security headers per path like production does.
 * `preview.headers` can't do it, because it applies one set to every path.
 */
const securityHeadersPlugin = (): Plugin => {
    const defaultHeaders = { ...getSecurityHeaders(), ...PREVIEW_HEADERS };
    const headersByPath = new Map(
        Array.from(getSecurityHeadersByPath(), ([path, headers]) => [
            path,
            { ...headers, ...PREVIEW_HEADERS },
        ]),
    );

    return {
        name: 'suite-web-security-headers',
        configurePreviewServer: server => {
            const { base } = server.config;

            server.middlewares.use((req, res, next) => {
                // A base URL argument would read a request path starting with `//` as a host.
                const { pathname } = new URL(`http://localhost${req.url ?? '/'}`);
                // Vite strips the base after this middleware, so strip it here for the lookup.
                const buildPath = pathname.startsWith(base)
                    ? `/${pathname.slice(base.length)}`
                    : pathname;
                const headers = headersByPath.get(buildPath) ?? defaultHeaders;

                for (const [name, value] of Object.entries(headers)) {
                    res.setHeader(name, value);
                }

                next();
            });
        },
    };
};

export default defineConfig({
    plugins: [securityHeadersPlugin()],
    preview: {
        port: 8000,
        open: true,
    },
});
