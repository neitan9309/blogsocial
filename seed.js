/**
 * Script de Seed do Banco de Dados - BlogSocial
 * 
 * Este script popula o banco de dados SQLite com dados iniciais
 * quando o sistema é executado pela primeira vez.
 * 
 * Dados inseridos:
 * - 7 autores (1 admin master + 6 autores regulares)
 * - 6 artigos de exemplo em diferentes categorias
 * - Palavras-chave associadas aos artigos
 * 
 * Execute com: node seed.js
 * 
 * ⚠️ ATENÇÃO: Este script só insere dados se o banco estiver vazio.
 * Para resetar o banco: rm blogsocial.db && node seed.js
 */

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

// Caminho do banco de dados na raiz do projeto
const dbPath = path.join(__dirname, 'blogsocial.db');
const db = new sqlite3.Database(dbPath);

console.log('🌱 Iniciando seed do banco de dados...\n');
console.log('📂 Banco de dados:', dbPath);

db.serialize(() => {
    // ==========================================
    // CRIAÇÃO DAS TABELAS
    // ==========================================
    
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

    // Tabela de palavras-chave (normalizada)
    db.run(`CREATE TABLE IF NOT EXISTS palavras_chave (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        palavra TEXT NOT NULL UNIQUE
    )`);

    // Tabela de relacionamento muitos-para-muitos
    db.run(`CREATE TABLE IF NOT EXISTS artigo_palavras (
        artigo_id INTEGER NOT NULL,
        palavra_id INTEGER NOT NULL,
        PRIMARY KEY (artigo_id, palavra_id),
        FOREIGN KEY (artigo_id) REFERENCES artigos(id) ON DELETE CASCADE,
        FOREIGN KEY (palavra_id) REFERENCES palavras_chave(id) ON DELETE CASCADE
    )`);

    // Tabela de voluntários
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

    // Tabela de newsletter
    db.run(`CREATE TABLE IF NOT EXISTS newsletter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        data_inscricao TEXT DEFAULT (datetime('now')),
        ativo INTEGER DEFAULT 1
    )`);

    console.log('✅ Tabelas verificadas/criadas com sucesso.\n');

    // ==========================================
    // VERIFICA SE JÁ EXISTEM DADOS
    // ==========================================
    db.get('SELECT COUNT(*) as total FROM autores', (err, row) => {
        if (err) {
            console.error('❌ Erro ao verificar autores:', err);
            db.close();
            return;
        }

        if (row && row.total > 0) {
            console.log('⚠️  Banco já possui ' + row.total + ' autores cadastrados.');
            console.log('   Nenhum dado será inserido.');
            console.log('   Para resetar: rm blogsocial.db && node seed.js\n');
            db.close();
            return;
        }

        console.log('📝 Inserindo dados iniciais...\n');
        console.log('👥 Inserindo autores...');

        // Dados dos autores
        const autores = [
            {
                nome: 'Maria Silva',
                email: 'maria.silva@blogsocial.com',
                senha: 'maria123',
                foto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
                bio: 'Educadora e pesquisadora em tecnologias sustentáveis há mais de 15 anos. Mestre em Energias Renováveis pela USP, Maria dedica-se a popularizar a ciência e tornar acessível o conhecimento sobre sustentabilidade. Autora de 3 livros sobre o tema, já palestrou em mais de 20 países.',
                especialidade: 'Tecnologia e Sustentabilidade',
                master: 0
            },
            {
                nome: 'João Santos',
                email: 'joao.santos@blogsocial.com',
                senha: 'joao123',
                foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
                bio: 'Cientista social e ativista comunitário com 12 anos de experiência em projetos de impacto social. Fundador do Instituto Comunitário Nova Era, João já impactou mais de 50 mil pessoas através de iniciativas de educação e desenvolvimento local. Prêmio Nacional de Direitos Humanos 2023.',
                especialidade: 'Impacto Social e Comunidade',
                master: 0
            },
            {
                nome: 'Ana Costa',
                email: 'ana.costa@blogsocial.com',
                senha: 'ana123',
                foto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
                bio: 'Especialista em Inteligência Artificial e Inovação Digital. Doutora em Ciência da Computação pela UNICAMP, Ana trabalha na interseção entre tecnologia e sociedade. Colunista em importantes revistas de tecnologia e consultora de grandes empresas para transformação digital.',
                especialidade: 'Inovação e Tecnologia Digital',
                master: 0
            },
            {
                nome: 'Pedro Oliveira',
                email: 'pedro.oliveira@blogsocial.com',
                senha: 'pedro123',
                foto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
                bio: 'Pedagogo e designer educacional apaixonado por metodologias inovadoras de ensino. Com mestrado em Educação pela UFMG, Pedro desenvolve projetos que unem tecnologia e pedagogia. Já capacitou mais de 2.000 professores em novas metodologias de ensino.',
                especialidade: 'Educação e Métodos de Aprendizado',
                master: 0
            },
            {
                nome: 'Lucia Ferreira',
                email: 'lucia.ferreira@blogsocial.com',
                senha: 'lucia123',
                foto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
                bio: 'Psicóloga clínica e pesquisadora em saúde mental. Doutora em Psicologia pela UFRJ, Lucia é referência nacional em bem-estar emocional e qualidade de vida. Mantém um canal no YouTube com mais de 500 mil seguidores onde aborda temas de saúde mental de forma acessível.',
                especialidade: 'Saúde Mental e Bem-Estar',
                master: 0
            },
            {
                nome: 'Carlos Mendes',
                email: 'carlos.mendes@blogsocial.com',
                senha: 'carlos123',
                foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
                bio: 'Urbanista e ambientalista com foco em cidades inteligentes e sustentáveis. Formado em Arquitetura e Urbanismo pela UFSC, Carlos coordena projetos de revitalização urbana em 5 capitais brasileiras. Membro do Conselho Nacional de Desenvolvimento Urbano Sustentável.',
                especialidade: 'Sustentabilidade Urbana',
                master: 0
            },
            {
                nome: 'Administrador Master',
                email: 'admin@blogsocial.com',
                senha: 'admin123',
                foto: 'https://ui-avatars.com/api/?name=Admin+Master&size=150&background=6C5CE7&color=fff&bold=true',
                bio: 'Administrador principal do BlogSocial. Responsável pela gestão de conteúdo, autores e configurações do sistema.',
                especialidade: 'Administração do Sistema',
                master: 1
            }
        ];

        // Prepara a query de inserção
        const stmtAutor = db.prepare(
            'INSERT INTO autores (nome, email, senha, foto, bio, especialidade, is_master_admin) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );

        // Insere cada autor com senha hashada
        autores.forEach(autor => {
            const senhaHash = bcrypt.hashSync(autor.senha, 10);
            stmtAutor.run(
                autor.nome,
                autor.email,
                senhaHash,
                autor.foto,
                autor.bio,
                autor.especialidade,
                autor.master
            );
            console.log('   ✅ ' + autor.nome + ' (' + autor.email + ')');
        });

        stmtAutor.finalize(() => {
            console.log('\n📝 Inserindo artigos...\n');
            inserirArtigos();
        });
    });
});

/**
 * Insere os artigos de exemplo no banco de dados
 * Cada artigo é associado a um autor e possui palavras-chave
 */
function inserirArtigos() {
    const artigos = [
        {
            autor_id: 1,
            titulo: 'Tecnologia Sustentável: O Futuro da Energia Limpa',
            conteudo: '<h2>O Futuro da Energia Limpa</h2><p>A tecnologia sustentável está revolucionando a forma como produzimos e consumimos energia. Com o avanço das energias renováveis, estamos cada vez mais próximos de um futuro livre de combustíveis fósseis.</p><p>Painéis solares mais eficientes, turbinas eólicas inovadoras e sistemas de armazenamento de energia estão transformando o setor energético global.</p><h3>Principais Avanços:</h3><ul><li>Baterias de estado sólido com maior capacidade</li><li>Células solares de perovskite</li><li>Hidrogênio verde como combustível</li></ul>',
            imagem: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800',
            data: '2024-01-15',
            palavras: ['tecnologia', 'sustentabilidade', 'energia', 'renovável', 'futuro']
        },
        {
            autor_id: 2,
            titulo: 'Impacto Social: Como Pequenas Ações Transformam Comunidades',
            conteudo: '<h2>Transformando Comunidades Através de Pequenas Ações</h2><p>O impacto social começa com pequenas iniciativas que, quando somadas, geram grandes transformações. Cada ação voluntária contribui para um mundo mais justo e solidário.</p><p>Projetos comunitários de educação, saúde e sustentabilidade têm mostrado resultados impressionantes em diversas regiões do país.</p><h3>Como Participar:</h3><ul><li>Identifique necessidades locais</li><li>Forme grupos de ação</li><li>Estabeleça parcerias</li></ul>',
            imagem: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800',
            data: '2024-01-20',
            palavras: ['social', 'comunidade', 'voluntariado', 'impacto', 'transformação']
        },
        {
            autor_id: 3,
            titulo: 'Inovação Digital: Inteligência Artificial no Cotidiano',
            conteudo: '<h2>IA no Nosso Dia a Dia</h2><p>A inteligência artificial já faz parte de nossas vidas de maneiras que muitas vezes nem percebemos. Desde assistentes virtuais até sistemas de recomendação, a IA está transformando nossa rotina.</p><p>Com o avanço do machine learning e processamento de linguagem natural, as possibilidades são cada vez mais amplas e acessíveis.</p>',
            imagem: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800',
            data: '2024-02-01',
            palavras: ['tecnologia', 'IA', 'inovação', 'digital', 'futuro']
        },
        {
            autor_id: 4,
            titulo: 'Educação Transformadora: Novos Métodos de Aprendizado',
            conteudo: '<h2>Revolucionando a Educação</h2><p>Novos métodos de ensino estão surgindo para atender às demandas do século XXI. Aprendizagem baseada em projetos, ensino híbrido e gamificação são algumas das abordagens que estão transformando a educação.</p>',
            imagem: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800',
            data: '2024-02-10',
            palavras: ['educação', 'aprendizado', 'métodos', 'inovação', 'ensino']
        },
        {
            autor_id: 5,
            titulo: 'Saúde Mental: A Importância do Bem-Estar Emocional',
            conteudo: '<h2>Cuidando da Mente</h2><p>A saúde mental é tão importante quanto a saúde física. Em um mundo cada vez mais acelerado, dedicar tempo ao autocuidado emocional se torna essencial para uma vida equilibrada.</p>',
            imagem: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800',
            data: '2024-02-15',
            palavras: ['saúde', 'mental', 'bem-estar', 'emocional', 'psicologia']
        },
        {
            autor_id: 6,
            titulo: 'Sustentabilidade Urbana: Cidades do Futuro',
            conteudo: '<h2>Construindo Cidades Inteligentes</h2><p>As cidades do futuro precisam ser sustentáveis, inteligentes e inclusivas. Tecnologias verdes, mobilidade urbana eficiente e planejamento participativo são fundamentais para criar espaços urbanos melhores.</p>',
            imagem: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800',
            data: '2024-03-01',
            palavras: ['sustentabilidade', 'urbano', 'cidades', 'futuro', 'meio ambiente']
        }
    ];

    let inseridos = 0;
    const total = artigos.length;

    artigos.forEach(artigo => {
        db.run(
            'INSERT INTO artigos (autor_id, titulo, conteudo, imagem, data_publicacao) VALUES (?, ?, ?, ?, ?)',
            [artigo.autor_id, artigo.titulo, artigo.conteudo, artigo.imagem, artigo.data],
            function() {
                const artigoId = this.lastID;
                console.log('   ✅ Artigo #' + artigoId + ': ' + artigo.titulo);

                // Insere palavras-chave e associa ao artigo
                artigo.palavras.forEach(palavra => {
                    db.run('INSERT OR IGNORE INTO palavras_chave (palavra) VALUES (?)', [palavra], function() {
                        db.get('SELECT id FROM palavras_chave WHERE palavra = ?', [palavra], (err, row) => {
                            if (row) {
                                db.run(
                                    'INSERT INTO artigo_palavras (artigo_id, palavra_id) VALUES (?, ?)',
                                    [artigoId, row.id]
                                );
                            }
                        });
                    });
                });

                inseridos++;
                
                // Quando todos os artigos forem inseridos, exibe o resumo
                if (inseridos === total) {
                    console.log('\n🎉 Seed concluído com sucesso!');
                    console.log('📊 ' + total + ' artigos inseridos.');
                    console.log('👥 7 autores cadastrados.');
                    console.log('\n📧 Credenciais de acesso:');
                    console.log('   👑 Admin: admin@blogsocial.com / admin123');
                    console.log('   ✍️ Autor: maria.silva@blogsocial.com / maria123');
                    console.log('   ✍️ Autor: joao.santos@blogsocial.com / joao123');
                    console.log('   ✍️ Autor: ana.costa@blogsocial.com / ana123');
                    console.log('   ✍️ Autor: pedro.oliveira@blogsocial.com / pedro123');
                    console.log('   ✍️ Autor: lucia.ferreira@blogsocial.com / lucia123');
                    console.log('   ✍️ Autor: carlos.mendes@blogsocial.com / carlos123\n');
                    
                    db.close();
                    console.log('🔒 Conexão com o banco de dados fechada.');
                }
            }
        );
    });
}