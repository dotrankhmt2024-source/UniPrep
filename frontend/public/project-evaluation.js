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

<article><small>01 / LỰA CHỌN PHƯƠNG PHÁP</small><h2>Vì sao kết hợp luật với dữ liệu thực tế?</h2>
<p>Nhóm dùng lập trình tập đáp án (Answer Set Programming, viết tắt là ASP) để diễn đạt các quy tắc mà giảng viên có thể kiểm tra. Chẳng hạn, khi một người hoạt động dưới ba ngày trong hai tuần, hệ thống xem xét cả việc nộp bài và điểm số. Nếu người đó đã nộp đúng hạn tất cả bài đến hạn và đạt điểm trung bình từ 70/100, luật sẽ bỏ qua dấu hiệu ít tham gia.</p>
<p>Các dấu hiệu cũng có sức dự báo khác nhau. Một lần nộp trễ và một bài đã quá hạn mà vẫn chưa nộp sẽ được tính trọng số khác nhau. Nhóm dùng hồi quy logistic để học các trọng số này từ kết quả học tập đã biết.</p>
<p>Dữ liệu demo của UniPrep do nhóm tạo theo kịch bản. Nếu dùng chính dữ liệu đó để đánh giá, mô hình có thể chỉ học lại cách nhóm tạo dữ liệu. Vì vậy nhóm chọn <b>OULAD</b>, bộ dữ liệu học tập công khai của Đại học Mở Anh, có cả lịch sử hoạt động và kết quả cuối môn.</p></article>

<article><small>02 / QUY TRÌNH</small><h2>Từ hoạt động học tập đến mức nguy cơ</h2>
<ol class="steps">
<li><b>Chụp lại tình hình tại từng mốc.</b> Ở ngày 28, 56, 84 và 112, nhóm chỉ sử dụng thông tin đã có đến ngày đó. Những lượt học đã rút môn trước mốc này được loại ra. Kết quả cuối môn chỉ dùng để đối chiếu khi huấn luyện và đánh giá.</li>
<li><b>Kiểm tra tám dấu hiệu.</b> Các luật xét việc chưa từng hoạt động, vắng lâu, ít tham gia, giảm hoạt động, bỏ lỡ bài, nộp trễ, điểm thấp và điểm giảm. Các ngoại lệ giúp tránh tính trùng hoặc cảnh báo thiếu căn cứ.</li>
<li><b>Tính điểm và phân mức.</b> Mô hình cộng trọng số của các dấu hiệu xuất hiện với một hệ số ban đầu, rồi chuyển tổng thành điểm từ 0 đến 1. Theo ngưỡng hiệu chỉnh trên OULAD, dưới 0,296 là thấp, từ 0,296 đến dưới 0,674 là trung bình, từ 0,674 là cao. Từng khóa học có thể điều chỉnh ngưỡng.</li></ol>
<aside><small>VÍ DỤ TÍNH ĐIỂM · GIẢ ĐỊNH</small>
<h2>Một bài bị bỏ lỡ và điểm trung bình 65/100</h2>
<p>Giả sử chỉ có hai dấu hiệu này. Bỏ lỡ bài đóng góp 1,799 và điểm thấp đóng góp 1,138. Cộng với hệ số ban đầu −1,321, ta được 1,616. Hàm logistic chuyển giá trị này thành điểm <b>0,834 · Nguy cơ cao</b>.</p>
<p>Giảng viên thấy cả hai lý do và có thể bắt đầu bằng việc hỏi học viên đang vướng ở bài nào. Điểm này dùng để ưu tiên hỗ trợ, không khẳng định học viên sẽ trượt môn.</p></aside></article>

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
