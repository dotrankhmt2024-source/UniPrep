import type { ClientConfig } from 'pg';

export declare const BACKEND_DIR: string;
export declare function e2eDbConfig(): ClientConfig & { database: string };
export declare function resetE2eDatabase(options?: {
	log?: (message: string) => void;
}): Promise<void>;
