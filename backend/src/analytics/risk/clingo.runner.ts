/**
 * Chạy clingo (bản WebAssembly `clingo-wasm`) ngay trong tiến trình Node — không cần cài clingo hay
 * Python trong container.
 *
 * `clingo-wasm` là gói ESM-only còn backend biên dịch ra CommonJS: TypeScript sẽ đổi `import()` thành
 * `require()`, nên dùng `new Function` để giữ nguyên `import()` động của Node.
 *
 * **Giới hạn thời gian:** `--time-limit` không có tác dụng trong bản WebAssembly, nên mỗi lần giải có
 * đồng hồ phía Node. Hết giờ thì gọi `restart()` — huỷ worker đang giải, các lần chạy sau dùng worker
 * mới — và trả model tốt nhất đã nhận được (đánh dấu `optimal: false`). Nhờ vậy một bài toán khó
 * không bao giờ chặn hàng đợi chung.
 */
interface ClingoWitness {
	Value: string[];
	Costs?: number[];
}

interface ClingoOk {
	Result: 'SATISFIABLE' | 'UNSATISFIABLE' | 'UNKNOWN' | 'OPTIMUM FOUND';
	Call: { Witnesses?: ClingoWitness[] }[];
	Time?: { Total: number };
}

interface ClingoFail {
	Result: 'ERROR';
	Error: string;
}

interface ClingoModule {
	run: (
		program: string,
		models?: number,
		options?: string[],
		onModel?: (model: ClingoWitness) => void,
	) => Promise<ClingoOk | ClingoFail>;
	/** Huỷ worker đang chạy: lần chạy dở trả `ERROR`, các lần sau chạy trên worker mới. */
	restart: () => Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-implied-eval -- chuỗi cố định, chỉ để giữ `import()` ESM khi build CommonJS
const dynamicImport = new Function('specifier', 'return import(specifier)') as (
	specifier: string,
) => Promise<ClingoModule & { default?: ClingoModule }>;

let modulePromise: Promise<ClingoModule> | null = null;
/** clingo-wasm dùng một worker chung: xếp hàng để hai lần chạy không chen nhau. */
let queue: Promise<unknown> = Promise.resolve();

const load = (): Promise<ClingoModule> => {
	modulePromise ??= dynamicImport('clingo-wasm').then((mod) =>
		typeof mod.run === 'function' ? mod : (mod.default as ClingoModule),
	);
	return modulePromise;
};

/** Giới hạn mặc định cho mỗi lần giải trong app (ms). */
export const DEFAULT_SOLVE_TIMEOUT_MS = 10_000;

export interface SolveOptions {
	/** Giới hạn thời gian (ms); `0` = không giới hạn (chỉ dùng cho script offline). */
	timeoutMs?: number;
}

export interface ClingoAnswer {
	atoms: string[];
	optimal: boolean;
	costs: number[];
	timeSeconds: number | null;
	/** `true` khi hết giờ và đây là model tốt nhất tìm được tới lúc đó. */
	timedOut: boolean;
}

export class ClingoError extends Error {}

/**
 * Giải chương trình và trả answer set cuối cùng (với bài toán tối ưu, clingo in các model tốt dần nên
 * model cuối là model tối ưu nhất tìm được).
 */
export const solve = (
	program: string,
	options: string[] = [],
	{ timeoutMs = DEFAULT_SOLVE_TIMEOUT_MS }: SolveOptions = {},
): Promise<ClingoAnswer> => {
	const task = queue.then(async (): Promise<ClingoAnswer> => {
		const clingo = await load();
		let best: ClingoWitness | undefined;
		let timedOut = false;
		const timer =
			timeoutMs > 0
				? setTimeout(() => {
						timedOut = true;
						void clingo.restart();
					}, timeoutMs)
				: null;
		let result: ClingoOk | ClingoFail;
		try {
			result = await clingo.run(program, 0, options, (model) => {
				best = model;
			});
		} finally {
			if (timer) clearTimeout(timer);
		}

		if (result.Result === 'ERROR') {
			if (!timedOut) throw new ClingoError(result.Error);
			if (!best)
				throw new ClingoError(
					`clingo không tìm được nghiệm trong ${timeoutMs} ms`,
				);
			return {
				atoms: best.Value,
				optimal: false,
				costs: best.Costs ?? [],
				timeSeconds: timeoutMs / 1000,
				timedOut: true,
			};
		}
		if (result.Result === 'UNSATISFIABLE')
			throw new ClingoError('Chương trình ASP không có nghiệm (UNSATISFIABLE)');
		const witnesses = result.Call.flatMap((call) => call.Witnesses ?? []);
		const last = witnesses.at(-1);
		return {
			atoms: last?.Value ?? [],
			optimal: result.Result === 'OPTIMUM FOUND',
			costs: last?.Costs ?? [],
			timeSeconds: result.Time?.Total ?? null,
			timedOut: false,
		};
	});
	queue = task.catch(() => undefined);
	return task;
};
