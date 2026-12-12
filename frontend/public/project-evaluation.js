const metricNotes = [
	'AUC đo khả năng xếp người có nguy cơ lên trước. Nếu chọn ngẫu nhiên một quan sát thuộc nhóm rút môn hoặc không đạt và một quan sát thuộc nhóm còn lại, mô hình kết hợp xếp đúng thứ tự trong khoảng 76% trường hợp. Hai ngưỡng dùng chung thứ tự này nên chỉ báo cáo một giá trị AUC.',
	'Precision trả lời câu hỏi “Trong số những trường hợp được cảnh báo, bao nhiêu trường hợp thực sự rút môn hoặc không đạt?”. Khi chỉ lấy mức cao, tỷ lệ này tăng từ 59,4% lên 83,8%. Giảng viên có thể dùng ngưỡng này để ưu tiên liên hệ khi thời gian có hạn.',
	'Recall trả lời câu hỏi “Trong số những trường hợp cuối cùng rút môn hoặc không đạt, hệ thống tìm ra được bao nhiêu?”. Lấy từ mức trung bình giúp phát hiện 74,6% số trường hợp, còn chỉ lấy mức cao sẽ bỏ sót hơn một nửa.',
	'F1 tổng hợp precision và recall bằng trung bình điều hòa. Điểm giảm mạnh khi một trong hai chỉ số thấp. Vì vậy, dù cảnh báo mức cao có độ chính xác cao hơn, F1 chỉ đạt 0,526 do bỏ sót nhiều trường hợp.',
];
function evaluationReport() {
	return `<div class="study">
<div class="lead"><small>BÀI TOÁN</small><h2>Tuần này, giảng viên nên liên hệ với ai trước?</h2>
<p>Giả sử một lớp có hàng trăm học viên và giảng viên chỉ có thời gian trao đổi với ba người. Một bạn ít vào hệ thống nhưng vẫn nộp bài đúng hạn và đạt điểm tốt. Một bạn khác vẫn đăng nhập đều nhưng đã bỏ lỡ bài tập và điểm đang giảm. Chỉ nhìn số lần đăng nhập rất dễ ưu tiên nhầm người.</p>
<p>UniPrep ước tính nguy cơ <b>rút môn hoặc không đạt</b> của từng học viên trong từng học phần tại thời điểm xem xét. Giảng viên cần biết dấu hiệu nào dẫn đến cảnh báo, còn bao nhiêu thời gian để hỗ trợ và nên bắt đầu bằng hành động nào.</p></div>

<article class="method"><small>01 / LỰA CHỌN PHƯƠNG PHÁP</small>
<h2>“Bạn này vẫn nộp bài đều. Vì sao hệ thống lại cảnh báo?”</h2>
<p>Hãy quay lại hai học viên ở đầu câu chuyện. Giả sử hôm nay là ngày thứ 28 của học phần. Trong hai tuần qua, An chỉ vào lớp trực tuyến hai ngày, lần gần nhất là hôm qua. An đã nộp cả hai bài đúng hạn và đạt trung bình 85/100. Bình vào lớp gần như mỗi ngày, nhưng đã bỏ lỡ một bài và chỉ đạt trung bình 65/100 ở những bài đã chấm.</p>
<p>Nếu giảng viên nhận được cảnh báo về An, họ sẽ mở lịch sử học tập, xem hạn nộp và kiểm tra điểm. Một <b>quy tắc mà giảng viên có thể kiểm tra</b> cần cho phép họ làm lại chính phép suy luận ấy. Họ biết hệ thống đã xem dữ liệu nào, điều kiện nào làm xuất hiện dấu hiệu và bằng chứng nào có thể bác bỏ dấu hiệu đó.</p>

<h3>Viết điều giảng viên vừa suy luận thành luật</h3>
<p>Giảng viên có thể diễn đạt nhận xét của mình như sau. “Tôi sẽ để ý những bạn ít vào lớp. Nhưng nếu các bạn ấy vẫn hoàn thành đúng hạn và làm bài tốt, tôi sẽ bỏ qua dấu hiệu này.” Điều thú vị ở đây là khi có thêm bằng chứng, ta có thể rút lại một nhận định ban đầu.</p>
<p>Nhóm chọn <b>lập trình tập đáp án (Answer Set Programming, ASP)</b> để mô tả những điều kiện và ngoại lệ đó. Với ASP, nhóm viết từng luật riêng, rồi dùng bộ giải clingo để xác định những dấu hiệu nào còn hiệu lực sau khi xét ngoại lệ. Giảng viên có thể xem cả lý do một dấu hiệu được ghi nhận lẫn lý do nó được bỏ qua.</p>
<aside class="rules"><small>HAI LUẬT CHO TRƯỜNG HỢP CỦA AN</small>
<p>Gọi <b>D</b> là ngưỡng số ngày hoạt động trong 14 ngày gần nhất và <b>G</b> là ngưỡng điểm trung bình trên thang 100.</p>
<p><b>Luật 1 · Học hiệu quả.</b> Đã có ít nhất một bài đến hạn, mọi bài đến hạn đều được nộp đúng hạn và điểm trung bình đạt từ <b>G</b> trở lên.</p>
<p><b>Luật 2 · Ít tham gia.</b> Học viên từng hoạt động nhưng chỉ hoạt động dưới <b>D</b> ngày trong hai tuần qua. Chỉ ghi nhận dấu hiệu này nếu học viên chưa thuộc diện “vắng lâu” và không thỏa luật “học hiệu quả”.</p>
<details><summary>Xem cách UniPrep viết hai luật bằng ASP</summary>
<pre><code>efficient(S) :-
    due_total(S,T), T &gt; 0,
    missed(S,0), late(S,0),
    avg_score(S,X), X &gt;= t_good_score.

signal(S,low_engagement) :-
    active14(S,N), N &lt; t_low_active_days,
    has_activity(S),
    not efficient(S),
    not signal(S,inactive).</code></pre>
<p><code>S</code> là học viên đang xét. Đọc ký hiệu <code>:-</code> là “nếu”. Các điều kiện sau đó phải cùng thỏa mãn. Hai tham số <code>t_low_active_days</code> và <code>t_good_score</code> tương ứng với D và G.</p>
${link(repo + '/blob/b22d9a3/backend/src/analytics/risk/risk-rules.ts', 'Xem mã nguồn các luật')}</details></aside>

<h3>“Làm sao em biết những con số đó hợp lý?”</h3>
<p>Ý tưởng ban đầu là viết cố định các ngưỡng vào chương trình, hay còn gọi là <i>hardcode</i>. Chẳng hạn, ta có thể thử lấy 4 ngày làm ngưỡng hoạt động và 80 điểm làm ngưỡng học tốt. Với cách này, chương trình đã chạy được. Nhưng vì sao lại là 4 ngày thay vì 2 hay 5? Nếu đổi từ 80 xuống 70 điểm, ta sẽ bớt làm phiền bao nhiêu người và bỏ sót bao nhiêu người cần giúp?</p>
<p>Để trả lời, nhóm cần những lớp đã kết thúc, có cả lịch sử học tập lẫn kết quả cuối môn. Dữ liệu demo của UniPrep do nhóm tự tạo. Nếu nhóm quy định người ít đăng nhập dễ trượt rồi dùng chính dữ liệu ấy để kiểm tra luật, kết quả chỉ phản ánh giả định ban đầu.</p>

<h3>Quay lại một lớp học đã kết thúc và thử dự đoán từ giữa kỳ</h3>
<p>Nhóm chọn <b>Open University Learning Analytics Dataset (OULAD)</b> của Đại học Mở Anh. Giống UniPrep, bộ dữ liệu này ghi nhận thời điểm tương tác với học liệu, hạn nộp, ngày nộp và điểm bài tập. Hai nền tảng có thể đếm lượt nhấp khác nhau, nên nhóm so sánh số ngày có hoạt động và tình trạng hoàn thành bài đến hạn.</p>
<p>Hãy tưởng tượng ta che cột kết quả cuối môn và dừng đồng hồ ở ngày 28. Với mỗi người còn theo học, ta chỉ xem những gì đã xảy ra đến hôm đó, chạy thử luật rồi ghi lại ai bị đánh dấu. Sau đó ta mở cột kết quả để đếm xem bao nhiêu người trong số ấy cuối cùng rút môn hoặc không đạt.</p>
<div class="checkpoints" aria-label="Bốn lần dự đoán và kết quả dùng để đối chiếu"><span>Ngày 28</span><span>Ngày 56</span><span>Ngày 84</span><span>Ngày 112</span><b>Cuối môn</b></div>
<p>Cứ sau 28 ngày, nhóm lặp lại phép thử với lịch sử đã dài hơn và loại những người đã rút trước mốc đang xét. Ở cả bốn mốc, câu hỏi vẫn là <b>“Với những gì đã biết hôm nay, ai có nguy cơ rút môn hoặc không đạt vào cuối môn?”</b> Khoảng 28 ngày là thời gian giữa hai lần dự đoán.</p>

<h3>Thử thay đổi D để thấy vì sao nhóm chọn 3 ngày</h3>
<p>Trên 45.134 quan sát của hai đợt học năm 2013, nhóm thử lần lượt D từ 1 đến 8. Bước đầu chỉ xét điều kiện ít hoạt động ở người từng tham gia, tạm gác ngoại lệ về điểm số. Tăng D sẽ đưa thêm nhiều người vào danh sách, kể cả những người cuối cùng vẫn đạt môn.</p>
<aside class="trial">
<label for="days"><b>Đánh dấu khi hoạt động dưới <output id="day-count">3</output> ngày trong 14 ngày</b></label>
<input id="days" type="range" min="1" max="8" value="3" step="1">
<div class="row"><span>1 ngày</span><button id="best-day">Về ngưỡng đã chọn · 3 ngày</button><span>8 ngày</span></div>
<div id="trial-result" aria-live="polite"></div>
</aside>
<p>Nhóm chọn ngưỡng làm lớn nhất <b>chênh lệch giữa tỷ lệ phát hiện đúng và tỷ lệ báo nhầm</b>, gọi là chỉ số Youden J. Với D = 3, luật phát hiện 50,7% nhóm rút môn hoặc không đạt, đồng thời đánh dấu nhầm 27,0% nhóm đạt. Chênh lệch 23,7 điểm phần trăm là lớn nhất trong tám phương án. Nếu tăng lên 4, tỷ lệ báo nhầm tăng nhanh hơn tỷ lệ phát hiện đúng.</p>
<p>Tiếp theo, nhóm giữ D = 3 rồi thử ngưỡng điểm G từ 60 đến 95, mỗi lần tăng 5 điểm, cùng một phương án tắt ngoại lệ. <b>G = 70</b> cho kết quả tốt nhất. Sau khi thêm ngoại lệ, Youden J của phép thử này tăng từ 0,237 lên 0,275.</p>

<h3>Đưa hai con số trở lại UniPrep</h3>
<p>Nhóm thay các giá trị dự kiến ban đầu bằng <b>D = 3 ngày và G = 70 điểm</b> trong cấu hình mà bộ giải đọc khi chạy. Cấu trúc luật vẫn do nhóm viết. Các ngưỡng được chọn từ dữ liệu năm 2013 rồi giữ nguyên để đánh giá trên những lớp mở năm 2014.</p>
<p>Giờ ta có thể trả lời giảng viên. <b>An</b> hoạt động 2 ngày, ít hơn 3, nhưng nộp đủ và đúng hạn với điểm trung bình 85. Ngoại lệ “học hiệu quả” loại bỏ dấu hiệu ít tham gia. <b>Bình</b> vẫn vào lớp đều, nhưng có hai dấu hiệu khác là bỏ lỡ bài và điểm thấp. Hai dấu hiệu đó đủ để ưu tiên liên hệ với Bình đến mức nào?</p>
<div class="row">${link(repo + '/blob/b22d9a3/backend/src/analytics/oulad/calibrate-oulad.ts', 'Cách thử các ngưỡng')}${link(repo + '/blob/b22d9a3/backend/src/analytics/risk/risk-calibration.json', 'Bộ tham số UniPrep sử dụng')}</div></article>

<article><small>02 / QUY TRÌNH</small><h2>Từ hai dấu hiệu của Bình đến một mức nguy cơ</h2><p>Trong dữ liệu năm 2013, các dấu hiệu có sức dự báo khác nhau. Vì vậy nhóm dùng hồi quy logistic để học trọng số cho từng dấu hiệu từ kết quả cuối môn. Khi giảng viên chạy dự đoán, UniPrep thực hiện ba bước sau.</p>
<ol class="steps">
<li><b>Chụp lại tình hình tại từng mốc.</b> Ở ngày 28, 56, 84 và 112, nhóm chỉ sử dụng thông tin đã có đến ngày đó. Những lượt học đã rút môn trước mốc này được loại ra. Kết quả cuối môn chỉ dùng để đối chiếu khi huấn luyện và đánh giá.</li>
<li><b>Kiểm tra tám dấu hiệu.</b> Các luật xét việc chưa từng hoạt động, vắng lâu, ít tham gia, giảm hoạt động, bỏ lỡ bài, nộp trễ, điểm thấp và điểm giảm. Các ngoại lệ giúp tránh tính trùng hoặc cảnh báo thiếu căn cứ.</li>
<li><b>Tính điểm và phân mức.</b> Mô hình cộng trọng số của các dấu hiệu xuất hiện với một hệ số ban đầu, rồi chuyển tổng thành điểm từ 0 đến 1. Theo ngưỡng hiệu chỉnh trên OULAD, dưới 0,296 là thấp, từ 0,296 đến dưới 0,674 là trung bình, từ 0,674 là cao. Từng khóa học có thể điều chỉnh ngưỡng.</li></ol>
<aside><small>VÍ DỤ TÍNH ĐIỂM · GIẢ ĐỊNH</small>
<h2>Bình bỏ lỡ một bài và đạt trung bình 65/100</h2>
<p>Giả sử Bình chỉ có hai dấu hiệu này. Bỏ lỡ bài đóng góp 1,799 và điểm thấp đóng góp 1,138. Cộng với hệ số ban đầu −1,321, ta được 1,616. Hàm logistic chuyển giá trị này thành điểm <b>0,834 · Nguy cơ cao</b>.</p>
<p>Giảng viên thấy cả hai lý do và có thể bắt đầu bằng việc hỏi Bình đang vướng ở bài nào. Điểm này dùng để ưu tiên hỗ trợ, không khẳng định học viên sẽ trượt môn.</p></aside></article>

<article><small>03 / KIỂM CHỨNG</small><h2>Hệ thống phát hiện được bao nhiêu trường hợp?</h2>
<p>Nhóm chọn ngưỡng và học trọng số trên các đợt mở môn 2013B, 2013J, sau đó giữ nguyên các tham số để kiểm tra trên 2014B, 2014J. Tập kiểm tra có <b>59.551 lần quan sát</b>. Một người học cùng một môn có thể xuất hiện ở nhiều mốc. Trong số các quan sát này, 40,8% thuộc các lượt học kết thúc bằng rút môn hoặc không đạt.</p>
<p>Khi cảnh báo từ mức trung bình, hệ thống phát hiện đúng <b>18.129</b> trong số <b>24.294</b> quan sát có nguy cơ, bỏ sót 6.165 và cảnh báo nhầm 12.405. Hai câu hỏi dưới đây giúp đọc kết quả từ góc nhìn của giảng viên.</p>
<div class="grid"><aside><small>TRONG 100 CẢNH BÁO</small><h2>Khoảng 59 trường hợp đúng</h2>Giảng viên nên xem lý do trước khi liên hệ, vì khoảng 41 trường hợp vẫn hoàn thành và đạt môn.</aside><aside><small>TRONG 100 TRƯỜNG HỢP CÓ NGUY CƠ</small><h2>Phát hiện được khoảng 75</h2>Khoảng 25 trường hợp còn lại chưa được cảnh báo. Giảng viên vẫn cần theo dõi các dấu hiệu khác trong lớp.</aside></div>
<div class="row"><h2>So sánh các phương pháp</h2><label>Chỉ số <select aria-label="Chỉ số"><option>AUC</option><option>Precision</option><option>Recall</option><option>F1</option></select></label></div>
<p>ASP thuần cảnh báo khi có ít nhất một dấu hiệu và xếp hạng theo số dấu hiệu. Mô hình kết hợp tính thêm trọng số. Để đối chiếu, nhóm cũng thử hồi quy logistic trực tiếp trên 12 đặc trưng liên tục.</p>
<section></section><aside id="metric-note" aria-live="polite"></aside>
<p>Mô hình dùng trực tiếp 12 đặc trưng xếp hạng tốt nhất với AUC 0,796. Mô hình kết hợp đạt 0,760, cao hơn mức 0,715 của ASP thuần. Nhóm chọn phương án kết hợp vì giảng viên có thể kiểm tra từng luật, ngoại lệ và mức đóng góp vào điểm số trước khi quyết định.</p></article>

<article><small>04 / THỜI ĐIỂM</small><h2>Cảnh báo có đến đủ sớm để hỗ trợ?</h2>
<p>Đợi lâu hơn giúp thu thập thêm bài nộp và điểm số, nhưng cũng làm ngắn thời gian hỗ trợ. Trên OULAD, khả năng xếp hạng của mô hình kết hợp tăng dần qua bốn mốc.</p>
${bars(
	[28, 56, 84, 112].map((day, i) => [
		'Ngày ' + day + ' · AUC',
		[0.705, 0.763, 0.792, 0.839][i],
	]),
	0,
)}
<aside><h2>Thời gian báo trước trung vị là 68 ngày</h2>Trong 3.014 lượt rút môn có ghi ngày rút, hệ thống đã cảnh báo 2.595 lượt trước khi người học rút môn. Con số 68 ngày chỉ tính trên những lượt được báo trước này.</aside></article>

<article><small>05 / KẾT QUẢ TRONG UNIPREP</small><h2>Giảng viên nhận được gì sau khi chạy dự đoán?</h2>
<p>Trên bảng theo dõi, giảng viên thấy danh sách học viên kèm điểm, mức nguy cơ, lý do và ngoại lệ. Nếu giảng viên chỉ có thể hỗ trợ ba người, hệ thống chọn tối đa ba học viên để tổng điểm nguy cơ được hỗ trợ lớn nhất, đồng thời loại những người đã được can thiệp trong bảy ngày gần đây.</p>
<p>Mỗi người được đề xuất tối đa một hành động phù hợp, chẳng hạn nhắn tin hỏi thăm khi ít hoạt động hoặc gợi ý bài ôn khi điểm thấp. Giảng viên xem lại, chỉnh nội dung và quyết định gửi. Sau đó, giảng viên có thể chạy lại dự đoán để xem tình hình thay đổi ra sao.</p>
<p><b>Ví dụ trong video.</b> Sau giai đoạn học bù mô phỏng, học viên mẫu 23 chuyển từ mức cao xuống trung bình. Hai dấu hiệu vắng lâu và bỏ lỡ bài đã biến mất.</p>
<a href="https://youtu.be/TE9Am1YDO70?t=926" target="_blank" rel="noopener">Xem thay đổi ở phút 15:26 ↗</a>
</article>
<div class="lead"><h2>Giới hạn của kết quả</h2><p>OULAD cho biết mô hình dự báo tốt đến đâu trên các đợt học đã qua ở Anh. Học viên UniPrep có thể có lịch học và cách sử dụng hệ thống khác. Để biết cảnh báo có giúp giảm tỷ lệ rút môn hay không, cần theo dõi kết quả thực tế và so sánh các nhóm học viên tương đồng có và không nhận hỗ trợ.</p>
<p>OULAD · Kuzilek, Hlosta & Zdrahal (2017) · CC BY 4.0</p>
<div class="row">${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-asp-oulad.md', 'Phương pháp và luật ASP')}${link(repo + '/blob/b22d9a3/docs/03-architecture/risk-evaluation-oulad.md', 'Bảng kết quả thực nghiệm')}</div></div></div>`;
}

