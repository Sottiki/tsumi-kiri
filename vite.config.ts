/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cspPlugin } from './build/csp';

// file:// でも GitHub Pages でも開けるよう、相対パスで1つの HTML にまとめる。
// まとめた後に、外とつないでよい先を絞る CSP を HTML の頭に書く（cspPlugin は viteSingleFile の後ろに置く）
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), cspPlugin()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
