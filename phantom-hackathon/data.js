// UniTrack — Enhanced localStorage data management
const STORAGE_KEY = 'universityRecords_v3';

function getData() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : { users: {}, currentUser: null };
    } catch (e) {
        return { users: {}, currentUser: null };
    }
}

function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error('Save failed:', e);
    }
}

function initSampleData() {
    const data = getData();
    if (!data.users['demo@uni']) {
        data.users['demo@uni'] = {
            profile: { fullName: 'Demo Student', rollNo: 'UGF2024001', dept: 'Computer Science', year: '3rd Year' },
            academic: [
                { id: Date.now() + 1, name: 'Math 101', credits: 3, grade: 3.7, semester: 'Sem 1' },
                { id: Date.now() + 2, name: 'Physics 101', credits: 4, grade: 3.2, semester: 'Sem 1' },
                { id: Date.now() + 3, name: 'Computer Science', credits: 3, grade: 3.9, semester: 'Sem 2' },
                { id: Date.now() + 7, name: 'Data Structures', credits: 4, grade: 3.5, semester: 'Sem 3' },
                { id: Date.now() + 8, name: 'Operating Systems', credits: 3, grade: 3.3, semester: 'Sem 4' },
            ],
            cocurricular: [
                { id: Date.now() + 4, name: 'Debate Club', hours: 25, achievement: 'Best Speaker Award', category: 'Leadership' },
                { id: Date.now() + 5, name: 'Volleyball Team', hours: 40, achievement: 'MVP', category: 'Sports' },
                { id: Date.now() + 6, name: 'Hackathon', hours: 20, achievement: '1st Place', category: 'Technical' },
            ]
        };
        saveData(data);
    }
}

function loginUser(email) {
    const data = getData();
    if (data.users[email]) {
        data.currentUser = email;
        saveData(data);
        return true;
    }
    return false;
}

function logoutUser() {
    const data = getData();
    data.currentUser = null;
    saveData(data);
}

function getCurrentUserData() {
    const data = getData();
    return data.currentUser && data.users[data.currentUser]
        ? data.users[data.currentUser]
        : { academic: [], cocurricular: [], profile: {} };
}

function updateCurrentUserData(updates) {
    const data = getData();
    if (data.currentUser) {
        data.users[data.currentUser] = { ...getCurrentUserData(), ...updates };
        saveData(data);
        return true;
    }
    return false;
}