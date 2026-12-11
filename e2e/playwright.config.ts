import { defineConfig, devices } from '@playwright/test';
import { FRONTEND_URL } from './support/env';

/**
 * E2E UniPrep. Không có `webServer`: backend (trỏ vào DB `uniprep_e2e`) và frontend do người chạy test
 * tự bật — xem README.md. Mọi test dùng chung một DB nên chạy tuần tự (1 worker).
 *
 * Test gắn `@llm` (trợ giảng AI, nội dung bài do AI sinh) gọi DeepSeek, chậm và tốn phí: chỉ chạy khi
 * `E2E_LLM=1` (`npm run test:llm`).
 */
export default defineConfig({
	testDir: './tests',
	globalSetup: './global-setup.ts',
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 120_000,
	expect: { timeout: 15_000 },
	grepInvert: process.env.E2E_LLM === '1' ? undefined : /@llm/,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		...devices['Desktop Chrome'],
		baseURL: FRONTEND_URL,
		viewport: { width: 1440, height: 900 },
		locale: 'vi-VN',
		timezoneId: 'Asia/Ho_Chi_Minh',
		actionTimeout: 15_000,
		navigationTimeout: 30_000,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
});
