// UniTrack — Improved Script.js
let chart = null;
let gradeChart = null;
let currentUser = null;
let currentUserData = { academic: [], cocurricular: [] };

// =====================
// TOAST NOTIFICATION
// =====================
function showToast(msg, type = 'info') {
    const toast = document.getElementById('toast');
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `${icons[type] || 'ℹ️'} ${msg}`;
    toast.className = `toast show ${type}`;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// =====================
// CONFIRM MODAL
// =====================
function showConfirm(title, msg, onConfirm) {
    const overlay = document.getElementById('confirmModal');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMsg').textContent = msg;
    overlay.classList.add('show');

    document.getElementById('modalConfirm').onclick = () => {
        overlay.classList.remove('show');
        onConfirm();
    };
    document.getElementById('modalCancel').onclick = () => {
        overlay.classList.remove('show');
    };
}

// =====================
// ELEMENTS
// =====================
let elements = {};

document.addEventListener('DOMContentLoaded', () => {
    elements = {
        studentId: document.getElementById('studentId'),
        loginBtn: document.getElementById('loginBtn'),
        registerBtn: document.getElementById('registerBtn'),
        userSection: document.getElementById('user-section'),
        welcomeUser: document.getElementById('welcomeUser'),
        logoutBtn: document.getElementById('logoutBtn'),
        passwordInput: document.getElementById('passwordInput'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabContents: document.querySelectorAll('.tab-content'),
        academicForm: document.getElementById('academicForm'),
        cocurricularForm: document.getElementById('cocurricularForm'),
        academicTable: document.querySelector('#academicTable tbody'),
        cocurricularTable: document.querySelector('#cocurricularTable tbody'),
        totalCourses: document.getElementById('totalCourses'),
        gpa: document.getElementById('gpa'),
        totalActivities: document.getElementById('totalActivities'),
        totalHours: document.getElementById('totalHours'),
        chartCanvas: document.getElementById('chartCanvas'),
        gradeChartCanvas: document.getElementById('gradeChart'),
        exportPdf: document.getElementById('exportPdf'),
        exportCsv: document.getElementById('exportCsv'),
        printBtn: document.getElementById('printBtn'),
        searchInput: document.getElementById('searchInput'),
        searchType: document.getElementById('searchType'),
        searchResults: document.getElementById('searchResults'),
        authSection: document.getElementById('auth-section'),
        academicFilter: document.getElementById('academicFilter'),
        semesterFilter: document.getElementById('semesterFilter'),
        activityFilter: document.getElementById('activityFilter'),
        categoryFilter: document.getElementById('categoryFilter'),
        clearSearch: document.getElementById('clearSearch'),
        profileForm: document.getElementById('profileForm'),
        gpaBar: document.getElementById('gpaBar'),
        gpaInsight: document.getElementById('gpaInsight'),
    };

    initSampleData();
    bindEvents();

    // Auto demo login
    if (!getData().currentUser) {
        loginUser('demo@uni');
        showUserSection('demo@uni');
    }
    loadUserRecords();
});

// =====================
// BIND EVENTS
// =====================
function bindEvents() {
    elements.loginBtn.onclick = login;
    elements.registerBtn.onclick = register;
    elements.logoutBtn.onclick = logout;

    elements.tabBtns.forEach(btn => btn.onclick = () => switchTab(btn.dataset.tab));

    elements.academicForm.onsubmit = addAcademicRecord;
    elements.cocurricularForm.onsubmit = addCoCurricularRecord;

    elements.exportPdf.onclick = exportPDF;
    elements.exportCsv.onclick = exportCSV;
    elements.printBtn.onclick = () => window.print();

    elements.searchInput.oninput = performSearch;
    elements.searchType.onchange = performSearch;
    elements.clearSearch.onclick = clearSearchFn;

    elements.academicFilter.oninput = filterAcademic;
    elements.semesterFilter.onchange = filterAcademic;
    elements.activityFilter.oninput = filterActivities;
    elements.categoryFilter.onchange = filterActivities;

    elements.profileForm.onsubmit = saveProfile;
}

// =====================
// AUTH
// =====================
function login() {
    const id = elements.studentId.value.trim();
    if (!id) { showToast('Please enter your ID', 'error'); return; }
    if (loginUser(id)) {
        currentUser = id;
        showUserSection(id);
        loadUserRecords();
        showToast(`Welcome back, ${id}!`, 'success');
    } else {
        showToast('User not found. Try "demo@uni"', 'error');
    }
}

function register() {
    const id = elements.studentId.value.trim();
    const pass = elements.passwordInput.value.trim();
    if (!id || !pass) { showToast('Please enter ID and password', 'error'); return; }
    const data = getData();
    if (data.users[id]) { showToast('User already exists!', 'error'); return; }
    data.users[id] = { academic: [], cocurricular: [], profile: {} };
    saveData(data);
    loginUser(id);
    currentUser = id;
    showUserSection(id);
    loadUserRecords();
    showToast('Account created successfully!', 'success');
}

function logout() {
    logoutUser();
    currentUser = null;
    hideUserSection();
    currentUserData = { academic: [], cocurricular: [] };
    updateAll();
    showToast('Logged out successfully', 'info');
}

function showUserSection(id) {
    elements.userSection.style.display = 'flex';
    elements.welcomeUser.textContent = `${id}`;
    elements.authSection.style.display = 'none';
    currentUser = id;

    // Avatar initial
    const initial = id.charAt(0).toUpperCase();
    const avatar = document.getElementById('avatarIcon');
    const profileAvatar = document.getElementById('profileAvatar');
    if (avatar) avatar.textContent = initial;
    if (profileAvatar) profileAvatar.textContent = initial;

    // Load profile data
    loadProfileData();
}

function hideUserSection() {
    elements.userSection.style.display = 'none';
    elements.authSection.style.display = 'flex';
    elements.studentId.value = '';
    elements.passwordInput.value = '';
}

function loadUserRecords() {
    currentUserData = getCurrentUserData();
    updateAll();
}

// =====================
// TABS
// =====================
function switchTab(tabId) {
    elements.tabBtns.forEach(btn => btn.classList.remove('active'));
    elements.tabContents.forEach(c => c.classList.remove('active'));

    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(tabId).classList.add('active');

    if (tabId === 'profile') updateProfileTab();
}

// =====================
// UPDATE ALL
// =====================
function updateAll() {
    updateAcademicTable();
    updateCoCurricularTable();
    updateDashboard();
}

// =====================
// GRADE LETTER HELPER
// =====================
function getLetterGrade(grade) {
    if (grade >= 3.7) return 'A';
    if (grade >= 3.3) return 'A-';
    if (grade >= 3.0) return 'B+';
    if (grade >= 2.7) return 'B';
    if (grade >= 2.3) return 'B-';
    if (grade >= 2.0) return 'C+';
    if (grade >= 1.7) return 'C';
    if (grade >= 1.0) return 'D';
    return 'F';
}

function getLetterClass(grade) {
    if (grade >= 3.0) return 'letter-A';
    if (grade >= 2.0) return 'letter-B';
    if (grade >= 1.0) return 'letter-C';
    return 'letter-F';
}

// =====================
// ACADEMIC TABLE
// =====================
function updateAcademicTable(data = null) {
    const d = data || getCurrentUserData();
    elements.academicTable.innerHTML = '';
    const count = document.getElementById('academicCount');
    const emptyState = document.getElementById('academicEmpty');

    if (d.academic.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        if (count) count.textContent = '0 records';
        return;
    }
    if (emptyState) emptyState.style.display = 'none';
    if (count) count.textContent = `${d.academic.length} record${d.academic.length !== 1 ? 's' : ''}`;

    d.academic.forEach((course, i) => {
        const row = document.createElement('tr');
        const letter = getLetterGrade(course.grade);
        const cls = getLetterClass(course.grade);
        row.innerHTML = `
            <td class="serial-no">${String(i + 1).padStart(2, '0')}</td>
            <td><strong>${escHtml(course.name)}</strong></td>
            <td><span style="color:var(--text-muted);font-size:12px;">${escHtml(course.semester || '—')}</span></td>
            <td style="font-family:'JetBrains Mono',monospace;">${course.credits}</td>
            <td style="font-family:'JetBrains Mono',monospace;">${course.grade.toFixed(1)}</td>
            <td style="font-family:'JetBrains Mono',monospace;">${(course.credits * course.grade).toFixed(2)}</td>
            <td><span class="letter-badge ${cls}">${letter}</span></td>
            <td><button class="delete-btn" onclick="confirmDelete('academic', ${course.id})"><i class="fas fa-trash"></i></button></td>
        `;
        elements.academicTable.appendChild(row);
    });
}

// =====================
// CO-CURRICULAR TABLE
// =====================
function updateCoCurricularTable(data = null) {
    const d = data || getCurrentUserData();
    elements.cocurricularTable.innerHTML = '';
    const count = document.getElementById('activityCount');
    const emptyState = document.getElementById('activityEmpty');

    if (d.cocurricular.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        if (count) count.textContent = '0 records';
        return;
    }
    if (emptyState) emptyState.style.display = 'none';
    if (count) count.textContent = `${d.cocurricular.length} record${d.cocurricular.length !== 1 ? 's' : ''}`;

    d.cocurricular.forEach((act, i) => {
        const row = document.createElement('tr');
        const cat = act.category || 'Other';
        row.innerHTML = `
            <td class="serial-no">${String(i + 1).padStart(2, '0')}</td>
            <td><strong>${escHtml(act.name)}</strong></td>
            <td><span class="cat-badge cat-${cat}">${cat}</span></td>
            <td style="font-family:'JetBrains Mono',monospace;">${act.hours}h</td>
            <td>${act.achievement ? `<span style="color:var(--accent4);">🏅 ${escHtml(act.achievement)}</span>` : '<span style="color:var(--text-muted);">—</span>'}</td>
            <td><button class="delete-btn" onclick="confirmDelete('cocurricular', ${act.id})"><i class="fas fa-trash"></i></button></td>
        `;
        elements.cocurricularTable.appendChild(row);
    });
}

// =====================
// DASHBOARD
// =====================
function updateDashboard() {
    const data = getCurrentUserData();
    currentUserData = data;

    const totalCredits = data.academic.reduce((s, c) => s + c.credits, 0);
    const totalPoints = data.academic.reduce((s, c) => s + c.credits * c.grade, 0);
    const gpaValue = totalCredits ? (totalPoints / totalCredits) : 0;
    const totalHours = data.cocurricular.reduce((s, a) => s + a.hours, 0);

    // Animate numbers
    animateNumber(elements.totalCourses, data.academic.length);
    animateNumber(elements.gpa, gpaValue, 2);
    animateNumber(elements.totalActivities, data.cocurricular.length);
    animateNumber(elements.totalHours, totalHours);

    // GPA bar
    if (elements.gpaBar) {
        elements.gpaBar.style.width = `${(gpaValue / 4.0) * 100}%`;
    }

    // GPA insight
    if (elements.gpaInsight) {
        const insights = {
            4: '🌟 Perfect GPA! Outstanding academic performance.',
            3.7: '🎉 Excellent! You\'re on the Dean\'s List.',
            3.3: '✨ Great work! Keep pushing for that 3.7+.',
            3.0: '📚 Good standing. A little more effort can go a long way!',
            2.0: '💪 Keep working hard, you\'re on the right track.',
            0: '📝 Add your courses to see your GPA insights.'
        };
        let msg = insights[0];
        for (const [threshold, text] of Object.entries(insights).reverse()) {
            if (gpaValue >= parseFloat(threshold)) { msg = text; break; }
        }
        elements.gpaInsight.innerHTML = `<i class="fas fa-lightbulb" style="color:var(--accent4);"></i> ${msg}`;
    }

    updateCharts(data, gpaValue);
}

// =====================
// ANIMATE NUMBERS
// =====================
function animateNumber(el, target, decimals = 0) {
    if (!el) return;
    const start = parseFloat(el.textContent) || 0;
    const duration = 600;
    const startTime = performance.now();
    function update(now) {
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (start + (target - start) * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// =====================
// CHARTS
// =====================
function updateCharts(data, gpaValue) {
    // Main doughnut
    const ctx1 = elements.chartCanvas?.getContext('2d');
    if (ctx1) {
        if (chart) chart.destroy();
        chart = new Chart(ctx1, {
            type: 'doughnut',
            data: {
                labels: ['Courses', 'Activities', 'Hours (÷10)'],
                datasets: [{
                    data: [data.academic.length, data.cocurricular.length, Math.round(data.cocurricular.reduce((s, a) => s + a.hours, 0) / 10)],
                    backgroundColor: ['rgba(108,99,255,0.8)', 'rgba(0,212,170,0.8)', 'rgba(255,140,66,0.8)'],
                    borderColor: ['rgba(108,99,255,1)', 'rgba(0,212,170,1)', 'rgba(255,140,66,1)'],
                    borderWidth: 2,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                cutout: '65%',
                plugins: {
                    legend: { position: 'bottom', labels: { color: 'rgba(232,234,246,0.7)', font: { family: 'Sora', size: 12 }, padding: 16 } }
                }
            }
        });
    }

    // Grade bar chart
    const ctx2 = elements.gradeChartCanvas?.getContext('2d');
    if (ctx2) {
        if (gradeChart) gradeChart.destroy();
        const labels = data.academic.map(c => c.name.length > 10 ? c.name.slice(0, 10) + '…' : c.name);
        const grades = data.academic.map(c => c.grade);
        gradeChart = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: labels.length ? labels : ['No Data'],
                datasets: [{
                    label: 'Grade',
                    data: grades.length ? grades : [0],
                    backgroundColor: grades.map(g =>
                        g >= 3.7 ? 'rgba(0,212,170,0.7)' :
                        g >= 3.0 ? 'rgba(108,99,255,0.7)' :
                        g >= 2.0 ? 'rgba(255,140,66,0.7)' : 'rgba(255,107,107,0.7)'
                    ),
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: { min: 0, max: 4, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(232,234,246,0.5)', font: { family: 'JetBrains Mono' } } },
                    x: { grid: { display: false }, ticks: { color: 'rgba(232,234,246,0.5)', font: { family: 'Sora', size: 11 } } }
                }
            }
        });
    }
}

// =====================
// ADD RECORDS
// =====================
function addAcademicRecord(e) {
    e.preventDefault();
    const data = getCurrentUserData();
    const name = document.getElementById('courseName').value.trim();
    const credits = parseInt(document.getElementById('credits').value);
    const grade = parseFloat(document.getElementById('grade').value);
    const semester = document.getElementById('semester').value;

    if (!name || isNaN(credits) || isNaN(grade)) { showToast('Please fill all required fields', 'error'); return; }
    if (grade < 0 || grade > 4.0) { showToast('Grade must be between 0 and 4.0', 'error'); return; }

    data.academic.push({ id: Date.now(), name, credits, grade, semester });
    updateCurrentUserData({ academic: data.academic });
    currentUserData = data;
    updateAcademicTable();
    updateDashboard();
    e.target.reset();
    showToast(`"${name}" added successfully!`, 'success');
}

function addCoCurricularRecord(e) {
    e.preventDefault();
    const data = getCurrentUserData();
    const name = document.getElementById('activityName').value.trim();
    const hours = parseInt(document.getElementById('hours').value);
    const achievement = document.getElementById('achievement').value.trim();
    const category = document.getElementById('activityCategory').value || 'Other';

    if (!name || isNaN(hours)) { showToast('Please fill all required fields', 'error'); return; }

    data.cocurricular.push({ id: Date.now(), name, hours, achievement, category });
    updateCurrentUserData({ cocurricular: data.cocurricular });
    currentUserData = data;
    updateCoCurricularTable();
    updateDashboard();
    e.target.reset();
    showToast(`"${name}" added successfully!`, 'success');
    checkAndShowBadges();
}

// =====================
// DELETE WITH CONFIRM
// =====================
function confirmDelete(type, id) {
    showConfirm(
        'Delete Record?',
        `This will permanently remove the record.`,
        () => {
            deleteRecord(type, id);
            showToast('Record deleted', 'info');
        }
    );
}

function deleteRecord(type, id) {
    const data = getCurrentUserData();
    data[type] = data[type].filter(item => item.id !== id);
    updateCurrentUserData({ [type]: data[type] });
    currentUserData = data;
    updateAll();
}

window.deleteRecord = deleteRecord;
window.confirmDelete = confirmDelete;

// =====================
// FILTERS
// =====================
function filterAcademic() {
    const query = elements.academicFilter.value.toLowerCase();
    const sem = elements.semesterFilter.value;
    const data = getCurrentUserData();
    const filtered = {
        ...data,
        academic: data.academic.filter(c =>
            c.name.toLowerCase().includes(query) &&
            (sem === '' || c.semester === sem)
        )
    };
    updateAcademicTable(filtered);
}

function filterActivities() {
    const query = elements.activityFilter.value.toLowerCase();
    const cat = elements.categoryFilter.value;
    const data = getCurrentUserData();
    const filtered = {
        ...data,
        cocurricular: data.cocurricular.filter(a =>
            (a.name.toLowerCase().includes(query) || (a.achievement && a.achievement.toLowerCase().includes(query))) &&
            (cat === '' || a.category === cat)
        )
    };
    updateCoCurricularTable(filtered);
}

// =====================
// SEARCH
// =====================
function performSearch() {
    const query = elements.searchInput.value.toLowerCase().trim();
    const type = elements.searchType.value;
    const clearBtn = elements.clearSearch;

    clearBtn.style.display = query ? 'block' : 'none';

    if (!query) {
        elements.searchResults.innerHTML = '';
        document.getElementById('searchStats').textContent = '';
        return;
    }

    const userData = getCurrentUserData();
    let results = [];

    if (type === 'all' || type === 'academic') {
        userData.academic.filter(c => c.name.toLowerCase().includes(query)).forEach(c => {
            results.push({ ...c, _type: 'academic' });
        });
    }
    if (type === 'all' || type === 'cocurricular') {
        userData.cocurricular.filter(a =>
            a.name.toLowerCase().includes(query) ||
            (a.achievement && a.achievement.toLowerCase().includes(query))
        ).forEach(a => results.push({ ...a, _type: 'cocurricular' }));
    }

    document.getElementById('searchStats').textContent = `${results.length} result${results.length !== 1 ? 's' : ''} found for "${query}"`;
    displaySearchResults(results, query);
}

function clearSearchFn() {
    elements.searchInput.value = '';
    elements.searchResults.innerHTML = '';
    document.getElementById('searchStats').textContent = '';
    elements.clearSearch.style.display = 'none';
}

function highlight(text, query) {
    if (!query) return escHtml(text);
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return escHtml(text).replace(re, '<mark style="background:rgba(108,99,255,0.3);color:white;border-radius:3px;padding:0 2px;">$1</mark>');
}

function displaySearchResults(results, query) {
    elements.searchResults.innerHTML = '';
    if (results.length === 0) {
        elements.searchResults.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><p>No records match your search.</p></div>';
        return;
    }
    results.forEach(item => {
        const div = document.createElement('div');
        div.className = 'search-result';
        const isAcademic = item._type === 'academic';
        div.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <strong>${highlight(item.name, query)}</strong>
                <span class="type-pill ${isAcademic ? '' : 'activity'}">${isAcademic ? 'Academic' : 'Activity'}</span>
            </div>
            <div class="meta">
                ${isAcademic
                    ? `Grade: <b>${item.grade}</b> · Credits: <b>${item.credits}</b> · Letter: <b>${getLetterGrade(item.grade)}</b>${item.semester ? ` · ${item.semester}` : ''}`
                    : `Hours: <b>${item.hours}h</b>${item.category ? ` · ${item.category}` : ''}${item.achievement ? ` · 🏅 ${highlight(item.achievement, query)}` : ''}`
                }
            </div>
        `;
        elements.searchResults.appendChild(div);
    });
}

// =====================
// PROFILE TAB
// =====================
function loadProfileData() {
    const data = getData();
    const profile = (data.users[currentUser] && data.users[currentUser].profile) || {};
    if (document.getElementById('profileFullName')) {
        document.getElementById('profileFullName').value = profile.fullName || '';
        document.getElementById('profileRollNo').value = profile.rollNo || '';
        document.getElementById('profileDept').value = profile.dept || '';
        document.getElementById('profileYear').value = profile.year || '';
    }
    document.getElementById('profileName').textContent = profile.fullName || currentUser;
}

function updateProfileTab() {
    const data = getCurrentUserData();
    const totalCredits = data.academic.reduce((s, c) => s + c.credits, 0);
    const totalPoints = data.academic.reduce((s, c) => s + c.credits * c.grade, 0);
    const gpa = totalCredits ? (totalPoints / totalCredits).toFixed(2) : '0.00';

    document.getElementById('p-courses').textContent = data.academic.length;
    document.getElementById('p-gpa').textContent = gpa;
    document.getElementById('p-acts').textContent = data.cocurricular.length;

    checkAndShowBadges();
}

function saveProfile(e) {
    e.preventDefault();
    const storeData = getData();
    if (!storeData.users[currentUser]) return;
    storeData.users[currentUser].profile = {
        fullName: document.getElementById('profileFullName').value.trim(),
        rollNo: document.getElementById('profileRollNo').value.trim(),
        dept: document.getElementById('profileDept').value.trim(),
        year: document.getElementById('profileYear').value.trim()
    };
    saveData(storeData);
    const name = storeData.users[currentUser].profile.fullName;
    if (name) {
        document.getElementById('profileName').textContent = name;
        document.getElementById('avatarIcon').textContent = name.charAt(0).toUpperCase();
        document.getElementById('profileAvatar').textContent = name.charAt(0).toUpperCase();
    }
    showToast('Profile saved!', 'success');
}

// =====================
// BADGES
// =====================
function checkAndShowBadges() {
    const data = getCurrentUserData();
    const badgesGrid = document.getElementById('badgesGrid');
    if (!badgesGrid) return;
    const totalCredits = data.academic.reduce((s, c) => s + c.credits, 0);
    const totalPoints = data.academic.reduce((s, c) => s + c.credits * c.grade, 0);
    const gpa = totalCredits ? totalPoints / totalCredits : 0;
    const hours = data.cocurricular.reduce((s, a) => s + a.hours, 0);
    const achievements = data.cocurricular.filter(a => a.achievement).length;

    const badges = [];
    if (gpa >= 3.7) badges.push({ icon: 'fas fa-star', label: 'Dean\'s List', cls: 'gold' });
    if (gpa >= 3.0) badges.push({ icon: 'fas fa-graduation-cap', label: 'Honor Roll', cls: 'green' });
    if (data.academic.length >= 5) badges.push({ icon: 'fas fa-book', label: 'Course Expert', cls: 'blue' });
    if (hours >= 100) badges.push({ icon: 'fas fa-clock', label: '100+ Hours', cls: 'purple' });
    if (achievements >= 3) badges.push({ icon: 'fas fa-trophy', label: 'Achiever', cls: 'gold' });
    if (data.cocurricular.length >= 3) badges.push({ icon: 'fas fa-users', label: 'Team Player', cls: 'blue' });
    if (data.academic.length === 0 && data.cocurricular.length === 0) {
        badgesGrid.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Complete activities and courses to earn badges!</p>';
        return;
    }

    badgesGrid.innerHTML = badges.length
        ? badges.map(b => `<div class="badge-item ${b.cls}"><i class="${b.icon}"></i>${b.label}</div>`).join('')
        : '<p style="color:var(--text-muted);font-size:13px;">Keep going — badges unlock as you progress!</p>';
}

// =====================
// EXPORT
// =====================
function exportPDF() {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const data = getCurrentUserData();
        const totalCredits = data.academic.reduce((s, c) => s + c.credits, 0);
        const totalPoints = data.academic.reduce((s, c) => s + c.credits * c.grade, 0);
        const gpa = totalCredits ? (totalPoints / totalCredits).toFixed(2) : '0.00';

        doc.setFillColor(108, 99, 255);
        doc.rect(0, 0, 210, 35, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20);
        doc.text('UniTrack — Academic Report', 20, 18);
        doc.setFontSize(10);
        doc.text(`Student: ${getData().currentUser}    GPA: ${gpa}    Date: ${new Date().toLocaleDateString()}`, 20, 28);

        doc.setTextColor(30, 30, 30);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text('Academic Records', 20, 50);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);

        let y = 60;
        if (data.academic.length === 0) { doc.text('No academic records.', 20, y); y += 10; }
        data.academic.forEach((c, i) => {
            doc.text(`${i + 1}. ${c.name} | Credits: ${c.credits} | Grade: ${c.grade} (${getLetterGrade(c.grade)}) ${c.semester ? `| ${c.semester}` : ''}`, 20, y);
            y += 8;
            if (y > 270) { doc.addPage(); y = 20; }
        });

        y += 8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text('Co-Curricular Activities', 20, y);
        y += 10;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);

        if (data.cocurricular.length === 0) { doc.text('No activity records.', 20, y); }
        data.cocurricular.forEach((a, i) => {
            doc.text(`${i + 1}. ${a.name} | ${a.hours}h${a.achievement ? ` | ${a.achievement}` : ''}`, 20, y);
            y += 8;
            if (y > 270) { doc.addPage(); y = 20; }
        });

        doc.save(`unitrack-report-${getData().currentUser}.pdf`);
        showToast('PDF exported!', 'success');
    } catch (err) {
        showToast('PDF export failed', 'error');
    }
}

function exportCSV() {
    const data = getCurrentUserData();
    let csv = 'Type,Name,Semester,Credits,Grade,Letter Grade,Hours,Category,Achievement\n';
    data.academic.forEach(c => {
        csv += `Academic,"${c.name}","${c.semester || ''}",${c.credits},${c.grade},"${getLetterGrade(c.grade)}",,\n`;
    });
    data.cocurricular.forEach(a => {
        csv += `Co-Curricular,"${a.name}",,,,${a.hours},"${a.category || 'Other'}","${a.achievement || ''}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `unitrack-${getData().currentUser}.csv`;
    a.click(); URL.revokeObjectURL(url);
    showToast('CSV exported!', 'success');
}

// =====================
// UTILS
// =====================
function escHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}