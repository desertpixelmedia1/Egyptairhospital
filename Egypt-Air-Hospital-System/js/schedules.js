let allSchedules = [];
let editingScheduleId = null;
let daySortDirection = 'asc';

const DAYS_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
function sortSchedulesByDay(schedules) {
  const direction = daySortDirection === 'desc' ? -1 : 1;
  return [...schedules].sort((a, b) => {
    const d1 = DAYS_ORDER.indexOf(a.day);
    const d2 = DAYS_ORDER.indexOf(b.day);
    const dayA = d1 === -1 ? DAYS_ORDER.length : d1;
    const dayB = d2 === -1 ? DAYS_ORDER.length : d2;
    if (dayA !== dayB) return (dayA - dayB) * direction;
    return (a.startTime || '').localeCompare(b.startTime || '') * direction;
  });
}

function updateDaySortButton() {
  const btn = document.getElementById('daySortBtn');
  if (!btn) return;
  const isDesc = daySortDirection === 'desc';
  btn.innerHTML = `<i class="fas ${isDesc ? 'fa-arrow-up-wide-short' : 'fa-arrow-down-wide-short'}"></i> Day ${isDesc ? 'Desc' : 'Asc'}`;
}

function toggleDaySort() {
  daySortDirection = daySortDirection === 'asc' ? 'desc' : 'asc';
  updateDaySortButton();
  filterSchedules();
}

async function loadSchedules() {
  showLoading('schedulesTableBody');
  try {
    const snapshot = await db.collection('schedules').orderBy('createdAt', 'desc').get();
    allSchedules = [];
    snapshot.forEach(doc => { allSchedules.push({ id: doc.id, ...doc.data() }); });
    renderSchedules(sortSchedulesByDay(allSchedules));
    updateScheduleCount();
    updateDaySortButton();
  } catch (err) {
    showToast('Error loading schedules: ' + err.message, 'error');
    hideLoading('schedulesTableBody');
  }
}

function renderSchedules(schedules) {
  const tbody = document.getElementById('schedulesTableBody');
  if (!schedules.length) {
    tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><i class="fas fa-calendar-alt"></i><h3>No Schedules Found</h3><p>Add your first doctor schedule.</p></div></td></tr>';
    return;
  }
  tbody.innerHTML = schedules.map(s => `
    <tr>
      <td><strong>${escapeHtml(s.doctorName)}</strong></td>
      <td><span class="badge badge-primary">${escapeHtml(s.speciality)}</span></td>
      <td><span class="day-badge">${escapeHtml(s.day)}</span></td>
      <td><span class="time-display">${formatTime(s.startTime)} - ${formatTime(s.endTime)}</span></td>
      <td class="actions">
        <button class="btn btn-icon btn-outline" title="Edit" onclick="editSchedule('${s.id}')"><i class="fas fa-pen"></i></button>
        <button class="btn btn-icon btn-danger" title="Delete" onclick="deleteSchedule('${s.id}')"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`).join('');
}

function updateScheduleCount() {
  const el = document.getElementById('scheduleCount');
  if (el) el.textContent = allSchedules.length;
}

function filterSchedules() {
  const search = document.getElementById('searchSchedules').value.toLowerCase();
  const specFilter = document.getElementById('filterSpecSchedule').value;
  const dayFilter = document.getElementById('filterDaySchedule').value;
  let filtered = allSchedules.filter(s => {
    const matchSearch = !search || (s.doctorName && s.doctorName.toLowerCase().includes(search));
    const matchSpec = !specFilter || s.speciality === specFilter;
    const matchDay = !dayFilter || s.day === dayFilter;
    return matchSearch && matchSpec && matchDay;
  });
  renderSchedules(sortSchedulesByDay(filtered));
}

function openAddScheduleModal() {
  editingScheduleId = null;
  document.getElementById('scheduleForm').reset();
  document.getElementById('scheduleModalTitle').textContent = 'Add Doctor Schedule';
  document.getElementById('saveScheduleBtn').innerHTML = '<i class="fas fa-plus"></i> Add Schedule';
  document.getElementById('scheduleModal').classList.add('active');
}

