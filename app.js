const STORAGE_KEY = "pacoTrialForm.v1";

const views = {
  student: document.querySelector("#student-view"),
  complete: document.querySelector("#complete-view"),
  teacher: document.querySelector("#teacher-view"),
};

const form = document.querySelector("#booking-form");
const submitMessage = document.querySelector("#submit-message");
const tableBody = document.querySelector("#booking-table-body");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const detailDialog = document.querySelector("#detail-dialog");
const detailList = document.querySelector("#detail-list");

function readBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function writeBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `booking-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function valueOf(formData, key) {
  return String(formData.get(key) || "").trim();
}

function validateBooking(data) {
  const errors = {};
  if (!data.name) errors.name = "請填寫姓名";
  if (!data.grade) errors.grade = "請填寫就讀國中與年級";
  if (!data.tutoring) errors.tutoring = "請選擇目前有沒有補理化";
  if (!data.source) errors.source = "請選擇知道 paco 老師的平台";
  if (!data.score) errors.score = "請填寫最近一次理化段考成績，沒有請填無";
  if (!data.course) errors.course = "請選擇本次試聽課程";
  if (!data.agreement) errors.agreement = "請確認上課須知";
  return errors;
}

function showErrors(errors) {
  document.querySelectorAll("small[data-error-for]").forEach((node) => {
    node.textContent = "";
  });

  Object.entries(errors).forEach(([field, message]) => {
    const target = document.querySelector(`[data-error-for="${field}"]`);
    if (target) target.textContent = message;
  });
}

function focusFirstError(errors) {
  const firstField = Object.keys(errors)[0];
  const target = document.querySelector(`[data-error-for="${firstField}"]`);
  if (!target) return;
  target.closest(".question-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function switchView(viewName) {
  Object.entries(views).forEach(([name, node]) => {
    node.classList.toggle("active", name === viewName);
  });
  if (viewName === "teacher") renderBookings();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function searchableText(booking) {
  return [booking.name, booking.grade, booking.tutoring, booking.source, booking.score, booking.course, booking.question]
    .join(" ")
    .toLowerCase();
}

function getFilteredBookings() {
  const keyword = searchInput.value.trim().toLowerCase();
  const bookings = readBookings();
  if (!keyword) return bookings;
  return bookings.filter((booking) => searchableText(booking).includes(keyword));
}

function renderBookings() {
  const bookings = getFilteredBookings();
  tableBody.innerHTML = bookings
    .map(
      (booking) => `
        <tr>
          <td>${escapeHtml(formatDate(booking.createdAt))}</td>
          <td>${escapeHtml(booking.name)}</td>
          <td>${escapeHtml(booking.grade)}</td>
          <td>${escapeHtml(booking.tutoring)}</td>
          <td>${escapeHtml(booking.source)}</td>
          <td>${escapeHtml(booking.score)}</td>
          <td>${escapeHtml(booking.course)}</td>
          <td>
            <div class="row-actions">
              <button type="button" data-detail-id="${booking.id}">查看</button>
              <button type="button" data-delete-id="${booking.id}">刪除</button>
            </div>
          </td>
        </tr>
      `,
    )
    .join("");

  emptyState.classList.toggle("visible", bookings.length === 0);
}

function deleteBooking(id) {
  const booking = readBookings().find((item) => item.id === id);
  if (!booking) return;
  const confirmed = confirm(`確定要刪除「${booking.name}」這筆資料嗎？`);
  if (!confirmed) return;
  writeBookings(readBookings().filter((item) => item.id !== id));
  renderBookings();
}

function showBookingDetail(id) {
  const booking = readBookings().find((item) => item.id === id);
  if (!booking) return;

  const detailRows = [
    ["送出時間", new Date(booking.createdAt).toLocaleString("zh-TW")],
    ["姓名", booking.name],
    ["就讀國中？幾年級？", booking.grade],
    ["目前有補理化嗎", booking.tutoring],
    ["請問是透過什麼平台知道paco老師的？", booking.source],
    ["最近一次理化段考成績(沒有填無)", booking.score],
    ["本次試聽課程", booking.course],
    ["上課須知", booking.agreement ? "我認同，會參與其中" : ""],
    ["你目前學習理化遇到什麼問題?", booking.question || "未填寫"],
  ];

  detailList.innerHTML = detailRows
    .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`)
    .join("");
  detailDialog.showModal();
}

function exportCsv() {
  const headers = [
    "送出時間",
    "姓名",
    "就讀國中？幾年級？",
    "目前有補理化嗎",
    "請問是透過什麼平台知道paco老師的？",
    "最近一次理化段考成績(沒有填無)",
    "本次試聽課程",
    "上課須知",
    "你目前學習理化遇到什麼問題?",
  ];
  const rows = readBookings().map((booking) => [
    new Date(booking.createdAt).toLocaleString("zh-TW"),
    booking.name,
    booking.grade,
    booking.tutoring,
    booking.source,
    booking.score,
    booking.course,
    booking.agreement ? "我認同，會參與其中" : "",
    booking.question,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell || "").replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `試聽表回覆-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.view));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const booking = {
    id: createId(),
    createdAt: new Date().toISOString(),
    name: valueOf(formData, "name"),
    grade: valueOf(formData, "grade"),
    tutoring: valueOf(formData, "tutoring"),
    source: valueOf(formData, "source"),
    score: valueOf(formData, "score"),
    course: valueOf(formData, "course"),
    agreement: formData.get("agreement") === "on",
    question: valueOf(formData, "question"),
  };

  const errors = validateBooking(booking);
  showErrors(errors);
  if (Object.keys(errors).length) {
    submitMessage.textContent = "還有必填欄位沒有完成。";
    focusFirstError(errors);
    return;
  }

  try {
    writeBookings([booking, ...readBookings()]);
    form.reset();
    submitMessage.textContent = "";
    switchView("complete");
  } catch (error) {
    submitMessage.textContent = "送出時發生問題，請再按一次或換瀏覽器重試。";
  }
});

tableBody.addEventListener("click", (event) => {
  const detailId = event.target.dataset.detailId;
  const deleteId = event.target.dataset.deleteId;
  if (detailId) showBookingDetail(detailId);
  if (deleteId) deleteBooking(deleteId);
});

searchInput.addEventListener("input", renderBookings);
document.querySelector("#export-button").addEventListener("click", exportCsv);
document.querySelector("#clear-demo-button").addEventListener("click", () => {
  const confirmed = confirm("確定要清空目前所有測試資料嗎？");
  if (!confirmed) return;
  writeBookings([]);
  renderBookings();
});
document.querySelector("#close-dialog").addEventListener("click", () => detailDialog.close());

renderBookings();
