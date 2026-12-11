import { randomUUID } from 'node:crypto';
import { API_URL, DEMO_PASSWORD } from './env';

/**
 * Gọi REST API của backend để dựng dữ liệu nhanh (tạo học viên, ghi danh, chạy dự đoán) — phần
 * được kiểm thử vẫn đi qua giao diện.
 */
export class Api {
	constructor(private readonly token?: string) {}

	static async login(email: string, password = DEMO_PASSWORD): Promise<Api> {
		const body = await new Api().call<{ accessToken: string }>(
			'POST',
			'/auth/login',
			{ email, password },
		);
		return new Api(body.accessToken);
	}

	async call<T = unknown>(
		method: string,
		url: string,
		body?: unknown,
	): Promise<T> {
		const response = await fetch(API_URL + url, {
			method,
			headers: {
				'content-type': 'application/json',
				...(this.token && { authorization: `Bearer ${this.token}` }),
			},
			body: body === undefined ? undefined : JSON.stringify(body),
		});
		const json = (await response.json().catch(() => ({}))) as {
			data?: T;
			message?: unknown;
		};
		if (!response.ok)
			throw new Error(
				`${method} ${url} → ${response.status}: ${JSON.stringify(json.message ?? json).slice(0, 300)}`,
			);
		return json.data as T;
	}
}

export interface NewStudent {
	email: string;
	password: string;
	fullName: string;
	api: Api;
}

/** Email học viên mới, không trùng giữa các lần chạy. */
export const uniqueEmail = (prefix = 'e2e') =>
	`${prefix}.${Date.now().toString(36)}${randomUUID().slice(0, 4)}@example.test`;

/** Đăng ký một học viên mới qua API, trả kèm client đã đăng nhập. */
export async function createStudent(
	fullName = 'Học viên E2E',
): Promise<NewStudent> {
	const email = uniqueEmail();
	const password = 'E2e@2026x';
	await new Api().call('POST', '/auth/register', { email, password, fullName });
	return { email, password, fullName, api: await Api.login(email, password) };
}

export async function enroll(
	student: NewStudent,
	courseId: string,
	cohortId?: string,
): Promise<void> {
	await student.api.call('POST', '/enrollments', {
		courseId,
		...(cohortId && { cohortId }),
	});
}
