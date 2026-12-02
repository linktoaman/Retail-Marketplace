import { existsSync } from 'node:fs';

const domainSources = './src/domain/**/*.{js,jsx}';
const hasDomainSources = existsSync(new URL('./src/domain/', import.meta.url));

export default {
  testMatch: ['<rootDir>/tests/**/?(*.)+(spec|test).js?(x)'],
  collectCoverageFrom: ['src/**/*.{js,jsx}'],
  coverageReporters: ['text', 'json-summary'],
  coverageThreshold: {
    './src/catalog/filters.js': { branches: 80 },
    ...(hasDomainSources ? { [domainSources]: { branches: 80 } } : {}),
  },
  transform: {
    '^.+\\.jsx?$': [
      'babel-jest',
      {
        plugins: [
          ['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }],
          '@babel/plugin-transform-modules-commonjs',
        ],
      },
    ],
  },
};
