import { resetE2eDatabase, e2eDbConfig } from './scripts/reset-db.mjs';
import { TestDb } from './support/db';
import { createStudent } from './support/api';
import { API_URL, FRONTEND_URL } from './support/env';

const reachable = async (url: string) => {
	try {
		await fetch(url, { signal: AbortSignal.timeout(5_000) });
		return true;
	} catch {
		return false;
	}
};

/**
 * 1. Dựng lại DB test (bỏ qua bằng `E2E_SKIP_RESET=1`).
 * 2. Kiểm tra backend + frontend đang chạy.
 * 3. Kiểm tra backend thật sự trỏ vào DB test: đăng ký một tài khoản qua API rồi tìm nó trong DB test.
 *    Không có bước này, test sẽ chạy (và ghi dữ liệu) vào DB dev nếu backend quên đổi `DB_NAME`.
 */
export default async function globalSetup() {
	const { database } = e2eDbConfig();
	if (process.env.E2E_SKIP_RESET !== '1') await resetE2eDatabase();

	if (!(await reachable(API_URL)))
		throw new Error(
			`Backend không chạy ở ${API_URL}. Bật backend trỏ vào DB test: DB_NAME=${database} npm run dev (xem e2e/README.md).`,
		);
	if (!(await reachable(FRONTEND_URL)))
		throw new Error(
			`Frontend không chạy ở ${FRONTEND_URL}. Bật: cd frontend && npm run dev.`,
		);

	const probe = await createStudent('E2E probe');
	const db = await TestDb.connect();
	try {
		const rows = await db.query('select 1 from users where email = $1', [
			probe.email,
		]);
		if (!rows.length)
			throw new Error(
				`Backend ở ${API_URL} KHÔNG dùng DB ${database} (tài khoản vừa đăng ký không có trong DB test). ` +
					`Khởi động lại backend với DB_NAME=${database}.`,
			);
	} finally {
		await db.close();
	}
}
