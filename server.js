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

// ==========================================
// CONFIGURAÇÕES DE SEGURANÇA
// ==========================================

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

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { erro: 'Muitas requisições. Tente novamente mais tarde.' },
}));

// ==========================================
// CONFIGURAÇÃO DE SESSÃO
// ==========================================

app.use(session({
    store: new SQLiteStore({
        db: 'sessions.db',
        dir: __dirname
    }),
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 8 * 60 * 60 * 1000 // 8 horas
    },
}));

// ==========================================
// MIDDLEWARES DE PARSING
// ==========================================

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ==========================================
// BANCO DE DADOS
// ==========================================

const db = new sqlite3.Database('./blogsocial.db');
db.run('PRAGMA journal_mode=WAL');
db.run('PRAGMA foreign_keys=ON');

// ==========================================
// UPLOAD DE ARQUIVOS
// ==========================================

const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { mode: 0o755 });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const uniqueName = crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase();
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const fileExtension = path.extname(file.originalname).toLowerCase();
        cb(null, allowedExtensions.includes(fileExtension));
    }
});

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function validarId(id) {
    const numero = parseInt(id);
    return !isNaN(numero) && numero > 0 && numero < 999999;
}

function estaLogado(req) {
    return !!(req.session && req.session.usuario);
}

function ehAdminMaster(req) {
    return !!(req.session && req.session.usuario && req.session.usuario.isMasterAdmin);
}

