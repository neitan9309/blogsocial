/**
 * Seed do Banco de Dados - BlogSocial
 * Insere dados padrão (autores, artigos, palavras-chave)
 * Execute: node seed.js
 */
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const db = new sqlite3.Database('./blogsocial.db');

console.log('🌱 Iniciando seed do banco de dados...\n');

db.serialize(() => {
    // Verificar se já existem dados
    db.get('SELECT COUNT(*) as c FROM autores', (err, row) => {
        if (row && row.c > 0) {
            console.log('⚠️  Banco já possui ' + row.c + ' autores. Deseja resetar?');
            console.log('   Execute: rm blogsocial.db && node seed.js');
        } else {
            console.log('📝 Inserindo autores...');
            
            const autores = [
                { nome: 'Maria Silva', email: 'maria.silva@blogsocial.com', senha: 'maria123', foto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', bio: 'Educadora e pesquisadora em tecnologias sustentáveis há mais de 15 anos. Mestre em Energias Renováveis pela USP, Maria dedica-se a popularizar a ciência e tornar acessível o conhecimento sobre sustentabilidade.', especialidade: 'Tecnologia e Sustentabilidade', master: 0 },
                { nome: 'João Santos', email: 'joao.santos@blogsocial.com', senha: 'joao123', foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', bio: 'Cientista social e ativista comunitário com 12 anos de experiência. Fundador do Instituto Comunitário Nova Era, João já impactou mais de 50 mil pessoas.', especialidade: 'Impacto Social e Comunidade', master: 0 },
                { nome: 'Ana Costa', email: 'ana.costa@blogsocial.com', senha: 'ana123', foto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', bio: 'Especialista em Inteligência Artificial e Inovação Digital. Doutora em Ciência da Computação pela UNICAMP, Ana trabalha na interseção entre tecnologia e sociedade.', especialidade: 'Inovação e Tecnologia Digital', master: 0 },
                { nome: 'Pedro Oliveira', email: 'pedro.oliveira@blogsocial.com', senha: 'pedro123', foto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', bio: 'Pedagogo e designer educacional apaixonado por metodologias inovadoras de ensino. Mestre em Educação pela UFMG.', especialidade: 'Educação e Métodos de Aprendizado', master: 0 },
                { nome: 'Lucia Ferreira', email: 'lucia.ferreira@blogsocial.com', senha: 'lucia123', foto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', bio: 'Psicóloga clínica e pesquisadora em saúde mental. Doutora em Psicologia pela UFRJ, Lucia é referência nacional em bem-estar emocional.', especialidade: 'Saúde Mental e Bem-Estar', master: 0 },
                { nome: 'Carlos Mendes', email: 'carlos.mendes@blogsocial.com', senha: 'carlos123', foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', bio: 'Urbanista e ambientalista com foco em cidades inteligentes e sustentáveis. Formado em Arquitetura e Urbanismo pela UFSC.', especialidade: 'Sustentabilidade Urbana', master: 0 },
                { nome: 'Administrador Master', email: 'admin@blogsocial.com', senha: 'admin123', foto: 'https://ui-avatars.com/api/?name=Admin&size=150&background=6C5CE7&color=fff', bio: 'Administrador principal do BlogSocial. Responsável pela gestão de conteúdo, autores e configurações do sistema.', especialidade: 'Administração do Sistema', master: 1 }
            ];

            const stmtAutor = db.prepare('INSERT INTO autores (nome, email, senha, foto, bio, especialidade, is_master_admin) VALUES (?, ?, ?, ?, ?, ?, ?)');
            
            autores.forEach(a => {
                stmtAutor.run(a.nome, a.email, bcrypt.hashSync(a.senha, 10), a.foto, a.bio, a.especialidade, a.master);
                console.log('   ✅ ' + a.nome + ' (' + a.email + ')');
            });
            
            stmtAutor.finalize(() => {
                console.log('\n📝 Inserindo artigos...');
                inserirArtigos();
            });
        }
    });
});

function inserirArtigos() {
    const artigos = [
        { autor_id: 1, titulo: 'Tecnologia Sustentável: O Futuro da Energia Limpa', conteudo: '<h2>O Futuro da Energia Limpa</h2><p>A tecnologia sustentável está revolucionando a forma como produzimos e consumimos energia. Com o avanço das energias renováveis, estamos cada vez mais próximos de um futuro livre de combustíveis fósseis.</p><p>Painéis solares mais eficientes, turbinas eólicas inovadoras e sistemas de armazenamento de energia estão transformando o setor energético global.</p>', imagem: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800', data: '2024-01-15', palavras: ['tecnologia', 'sustentabilidade', 'energia', 'renovável'] },
        { autor_id: 2, titulo: 'Impacto Social: Como Pequenas Ações Transformam Comunidades', conteudo: '<h2>Transformando Comunidades</h2><p>O impacto social começa com pequenas iniciativas que, quando somadas, geram grandes transformações. Cada ação voluntária contribui para um mundo mais justo e solidário.</p>', imagem: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800', data: '2024-01-20', palavras: ['social', 'comunidade', 'voluntariado', 'impacto'] },
        { autor_id: 3, titulo: 'Inovação Digital: Inteligência Artificial no Cotidiano', conteudo: '<h2>IA no Nosso Dia a Dia</h2><p>A inteligência artificial já faz parte de nossas vidas de maneiras que muitas vezes nem percebemos. Desde assistentes virtuais até sistemas de recomendação, a IA está transformando nossa rotina.</p>', imagem: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800', data: '2024-02-01', palavras: ['tecnologia', 'IA', 'inovação', 'digital'] },
        { autor_id: 4, titulo: 'Educação Transformadora: Novos Métodos de Aprendizado', conteudo: '<h2>Revolucionando a Educação</h2><p>Novos métodos de ensino estão surgindo para atender às demandas do século XXI. Aprendizagem baseada em projetos, ensino híbrido e gamificação são algumas das abordagens que estão transformando a educação.</p>', imagem: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800', data: '2024-02-10', palavras: ['educação', 'aprendizado', 'métodos', 'inovação'] },
        { autor_id: 5, titulo: 'Saúde Mental: A Importância do Bem-Estar Emocional', conteudo: '<h2>Cuidando da Mente</h2><p>A saúde mental é tão importante quanto a saúde física. Em um mundo cada vez mais acelerado, dedicar tempo ao autocuidado emocional se torna essencial para uma vida equilibrada.</p>', imagem: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800', data: '2024-02-15', palavras: ['saúde', 'mental', 'bem-estar', 'emocional'] },
        { autor_id: 6, titulo: 'Sustentabilidade Urbana: Cidades do Futuro', conteudo: '<h2>Construindo Cidades Inteligentes</h2><p>As cidades do futuro precisam ser sustentáveis, inteligentes e inclusivas. Tecnologias verdes, mobilidade urbana eficiente e planejamento participativo são fundamentais para criar espaços urbanos melhores.</p>', imagem: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800', data: '2024-03-01', palavras: ['sustentabilidade', 'urbano', 'cidades', 'futuro'] }
    ];

    let inseridos = 0;
    const total = artigos.length;

    artigos.forEach(a => {
        db.run('INSERT INTO artigos (autor_id, titulo, conteudo, imagem, data_publicacao) VALUES (?, ?, ?, ?, ?)', 
            [a.autor_id, a.titulo, a.conteudo, a.imagem, a.data], function() {
            
            const artigoId = this.lastID;
            console.log('   ✅ Artigo #' + artigoId + ': ' + a.titulo);
            
            a.palavras.forEach(p => {
                db.run('INSERT OR IGNORE INTO palavras_chave (palavra) VALUES (?)', [p], function() {
                    db.get('SELECT id FROM palavras_chave WHERE palavra = ?', [p], (err, row) => {
                        if (row) db.run('INSERT INTO artigo_palavras (artigo_id, palavra_id) VALUES (?, ?)', [artigoId, row.id]);
                    });
                });
            });
            
            inseridos++;
            if (inseridos === total) {
                console.log('\n🎉 Seed concluído! ' + total + ' artigos inseridos.');
                console.log('📧 Login Admin: admin@blogsocial.com / admin123');
                console.log('📧 Login Autor: maria.silva@blogsocial.com / maria123\n');
                db.close();
            }
        });
    });
}