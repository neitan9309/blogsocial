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

// ==========================================
// CONFIGURAÇÃO INICIAL DO SERVIDOR
// ==========================================

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Define o diretório público como a pasta 'public' que contém todos os arquivos estáticos
const PUBLIC_DIR = path.join(__dirname, 'public');

// ==========================================
// CONFIGURAÇÕES DE SEGURANÇA
// ==========================================

// Helmet protege a aplicação de vulnerabilidades web comuns configurando headers HTTP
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

// CORS permite requisições de origens específicas
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'],
    credentials: true,
}));

// Rate limiting protege contra ataques de força bruta limitando requisições por IP
app.use(rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 200, // máximo de 200 requisições por janela
    message: { erro: 'Muitas requisições. Tente novamente mais tarde.' },
}));

// ==========================================
// CONFIGURAÇÃO DE SESSÃO
// ==========================================

// Sessões são armazenadas em banco SQLite para persistência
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

// Permite parsing de JSON e dados de formulário com limite de tamanho
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Servir arquivos estáticos da pasta public
app.use(express.static(PUBLIC_DIR));

// ==========================================
// CONFIGURAÇÃO DO BANCO DE DADOS SQLITE
// ==========================================

const db = new sqlite3.Database('./blogsocial.db');

// Otimizações para melhor performance do SQLite
db.run('PRAGMA journal_mode=WAL'); // Write-Ahead Logging para melhor concorrência
db.run('PRAGMA foreign_keys=ON'); // Habilita chaves estrangeiras para integridade referencial

// ==========================================
// CONFIGURAÇÃO DE UPLOAD DE ARQUIVOS
// ==========================================

const uploadsDir = path.join(PUBLIC_DIR, 'uploads');

// Cria diretório de uploads se não existir
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { mode: 0o755 });
}

// Configura armazenamento com nomes aleatórios para evitar conflitos
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const uniqueName = crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase();
        cb(null, uniqueName);
    }
});

// Configura middleware de upload com validações de segurança
const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // Máximo 5MB
        files: 1 // Apenas 1 arquivo por requisição
    },
    fileFilter: (req, file, cb) => {
        // Apenas formatos de imagem permitidos
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        const fileExtension = path.extname(file.originalname).toLowerCase();
        const isAllowed = allowedExtensions.includes(fileExtension);
        cb(null, isAllowed);
    }
});

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

/**
 * Valida se um ID é um número inteiro positivo válido
 * @param {string|number} id - O ID a ser validado
 * @returns {boolean} Verdadeiro se o ID for válido
 */
function validarId(id) {
    const numero = parseInt(id);
    return !isNaN(numero) && numero > 0 && numero < 999999;
}

/**
 * Verifica se o usuário está autenticado na sessão atual
 * @param {object} req - Objeto de requisição Express
 * @returns {boolean} Verdadeiro se o usuário estiver logado
 */
function estaLogado(req) {
    return !!(req.session && req.session.usuario);
}

/**
 * Verifica se o usuário logado é um administrador master
 * @param {object} req - Objeto de requisição Express
 * @returns {boolean} Verdadeiro se for admin master
 */
function ehAdminMaster(req) {
    return !!(req.session && req.session.usuario && req.session.usuario.isMasterAdmin);
}

// ==========================================
// CRIAÇÃO DAS TABELAS DO BANCO DE DADOS
// ==========================================

db.serialize(() => {
    // Tabela de autores (usuários do sistema)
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

    // Tabela de artigos do blog
    db.run(`CREATE TABLE IF NOT EXISTS artigos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        conteudo TEXT NOT NULL,
        imagem TEXT,
        autor_id INTEGER NOT NULL,
        data_publicacao TEXT DEFAULT (date('now')),
        FOREIGN KEY (autor_id) REFERENCES autores(id) ON DELETE CASCADE
    )`);

    // Tabela de palavras-chave (normalizada para evitar duplicação)
    db.run(`CREATE TABLE IF NOT EXISTS palavras_chave (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        palavra TEXT NOT NULL UNIQUE
    )`);

    // Tabela de relacionamento muitos-para-muitos entre artigos e palavras-chave
    db.run(`CREATE TABLE IF NOT EXISTS artigo_palavras (
        artigo_id INTEGER NOT NULL,
        palavra_id INTEGER NOT NULL,
        PRIMARY KEY (artigo_id, palavra_id),
        FOREIGN KEY (artigo_id) REFERENCES artigos(id) ON DELETE CASCADE,
        FOREIGN KEY (palavra_id) REFERENCES palavras_chave(id) ON DELETE CASCADE
    )`);

    // Tabela de cadastro de voluntários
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

    // Tabela de inscritos na newsletter
    db.run(`CREATE TABLE IF NOT EXISTS newsletter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        data_inscricao TEXT DEFAULT (datetime('now')),
        ativo INTEGER DEFAULT 1
    )`);
});

// ==========================================
// ROTAS PÚBLICAS - AUTENTICAÇÃO
// ==========================================

/**
 * Realiza o login do usuário
 * Verifica credenciais e cria sessão se forem válidas
 */
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;

    // Validação básica dos campos
    if (!email || !senha) {
        return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
    }

    // Busca o autor pelo email e verifica se está ativo
    db.get('SELECT * FROM autores WHERE email = ? AND ativo = 1', [email], (err, autor) => {
        if (err || !autor) {
            return res.status(401).json({ erro: 'Credenciais inválidas.' });
        }

        // Compara a senha fornecida com o hash armazenado
        if (!bcrypt.compareSync(senha, autor.senha)) {
            return res.status(401).json({ erro: 'Credenciais inválidas.' });
        }

        // Cria a sessão do usuário com informações essenciais
        req.session.usuario = {
            id: autor.id,
            nome: autor.nome,
            email: autor.email,
            isMasterAdmin: autor.is_master_admin === 1
        };

        // Retorna dados do usuário (sem a senha)
        res.json({
            id: autor.id,
            nome: autor.nome,
            email: autor.email,
            foto: autor.foto,
            isMasterAdmin: autor.is_master_admin === 1
        });
    });
});

