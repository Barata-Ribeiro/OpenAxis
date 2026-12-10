import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig, lazyPlugins } from 'vite-plus';

const IGNORE_PATTERNS = [
    '.github/**',
    '**/.agents/**',
    '**/.claude/**',
    '**/.cursor/**',
    '**/.junie/**',
    '**/vendor/**',
    'node_modules/**',
    'public/**',
    'bootstrap/ssr/**',
    'tailwind.config.js',
    'resources/js/actions/**',
    'resources/js/components/ui/*',
    'resources/js/routes/**',
    'resources/js/wayfinder/**',
];

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            detectTls: !process.env.CI,
            refresh: true,
            fonts: [
                bunny('Inter', { weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] }),
                bunny('JetBrains Mono', { weights: [100, 200, 300, 400, 500, 600, 700, 800] }),
                bunny('Noto Serif Georgian', { weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] }),
            ],
        }),
        inertia({ ssr: { cluster: true } }),
        react(),
        babel({ presets: [reactCompilerPreset()] }),
        tailwindcss(),
        wayfinder({ formVariants: true }),
    ]),
    build: {
        target: 'esnext',
        minify: 'oxc',
        rolldownOptions: {
            output: {
                entryFileNames: '[hash].js',
                chunkFileNames: '[hash].js',
                assetFileNames: '[hash].[ext]',
                minify: true,
            },
        },
        cssCodeSplit: true,
        sourcemap: false,
        assetsInlineLimit: 4096,
    },
    environments: {
        client: {
            build: {
                rolldownOptions: {
                    output: {
                        codeSplitting: {
                            groups: [
                                { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/ },
                                {
                                    name: 'realtime',
                                    test: /[\\/]node_modules[\\/](@laravel[\\/]echo-react|laravel-echo|pusher-js)[\\/]/,
                                },
                                { name: 'inertia', test: /[\\/]node_modules[\\/]@(inertiajs|inertiaui)[\\/]/ },
                            ],
                        },
                    },
                },
            },
        },
        ssr: {
            build: {
                rolldownOptions: {
                    output: {
                        entryFileNames: 'ssr.js',
                    },
                },
            },
        },
    },
    server: {
        host: 'openaxis.test',
        port: 5173,
        watch: {
            usePolling: false,
            ignored: IGNORE_PATTERNS,
        },
    },
    lint: {
        jsPlugins: [
            { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
            { name: '@shadcn/lint', specifier: '@shadcn/lint' },
        ],
        rules: {
            'vite-plus/prefer-vite-plus-imports': 'error',
            '@shadcn/lint/no-arbitrary-values': 'error',

            // Bug & Logic Error Prevention
            eqeqeq: ['error', 'always'],
            'no-await-in-loop': 'error',
            'array-callback-return': 'error',
            'no-param-reassign': 'error',
            'no-constant-binary-expression': 'error',
            'typescript/consistent-type-imports': [
                'error',
                {
                    disallowTypeAnnotations: true,
                    fixStyle: 'separate-type-imports',
                    prefer: 'type-imports',
                },
            ],

            // Modern ES6+ & Best Practices
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            'no-console': ['warn', { allow: ['warn', 'error'] }],
            'import/no-self-import': 'error',
            'prefer-const': 'error',
            'no-var': 'error',
            'prefer-template': 'error',
            'object-shorthand': 'error',
            curly: ['error', 'multi-or-nest'],
            'no-duplicate-imports': 'error',
        },
        ignorePatterns: IGNORE_PATTERNS,
        options: { denyWarnings: true, typeAware: true },
    },
    fmt: {
        printWidth: 120,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: IGNORE_PATTERNS,
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
