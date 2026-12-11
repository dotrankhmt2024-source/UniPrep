import { test as base } from '@playwright/test';
import { TestDb } from './db';

/** `db`: kết nối DB test, dùng chung cho cả worker (mọi test chạy tuần tự trên một worker). */
export const test = base.extend<object, { db: TestDb }>({
	db: [
		async ({}, use) => {
			const db = await TestDb.connect();
			await use(db);
			await db.close();
		},
		{ scope: 'worker' },
	],
});

export { expect } from '@playwright/test';
