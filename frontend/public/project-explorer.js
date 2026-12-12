function databaseExplorer() {
	const { tables } = schema;
	const groups = [
		[
			tr('Tài khoản', 'Identity & Access'),
			'users refresh_tokens password_reset_tokens',
		],
		[
			tr('Khóa học và học liệu', 'Course & Content'),
			'courses categories course_instructors cohorts course_prerequisites course_sections lessons lesson_materials',
		],
		[
			tr('Học tập và đánh giá', 'Learning & Assessment'),
			'enrollments lesson_progress quizzes quiz_questions quiz_options submissions submission_answers submission_files discussion_threads discussion_posts',
		],
		[
			tr('Phân tích và AI', 'Analytics & AI'),
			'learning_events risk_predictions interventions model_versions ai_jobs tutor_sessions tutor_steps',
		],
		[
			tr('Vận hành và nhật ký', 'Ops & Audit'),
			'notifications alert_settings audit_logs content_reports',
		],
	].map(([title, names]) => [title, names.split(' ')]);
	const links = Object.entries(tables).flatMap(([source, t]) =>
		t.keys.filter((k) => k.target).map((k) => ({ ...k, source })),
	);
	const escape = (value) =>
		String(value)
			.replaceAll('&', '&amp;')
			.replaceAll('<', '&lt;')
			.replaceAll('>', '&gt;');
	const tableIcon =
		'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none"><rect x="1" y="2" width="14" height="12" rx="2"/><path d="M1 6h14M1 10h14M6 6v8"/></svg>';
	const root = document.getElementById('explorer');
	const searchLabel = tr('Tìm bảng hoặc cột', 'Search tables or columns');
	const count = Object.keys(tables).length;
	const tabs = [
		tr('Cột', 'Columns'),
		tr('Quan hệ', 'Relationships'),
		tr('Chỉ mục và ràng buộc', 'Indexes & constraints'),
	];
	let current = 'courses',
		tab = 0;
	root.innerHTML = `<div class="db-intro"><h2>${tr('Tra cứu cấu trúc dữ liệu', 'Database Explorer')}</h2><span>PostgreSQL · ${count} ${tr('bảng', 'tables')} · ${links.length} ${tr('khóa ngoại', 'foreign keys')}</span></div>
 <div class="db-shell"><div class="db-tree"><div class="db-search"><input type="search" aria-label="${searchLabel}" placeholder="${searchLabel}"></div>
 <div class="db-list"></div><select class="db-mobile" aria-label="${tr('Chọn bảng', 'Choose a table')}"></select></div>
 <div class="db-panel"><div class="db-title"></div>
 <div class="db-tabs">${tabs.map((title, i) => `<button data-tab="${i}">${title}</button>`).join('')}</div>
 <div class="db-content" tabindex="0"></div></div></div>
 <div class="db-source">${tr('Cấu trúc từ migration UniPrep', 'UniPrep schema from migrations')} · ${schema.revision} · <a href="${repo}/tree/e39ffb3/backend/src/database/migrations">SQL ↗</a></div>`;
	const get = (selector) => root.querySelector(selector);
	const search = get('input'),
		list = get('.db-list'),
		mobile = get('.db-mobile'),
		panel = get('.db-content');
	function renderList() {
		const q = search.value.trim().toLowerCase();
		const filtered = groups
			.map(([name, names]) => [
				name,
				names.filter(
					(n) =>
						n.includes(q) || tables[n].columns.some((c) => c.name.includes(q)),
				),
			])
			.filter(([, names]) => names.length);
		const none = tr('Không tìm thấy bảng', 'No matching tables');
		list.innerHTML =
			filtered
				.map(
					([name, names]) =>
						`<div class="db-group">${name}</div>${names.map((n) => `<button data-table="${n}" aria-pressed="${current === n}">${tableIcon}${n}</button>`).join('')}`,
				)
				.join('') || `<p>${none}</p>`;
		mobile.innerHTML =
			`<option value="" disabled>${filtered.length ? tr('Chọn bảng', 'Select a table') : none}</option>` +
			filtered
				.map(
					([name, names]) =>
						`<optgroup label="${name}">${names.map((n) => `<option>${n}</option>`).join('')}</optgroup>`,
				)
				.join('');
		mobile.value = filtered.some(([, names]) => names.includes(current))
			? current
			: '';
	}
	const grid = (heads, rows) =>
		`<table><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
	function columns(t) {
		return grid(
			[
				tr('Tên cột', 'Column'),
				tr('Kiểu dữ liệu', 'Type'),
				tr('Bắt buộc', 'Required'),
				tr('Mặc định', 'Default'),
				tr('Tham chiếu', 'References'),
			],
			t.columns.map((c) => {
				const keys = t.keys.filter((k) => k.cols.includes(c.name));
				const fk = keys.find((k) => k.target);
				const badge = keys.some((k) => k.kind === 'p') ? 'PK' : fk ? 'FK' : '';
				return [
					`<code>${c.name}</code> ${badge ? `<span class="key ${badge}">${badge}</span>` : ''}`,
					escape(c.type),
					c.required ? tr('Có', 'Yes') : tr('Không', 'No'),
					c.def === null ? '—' : `<code>${escape(c.def)}</code>`,
					fk
						? `<button data-table="${fk.target}">${fk.target}.${fk.refs.join(', ')} ↗</button>`
						: '—',
				];
			}),
		);
	}
	function constraints(t) {
		const types = {
			p: 'PRIMARY KEY',
			f: 'FOREIGN KEY',
			u: 'UNIQUE',
			c: 'CHECK',
		};
		return (
			`<h3>${tr('Chỉ mục', 'Indexes')} · ${t.indexes.length}</h3>` +
			grid(
				[
					tr('Tên', 'Name'),
					tr('Loại', 'Type'),
					tr('Cột và điều kiện', 'Columns and conditions'),
				],
				t.indexes.map((i) => [
					i.name,
					i.def.startsWith('CREATE UNIQUE') ? 'UNIQUE' : 'INDEX',
					`<code>${escape(i.def.split(' USING ').at(-1))}</code>`,
				]),
			) +
			`<h3>${tr('Ràng buộc', 'Constraints')} · ${t.keys.length}</h3>` +
			grid(
				[tr('Tên', 'Name'), tr('Loại', 'Type'), 'SQL'],
				t.keys.map((k) => [
					k.name,
					types[k.kind],
					`<code>${escape(k.def)}</code>`,
				]),
			)
		);
	}
	function graph(edges) {
		// Group adjacent keys by the table on the opposite side of the relationship.
		const groups = new Map();
		for (const k of edges.sort(
			(a, b) => Number(b.source === current) - Number(a.source === current),
		)) {
			const other = k.source === current ? k.target : k.source;
			if (!groups.has(other)) groups.set(other, []);
			groups.get(other).push(k);
		}
		let y = 20,
			lines = '',
			nodes = '',
			ports = '';
		for (const [name, keys] of groups) {
			const top = y;
			let fields = '';
			y += 34;
			for (const k of keys) {
				const outgoing = k.source === current;
				const left = outgoing ? k.cols : k.refs,
					right = outgoing ? k.refs : k.cols;
				const optional = !tables[k.source].columns.find(
					(c) => c.name === k.cols[0],
				).required;
				const one = optional ? '0..1' : '1';
				const py = y + 15;
				ports += `<text x="28" y="${py + 5}">${left.join(', ')}</text>`;
				lines += `<path d="M${outgoing ? 244 : 438} ${py}H${outgoing ? 438 : 244}" marker-end="url(#db-tip)" stroke="#6081ad" stroke-width="1.6"/>
 <text class="cardinality" x="258" y="${py - 5}">${outgoing ? '0..N' : one}</text><text class="cardinality" text-anchor="end" x="422" y="${py - 5}">${outgoing ? one : '0..N'}</text>`;
				fields += `<text x="458" y="${py + 5}">${right.join(', ')}</text>`;
				y += 32;
			}
			const h = y - top + 7;
			nodes += `<a href="#explorer" data-table="${name}" aria-label="${name}"><rect x="440" y="${top}" width="242" height="${h}" rx="6"/><text class="db-node" x="458" y="${top + 23}">${name} ↗</text>${fields}</a>`;
			y += 25;
		}
		return `<div class="db-help">${tr('Chọn bảng bên phải để xem tiếp. Mũi tên đi từ khóa ngoại đến bảng được tham chiếu.', 'Select a table on the right to explore it. Arrows point from foreign keys to the referenced table.')} 0..1 = ${tr('không hoặc một', 'zero or one')} · 0..N = ${tr('không hoặc nhiều', 'zero or many')}</div>
 <svg class="db-graph" viewBox="0 0 700 ${y}" aria-label="${tabs[1]} · ${current}"><defs><marker id="db-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path fill="#6081ad" d="M0 0L10 5L0 10Z"/></marker></defs>
 <rect x="10" y="20" width="232" height="${y - 38}" rx="7" fill="#edf4ff" stroke="#87a9df"/><text class="db-node" x="28" y="43">${current}</text>
 ${ports}${lines}${nodes}</svg>`;
	}
	function show() {
		const t = tables[current],
			related = links.filter(
				(k) => k.source === current || k.target === current,
			);
		get('.db-title').innerHTML =
			`${tableIcon}<b>${current}</b> <span>${t.columns.length} ${tr('cột', 'columns')} · ${related.length} ${tr('quan hệ', 'relationships')}</span>`;
		root
			.querySelectorAll('[data-tab]')
			.forEach((b, i) => b.setAttribute('aria-pressed', i === tab));
		panel.innerHTML = [
			() => columns(t),
			() => graph(related),
			() => constraints(t),
		][tab]();
		panel.scrollTo(0, 0);
	}
	function choose(name) {
		current = name;
		search.value = '';
		renderList();
		show();
		const active = list.querySelector('[aria-pressed=true]');
		if (
			active &&
			(active.offsetTop < list.scrollTop ||
				active.offsetTop + active.offsetHeight >
					list.scrollTop + list.clientHeight)
		)
			list.scrollTop = active.offsetTop - 60;
	}
	root.onclick = (e) => {
		const target = e.target.closest('[data-table],[data-tab]');
		if (!target) return;
		e.preventDefault();
		if (target.dataset.table) choose(target.dataset.table);
		else {
			tab = Number(target.dataset.tab);
			show();
		}
	};
	mobile.onchange = () => choose(mobile.value);
	search.oninput = renderList;
	search.onkeydown = (e) => {
		if (e.key === 'Enter') list.querySelector('button')?.click();
	};
	renderList();
	show();
}
