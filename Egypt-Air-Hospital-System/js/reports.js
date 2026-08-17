let allReports = [];
let schedulePhysicians = [];
let editingReportId = null;

function escapeAttribute(text) {
  return escapeHtml(text).replace(/"/g, '&quot;');
}

function getReportPhysicianNames(report) {
  if (Array.isArray(report.physicianNames)) {
    return report.physicianNames.filter(Boolean);
  }
  return (report.physicianName || '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);
}

function getReportPhysicianDisplay(report) {
  return getReportPhysicianNames(report).join(', ');
}

function setRepresentativeName(repName = '') {
  const select = document.getElementById('reportRepName');
  if (!select) return;

  if (repName && !Array.from(select.options).some(option => option.value === repName)) {
    const option = document.createElement('option');
    option.value = repName;
    option.textContent = repName;
    select.appendChild(option);
  }
  select.value = repName;
}

async function loadSchedulePhysicians(selectedNames = []) {
  const choices = document.getElementById('reportPhysicianChoices');
  if (!choices) return;

  const selectedList = Array.isArray(selectedNames)
    ? selectedNames.filter(Boolean)
    : (selectedNames ? [selectedNames] : []);
  const selectedSet = new Set(selectedList);

  choices.innerHTML = '<div class="choice-list-empty">Loading physicians...</div>';
  try {
    const snapshot = await db.collection('schedules').get();
    const names = new Set();
    snapshot.forEach(doc => {
      const name = (doc.data().doctorName || '').trim();
      if (name) names.add(name);
    });
    schedulePhysicians = Array.from(names).sort((a, b) => a.localeCompare(b));

    selectedList.forEach(selectedName => {
      if (!schedulePhysicians.includes(selectedName)) {
        schedulePhysicians.push(selectedName);
      }
    });

    if (!schedulePhysicians.length) {
      choices.innerHTML = '<div class="choice-list-empty">No physicians found in schedules.</div>';
      return;
    }

    choices.innerHTML = schedulePhysicians.map((name, index) => {
      const id = `reportPhysician_${index}`;
      const checked = selectedSet.has(name) ? ' checked' : '';
      return `
        <label class="choice-option" for="${id}">
          <input type="checkbox" id="${id}" name="reportPhysicians" value="${escapeAttribute(name)}"${checked}>
          <span class="choice-check"><i class="fas fa-check"></i></span>
          <span class="choice-text">${escapeHtml(name)}</span>
        </label>`;
    }).join('');
  } catch (err) {
    showToast('Error loading physician choices: ' + err.message, 'error');
    choices.innerHTML = '<div class="choice-list-empty">Could not load physicians.</div>';
  }
}

async function loadReports() {
  showLoading('reportsTableBody');
  try {
    const snapshot = await db.collection('reports').orderBy('createdAt', 'desc').get();
    allReports = [];
    snapshot.forEach(doc => { allReports.push({ id: doc.id, ...doc.data() }); });
    renderReports(allReports);
    updateReportCount();
  } catch (err) {
    showToast('Error loading reports: ' + err.message, 'error');
    hideLoading('reportsTableBody');
  }
}

function renderReports(reports) {
  const tbody = document.getElementById('reportsTableBody');
  if (!reports.length) {
    tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><i class="fas fa-file-medical"></i><h3>No Reports Found</h3><p>Submit your first daily visit report.</p></div></td></tr>';
    return;
  }
  tbody.innerHTML = reports.map(r => {
    const physicianDisplay = getReportPhysicianDisplay(r);
    return `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td>${escapeHtml(r.repName)}</td>
      <td><strong>${escapeHtml(physicianDisplay)}</strong></td>
      <td>${escapeHtml(r.feedback)}</td>
      <td class="actions">
        <button class="btn btn-icon btn-outline" title="Edit" onclick="editReport('${r.id}')"><i class="fas fa-pen"></i></button>
        <button class="btn btn-icon btn-danger" title="Delete" onclick="deleteReport('${r.id}')"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

function updateReportCount() {
  const el = document.getElementById('reportCount');
  if (el) el.textContent = allReports.length;
}

function filterReports() {
  const search = document.getElementById('searchReports').value.toLowerCase();
  const dateFilter = document.getElementById('filterDateReport').value;
  const repFilter = document.getElementById('filterRepReport').value.toLowerCase();
  let filtered = allReports.filter(r => {
    const physicianDisplay = getReportPhysicianDisplay(r).toLowerCase();
    const matchSearch = !search || physicianDisplay.includes(search);
    const matchDate = !dateFilter || r.date === dateFilter;
    const matchRep = !repFilter || (r.repName && r.repName.toLowerCase().includes(repFilter));
    return matchSearch && matchDate && matchRep;
  });
  renderReports(filtered);
}

async function openAddReportModal() {
  editingReportId = null;
  document.getElementById('reportForm').reset();
  document.getElementById('reportModalTitle').textContent = 'Submit Daily Report';
  document.getElementById('saveReportBtn').innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
  document.getElementById('reportDate').value = new Date().toISOString().split('T')[0];
  await loadSchedulePhysicians();
  document.getElementById('reportModal').classList.add('active');
}

async function editReport(id) {
  const r = allReports.find(x => x.id === id);
  if (!r) return;
  editingReportId = id;
  document.getElementById('reportModalTitle').textContent = 'Edit Report';
  document.getElementById('saveReportBtn').innerHTML = '<i class="fas fa-save"></i> Save Changes';
  setRepresentativeName(r.repName || '');
  document.getElementById('reportDate').value = r.date || '';
  await loadSchedulePhysicians(getReportPhysicianNames(r));
  document.getElementById('reportFeedback').value = r.feedback || '';
  document.getElementById('reportModal').classList.add('active');
}

async function saveReport() {
  const repName = document.getElementById('reportRepName').value.trim();
  const date = document.getElementById('reportDate').value;
  const physicianNames = Array.from(document.querySelectorAll('input[name="reportPhysicians"]:checked'))
    .map(input => input.value.trim())
    .filter(Boolean);
  const physicianName = physicianNames.join(', ');
  const feedback = document.getElementById('reportFeedback').value.trim();

  if (!repName) { showToast('Please select representative name', 'warning'); return; }
  if (!date) { showToast('Please select a date', 'warning'); return; }
  if (!physicianNames.length) { showToast('Please select at least one physician', 'warning'); return; }
  if (!feedback) { showToast('Please write feedback', 'warning'); return; }

  const data = { repName, date, physicianName, physicianNames, feedback };

  const btn = document.getElementById('saveReportBtn');
  btn.disabled = true;

  try {
    if (editingReportId) {
      await db.collection('reports').doc(editingReportId).update(data);
      showToast('Report updated successfully', 'success');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('reports').add(data);
      showToast('Report submitted successfully', 'success');
    }
    document.getElementById('reportModal').classList.remove('active');
    loadReports();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteReport(id) {
  const confirmed = await confirmAction('This will permanently delete this report.');
  if (!confirmed) return;
  try {
    await db.collection('reports').doc(id).delete();
    showToast('Report deleted', 'success');
    loadReports();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function exportReportsExcel() {
  if (!allReports.length) { showToast('No data to export', 'warning'); return; }
  const data = allReports.map(r => ({
    'Date': r.date || '',
    'Representative': r.repName || '',
    'Physician': getReportPhysicianDisplay(r),
    'Feedback': r.feedback || ''
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Reports');
  XLSX.writeFile(wb, 'Egypt_Air_Daily_Reports.xlsx');
  showToast('Reports exported successfully', 'success');
}
