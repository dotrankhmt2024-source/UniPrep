const flows = [
	[
		'02:58',
		tr('Ghi danh học phần', 'Course enrollment'),
		tr(
			'Sau khi đăng ký, học viên thấy trạng thái đã ghi danh và có thể mở bài học.',
			'After enrolling, the student sees the updated status and can open the lesson.',
		),
	],
	[
		'05:24',
		tr('Xem lại bài làm', 'Reviewing a quiz'),
		tr(
			'Hệ thống hiển thị lựa chọn của học viên, đáp án đúng và lời giải từng câu.',
			'Students can compare their choices with the correct answers and read an explanation for each question.',
		),
	],
	[
		'07:06',
		tr('Hỏi trợ giảng AI', 'Asking the AI tutor'),
		tr(
			'Trợ giảng tóm tắt bài đang học và dẫn nguồn từ học liệu của môn.',
			'The tutor summarizes the current lesson and cites the course materials.',
		),
	],
	[
		'09:33',
		tr('Công bố bài học', 'Publishing a lesson'),
		tr(
			'Giảng viên soạn nội dung, bật công bố và lưu bài cho lớp.',
			'An instructor writes the lesson, turns on publishing and saves it for the class.',
		),
	],
	[
		'13:21',
		tr('Giới hạn số người cần hỗ trợ', 'Setting a limit on outreach'),
		tr(
			'Giảng viên giảm số học viên cần ưu tiên trong một lượt từ 10 xuống 3.',
			'The instructor reduces the number of students to prioritize in one round from ten to three.',
		),
	],
	[
		'15:59',
		tr('Đánh giá sau can thiệp', 'Following up after outreach'),
		tr(
			'Trong kịch bản mô phỏng 7 ngày, học viên mẫu 23 chuyển từ nguy cơ cao xuống trung bình.',
			'After seven simulated days, demo student 23 moves from high to medium risk.',
		),
	],
	[
		'16:29',
		tr('Đối soát thông báo', 'Checking notification delivery'),
		tr(
			'Trong 15 người nhận dự kiến, hệ thống gửi cho 3 người, bỏ qua 12 và chặn 0.',
			'Of 15 potential recipients, 3 received a message, 12 were skipped and none were blocked.',
		),
	],
];
const demoId = 'TE9Am1YDO70';
const demoEmbed = 'https://www.youtube-nocookie.com/embed/' + demoId;
function evidence(i) {
	const [time, title, desc] = flows[i];
	const [minutes, seconds] = time.split(':').map(Number);
	return `<figure><div class="shot"><a href="evidence/c${i + 1}.jpg" target="_blank" aria-label="${tr(`Phóng to ảnh `, `Enlarge screenshot of `)}${title}"><img src="evidence/c${i + 1}.jpg" alt="${title}"></a><button class="cue" data-start="${minutes * 60 + seconds}" aria-label="${tr(`Xem ${title} lúc ${time}`, `Play ${title} at ${time}`)}">▶ ${time}</button></div><figcaption><small>${i < 3 ? tr('HỌC VIÊN', 'STUDENT') : tr('GIẢNG VIÊN', 'INSTRUCTOR')} · C0${i + 1}</small><h2>${title}</h2><p>${desc}</p><code>record-c${i + 1}.mjs</code></figcaption></figure>`;
}
function report() {
	return `<div class="stats">
<div><small>JEST · UNIT TEST</small><b>${passed}<em> / ${cases.length}</em></b> ${tr(`Bài kiểm thử đạt`, `Tests passed`)}</div>
<div><small>PLAYWRIGHT · E2E</small><b>07</b> ${tr(`Luồng đã ghi hình`, `Recorded workflows`)}</div>
<div><small>${tr(`VIDEO MINH CHỨNG`, `DEMO VIDEO`)}</small><b>17:25</b> ${tr(`Thời lượng · 1080p`, `Duration · 1080p`)}</div>
</div>
<div class="row toolbar"><div class="switch"><button id="evidence">E2E · Playwright</button><button id="unit">Unit · Jest</button></div><button id="print">${tr(`In / Lưu PDF`, `Print / Save PDF`)}</button></div>
<div id="gallery">
<div class="row demo-heading"><h2>${tr(`Video demo UniPrep`, `UniPrep demo`)}</h2><a href="https://youtu.be/${demoId}" target="_blank" rel="noopener">${tr(`Mở trên YouTube`, `Open on YouTube`)} ↗</a></div>
<iframe id="demo" title="${tr(`UniPrep · Demo 7 luồng E2E với Playwright`, `UniPrep · Seven end-to-end Playwright workflows`)}" src="${demoEmbed}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
<h2>${tr(`Minh chứng theo hành trình người dùng`, `Recorded user journeys`)}</h2>
<p>${tr(`Ngày 05/12/2026 · Playwright điều khiển Chrome trên dữ liệu demo. Chọn mốc thời gian để phát đoạn tương ứng hoặc chọn ảnh để xem bản gốc.`, `5 December 2026 · Playwright ran these workflows in Chrome using demo data. Select a timestamp to play that scene or open a screenshot for the original Vietnamese interface.`)}</p>
<div class="feature">${evidence(0)}</div><div class="gallery">${flows
		.slice(1)
		.map((_, i) => evidence(i + 1))
		.join('')}</div>
<article><h2>${tr(`Phạm vi minh chứng`, `What the recordings show`)}</h2>${tr(`7 đoạn ghi hình thể hiện các thao tác và kết quả trên giao diện. Chưa có bảng điểm tự động của hai bộ kiểm thử riêng trong repo.`, `The seven recordings show actions and results in the browser. The separate Playwright and Supertest suites do not have published pass counts here.`)}
<p>${link(repo + '/tree/b22d9a3/e2e/tests', tr('Playwright · 24 kịch bản mặc định', 'Playwright \u00b7 24 default scenarios'))} &nbsp; ${link(repo + '/tree/b22d9a3/backend/test', tr('Supertest · 8 kịch bản', 'Supertest \u00b7 8 scenarios'))}</p></article></div>
<div id="units" hidden><h2>${tr(`Kiểm thử đơn vị · `, `Unit tests · `)}${tr(`${suites.length} bộ`, `${suites.length} suites`)}</h2><p>12/12/2026 · b22d9a3 · ${tr(`Chạy trong backend với`, `Run in the backend directory with`)} <code>npm test -- --runInBand</code></p>
<div class="row toolbar"><input type="search" placeholder="${tr(`Tìm bộ hoặc tên bài…`, `Search suites or tests…`)}" aria-label="${tr(`Tìm kiểm thử`, `Search tests`)}"><button id="expand">${tr('Mở tất cả', 'Expand all')}</button></div>
<div id="matches"></div></div>${link(repo + '/blob/b22d9a3/testing_guild.md', tr('Hướng dẫn kiểm thử thủ công', 'Manual testing guide (Vietnamese)'))}`;
}
function bindReport() {
	const el = (id) => document.getElementById(id);
	const demo = el('demo');
	main.querySelectorAll('.cue').forEach((button) => {
		button.onclick = () => {
			demo.src = demoEmbed + '?start=' + button.dataset.start + '&autoplay=1';
			demo.scrollIntoView({ block: 'center' });
			demo.focus({ preventScroll: true });
		};
	});
	function tab(unit) {
		if (unit) demo.removeAttribute('src');
		else if (!demo.hasAttribute('src')) demo.src = demoEmbed;
		el('units').hidden = !unit;
		el('gallery').hidden = unit;
		el('evidence').setAttribute('aria-pressed', !unit);
		el('unit').setAttribute('aria-pressed', unit);
	}
	el('unit').onclick = () => tab(true);
	el('evidence').onclick = () => tab(false);
	tab(false);
	const search = main.querySelector('input');
	const list = el('matches');
	const expand = el('expand');
	function toggle(open) {
		list.querySelectorAll('details').forEach((d) => (d.open = open));
		expand.textContent = open
			? tr('Thu gọn', 'Collapse all')
			: tr('Mở tất cả', 'Expand all');
	}
	expand.onclick = () => toggle(!!list.querySelector('details:not([open])'));
	search.oninput = () => {
		const q = search.value.trim().toLowerCase();
		list.innerHTML =
			suites
				.map(([name, tests]) => {
					const found = tests.filter(([t]) =>
						(name + ' ' + t).toLowerCase().includes(q),
					);
					if (!found.length) return '';
					return `<details><summary>${name} · ${found.length}</summary>${found.map(([t, state, ms]) => `<p><strong>${state === 'passed' ? tr('✓ Đạt', '\u2713 Passed') : state} · ${ms} ms</strong><br>${t.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</p>`).join('')}</details>`;
				})
				.join('') ||
			tr('<p>Không có kết quả phù hợp.</p>', 'No matching tests.');
		toggle(!!q);
	};
	search.oninput();
	el('print').onclick = () => window.print();
}
let printClosed = [];
window.addEventListener('beforeprint', () => {
	printClosed = Array.from(
		document.querySelectorAll('#matches details:not([open])'),
	);
	printClosed.forEach((d) => (d.open = true));
});
window.addEventListener('afterprint', () => {
	printClosed.forEach((d) => (d.open = false));
	printClosed = [];
});
