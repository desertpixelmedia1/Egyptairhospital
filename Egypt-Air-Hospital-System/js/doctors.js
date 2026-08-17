let allDoctors = [];
let editingDoctorId = null;

async function loadDoctors() {
  showLoading('doctorsTableBody');
  try {
    const snapshot = await db.collection('doctors').orderBy('createdAt', 'desc').get();
    allDoctors = [];
    snapshot.forEach(doc => { allDoctors.push({ id: doc.id, ...doc.data() }); });
    renderDoctors(allDoctors);
    updateDoctorCount();
  } catch (err) {
    showToast('Error loading doctors: ' + err.message, 'error');
    hideLoading('doctorsTableBody');
  }
}

function renderDoctors(doctors) {
  const tbody = document.getElementById('doctorsTableBody');
  if (!doctors.length) {
    tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fas fa-user-md"></i><h3>No Doctors Found</h3><p>Add your first doctor to get started.</p></div></td></tr>';
    return;
  }
  tbody.innerHTML = doctors.map(d => `
    <tr>
      <td><strong>${escapeHtml(d.name)}</strong></td>
      <td><span class="badge badge-primary">${escapeHtml(d.speciality)}</span></td>
      <td>${escapeHtml(d.headPhysician || '-')}</td>
      <td>${escapeHtml(d.phone || '-')}</td>
      <td>${escapeHtml(d.otherClinics || '-')}</td>
      <td class="actions">
        <button class="btn btn-outline btn-sm" title="Edit doctor" onclick="editDoctor('${d.id}')"><i class="fas fa-pen"></i> Edit</button>
        <button class="btn btn-danger btn-sm" title="Delete doctor" onclick="deleteDoctor('${d.id}')"><i class="fas fa-trash"></i> Delete</button>
      </td>
    </tr>`).join('');
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateDoctorCount() {
  const el = document.getElementById('doctorCount');
  if (el) el.textContent = allDoctors.length;
}

function filterDoctors() {
  const search = document.getElementById('searchDoctors').value.toLowerCase();
  const specFilter = document.getElementById('filterSpecialty').value;
  let filtered = allDoctors.filter(d => {
    const matchSearch = !search || (d.name && d.name.toLowerCase().includes(search)) || (d.phone && d.phone.includes(search));
    const matchSpec = !specFilter || d.speciality === specFilter;
    return matchSearch && matchSpec;
  });
  renderDoctors(filtered);
}

function openAddDoctorModal() {
  editingDoctorId = null;
  document.getElementById('doctorForm').reset();
  document.getElementById('doctorModalTitle').textContent = 'Add New Doctor';
  document.getElementById('saveDoctorBtn').innerHTML = '<i class="fas fa-plus"></i> Add Doctor';
  document.getElementById('doctorModal').classList.add('active');
}

function editDoctor(id) {
  const doc = allDoctors.find(d => d.id === id);
  if (!doc) return;
  editingDoctorId = id;
  document.getElementById('doctorModalTitle').textContent = 'Edit Doctor';
  document.getElementById('saveDoctorBtn').innerHTML = '<i class="fas fa-save"></i> Save Changes';
  document.getElementById('docName').value = doc.name || '';
  document.getElementById('docSpecialty').value = doc.speciality || '';
  document.getElementById('docHeadPhysician').value = doc.headPhysician || '';
  document.getElementById('docPhone').value = doc.phone || '';
  document.getElementById('docOtherClinics').value = doc.otherClinics || '';
  document.getElementById('docNotes').value = doc.notes || '';
  document.getElementById('doctorModal').classList.add('active');
}

async function saveDoctor() {
  const name = document.getElementById('docName').value.trim();
  const speciality = document.getElementById('docSpecialty').value;
  if (!name) { showToast('Please enter doctor name', 'warning'); return; }
  if (!speciality) { showToast('Please select a specialty', 'warning'); return; }

  const data = {
    name,
    speciality,
    headPhysician: document.getElementById('docHeadPhysician').value.trim(),
    phone: document.getElementById('docPhone').value.trim(),
    otherClinics: document.getElementById('docOtherClinics').value.trim(),
    notes: document.getElementById('docNotes').value.trim()
  };

  const btn = document.getElementById('saveDoctorBtn');
  btn.disabled = true;

  try {
    if (editingDoctorId) {
      await db.collection('doctors').doc(editingDoctorId).update(data);
      showToast('Doctor updated successfully', 'success');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('doctors').add(data);
      showToast('Doctor added successfully', 'success');
    }
    document.getElementById('doctorModal').classList.remove('active');
    loadDoctors();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteDoctor(id) {
  const confirmed = await confirmAction('This will permanently delete this doctor record.');
  if (!confirmed) return;
  try {
    await db.collection('doctors').doc(id).delete();
    showToast('Doctor deleted', 'success');
    loadDoctors();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

function exportDoctorsExcel() {
  if (!allDoctors.length) { showToast('No data to export', 'warning'); return; }
  const data = allDoctors.map(d => ({
    'Doctor Name': d.name,
    'Specialty': d.speciality,
    'Position': d.headPhysician || '-',
    'Phone': d.phone || '-',
    'Other Clinics': d.otherClinics || '-',
    'Notes': d.notes || ''
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Doctors');
  XLSX.writeFile(wb, 'Egypt_Air_Doctors_List.xlsx');
  showToast('Doctors exported successfully', 'success');
}
