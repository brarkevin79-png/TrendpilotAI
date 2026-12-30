import type { Config } from 'tailwindcss';
const config: Config = { content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { ink: '#080B14', panel: '#101626', line: '#202A40', muted: '#8792AA', violet: '#8B5CF6' }, boxShadow: { glow: '0 0 40px rgba(139,92,246,.18)' } } }, plugins: [] };
export default config;
