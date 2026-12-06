import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'**/browser.spec.mjs',use:{baseURL:'http://127.0.0.1:3000',browserName:'chromium',trace:'retain-on-failure',screenshot:'only-on-failure'}});