// OULAD 2013B + 2013J, aggregated at the four checkpoints.
// [true positives, false positives] for recencyDays != null && activeDays14 < D.
function bindThresholdTrial() {
	const counts = [
		[5415, 2130],
		[7739, 4643],
		[9568, 7091],
		[11185, 9527],
		[12545, 11871],
		[13684, 14120],
		[14582, 16112],
		[15378, 17954],
	];
	const days = document.getElementById('days');
	const format = (n) => n.toLocaleString('vi-VN');
	const rate = (n) => (100 * n).toFixed(1).replace('.', ',') + '%';
	const update = () => {
		const [tp, fp] = counts[days.valueAsNumber - 1];
		const hit = tp / 18861,
			falseAlarm = fp / 26273;
		document.getElementById('day-count').textContent = days.value;
		document.getElementById('trial-result').innerHTML =
			`<div class="row">Phát hiện đúng · ${format(tp)} / 18.861 quan sát thuộc nhóm nguy cơ <strong>${rate(hit)}</strong></div>
 <div class="bar"><div style="width:${hit * 100}%"></div></div>
 <div class="row">Báo nhầm · ${format(fp)} / 26.273 quan sát thuộc nhóm đạt <strong>${rate(falseAlarm)}</strong></div>
 <div class="bar"><div style="width:${falseAlarm * 100}%"></div></div>
 <b>Youden J = ${(hit - falseAlarm).toFixed(3).replace('.', ',')}</b> · ${days.value === '3' ? 'Cao nhất trong 8 ngưỡng' : 'Thấp hơn ngưỡng 3 ngày'}`;
	};
	days.oninput = update;
	document.getElementById('best-day').onclick = () => {
		days.value = 3;
		update();
	};
	update();
}
