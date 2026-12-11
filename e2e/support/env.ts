import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const backendEnv =
	dotenv.config({
		path: path.resolve(HERE, '..', '..', 'backend', '.env'),
		processEnv: {},
	}).parsed ?? {};

export const FRONTEND_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000/api';

/** Mật khẩu của mọi tài khoản seed (`SEED_DEMO_PASSWORD`). */
export const DEMO_PASSWORD =
	process.env.SEED_DEMO_PASSWORD ??
	backendEnv.SEED_DEMO_PASSWORD ??
	'UniPrep@2026';

export const ACCOUNTS = {
	admin: { email: 'admin@uniprep.test', name: 'Quản trị viên UniPrep' },
	teacher: { email: 'giangvien1@uniprep.test', name: 'Nguyễn Văn An' },
	teacher2: { email: 'giangvien2@uniprep.test', name: 'Trần Thị Bình' },
	student: { email: 'hocvien@uniprep.test', name: 'Lê Minh Châu' },
} as const;

/** Mã khoá/lớp có trong seed (`backend/src/database/seeds`). */
export const SEED = {
	math: 'MATH101',
	physics: 'PHY101',
	mathL01: 'MATH101 — Lớp 01',
} as const;
