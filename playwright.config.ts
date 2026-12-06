import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
 testDir: "./e2e",
 timeout: 30000,
 use: { baseURL: "http://127.0.0.1:4180", trace: "retain-on-failure" },
 projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } },{ name:"mobile-chromium",use:{ ...devices["Pixel 7"] ,browserName:"chromium"} }],
 webServer: { command:"node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4180 --strictPort", url:"http://127.0.0.1:4180",reuseExistingServer:!process.env.CI,timeout:30000 }
});
