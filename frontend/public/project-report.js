const flows = [
	[
		'02:58',
		'Ghi danh học phần',
		'Sau khi đăng ký, học viên thấy trạng thái đã ghi danh và có thể mở bài học.',
	],
	[
		'05:24',
		'Xem lại bài làm',
		'Hệ thống hiển thị lựa chọn của học viên, đáp án đúng và lời giải từng câu.',
	],
	[
		'07:06',
		'Hỏi trợ giảng AI',
		'Trợ giảng tóm tắt bài đang học và dẫn nguồn từ học liệu của môn.',
	],
	[
		'09:33',
		'Công bố bài học',
		'Giảng viên soạn nội dung, bật công bố và lưu bài cho lớp.',
	],
	[
		'13:21',
		'Giới hạn số người cần hỗ trợ',
		'Giảng viên giảm số học viên cần ưu tiên trong một lượt từ 10 xuống 3.',
	],
	[
		'15:59',
		'Đánh giá sau can thiệp',
		'Trong kịch bản mô phỏng 7 ngày, học viên mẫu 23 chuyển từ nguy cơ cao xuống trung bình.',
	],
	[
		'16:29',
		'Đối soát thông báo',
		'Trong 15 người nhận dự kiến, hệ thống gửi cho 3 người, bỏ qua 12 và chặn 0.',
	],
];
const demoId = 'TE9Am1YDO70';
const demoEmbed = 'https://www.youtube-nocookie.com/embed/' + demoId;
function evidence(i) {
	const [time, title, desc] = flows[i];
	const [minutes, seconds] = time.split(':').map(Number);
	return `<figure><div class="shot"><a href="evidence/c${i + 1}.jpg" target="_blank" aria-label="Phóng to ảnh ${title}"><img src="evidence/c${i + 1}.jpg" alt="${title}"></a><button class="cue" data-start="${minutes * 60 + seconds}" aria-label="Xem ${title} lúc ${time}">▶ ${time}</button></div><figcaption><small>${i < 3 ? 'HỌC VIÊN' : 'GIẢNG VIÊN'} · C0${i + 1}</small><h2>${title}</h2><p>${desc}</p><code>record-c${i + 1}.mjs</code></figcaption></figure>`;
}
function report() {
	return `<div class="stats">
<div><small>JEST · UNIT TEST</small><b>${passed}<em> / ${cases.length}</em></b> Bài kiểm thử đạt</div>
<div><small>PLAYWRIGHT · E2E</small><b>07</b> Luồng đã ghi hình</div>
<div><small>VIDEO MINH CHỨNG</small><b>17:25</b> Thời lượng · 1080p</div>
</div>
<div class="row toolbar"><div class="switch"><button id="evidence">E2E · Playwright</button><button id="unit">Unit · Jest</button></div><button id="print">In / Lưu PDF</button></div>
<div id="gallery">
<div class="row demo-heading"><h2>Video demo UniPrep</h2><a href="https://youtu.be/${demoId}" target="_blank" rel="noopener">Mở trên YouTube ↗</a></div>
<iframe id="demo" title="UniPrep · Demo 7 luồng E2E với Playwright" src="${demoEmbed}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
<h2>Minh chứng theo hành trình người dùng</h2>
<p>Ngày 05/12/2026 · Playwright điều khiển Chrome trên dữ liệu demo. Chọn mốc thời gian để phát đoạn tương ứng hoặc chọn ảnh để xem bản gốc.</p>
<div class="feature">${evidence(0)}</div><div class="gallery">${flows
		.slice(1)
		.map((_, i) => evidence(i + 1))
		.join('')}</div>
<article><h2>Phạm vi minh chứng</h2>7 đoạn ghi hình thể hiện các thao tác và kết quả trên giao diện. Chưa có bảng điểm tự động của hai bộ kiểm thử riêng trong repo.
<p>${link(repo + '/tree/b22d9a3/e2e/tests', 'Playwright · 24 kịch bản mặc định')} &nbsp; ${link(repo + '/tree/b22d9a3/backend/test', 'Supertest · 8 kịch bản')}</p></article></div>
<div id="units" hidden><h2>Kiểm thử đơn vị · ${suites.length} bộ</h2><p>12/12/2026 · b22d9a3 · Chạy trong backend với <code>npm test -- --runInBand</code></p>
<div class="row toolbar"><input type="search" placeholder="Tìm bộ hoặc tên bài…" aria-label="Tìm kiểm thử"><button id="expand">Mở tất cả</button></div>
<div id="matches"></div></div>${link(repo + '/blob/b22d9a3/testing_guild.md', 'Hướng dẫn kiểm thử thủ công')}`;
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
		expand.textContent = open ? 'Thu gọn' : 'Mở tất cả';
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
					return `<details><summary>${name} · ${found.length}</summary>${found.map(([t, state, ms]) => `<p><strong>${state === 'passed' ? '✓ Đạt' : state} · ${ms} ms</strong><br>${t.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</p>`).join('')}</details>`;
				})
				.join('') || '<p>Không có kết quả phù hợp.</p>';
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
