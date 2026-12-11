import pg from 'pg';
import { e2eDbConfig } from '../scripts/reset-db.mjs';

/**
 * Truy cập thẳng DB test để dựng tình huống (lùi ngày, ép điểm rủi ro) và kiểm tra dữ liệu app ghi ra
 * (`learning_events`, `interventions`). Luôn là DB `*_e2e` — `e2eDbConfig` từ chối tên khác.
 */
export class TestDb {
	private constructor(private readonly client: pg.Client) {}

	static async connect(): Promise<TestDb> {
		const client = new pg.Client(e2eDbConfig());
		await client.connect();
		return new TestDb(client);
	}

	async query<T extends pg.QueryResultRow = Record<string, unknown>>(
		sql: string,
		params: unknown[] = [],
	): Promise<T[]> {
		return (await this.client.query<T>(sql, params)).rows;
	}

	async one<T extends pg.QueryResultRow = Record<string, unknown>>(
		sql: string,
		params: unknown[] = [],
	): Promise<T> {
		const rows = await this.query<T>(sql, params);
		if (!rows.length) throw new Error(`Không có dòng nào: ${sql}`);
		return rows[0];
	}

	async courseId(code: string): Promise<string> {
		return (
			await this.one<{ id: string }>(
				'select id from courses where code = $1 and deleted_at is null',
				[code],
			)
		).id;
	}

	async cohortId(name: string): Promise<string> {
		return (
			await this.one<{ id: string }>('select id from cohorts where name = $1', [
				name,
			])
		).id;
	}

	async userId(email: string): Promise<string> {
		return (
			await this.one<{ id: string }>(
				'select id from users where lower(email) = lower($1)',
				[email],
			)
		).id;
	}

	/** Loại sự kiện `learning_events` của học viên trong khoá, theo thứ tự ghi. */
	async eventTypes(userId: string, courseId: string): Promise<string[]> {
		const rows = await this.query<{ event_type: string }>(
			`select event_type from learning_events where user_id = $1 and course_id = $2
			 order by created_at, id`,
			[userId, courseId],
		);
		return rows.map((row) => row.event_type);
	}

	async close(): Promise<void> {
		await this.client.end();
	}
}