// ==========================================
// CRIAÇÃO DAS TABELAS
// ==========================================

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS autores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        senha TEXT NOT NULL,
        foto TEXT,
        bio TEXT,
        especialidade TEXT,
        is_master_admin INTEGER DEFAULT 0,
        ativo INTEGER DEFAULT 1,
        data_cadastro TEXT DEFAULT (date('now')),
        ultimo_login TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS artigos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        conteudo TEXT NOT NULL,
        imagem TEXT,
        autor_id INTEGER NOT NULL,
        data_publicacao TEXT DEFAULT (date('now')),
        FOREIGN KEY (autor_id) REFERENCES autores(id) ON DELETE CASCADE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS palavras_chave (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        palavra TEXT NOT NULL UNIQUE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS artigo_palavras (
        artigo_id INTEGER NOT NULL,
        palavra_id INTEGER NOT NULL,
        PRIMARY KEY (artigo_id, palavra_id),
        FOREIGN KEY (artigo_id) REFERENCES artigos(id) ON DELETE CASCADE,
        FOREIGN KEY (palavra_id) REFERENCES palavras_chave(id) ON DELETE CASCADE
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS voluntarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL,
        telefone TEXT NOT NULL,
        telefone_formatado TEXT,
        tipo_telefone TEXT,
        data_registro TEXT DEFAULT (datetime('now')),
        status TEXT DEFAULT 'novo'
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS newsletter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        data_inscricao TEXT DEFAULT (datetime('now')),
        ativo INTEGER DEFAULT 1
    )`);
});

// ==========================================
// ⚠️ ROTAS DE PÁGINAS HTML (ANTES DOS ESTÁTICOS)
// O servidor apenas serve as páginas.
// O redirecionamento é gerenciado pelo JavaScript
// no frontend, evitando loops de redirect HTTP.
// ==========================================

// Rota raiz - sempre acessível
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pages', 'index.html'));
});

// Páginas públicas - sempre acessíveis
const paginasPublicas = ['artigos', 'artigo', 'doacao', 'voluntario'];

paginasPublicas.forEach(page => {
    app.get(`/${page}`, (req, res) => {
        res.sendFile(path.join(__dirname, 'public', 'pages', `${page}.html`));
    });
});

// ⚠️ CORRIGIDO: Página de login - sempre servida.
// O JavaScript no frontend decide se redireciona para /admin
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pages', 'login.html'));
});

// ⚠️ CORRIGIDO: Página admin - sempre servida.
// O JavaScript no frontend decide se redireciona para /login
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'pages', 'admin.html'));
});

// ==========================================
// ARQUIVOS ESTÁTICOS (DEPOIS DAS ROTAS)
// ==========================================

app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// ROTAS PÚBLICAS - AUTENTICAÇÃO
// ==========================================

/**
 * Login: autentica o usuário e cria a sessão
 * Atualiza ultimo_login e regenera o ID da sessão
 */
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
    }

    db.get('SELECT * FROM autores WHERE email = ? AND ativo = 1', [email], (err, autor) => {
        if (err) {
            console.error('Erro ao buscar autor:', err);
            return res.status(500).json({ erro: 'Erro interno do servidor.' });
        }
        
        if (!autor) {
            return res.status(401).json({ erro: 'Credenciais inválidas.' });
        }

        if (!bcrypt.compareSync(senha, autor.senha)) {
            return res.status(401).json({ erro: 'Credenciais inválidas.' });
        }

        // Atualiza o campo ultimo_login
        const agora = new Date().toISOString();
        db.run('UPDATE autores SET ultimo_login = ? WHERE id = ?', [agora, autor.id], (updateErr) => {
            if (updateErr) {
                console.error('Erro ao atualizar ultimo_login:', updateErr);
            }
            console.log(`✅ Login: ${autor.nome} (${autor.email}) - ${agora}`);
        });

        // Regenera o ID da sessão (previne session fixation)
        req.session.regenerate((regenerateErr) => {
            if (regenerateErr) {
                console.error('Erro ao regenerar sessão:', regenerateErr);
                return res.status(500).json({ erro: 'Erro ao criar sessão.' });
            }
            
            // Cria a sessão do usuário
            req.session.usuario = {
                id: autor.id,
                nome: autor.nome,
                email: autor.email,
                isMasterAdmin: autor.is_master_admin === 1
            };

            // Salva a sessão antes de responder
            req.session.save((saveErr) => {
                if (saveErr) {
                    console.error('Erro ao salvar sessão:', saveErr);
                    return res.status(500).json({ erro: 'Erro ao criar sessão.' });
                }
                
                res.json({
                    id: autor.id,
                    nome: autor.nome,
                    email: autor.email,
                    foto: autor.foto,
                    isMasterAdmin: autor.is_master_admin === 1,
                    ultimoLogin: agora
                });
            });
        });
    });
});

/**
 * Logout: destrói a sessão e limpa o cookie
 */
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Erro ao destruir sessão:', err);
        }
        res.clearCookie('connect.sid');
        res.json({ ok: true });
    });
});

/**
 * Verifica o status da sessão atual
 */
app.get('/api/sessao', (req, res) => {
    if (estaLogado(req)) {
        res.json({
            autenticado: true,
            usuario: req.session.usuario
        });
    } else {
        res.json({
            autenticado: false,
            usuario: null
        });
    }
});

// ==========================================
// ROTAS PÚBLICAS - ARTIGOS
// ==========================================

app.get('/api/artigos', (req, res) => {
    const query = `
        SELECT 
            a.id, a.titulo, a.conteudo, a.imagem, a.data_publicacao, a.autor_id,
            au.nome as autor_nome, au.foto as autor_foto, 
            au.bio as autor_bio, au.especialidade as autor_especialidade
        FROM artigos a 
        JOIN autores au ON a.autor_id = au.id 
        WHERE au.ativo = 1 
        ORDER BY a.data_publicacao DESC
    `;

    db.all(query, (err, artigos) => {
        if (err) {
            console.error('Erro ao buscar artigos:', err);
            return res.status(500).json({ erro: 'Erro ao buscar artigos.' });
        }

        if (!artigos || artigos.length === 0) {
            return res.json([]);
        }

        const resultados = [];
        let processados = 0;

        artigos.forEach((artigo, index) => {
            db.all(
                `SELECT pc.palavra 
                 FROM artigo_palavras ap 
                 JOIN palavras_chave pc ON ap.palavra_id = pc.id 
                 WHERE ap.artigo_id = ?`,
                [artigo.id],
                (err, palavras) => {
                    resultados[index] = {
                        id: artigo.id,
                        titulo: artigo.titulo,
                        conteudo: artigo.conteudo,
                        imagem: artigo.imagem,
                        dataPublicacao: artigo.data_publicacao,
                        autorId: artigo.autor_id,
                        autor_nome: artigo.autor_nome,
                        autor_foto: artigo.autor_foto,
                        autor_bio: artigo.autor_bio || '',
                        autor_especialidade: artigo.autor_especialidade || '',
                        palavrasChave: palavras ? palavras.map(p => p.palavra) : []
                    };

                    processados++;
                    if (processados === artigos.length) {
                        res.json(resultados);
                    }
                }
            );
        });
    });
});

app.get('/api/artigos/:id', (req, res) => {
    if (!validarId(req.params.id)) {
        return res.status(400).json({ erro: 'ID inválido.' });
    }

    const query = `
        SELECT a.*, 
               au.nome as autor_nome, au.foto as autor_foto, 
               au.bio as autor_bio, au.especialidade as autor_especialidade
        FROM artigos a 
        JOIN autores au ON a.autor_id = au.id 
        WHERE a.id = ? AND au.ativo = 1
    `;

    db.get(query, [req.params.id], (err, artigo) => {
        if (err || !artigo) {
            return res.status(404).json({ erro: 'Artigo não encontrado.' });
        }

        db.all(
            `SELECT pc.palavra 
             FROM artigo_palavras ap 
             JOIN palavras_chave pc ON ap.palavra_id = pc.id 
             WHERE ap.artigo_id = ?`,
            [req.params.id],
            (err, palavras) => {
                res.json({
                    id: artigo.id,
                    titulo: artigo.titulo,
                    conteudo: artigo.conteudo,
                    imagem: artigo.imagem,
                    dataPublicacao: artigo.data_publicacao,
                    autorId: artigo.autor_id,
                    autor_nome: artigo.autor_nome,
                    autor_foto: artigo.autor_foto,
                    autor_bio: artigo.autor_bio || '',
                    autor_especialidade: artigo.autor_especialidade || '',
                    palavrasChave: palavras ? palavras.map(p => p.palavra) : []
                });
            }
        );
    });
});

// ==========================================
// ROTAS PÚBLICAS - VOLUNTÁRIOS E NEWSLETTER
// ==========================================

app.post('/api/voluntarios', (req, res) => {
    const { nome, email, telefone, telefoneFormatado, tipoTelefone } = req.body;

    if (!nome || !email || !telefone) {
        return res.status(400).json({ erro: 'Nome, e-mail e telefone são obrigatórios.' });
    }

    db.run(
        'INSERT INTO voluntarios (nome, email, telefone, telefone_formatado, tipo_telefone) VALUES (?, ?, ?, ?, ?)',
        [nome, email, telefone, telefoneFormatado || null, tipoTelefone || null],
        (err) => {
            if (err) {
                console.error('Erro ao cadastrar voluntário:', err);
                return res.status(500).json({ erro: 'Erro ao cadastrar.' });
            }
            res.json({ ok: true, mensagem: 'Cadastro realizado com sucesso!' });
        }
    );
});

app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ erro: 'E-mail é obrigatório.' });
    }

    db.run('INSERT OR IGNORE INTO newsletter (email) VALUES (?)', [email], (err) => {
        if (err) {
            return res.status(500).json({ erro: 'Erro ao inscrever.' });
        }
        res.json({ ok: true, mensagem: 'Inscrição realizada com sucesso!' });
    });
});

// ==========================================
// ROTAS PROTEGIDAS - PERFIL DO USUÁRIO
// ==========================================

app.get('/api/meu-perfil', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para acessar esta funcionalidade.' });
    }

    db.get(
        'SELECT id, nome, email, foto, bio, especialidade, ultimo_login FROM autores WHERE id = ?',
        [req.session.usuario.id],
        (err, row) => {
            if (err || !row) {
                return res.status(404).json({ erro: 'Usuário não encontrado.' });
            }
            res.json(row);
        }
    );
});

app.put('/api/meu-perfil', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para acessar esta funcionalidade.' });
    }

    const { nome, email, senha, bio, especialidade } = req.body;
    const updates = [];
    const params = [];

    if (nome) { updates.push('nome = ?'); params.push(nome); }
    if (email) { updates.push('email = ?'); params.push(email); }
    if (senha) { updates.push('senha = ?'); params.push(bcrypt.hashSync(senha, 10)); }
    if (bio !== undefined) { updates.push('bio = ?'); params.push(bio); }
    if (especialidade !== undefined) { updates.push('especialidade = ?'); params.push(especialidade); }
    if (req.file) { updates.push('foto = ?'); params.push('/uploads/' + req.file.filename); }

    if (updates.length === 0) {
        return res.json({ ok: true, mensagem: 'Nenhuma alteração realizada.' });
    }

    params.push(req.session.usuario.id);

    db.run(
        `UPDATE autores SET ${updates.join(', ')} WHERE id = ?`,
        params,
        (err) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao atualizar perfil.' });
            }
            res.json({ ok: true, mensagem: 'Perfil atualizado com sucesso!' });
        }
    );
});

// ==========================================
// ROTAS PROTEGIDAS - GERENCIAMENTO DE ARTIGOS
// ==========================================

app.post('/api/artigos', upload.single('imagemFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para publicar artigos.' });
    }

    const { titulo, palavrasChave } = req.body;
    const conteudo = req.body.conteudo;

    if (!titulo || !conteudo) {
        return res.status(400).json({ erro: 'Título e conteúdo são obrigatórios.' });
    }

    const imagem = req.file
        ? '/uploads/' + req.file.filename
        : (req.body.imagemUrl || 'https://via.placeholder.com/800x400');

    db.run(
        'INSERT INTO artigos (titulo, conteudo, imagem, autor_id) VALUES (?, ?, ?, ?)',
        [titulo, conteudo, imagem, req.session.usuario.id],
        function(err) {
            if (err) {
                console.error('Erro ao criar artigo:', err);
                return res.status(500).json({ erro: 'Erro ao publicar artigo.' });
            }

            const artigoId = this.lastID;

            if (palavrasChave) {
                let palavras = [];
                try {
                    palavras = typeof palavrasChave === 'string' ? JSON.parse(palavrasChave) : palavrasChave;
                } catch (e) {
                    palavras = palavrasChave.split(',').map(p => p.trim()).filter(p => p);
                }

                palavras.forEach(palavra => {
                    if (palavra && palavra.trim()) {
                        db.run('INSERT OR IGNORE INTO palavras_chave (palavra) VALUES (?)', [palavra.trim()], function() {
                            db.get('SELECT id FROM palavras_chave WHERE palavra = ?', [palavra.trim()], (err, row) => {
                                if (row) {
                                    db.run('INSERT INTO artigo_palavras (artigo_id, palavra_id) VALUES (?, ?)', [artigoId, row.id]);
                                }
                            });
                        });
                    }
                });
            }

            res.json({ id: artigoId, titulo, mensagem: 'Artigo publicado com sucesso!' });
        }
    );
});

app.put('/api/artigos/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para editar artigos.' });
    }

    if (!validarId(req.params.id)) {
        return res.status(400).json({ erro: 'ID inválido.' });
    }

    db.get('SELECT autor_id FROM artigos WHERE id = ?', [req.params.id], (err, artigo) => {
        if (err || !artigo) {
            return res.status(404).json({ erro: 'Artigo não encontrado.' });
        }

        if (artigo.autor_id !== req.session.usuario.id && !ehAdminMaster(req)) {
            return res.status(403).json({ erro: 'Você não tem permissão para editar este artigo.' });
        }

        const { titulo, conteudo, imagem, palavrasChave } = req.body;

        db.run(
            'UPDATE artigos SET titulo = ?, conteudo = ?, imagem = ? WHERE id = ?',
            [titulo, conteudo, imagem, req.params.id],
            (err) => {
                if (err) {
                    return res.status(500).json({ erro: 'Erro ao atualizar artigo.' });
                }

                if (palavrasChave && Array.isArray(palavrasChave) && palavrasChave.length > 0) {
                    db.run('DELETE FROM artigo_palavras WHERE artigo_id = ?', [req.params.id], () => {
                        palavrasChave.forEach(p => {
                            if (p && p.trim()) {
                                db.run('INSERT OR IGNORE INTO palavras_chave (palavra) VALUES (?)', [p.trim()], function() {
                                    db.get('SELECT id FROM palavras_chave WHERE palavra = ?', [p.trim()], (err, row) => {
                                        if (row) {
                                            db.run('INSERT INTO artigo_palavras (artigo_id, palavra_id) VALUES (?, ?)', [req.params.id, row.id]);
                                        }
                                    });
                                });
                            }
                        });
                    });
                }

                res.json({ ok: true, mensagem: 'Artigo atualizado com sucesso!' });
            }
        );
    });
});

app.delete('/api/artigos/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para excluir artigos.' });
    }

    if (!validarId(req.params.id)) {
        return res.status(400).json({ erro: 'ID inválido.' });
    }

    db.get('SELECT autor_id FROM artigos WHERE id = ?', [req.params.id], (err, artigo) => {
        if (err || !artigo) {
            return res.status(404).json({ erro: 'Artigo não encontrado.' });
        }

        if (artigo.autor_id !== req.session.usuario.id && !ehAdminMaster(req)) {
            return res.status(403).json({ erro: 'Você não tem permissão para excluir este artigo.' });
        }

        db.run('DELETE FROM artigos WHERE id = ?', [req.params.id], (err) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao excluir artigo.' });
            }
            res.json({ ok: true, mensagem: 'Artigo excluído com sucesso!' });
        });
    });
});

// ==========================================
// ROTAS PROTEGIDAS - ADMIN MASTER (AUTORES)
// ==========================================

app.get('/api/autores', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode acessar esta funcionalidade.' });
    }

    db.all(
        'SELECT id, nome, email, foto, bio, especialidade, is_master_admin, ativo, ultimo_login FROM autores ORDER BY nome',
        (err, rows) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao buscar autores.' });
            }
            res.json(rows || []);
        }
    );
});

app.get('/api/autores/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode acessar esta funcionalidade.' });
    }

    db.get('SELECT * FROM autores WHERE id = ?', [req.params.id], (err, row) => {
        if (err || !row) {
            return res.status(404).json({ erro: 'Autor não encontrado.' });
        }
        res.json(row);
    });
});

app.post('/api/autores', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode cadastrar autores.' });
    }

    const { nome, email, senha, bio, especialidade } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
    }

    if (senha.length < 4) {
        return res.status(400).json({ erro: 'A senha deve ter no mínimo 4 caracteres.' });
    }

    const foto = req.file ? '/uploads/' + req.file.filename : null;
    const senhaHash = bcrypt.hashSync(senha, 10);

    db.run(
        'INSERT INTO autores (nome, email, senha, foto, bio, especialidade) VALUES (?, ?, ?, ?, ?, ?)',
        [nome, email, senhaHash, foto, bio || null, especialidade || null],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
                }
                return res.status(500).json({ erro: 'Erro ao cadastrar autor.' });
            }
            res.json({ id: this.lastID, nome, mensagem: 'Autor cadastrado com sucesso!' });
        }
    );
});

app.put('/api/autores/:id', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode gerenciar autores.' });
    }

    const { nome, email, senha, bio, especialidade } = req.body;
    const updates = [];
    const params = [];

    if (nome) { updates.push('nome = ?'); params.push(nome); }
    if (email) { updates.push('email = ?'); params.push(email); }
    if (senha) { updates.push('senha = ?'); params.push(bcrypt.hashSync(senha, 10)); }
    if (bio !== undefined) { updates.push('bio = ?'); params.push(bio); }
    if (especialidade !== undefined) { updates.push('especialidade = ?'); params.push(especialidade); }
    if (req.file) { updates.push('foto = ?'); params.push('/uploads/' + req.file.filename); }

    if (updates.length === 0) {
        return res.json({ ok: true, mensagem: 'Nenhuma alteração realizada.' });
    }

    params.push(req.params.id);

    db.run(
        `UPDATE autores SET ${updates.join(', ')} WHERE id = ? AND is_master_admin = 0`,
        params,
        (err) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao atualizar autor.' });
            }
            res.json({ ok: true, mensagem: 'Autor atualizado com sucesso!' });
        }
    );
});

app.delete('/api/autores/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode remover autores.' });
    }

    db.run(
        'DELETE FROM autores WHERE id = ? AND is_master_admin = 0',
        [req.params.id],
        (err) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao remover autor.' });
            }
            res.json({ ok: true, mensagem: 'Autor removido com sucesso!' });
        }
    );
});

// ==========================================
// TRATAMENTO DE ERROS 404
// ==========================================

app.use((req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log('🚀 Servidor BlogSocial iniciado!');
    console.log(`📡 Acesse: http://localhost:${PORT}`);
    console.log(`📁 Arquivos estáticos: ${path.join(__dirname, 'public')}`);
    console.log(`💾 Banco de dados: ${path.join(__dirname, 'blogsocial.db')}`);
    console.log(`🔐 Sessões: ${path.join(__dirname, 'sessions.db')}`);
});