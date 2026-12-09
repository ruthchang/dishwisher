import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'**/browser.spec.mjs',use:{baseURL:'https://localhost:3443',ignoreHTTPSErrors:true,trace:'retain-on-failure',screenshot:'only-on-failure'},projects:[{name:'chromium',use:{browserName:'chromium'}},{name:'webkit',use:{browserName:'webkit'}}]});