function editSchedule(id) {
  const s = allSchedules.find(x => x.id === id);
  if (!s) return;
  editingScheduleId = id;
  document.getElementById('scheduleModalTitle').textContent = 'Edit Schedule';
  document.getElementById('saveScheduleBtn').innerHTML = '<i class="fas fa-save"></i> Save Changes';
  document.getElementById('schedDoctorName').value = s.doctorName || '';
  document.getElementById('schedSpecialty').value = s.speciality || '';
  document.getElementById('schedDay').value = s.day || '';
  document.getElementById('schedStartTime').value = s.startTime || '';
  document.getElementById('schedEndTime').value = s.endTime || '';
  document.getElementById('schedNotes').value = s.notes || '';
  document.getElementById('scheduleModal').classList.add('active');
}

async function saveSchedule() {
  const doctorName = document.getElementById('schedDoctorName').value.trim();
  const speciality = document.getElementById('schedSpecialty').value;
  const day = document.getElementById('schedDay').value;
  const startTime = document.getElementById('schedStartTime').value;
  const endTime = document.getElementById('schedEndTime').value;

  if (!doctorName) { showToast('Please enter doctor name', 'warning'); return; }
  if (!speciality) { showToast('Please select a specialty', 'warning'); return; }
  if (!day) { showToast('Please select a day', 'warning'); return; }
  if (!startTime) { showToast('Please enter start time', 'warning'); return; }
  if (!endTime) { showToast('Please enter end time', 'warning'); return; }

  const data = { doctorName, speciality, day, startTime, endTime, notes: document.getElementById('schedNotes').value.trim() };

  const btn = document.getElementById('saveScheduleBtn');
  btn.disabled = true;

  try {
    if (editingScheduleId) {
      await db.collection('schedules').doc(editingScheduleId).update(data);
      showToast('Schedule updated successfully', 'success');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('schedules').add(data);
      showToast('Schedule added successfully', 'success');
    }
    document.getElementById('scheduleModal').classList.remove('active');
    loadSchedules();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteSchedule(id) {
  const confirmed = await confirmAction('This will permanently delete this schedule.');
  if (!confirmed) return;
  try {
    await db.collection('schedules').doc(id).delete();
    showToast('Schedule deleted', 'success');
    loadSchedules();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function exportSchedulesExcel() {
  if (!allSchedules.length) { showToast('No data to export', 'warning'); return; }
  const data = allSchedules.map(s => ({
    'Doctor Name': s.doctorName,
    'Specialty': s.speciality,
    'Day': s.day,
    'Start Time': formatTime(s.startTime),
    'End Time': formatTime(s.endTime)
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Schedules');
  XLSX.writeFile(wb, 'Egypt_Air_Doctors_Schedules.xlsx');
  showToast('Schedule exported successfully', 'success');
}

function getRowValue(row, keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  return '';
}

function normalizeExcelTime(value) {
  if (!value) return '';
  if (typeof value === 'number') {
    const totalMinutes = Math.round(value * 24 * 60);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  const text = String(value).trim();
  const timeMatch = text.match(/^(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    return `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
  }
  return text;
}

async function importSchedulesExcel(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

    if (!rows.length) {
      showToast('Excel file is empty', 'warning');
      return;
    }

    const batch = db.batch();
    let importedCount = 0;

    rows.forEach(row => {
      const doctorName = getRowValue(row, ['Doctor Name', 'Doctor', 'doctorName', 'doctor']);
      const speciality = getRowValue(row, ['Specialty', 'Speciality', 'speciality', 'specialty']);
      const day = getRowValue(row, ['Day', 'day']);
      const startTime = normalizeExcelTime(getRowValue(row, ['Start Time', 'Start', 'startTime', 'start']));
      const endTime = normalizeExcelTime(getRowValue(row, ['End Time', 'End', 'endTime', 'end']));
      const notes = getRowValue(row, ['Notes', 'notes']);

      if (!doctorName || !speciality || !day || !startTime || !endTime) return;

      const docRef = db.collection('schedules').doc();
      batch.set(docRef, {
        doctorName,
        speciality,
        day,
        startTime,
        endTime,
        notes,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      importedCount++;
    });

    if (!importedCount) {
      showToast('No valid schedule rows found', 'warning');
      return;
    }

    await batch.commit();
    showToast(`Imported ${importedCount} schedules successfully`, 'success');
    loadSchedules();
  } catch (err) {
    showToast('Import failed: ' + err.message, 'error');
  }
}