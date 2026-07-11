const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Segurança
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://unpkg.com"],
            styleSrcAttr: ["'self'", "'unsafe-inline'"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:", "https://images.unsplash.com", "https://via.placeholder.com", "https://ui-avatars.com", "https://api.qrserver.com"],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://unpkg.com"],
            scriptSrcAttr: ["'self'", "'unsafe-inline'", "'unsafe-hashes'"],
            connectSrc: ["'self'"],
            frameSrc: ["'self'", "https://www.google.com"],
        },
    },
    crossOriginEmbedderPolicy: false,
}));

app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'],
    credentials: true,
}));

app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: { erro: 'Muitas requisições.' } }));

app.use(session({
    store: new SQLiteStore({ db: 'sessions.db', dir: __dirname }),
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 },
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.static(__dirname));

// Banco de dados
const db = new sqlite3.Database('./blogsocial.db');
db.run('PRAGMA journal_mode=WAL');
db.run('PRAGMA foreign_keys=ON');

// Upload
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { mode: 0o755 });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase())
});

const upload = multer({
    storage, limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
    }
});

app.use('/uploads', express.static(uploadsDir));

// Funções auxiliares
function validarId(id) { const n = parseInt(id); return !isNaN(n) && n > 0 && n < 999999; }
function estaLogado(req) { return !!(req.session && req.session.usuario); }
function ehAdminMaster(req) { return !!(req.session && req.session.usuario && req.session.usuario.isMasterAdmin); }

