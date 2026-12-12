const metricNotes = english
	? [
			'Higher scores mean the system is better at putting students at risk first.',
			'Of all flagged cases, how many ended in withdrawal or failure?',
			'Of all cases ending in withdrawal or failure, how many did UniPrep flag?',
			'This score balances finding students who need help with avoiding false alarms.',
		]
	: [
			'Điểm càng cao, hệ thống càng dễ xếp người cần hỗ trợ lên trước.',
			'Trong số những trường hợp được cảnh báo, bao nhiêu trường hợp cuối cùng rút môn hoặc không đạt?',
			'Trong số những trường hợp cuối cùng rút môn hoặc không đạt, hệ thống phát hiện được bao nhiêu?',
			'Điểm này tính đến cả việc phát hiện người cần hỗ trợ và hạn chế cảnh báo nhầm.',
		];
function evaluationReport() {
	if (english) return englishEvaluation();
	return `<div class="study">
<div class="lead"><small>01 / DỮ LIỆU HIỆN CÓ</small>
<h2>UniPrep biết gì về quá trình học của mỗi người?</h2>
<ul class="steps">
<li><b>Hoạt động học tập.</b> Học viên học lần gần nhất khi nào? Hai tuần qua có bao nhiêu ngày hoạt động? So với hai tuần trước, mức độ tham gia thay đổi ra sao?</li>
<li><b>Tiến độ và hạn nộp.</b> Học viên đã hoàn thành những bài nào, nộp trễ bài nào và còn bỏ lỡ bài nào đã đến hạn?</li>
<li><b>Kết quả học tập.</b> Điểm trung bình hiện tại là bao nhiêu? Điểm bài gần nhất tăng hay giảm so với các bài trước?</li>
</ul></div>

<article><small>02 / BÀI TOÁN</small>
<h2>Tuần này, giảng viên nên liên hệ với ai trước?</h2>
<p>Giả sử An chỉ vào lớp hai ngày trong hai tuần qua nhưng nộp đủ bài đúng hạn và đạt trung bình 85 điểm. Bình vào lớp gần như mỗi ngày nhưng đã bỏ lỡ một bài và chỉ đạt trung bình 65 điểm.</p>
<p>Từ những gì biết được hôm nay, liệu nhóm có thể dự đoán <b>ai có nguy cơ rút môn hoặc không đạt vào cuối kỳ</b>? Nếu lớp có hàng trăm học viên mà giảng viên chỉ kịp trao đổi với ba người, nên chọn ba người nào?</p></article>

<article><small>03 / LỰA CHỌN PHƯƠNG PHÁP</small>
<h2>Từ dấu hiệu cảnh báo đến danh sách ưu tiên</h2>
<p>Sau khi khảo sát các bài toán tương tự về cảnh báo sớm và phân bổ nguồn lực, nhóm chọn <b>ASP</b>. Cách làm này cho phép nhóm viết rõ từng quy tắc, nêu ngoại lệ và tìm phương án hỗ trợ tốt nhất trong thời gian giảng viên có.</p>
<p>Chẳng hạn, hệ thống bỏ qua dấu hiệu ít vào lớp của An vì bạn vẫn nộp bài đúng hạn và học tốt. Với Bình, hệ thống ghi nhận cả việc bỏ lỡ bài lẫn điểm thấp. Giảng viên có thể kiểm tra hai lý do này ngay trên bảng điểm và lịch sử nộp bài.</p></article>

<article><small>04 / PHIÊN BẢN ĐẦU TIÊN</small>
<h2>ASP tìm được phương án tối ưu. Nhưng điểm nguy cơ lấy từ đâu?</h2>
<p>Trong ví dụ trên, hệ thống loại những người vừa được hỗ trợ trong bảy ngày qua. Trong số còn lại, ASP tìm nhóm tối đa ba người có tổng điểm nguy cơ cao nhất và đề xuất cách hỗ trợ phù hợp cho từng người.</p>
<p>Ở phiên bản đầu, nhóm tự đặt các mốc và số điểm cho từng dấu hiệu rồi viết cố định vào chương trình. Cách này giúp nhóm chạy thử, nhưng vẫn còn hai câu hỏi.</p>
<aside><b>Vắng bao nhiêu ngày thì đáng lo? Bỏ lỡ một bài nên tính bao nhiêu điểm so với nộp trễ một bài?</b></aside></article>

<article><small>05 / HỌC TỪ DỮ LIỆU THỰC TẾ</small>
<h2>Thử dự đoán trên những lớp đã biết kết quả</h2>
<p>Nhóm tìm được <b>OULAD</b>, bộ dữ liệu của Đại học Mở Anh. Tương tự UniPrep, bộ dữ liệu này có lịch sử hoạt động, thời điểm nộp bài và điểm số. Các lớp đã kết thúc nên nhóm còn biết ai đạt, ai không đạt và ai rút môn.</p>
<p>Nhóm dùng các lớp năm 2013 để thử nhiều mốc cảnh báo và học cách tính điểm cho từng dấu hiệu. Ví dụ, nhóm thử từ 1 đến 8 ngày hoạt động trong hai tuần rồi chọn mốc <b>dưới 3 ngày</b> cho dấu hiệu ít tham gia.</p>
<p>Nhóm đưa các mốc đã chọn vào luật ASP và dùng cách tính điểm học được để xếp mức nguy cơ. Với các lớp năm 2014, cứ sau 28 ngày nhóm lại dự đoán bằng dữ liệu có đến hôm đó, rồi đối chiếu với kết quả cuối môn.</p>
<div class="grid"><aside><small>TRONG 100 CẢNH BÁO</small><h2>Khoảng 59 trường hợp đúng</h2>Giảng viên nên xem lý do trước khi liên hệ, vì khoảng 41 trường hợp vẫn hoàn thành và đạt môn.</aside><aside><small>TRONG 100 TRƯỜNG HỢP CÓ NGUY CƠ</small><h2>Phát hiện được khoảng 75</h2>Khoảng 25 trường hợp còn lại chưa được cảnh báo. Giảng viên vẫn cần theo dõi các dấu hiệu khác trong lớp.</aside></div>
<details><summary>Xem biểu đồ so sánh các phương pháp</summary><p><label>Chỉ số <select aria-label="Chỉ số"><option>AUC</option><option>Precision</option><option>Recall</option><option>F1</option></select></label></p><section></section><aside id="metric-note" aria-live="polite"></aside>
<h2>Khả năng xếp hạng theo thời điểm dự đoán</h2>
${bars(
	[28, 56, 84, 112].map((day, i) => [
		'Ngày ' + day + ' · AUC',
		[0.705, 0.763, 0.792, 0.839][i],
	]),
	0,
)}
</details><p>Trong 3.014 lượt rút môn có ghi ngày rút, hệ thống cảnh báo trước 2.595 lượt. Một nửa trong số đó được báo trước ít nhất 68 ngày.</p></article>
<article><small>06 / KHI UNIPREP CÓ DỮ LIỆU RIÊNG</small>
<h2>Các mốc cảnh báo sẽ thay đổi thế nào?</h2>
<p>Học viên UniPrep có thể học theo lịch khác với học viên trong OULAD. Ví dụ, một lớp chỉ học vào cuối tuần thì hai ngày hoạt động trong hai tuần có thể là hoàn toàn bình thường.</p>
<p><b>Các mốc và cách tính điểm đều có thể điều chỉnh.</b> Khi UniPrep tích lũy đủ lịch sử học tập và kết quả cuối môn, nhóm sẽ chạy lại quy trình trên dữ liệu của chính ứng dụng, kiểm tra trên các lớp học sau rồi cập nhật các giá trị phù hợp vào hệ thống.</p>
<a href="https://youtu.be/TE9Am1YDO70?t=926" target="_blank" rel="noopener">Xem ví dụ theo dõi học viên sau khi hỗ trợ ↗</a></article>
<div class="lead"><h2>Nguồn dữ liệu và tài liệu</h2>
<p>OULAD · Kuzilek, Hlosta & Zdrahal (2017) · CC BY 4.0</p>
<div class="row">${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-asp-oulad.md', 'Phương pháp và luật ASP')}${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-evaluation-oulad.md', 'Bảng kết quả thực nghiệm')}</div></div></div>`;
}
function englishEvaluation() {
	return `<div class="study">
<div class="lead"><small>01 / AVAILABLE DATA</small>
<h2>What does UniPrep know about each student?</h2>
<ul class="steps">
<li><b>Activity.</b> When did the student last study? How many days were they active in the past two weeks? How does that compare with the previous two weeks?</li>
<li><b>Progress and deadlines.</b> Which assignments did the student complete, submit late or miss?</li>
<li><b>Grades.</b> What is their average score? Did the latest score rise or fall compared with earlier work?</li>
</ul></div>
<article><small>02 / THE PROBLEM</small>
<h2>Who should the instructor contact first this week?</h2>
<p>Imagine that An visited the course on just two days in the past two weeks, submitted every assignment on time and averaged 85 out of 100. Binh visited almost every day, missed an assignment and averaged 65.</p>
<p>Can we use what we know today to predict <b>who might withdraw or fail by the end of the course</b>? If the instructor has hundreds of students and time to contact only three, who should they choose?</p></article>

<article><small>03 / CHOOSING A METHOD</small>
<h2>From warning signs to a shortlist</h2>
<p>After reviewing similar problems in early warning and resource allocation, we chose Answer Set Programming (ASP). It lets us specify rules and exceptions and find the best outreach plan within the time available.</p>
<p>An submits work on time and earns good grades, so the system sets aside the low activity signal. For Binh, it flags both a missed assignment and low grades. The instructor can check both reasons against the gradebook and submission history.</p></article>

<article><small>04 / FIRST PROTOTYPE</small>
<h2>ASP can find the best plan. Where do the risk scores come from?</h2>
<p>In our example, UniPrep excludes anyone who received support in the past seven days. ASP then selects up to three eligible students with the highest combined risk score and suggests an action for each.</p>
<p>In the first prototype, we set the thresholds and points for each signal by hand. That let us try the workflow, but two questions remained.</p>
<aside><b>How long should a student be inactive before we worry? How much more weight should a missed assignment carry than a late one?</b></aside></article>

<article><small>05 / LEARNING FROM REAL DATA</small>
<h2>Testing predictions on completed courses</h2>
<p>The Open University Learning Analytics Dataset (OULAD) comes from the UK’s Open University. Like UniPrep, it records activity, submission dates and grades. It also tells us which students passed, failed or withdrew.</p>
<p>We used the 2013 classes to test thresholds and learn how much each signal should count. For example, we tried activity thresholds from one to eight days over two weeks. The threshold we selected flags students active on <b>fewer than three days</b>.</p>
<p>We applied those thresholds to the ASP rules and used the learned weights to score risk. Every 28 days in the 2014 classes, we made predictions using only the data available by that day and compared them with final outcomes.</p>
<div class="grid"><aside><small>OUT OF 100 ALERTS</small><h2>About 59 were correct</h2>In about 41 cases, students still passed. Instructors should review the reasons before reaching out.</aside><aside><small>OUT OF 100 AT-RISK CASES</small><h2>About 75 were detected</h2>About 25 went undetected. Instructors should still watch for other signs of difficulty.</aside></div>
<details><summary>Compare the methods</summary><p><label>Metric <select aria-label="Metric"><option>AUC</option><option>Precision</option><option>Recall</option><option>F1</option></select></label></p><section></section><aside id="metric-note" aria-live="polite"></aside>
<h2>Ranking performance by prediction date</h2>
${bars(
	[28, 56, 84, 112].map((day, i) => [
		'Day ' + day + ' · AUC',
		[0.705, 0.763, 0.792, 0.839][i],
	]),
	0,
)}
</details><p>Of 3,014 withdrawals with a known date, the system flagged 2,595 in advance. Half of these warnings came at least 68 days before withdrawal.</p></article>
<article><small>06 / USING UNIPREP’S OWN DATA</small>
<h2>How will the thresholds change?</h2>
<p>UniPrep students may follow different schedules. In a weekend class, studying on two days over two weeks might be perfectly normal.</p>
<p><b>We can adjust both thresholds and scoring.</b> Once UniPrep has enough learning history and final grades, we plan to repeat the process on its own data, validate the results on later classes and update the settings.</p>
<a href="https://youtu.be/TE9Am1YDO70?t=926" target="_blank" rel="noopener">Watch a follow-up after an intervention (Vietnamese) ↗</a></article>
<div class="lead"><h2>Data and references</h2>
<p>OULAD · Kuzilek, Hlosta & Zdrahal (2017) · CC BY 4.0</p>
<div class="row">${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-asp-oulad.md', 'Method and ASP rules (Vietnamese)')}${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-evaluation-oulad.md', 'Experimental results (Vietnamese)')}</div></div></div>`;
}