/**
 * Realiza o logout do usuário, destruindo sua sessão
 */
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.clearCookie('connect.sid');
    res.json({ ok: true });
});

/**
 * Verifica o status da sessão atual
 * Útil para o frontend validar se o usuário ainda está logado
 */
app.get('/api/sessao', (req, res) => {
    res.json({
        autenticado: estaLogado(req),
        usuario: req.session?.usuario || null
    });
});

// ==========================================
// ROTAS PÚBLICAS - ARTIGOS
// ==========================================

/**
 * Lista todos os artigos publicados com informações do autor
 * Inclui palavras-chave de cada artigo
 */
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

        // Para cada artigo, busca suas palavras-chave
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

/**
 * Retorna um artigo específico pelo ID com dados do autor e palavras-chave
 */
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

        // Busca as palavras-chave associadas ao artigo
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

/**
 * Cadastra um novo voluntário no sistema
 */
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

/**
 * Inscreve um email na newsletter
 * Usa INSERT OR IGNORE para evitar duplicatas
 */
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

/**
 * Retorna os dados do perfil do usuário logado
 */
app.get('/api/meu-perfil', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para acessar esta funcionalidade.' });
    }

    db.get(
        'SELECT id, nome, email, foto, bio, especialidade FROM autores WHERE id = ?',
        [req.session.usuario.id],
        (err, row) => {
            if (err || !row) {
                return res.status(404).json({ erro: 'Usuário não encontrado.' });
            }
            res.json(row);
        }
    );
});

/**
 * Atualiza os dados do perfil do usuário logado
 * Permite upload de foto de perfil
 */
app.put('/api/meu-perfil', upload.single('fotoFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para acessar esta funcionalidade.' });
    }

    const { nome, email, senha, bio, especialidade } = req.body;
    const updates = [];
    const params = [];

    // Constrói dinamicamente a query de update com apenas os campos fornecidos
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

/**
 * Cria um novo artigo
 * Requer autenticação e aceita upload de imagem
 */
app.post('/api/artigos', upload.single('imagemFile'), (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para publicar artigos.' });
    }

    const { titulo, palavrasChave } = req.body;
    const conteudo = req.body.conteudo;

    if (!titulo || !conteudo) {
        return res.status(400).json({ erro: 'Título e conteúdo são obrigatórios.' });
    }

    // Define a imagem: upload > URL fornecida > placeholder padrão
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

            // Processa e salva as palavras-chave se fornecidas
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

/**
 * Atualiza um artigo existente
 * Apenas o autor do artigo ou admin master podem editar
 */
app.put('/api/artigos/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login para editar artigos.' });
    }

    if (!validarId(req.params.id)) {
        return res.status(400).json({ erro: 'ID inválido.' });
    }

    // Verifica se o usuário tem permissão para editar este artigo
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

                // Atualiza palavras-chave se fornecidas
                if (palavrasChave && Array.isArray(palavrasChave) && palavrasChave.length > 0) {
                    // Remove associações antigas
                    db.run('DELETE FROM artigo_palavras WHERE artigo_id = ?', [req.params.id], () => {
                        // Insere novas associações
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

/**
 * Remove um artigo
 * Apenas o autor do artigo ou admin master podem excluir
 */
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

/**
 * Lista todos os autores (apenas admin master)
 */
app.get('/api/autores', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode acessar esta funcionalidade.' });
    }

    db.all(
        'SELECT id, nome, email, foto, bio, especialidade, is_master_admin, ativo FROM autores ORDER BY nome',
        (err, rows) => {
            if (err) {
                return res.status(500).json({ erro: 'Erro ao buscar autores.' });
            }
            res.json(rows || []);
        }
    );
});

/**
 * Retorna dados de um autor específico (apenas admin master)
 */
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

/**
 * Cadastra um novo autor (apenas admin master)
 * A senha é automaticamente hashada com bcrypt
 */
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

/**
 * Atualiza dados de um autor (apenas admin master)
 * Não permite alterar o admin master
 */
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

    // Não permite alterar o admin master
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

/**
 * Remove um autor (apenas admin master)
 * Não permite remover o admin master
 */
app.delete('/api/autores/:id', (req, res) => {
    if (!estaLogado(req)) {
        return res.status(401).json({ erro: 'Faça login.' });
    }

    if (!ehAdminMaster(req)) {
        return res.status(403).json({ erro: 'Apenas o administrador master pode remover autores.' });
    }

    // Protege o admin master de ser removido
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
// REDIRECIONAMENTO DE PÁGINAS HTML
// ==========================================

// Redireciona requisições para páginas HTML dentro da pasta pages
const pages = ['admin', 'artigo', 'artigos', 'doacao', 'index', 'login', 'voluntario'];

pages.forEach(page => {
    app.get(`/${page}`, (req, res) => {
        res.sendFile(path.join(PUBLIC_DIR, 'pages', `${page}.html`));
    });
});

// Redireciona raiz para a página inicial
app.get('/', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'pages', 'index.html'));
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
    console.log(`📁 Arquivos estáticos: ${PUBLIC_DIR}`);
});