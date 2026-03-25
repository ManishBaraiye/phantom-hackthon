const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 10;

const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'users.json');

app.use(cors());
app.use(express.json());

// Ensure data dir exists
async function ensureDataDir() {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  } catch (err) {
    // Dir exists or created
  }
}

// Load users
async function loadUsers() {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch {
    // Create sample
    const sample = { users: { 'demo@uni': {
      academic: [
        { id: uuidv4(), name: 'Math 101', credits: 3, grade: 3.7 },
        { id: uuidv4(), name: 'Physics', credits: 4, grade: 3.2 }
      ],
      cocurricular: [
        { id: uuidv4(), name: 'Debate Club', hours: 25, achievement: 'Best Speaker' },
        { id: uuidv4(), name: 'Sports', hours: 40, achievement: '' }
      ]
    }}};
    await fs.writeFile(DATA_FILE, JSON.stringify(sample, null, 2));
    return sample;
  }
}

// Save users
async function saveUsers(users) {
  await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2));
}

// Middleware to get current user from session-like email
let currentSession = null; // Simple session (use redis/JWT in prod)

app.use((req, res, next) => {
  req.currentUser = currentSession;
  next();
});

// Register/Login
app.post('/api/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const users = await loadUsers();
  if (users.users[email]) {
    return res.status(409).json({ error: 'User exists. Login instead.' });
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  users.users[email] = { password: hash, academic: [], cocurricular: [] };
  await saveUsers(users);
  currentSession = email;
  res.json({ success: true, user: email });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const users = await loadUsers();
  if (!users.users[email]) {
    return res.status(404).json({ error: 'User not found. Register first.' });
  }

  const storedHash = users.users[email].password;
  if (!storedHash || !(await bcrypt.compare(password, storedHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  currentSession = email;
  res.json({ success: true, user: email });
});

app.post('/api/logout', (req, res) => {
  currentSession = null;
  res.json({ success: true });
});

// Get current user records
app.get('/api/records', async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: 'Not logged in' });

  const users = await loadUsers();
  const userData = users.users[req.currentUser] || { academic: [], cocurricular: [] };
  res.json(userData);
});

// Academic CRUD
app.post('/api/academic', async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: 'Not logged in' });

  const { name, credits, grade } = req.body;
  if (!name || credits == null || grade == null) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const users = await loadUsers();
  const userData = users.users[req.currentUser];
  const newRecord = {
    id: uuidv4(),
    name,
    credits: parseInt(credits),
    grade: parseFloat(grade)
  };
  userData.academic.push(newRecord);
  await saveUsers(users);
  res.json(newRecord);
});

app.delete('/api/academic/:id', async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: 'Not logged in' });

  const users = await loadUsers();
  const userData = users.users[req.currentUser];
  userData.academic = userData.academic.filter(item => item.id !== req.params.id);
  await saveUsers(users);
  res.json({ success: true });
});

// Co-curricular CRUD
app.post('/api/cocurricular', async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: 'Not logged in' });

  const { name, hours, achievement } = req.body;
  if (!name || hours == null) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const users = await loadUsers();
  const userData = users.users[req.currentUser];
  const newRecord = {
    id: uuidv4(),
    name,
    hours: parseInt(hours),
    achievement: achievement || ''
  };
  userData.cocurricular.push(newRecord);
  await saveUsers(users);
  res.json(newRecord);
});

app.delete('/api/cocurricular/:id', async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: 'Not logged in' });

  const users = await loadUsers();
  const userData = users.users[req.currentUser];
  userData.cocurricular = userData.cocurricular.filter(item => item.id !== req.params.id);
  await saveUsers(users);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`📁 Data: ${DATA_FILE}`);
});

