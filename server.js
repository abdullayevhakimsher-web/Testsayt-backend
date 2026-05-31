const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

// Ma'lumotlarni saqlash uchun JSON fayllar yo'li
const USERS_FILE = path.join(__dirname, 'users.json');
const RESULTS_FILE = path.join(__dirname, 'results.json');

// JSON fayllar mavjud bo'lmasa, ularni yaratib qo'yamiz
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify([]));
if (!fs.existsSync(RESULTS_FILE)) fs.writeFileSync(RESULTS_FILE, JSON.stringify([]));

// Yordamchi funksiyalar: Fayldan o'qish va yozish
const readData = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'));
const writeData = (filePath, data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

// ==========================================
// 1. AUTHENTICATION API (Ro'yxatdan o'tish va Kirish)
// ==========================================

// Ro'yxatdan o'tish (Sign Up)
app.post('/api/auth/signup', (req, res) => {
    const { username, password } = req.body;
    const users = readData(USERS_FILE);

    if (!username || !password) {
        return res.status(400).json({ success: false, message: "Login va parolni kiriting!" });
    }

    const userExists = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (userExists) {
        return res.status(400).json({ success: false, message: "Bu login band. Boshqa nom tanlang!" });
    }

    users.push({ username, password });
    writeData(USERS_FILE, users);

    res.json({ success: true, message: "Ro'yxatdan muvaffaqiyatli o'tdingiz!" });
});

// Tizimga kirish (Sign In)
app.post('/api/auth/signin', (req, res) => {
    const { username, password } = req.body;
    const users = readData(USERS_FILE);

    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    
    if (!user) {
        return res.status(400).json({ success: false, message: "Login yoki parol xato!" });
    }

    res.json({ success: true, username: user.username, message: "Tizimga kirildi!" });
});

// ==========================================
// 2. QUIZ MANFAATLARI API
// ==========================================

// Savollarni questions.js ga mos holatda xavfsiz saqlash
const quizQuestions = {
    dasturlash: [
        { id: 1, q: "JavaScript-da o'zgaruvchi e'lon qilish uchun qaysi kalit so'z ishlatiladi?", o: ["var", "let", "const", "Barchasi"], a: "Barchasi" },
        { id: 2, q: "HTML nima vazifani balanslaydi?", o: ["Veb-sahifa strukturasini yaratadi", "Dizayn beradi", "Dastur mantiqini boshqaradi"], a: "Veb-sahifa strukturasini yaratadi" }
        // questions.js dagi qolgan savollarni ham id: 3, id: 4 qilib qo'shing...
    ],
    ingliz_tili: [
        { id: 1, q: "Choose the correct verb: He ___ to school daily.", o: ["go", "goes", "gone"], a: "goes" }
        // qolgan ingliz tili savollari...
    ],
    rus_tili: [
        { id: 1, q: "Kak dela?", o: ["Xorosho", "Ploxo", "Poka"], a: "Xorosho" }
    ],
    nemis_tili: [],
    turk_tili: [],
    arab_tili: [],
    kores_tili: [],
    tarix: []
};

// Savollarni variantlari bilan berish (To'g'ri javoblarsiz)
app.get('/api/questions/:category', (req, res) => {
    const category = req.params.category;
    if (!quizQuestions[category]) return res.status(404).json({ message: "Fan topilmadi" });

    const safeQuestions = quizQuestions[category].map(item => ({
        id: item.id, q: item.q, o: item.o
    }));
    res.json(safeQuestions);
});

// Javoblarni tekshirish va natijani bazaga yozish
app.post('/api/check-answers', (req, res) => {
    const { category, answers, username } = req.body;
    if (!quizQuestions[category]) return res.status(400).json({ message: "Noto'g'ri fan" });

    let score = 0;
    const originalQuestions = quizQuestions[category];

    answers.forEach(userAns => {
        const question = originalQuestions.find(q => q.id === userAns.questionId);
        if (question && question.a === userAns.userAnswer) score++;
    });

    const results = readData(RESULTS_FILE);
    const newResult = {
        username: username || "Mehmon",
        category: category.toUpperCase().replace('_', ' '),
        score: score,
        total: originalQuestions.length,
        date: new Date().toLocaleString()
    };
    results.push(newResult);
    writeData(RESULTS_FILE, results);

    res.json({ score, total: originalQuestions.length });
});

// ==========================================
// 3. DASHBOARD / REYTING API
// ==========================================

app.get('/api/results', (req, res) => {
    const results = readData(RESULTS_FILE);
    res.json(results);
});

app.listen(PORT, () => {
    console.log(`Backend server http://localhost:${PORT} portida tayyor.`);
});