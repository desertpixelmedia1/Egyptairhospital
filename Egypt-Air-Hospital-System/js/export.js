let exportDoctors = [];
let exportSchedules = [];
let exportReports = [];

function getExportReportPhysicianDisplay(report) {
  if (Array.isArray(report.physicianNames)) {
    return report.physicianNames.filter(Boolean).join(', ');
  }
  return report.physicianName || '';
}

async function loadExportData() {
  try {
    const [doctorsSnap, schedulesSnap, reportsSnap] = await Promise.all([
      db.collection('doctors').get(),
      db.collection('schedules').get(),
      db.collection('reports').get()
    ]);

    exportDoctors = [];
    doctorsSnap.forEach(doc => exportDoctors.push({ id: doc.id, ...doc.data() }));

    exportSchedules = [];
    schedulesSnap.forEach(doc => exportSchedules.push({ id: doc.id, ...doc.data() }));

    exportReports = [];
    reportsSnap.forEach(doc => exportReports.push({ id: doc.id, ...doc.data() }));

    document.getElementById('exportDoctorsCount').textContent = exportDoctors.length;
    document.getElementById('exportSchedulesCount').textContent = exportSchedules.length;
    document.getElementById('exportReportsCount').textContent = exportReports.length;
  } catch (err) {
    showToast('Error loading data: ' + err.message, 'error');
  }
}

function exportDoctorsExcel() {
  if (!exportDoctors.length) { showToast('No doctor data to export', 'warning'); return; }
  const data = exportDoctors.map(d => ({
    'Doctor Name': d.name || '',
    'Specialty': d.speciality || '',
    'Head Physician': d.headPhysician || '',
    'Phone': d.phone || '',
    'Other Clinics': d.otherClinics || '',
    'Department': d.department || '',
    'Notes': d.notes || ''
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Doctors');
  ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 20 }, { wch: 16 }, { wch: 22 }, { wch: 18 }, { wch: 25 }];
  XLSX.writeFile(wb, 'Egypt_Air_Doctors_List.xlsx');
  showToast('Doctors list exported successfully!', 'success');
}

function exportSchedulesExcel() {
  if (!exportSchedules.length) { showToast('No schedule data to export', 'warning'); return; }
  const data = exportSchedules.map(s => ({
    'Doctor': s.doctorName || '',
    'Specialty': s.speciality || '',
    'Day': s.day || '',
    'Start Time': formatTime(s.startTime),
    'End Time': formatTime(s.endTime),
    'Location': s.location || '',
    'Notes': s.notes || ''
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Schedules');
  ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 20 }, { wch: 25 }];
  XLSX.writeFile(wb, 'Egypt_Air_Doctors_Schedules.xlsx');
  showToast('Schedules exported successfully!', 'success');
}

function exportReportsExcel() {
  if (!exportReports.length) { showToast('No report data to export', 'warning'); return; }
  const data = exportReports.map(r => ({
    'Date': r.date || '',
    'Representative': r.repName || '',
    'Physician': getExportReportPhysicianDisplay(r),
    'Specialty': r.speciality || '',
    'Feedback': r.feedback || ''
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Reports');
  ws['!cols'] = [{ wch: 14 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 20 }];
  XLSX.writeFile(wb, 'Egypt_Air_Daily_Reports.xlsx');
  showToast('Reports exported successfully!', 'success');
}

function exportAllExcel() {
  if (!exportDoctors.length && !exportSchedules.length && !exportReports.length) {
    showToast('No data to export', 'warning');
    return;
  }
  const wb = XLSX.utils.book_new();

  if (exportDoctors.length) {
    const dData = exportDoctors.map(d => ({
      'Doctor Name': d.name || '', 'Specialty': d.speciality || '',
      'Head Physician': d.headPhysician || '', 'Phone': d.phone || '',
      'Other Clinics': d.otherClinics || '', 'Department': d.department || ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dData), 'Doctors');
  }

  if (exportSchedules.length) {
    const sData = exportSchedules.map(s => ({
      'Doctor': s.doctorName || '', 'Specialty': s.speciality || '',
      'Day': s.day || '', 'Start Time': formatTime(s.startTime),
      'End Time': formatTime(s.endTime), 'Location': s.location || ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sData), 'Schedules');
  }

  if (exportReports.length) {
    const rData = exportReports.map(r => ({
      'Date': r.date || '', 'Representative': r.repName || '',
      'Physician': getExportReportPhysicianDisplay(r), 'Specialty': r.speciality || '',
      'Feedback': r.feedback || ''
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rData), 'Reports');
  }

  XLSX.writeFile(wb, 'Egypt_Air_Complete_Report.xlsx');
  showToast('All data exported successfully!', 'success');
}
