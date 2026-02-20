import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// MySQL Connection Configuration
// We first connect without a database to create it if it doesn't exist
const connectionConfig = {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '2005'
};

const db = mysql.createPool({
    ...connectionConfig,
    database: 'student_portal',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Setup Database and Table
const setupDB = async () => {
    const tempDb = mysql.createConnection(connectionConfig);

    tempDb.connect((err) => {
        if (err) {
            console.error('❌ Connection failed! Make sure MySQL is running on port 3306.');
            return;
        }

        tempDb.query('CREATE DATABASE IF NOT EXISTS student_portal', (err) => {
            if (err) console.error(err);

            tempDb.query('USE student_portal', () => {
                // Students table
                const createStudentsTableSql = `
                    CREATE TABLE IF NOT EXISTS server (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        name VARCHAR(255),
                        email VARCHAR(255),
                        studentId VARCHAR(50),
                        phone VARCHAR(20),
                        address TEXT,
                        cgpa FLOAT,
                        skills TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                `;

                // Users table (Log in data)
                const createUsersTableSql = `
                    CREATE TABLE IF NOT EXISTS users (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        name VARCHAR(255),
                        email VARCHAR(255) UNIQUE,
                        password VARCHAR(255),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                `;

                tempDb.query(createStudentsTableSql, (err) => {
                    if (err) console.error('Error creating students table:', err);
                    else console.log('✅ Students table ready!');
                });

                tempDb.query(createUsersTableSql, (err) => {
                    if (err) console.error('Error creating users table:', err);
                    else console.log('✅ Users table ready!');
                    tempDb.end();
                });
            });
        });
    });
};

setupDB();

// --- Auth Endpoints ---

app.post('/api/signup', (req, res) => {
    const { name, email, password } = req.body;
    const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

    db.query(sql, [name, email, password], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: 'User already exists' });
            }
            console.error('Signup error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json({ message: 'User registered successfully', user: { name, email } });
    });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";

    db.query(sql, [email, password], (err, results) => {
        if (err) {
            console.error('Login error:', err);
            return res.status(500).json({ error: err.message });
        }
        if (results.length > 0) {
            const user = results[0];
            res.status(200).json({ success: true, user: { name: user.name, email: user.email } });
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    });
});

// --- Student Endpoints ---

app.post('/api/add-student', (req, res) => {
    const { name, email, address, studentId, phone, cgpa, skills } = req.body;
    const sql = "INSERT INTO server (name, email, address, studentId, phone, cgpa, skills) VALUES (?, ?, ?, ?, ?, ?, ?)";

    db.query(sql, [name, email, address, studentId, phone, cgpa, skills], (err, result) => {
        if (err) {
            console.error('Insert error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json({ message: 'Student added successfully', id: result.insertId });
    });
});

app.get('/api/students', (req, res) => {
    db.query("SELECT * FROM server ORDER BY id DESC", (err, results) => {
        if (err) {
            console.error('Select error:', err);
            return res.status(500).json({ error: err.message });
        }
        res.status(200).json(results);
    });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