// Tabelas
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS autores (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, senha TEXT NOT NULL, foto TEXT, bio TEXT, especialidade TEXT, is_master_admin INTEGER DEFAULT 0, ativo INTEGER DEFAULT 1, data_cadastro TEXT DEFAULT (date('now')), ultimo_login TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS artigos (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT NOT NULL, conteudo TEXT NOT NULL, imagem TEXT, autor_id INTEGER NOT NULL, data_publicacao TEXT DEFAULT (date('now')), FOREIGN KEY (autor_id) REFERENCES autores(id) ON DELETE CASCADE)`);
    db.run(`CREATE TABLE IF NOT EXISTS palavras_chave (id INTEGER PRIMARY KEY AUTOINCREMENT, palavra TEXT NOT NULL UNIQUE)`);
    db.run(`CREATE TABLE IF NOT EXISTS artigo_palavras (artigo_id INTEGER NOT NULL, palavra_id INTEGER NOT NULL, PRIMARY KEY (artigo_id, palavra_id), FOREIGN KEY (artigo_id) REFERENCES artigos(id) ON DELETE CASCADE, FOREIGN KEY (palavra_id) REFERENCES palavras_chave(id) ON DELETE CASCADE)`);
    db.run(`CREATE TABLE IF NOT EXISTS voluntarios (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, email TEXT NOT NULL, telefone TEXT NOT NULL, telefone_formatado TEXT, tipo_telefone TEXT, data_registro TEXT DEFAULT (datetime('now')), status TEXT DEFAULT 'novo')`);
    db.run(`CREATE TABLE IF NOT EXISTS newsletter (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, data_inscricao TEXT DEFAULT (datetime('now')), ativo INTEGER DEFAULT 1)`);
});

// Rotas públicas
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;
    if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha obrigatórios.' });
    db.get('SELECT * FROM autores WHERE email = ? AND ativo = 1', [email], (err, autor) => {
        if (err || !autor || !bcrypt.compareSync(senha, autor.senha)) return res.status(401).json({ erro: 'Credenciais inválidas.' });
        req.session.usuario = { id: autor.id, nome: autor.nome, email: autor.email, isMasterAdmin: autor.is_master_admin === 1 };
        res.json({ id: autor.id, nome: autor.nome, email: autor.email, foto: autor.foto, isMasterAdmin: autor.is_master_admin === 1 });
    });
});

app.post('/api/logout', (req, res) => { req.session.destroy(); res.clearCookie('connect.sid'); res.json({ ok: true }); });

app.get('/api/sessao', (req, res) => { res.json({ autenticado: estaLogado(req), usuario: req.session?.usuario || null }); });

app.get('/api/artigos', (req, res) => {
    db.all(`SELECT a.id, a.titulo, a.conteudo, a.imagem, a.data_publicacao, a.autor_id, au.nome as autor_nome, au.foto as autor_foto, au.bio as autor_bio, au.especialidade as autor_especialidade FROM artigos a JOIN autores au ON a.autor_id = au.id WHERE au.ativo = 1 ORDER BY a.data_publicacao DESC`, (err, artigos) => {
        if (err) return res.status(500).json({ erro: 'Erro.' });
        if (!artigos || artigos.length === 0) return res.json([]);
        const resultados = [];
        let processados = 0;
        artigos.forEach((artigo, index) => {
            db.all(`SELECT pc.palavra FROM artigo_palavras ap JOIN palavras_chave pc ON ap.palavra_id = pc.id WHERE ap.artigo_id = ?`, [artigo.id], (err, palavras) => {
                resultados[index] = {
                    id: artigo.id, titulo: artigo.titulo, conteudo: artigo.conteudo, imagem: artigo.imagem,
                    dataPublicacao: artigo.data_publicacao, autorId: artigo.autor_id,
                    autor_nome: artigo.autor_nome, autor_foto: artigo.autor_foto,
                    autor_bio: artigo.autor_bio || '', autor_especialidade: artigo.autor_especialidade || '',
                    palavrasChave: palavras ? palavras.map(p => p.palavra) : []
                };
                processados++;
                if (processados === artigos.length) res.json(resultados);
            });
        });
    });
});

app.get('/api/artigos/:id', (req, res) => {
    if (!validarId(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
    db.get(`SELECT a.*, au.nome as autor_nome, au.foto as autor_foto, au.bio as autor_bio, au.especialidade as autor_especialidade FROM artigos a JOIN autores au ON a.autor_id = au.id WHERE a.id = ? AND au.ativo = 1`, [req.params.id], (err, artigo) => {
        if (err || !artigo) return res.status(404).json({ erro: 'Não encontrado.' });
        db.all(`SELECT pc.palavra FROM artigo_palavras ap JOIN palavras_chave pc ON ap.palavra_id = pc.id WHERE ap.artigo_id = ?`, [req.params.id], (err, palavras) => {
            res.json({
                id: artigo.id, titulo: artigo.titulo, conteudo: artigo.conteudo, imagem: artigo.imagem,
                dataPublicacao: artigo.data_publicacao, autorId: artigo.autor_id,
                autor_nome: artigo.autor_nome, autor_foto: artigo.autor_foto,
                autor_bio: artigo.autor_bio || '', autor_especialidade: artigo.autor_especialidade || '',
                palavrasChave: palavras ? palavras.map(p => p.palavra) : []
            });
        });
    });
});

app.post('/api/voluntarios', (req, res) => {
    const { nome, email, telefone } = req.body;
    if (!nome || !email || !telefone) return res.status(400).json({ erro: 'Campos obrigatórios.' });
    db.run('INSERT INTO voluntarios (nome, email, telefone) VALUES (?,?,?)', [nome, email, telefone], (err) => { res.json({ ok: true }); });
});

app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ erro: 'E-mail obrigatório.' });
    db.run('INSERT OR IGNORE INTO newsletter (email) VALUES (?)', [email], (err) => { res.json({ ok: true }); });
});

// Rotas protegidas
app.get('/api/meu-perfil', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    db.get('SELECT id, nome, email, foto, bio, especialidade FROM autores WHERE id=?', [req.session.usuario.id], (err, row) => res.json(row || {}));
});

app.put('/api/meu-perfil', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    const { nome, email, senha, bio, especialidade } = req.body;
    const up = [], p = [];
    if (nome) { up.push('nome=?'); p.push(nome); }
    if (email) { up.push('email=?'); p.push(email); }
    if (senha) { up.push('senha=?'); p.push(bcrypt.hashSync(senha, 10)); }
    if (bio !== undefined) { up.push('bio=?'); p.push(bio); }
    if (especialidade !== undefined) { up.push('especialidade=?'); p.push(especialidade); }
    if (req.file) { up.push('foto=?'); p.push('/uploads/' + req.file.filename); }
    if (!up.length) return res.json({ ok: true });
    p.push(req.session.usuario.id);
    db.run('UPDATE autores SET ' + up.join(',') + ' WHERE id=?', p, (err) => { res.json({ ok: true }); });
});

app.post('/api/artigos', upload.single('imagemFile'), (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    const { titulo } = req.body;
    const conteudo = req.body.conteudo;
    if (!titulo || !conteudo) return res.status(400).json({ erro: 'Campos obrigatórios.' });
    const img = req.file ? '/uploads/' + req.file.filename : (req.body.imagemUrl || 'https://via.placeholder.com/800x400');
    db.run('INSERT INTO artigos (titulo, conteudo, imagem, autor_id) VALUES (?,?,?,?)', [titulo, conteudo, img, req.session.usuario.id], function(err) {
        if (err) return res.status(500).json({ erro: 'Erro.' });
        res.json({ id: this.lastID, titulo });
    });
});

app.put('/api/artigos/:id', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!validarId(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
    const u = req.session.usuario;
    db.get('SELECT autor_id FROM artigos WHERE id=?', [req.params.id], (err, a) => {
        if (err || !a) return res.status(404).json({ erro: 'Não encontrado.' });
        if (a.autor_id !== u.id && !u.isMasterAdmin) return res.status(403).json({ erro: 'Sem permissão.' });
        const { titulo, conteudo, imagem, palavrasChave } = req.body;
        db.run('UPDATE artigos SET titulo=?, conteudo=?, imagem=? WHERE id=?', [titulo, conteudo, imagem, req.params.id], (err) => {
            if (err) return res.status(500).json({ erro: 'Erro.' });
            if (palavrasChave && Array.isArray(palavrasChave) && palavrasChave.length > 0) {
                db.run('DELETE FROM artigo_palavras WHERE artigo_id=?', [req.params.id], () => {
                    palavrasChave.forEach(p => {
                        if (p && p.trim()) {
                            db.run('INSERT OR IGNORE INTO palavras_chave (palavra) VALUES (?)', [p.trim()], function() {
                                db.get('SELECT id FROM palavras_chave WHERE palavra=?', [p.trim()], (err, row) => {
                                    if (row) db.run('INSERT INTO artigo_palavras (artigo_id, palavra_id) VALUES (?,?)', [req.params.id, row.id]);
                                });
                            });
                        }
                    });
                });
            }
            res.json({ ok: true });
        });
    });
});

app.delete('/api/artigos/:id', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!validarId(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
    const u = req.session.usuario;
    db.get('SELECT autor_id FROM artigos WHERE id=?', [req.params.id], (err, a) => {
        if (err || !a) return res.status(404).json({ erro: 'Não encontrado.' });
        if (a.autor_id !== u.id && !u.isMasterAdmin) return res.status(403).json({ erro: 'Sem permissão.' });
        db.run('DELETE FROM artigos WHERE id=?', [req.params.id], (err) => { res.json({ ok: true }); });
    });
});

app.get('/api/autores', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!ehAdminMaster(req)) return res.status(403).json({ erro: 'Apenas Admin Master.' });
    db.all('SELECT id, nome, email, foto, bio, especialidade, is_master_admin, ativo FROM autores ORDER BY nome', (err, rows) => res.json(rows || []));
});

app.get('/api/autores/:id', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!ehAdminMaster(req)) return res.status(403).json({ erro: 'Apenas Admin Master.' });
    db.get('SELECT * FROM autores WHERE id=?', [req.params.id], (err, row) => res.json(row || {}));
});

app.post('/api/autores', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!ehAdminMaster(req)) return res.status(403).json({ erro: 'Apenas Admin Master.' });
    const { nome, email, senha, bio, especialidade } = req.body;
    if (!nome || !email || !senha) return res.status(400).json({ erro: 'Campos obrigatórios.' });
    const foto = req.file ? '/uploads/' + req.file.filename : null;
    db.run('INSERT INTO autores (nome,email,senha,foto,bio,especialidade) VALUES (?,?,?,?,?,?)', [nome, email, bcrypt.hashSync(senha, 10), foto, bio || null, especialidade || null], function(err) { res.json({ id: this.lastID, nome }); });
});

app.put('/api/autores/:id', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!ehAdminMaster(req)) return res.status(403).json({ erro: 'Apenas Admin Master.' });
    const { nome, email, senha, bio, especialidade } = req.body;
    const up = [], p = [];
    if (nome) { up.push('nome=?'); p.push(nome); }
    if (email) { up.push('email=?'); p.push(email); }
    if (senha) { up.push('senha=?'); p.push(bcrypt.hashSync(senha, 10)); }
    if (bio !== undefined) { up.push('bio=?'); p.push(bio); }
    if (especialidade !== undefined) { up.push('especialidade=?'); p.push(especialidade); }
    if (req.file) { up.push('foto=?'); p.push('/uploads/' + req.file.filename); }
    if (!up.length) return res.json({ ok: true });
    p.push(req.params.id);
    db.run('UPDATE autores SET ' + up.join(',') + ' WHERE id=? AND is_master_admin=0', p, (err) => { res.json({ ok: true }); });
});

app.delete('/api/autores/:id', (req, res) => {
    if (!estaLogado(req)) return res.status(401).json({ erro: 'Faça login.' });
    if (!ehAdminMaster(req)) return res.status(403).json({ erro: 'Apenas Admin Master.' });
    db.run('DELETE FROM autores WHERE id=? AND is_master_admin=0', [req.params.id], (err) => { res.json({ ok: true }); });
});

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

app.listen(PORT, () => console.log('🚀 Servidor em http://localhost:' + PORT));