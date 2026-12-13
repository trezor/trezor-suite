import { createRequire } from 'module';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { type Plugin } from 'vite';

/**
 * Vite settings shared between the app config in this package and `suite/component-tests`, so the
 * gallery the component tests render resolves modules the same way the shipped app does.
 *
 * `import.meta.url` rather than `__dirname`: depending on the importing config, this file is
 * either bundled or loaded directly as an ES module, and only the former shims `__dirname`.
 */
const require = createRequire(import.meta.url);
const packageDir = fileURLToPath(new URL('.', import.meta.url));

export const sharedAliases = [
    {
        find: 'core-js/actual',
        replacement: 'noop-core-js-actual',
    },
    {
        // Mirrors the webpack config: resolve CJS lodash imports (recharts') to the ESM build.
        find: 'lodash',
        replacement: 'lodash-es',
    },
    {
        // Mirrors the webpack config: coin selection runs the asm.js build of Cardano Serialization Lib.
        find: /^@emurgo\/cardano-serialization-lib-(nodejs|browser)$/,
        replacement: resolve(
            packageDir,
            '../../networks/cardano/network-cardano/generated/csl-asmjs/cardano_serialization_lib.js',
        ),
    },
    {
        find: 'crypto',
        replacement: require.resolve('crypto-browserify'),
    },
    {
        find: 'buffer',
        replacement: require.resolve('buffer'),
    },
    {
        find: 'stream',
        replacement: require.resolve('stream-browserify'),
    },
    {
        /**
         * Mirrors the webpack config's `vm: false`: asn1.js (crypto-browserify) takes its non-eval
         * fallback when the `vm` call throws, while vm-browserify would `eval`, which a CSP without
         * 'unsafe-eval' reports as a violation.
         */
        find: 'vm',
        replacement: resolve(packageDir, 'viteEmptyModule.ts'),
    },
];

// Plugin to provide a no-op replacement for core-js/actual as a virtual module
export const noopCoreJsPlugin = (): Plugin => {
    const virtualModuleId = 'noop-core-js-actual';
    const resolvedVirtualModuleId = '\0' + virtualModuleId;

    return {
        name: 'noop-core-js-actual',
        resolveId(id) {
            if (id === virtualModuleId) {
                return resolvedVirtualModuleId;
            }
        },
        load(id) {
            if (id === resolvedVirtualModuleId) {
                return '// No-op replacement for core-js/actual\nexport default {};';
            }
        },
    };
};
