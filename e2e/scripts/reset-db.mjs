// Dựng lại DB test cho e2e: tạo DB nếu chưa có → chạy migration → xoá sạch dữ liệu → seed.
//
// Dùng chung kết nối `DB_*` trong `backend/.env`, chỉ thay tên DB bằng `E2E_DB_NAME` (mặc định
// `uniprep_e2e`). Tên DB bắt buộc kết thúc bằng `_e2e`: script TRUNCATE mọi bảng nên không bao giờ
// được chạy nhầm vào DB dev.
//
// Chạy tay: `npm run db:reset` (trong thư mục e2e). `playwright test` cũng tự gọi trước mỗi lần chạy
// (global-setup), trừ khi đặt `E2E_SKIP_RESET=1`.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_DIR = path.resolve(HERE, '..', '..', 'backend');

/** Cấu hình kết nối DB test (đọc `backend/.env`, không in mật khẩu). */
export const e2eDbConfig = () => {
	const env = dotenv.config({ path: path.join(BACKEND_DIR, '.env') }).parsed ?? {};
	const pick = (key, fallback) => process.env[key] ?? env[key] ?? fallback;
	const database = process.env.E2E_DB_NAME ?? 'uniprep_e2e';
	if (!database.endsWith('_e2e'))
		throw new Error(
			`E2E_DB_NAME="${database}" phải kết thúc bằng "_e2e" (script sẽ xoá sạch dữ liệu của DB này).`,
		);
	const host = pick('DB_HOST', 'localhost');
	return {
		host,
		port: Number(pick('DB_PORT', 5432)),
		user: pick('DB_USERNAME', 'postgres'),
		password: pick('DB_PASSWORD', 'postgres'),
		database,
		ssl:
			host === 'localhost' || host === '127.0.0.1'
				? false
				: { rejectUnauthorized: false },
	};
};

const runBackendScript = (script, database) => {
	const result = spawnSync(`npm run ${script}`, {
		cwd: BACKEND_DIR,
		env: { ...process.env, DB_NAME: database },
		stdio: 'inherit',
		shell: true,
	});
	if (result.status !== 0)
		throw new Error(`"npm run ${script}" (DB ${database}) thất bại`);
};

export async function resetE2eDatabase({ log = console.log } = {}) {
	const config = e2eDbConfig();
	const started = Date.now();

	const admin = new pg.Client({ ...config, database: 'postgres' });
	await admin.connect();
	const exists = await admin.query('select 1 from pg_database where datname = $1', [
		config.database,
	]);
	if (!exists.rowCount) {
		await admin.query(`create database "${config.database}"`);
		log(`[e2e] Đã tạo DB ${config.database}`);
	}
	await admin.end();

	runBackendScript('migration:run', config.database);

	const client = new pg.Client(config);
	await client.connect();
	const { rows } = await client.query(
		`select tablename from pg_tables where schemaname = 'public' and tablename <> 'typeorm_migrations'`,
	);
	if (rows.length)
		await client.query(
			`truncate ${rows.map((r) => `"public"."${r.tablename}"`).join(', ')} restart identity cascade`,
		);
	await client.end();
	log(`[e2e] Đã xoá dữ liệu ${rows.length} bảng`);

	runBackendScript('seed', config.database);
	log(`[e2e] DB ${config.database} sẵn sàng (${((Date.now() - started) / 1000).toFixed(1)} s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	resetE2eDatabase().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	});
}
