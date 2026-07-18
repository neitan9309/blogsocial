/**
 * Banco de Dados de Autores (Frontend) - BlogSocial
 * 
 * Este módulo fornece uma camada de dados local para autores,
 * utilizada como fallback quando o backend não está disponível.
 * 
 * Na versão atual, os dados são gerenciados principalmente pelo
 * backend (SQLite), mas este módulo permanece como referência
 * e para funcionalidades offline.
 * 
 * ⚠️ NOTA: Este arquivo é mantido para compatibilidade.
 * As operações CRUD de autores agora são feitas via API.
 */
const autoresDB = {
    // Dados iniciais de exemplo (usados como fallback)
    autores: [
        {
            id: 1,
            nome: "Maria Silva",
            email: "maria.silva@blogsocial.com",
            senha: "maria123",
            foto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop",
            bio: "Educadora e pesquisadora em tecnologias sustentáveis há mais de 15 anos.",
            especialidade: "Tecnologia e Sustentabilidade",
            ativo: true,
            dataCadastro: "2024-01-10"
        },
        {
            id: 7,
            nome: "Administrador Master",
            email: "admin@blogsocial.com",
            senha: "admin123",
            foto: "https://ui-avatars.com/api/?name=Admin+Master&size=150&background=6C5CE7&color=fff&bold=true",
            bio: "Administrador principal do BlogSocial.",
            especialidade: "Administração do Sistema",
            ativo: true,
            dataCadastro: "2024-01-01",
            isMasterAdmin: true
        }
    ],

    dadosPadrao: null,

    /**
     * Inicializa o banco de dados local
     */
    init() {
        if (!this.dadosPadrao) {
            this.dadosPadrao = JSON.parse(JSON.stringify(this.autores));
        }
        this.carregarDados();
        console.log('👥 AutoresDB: ' + this.autores.length + ' autores carregados localmente');
    },

    /**
     * Retorna todos os autores ordenados por nome
     */
    getTodosAutores() {
        this.carregarDados();
        return [...this.autores].sort((a, b) => a.nome.localeCompare(b.nome));
    },

    /**
     * Busca um autor pelo ID
     */
    getAutorPorId(id) {
        this.carregarDados();
        return this.autores.find(a => a.id === parseInt(id));
    },

    /**
     * Busca um autor pelo email
     */
    getAutorPorEmail(email) {
        this.carregarDados();
        return this.autores.find(a => a.email.toLowerCase() === email.toLowerCase() && a.ativo);
    },

    /**
     * Autentica um autor por email e senha (fallback local)
     */
    autenticarAutor(email, senha) {
        const autor = this.getAutorPorEmail(email);
        if (autor && autor.senha === senha) {
            console.log('✅ Autenticado localmente: ' + autor.nome);
            return autor;
        }
        return null;
    },

    /**
     * Salva dados no localStorage
     */
    salvarDados() {
        try {
            localStorage.setItem('autoresDB', JSON.stringify(this.autores));
        } catch (e) {
            console.error('Erro ao salvar autores no localStorage:', e);
        }
    },

    /**
     * Carrega dados do localStorage
     */
    carregarDados() {
        try {
            const dados = localStorage.getItem('autoresDB');
            if (dados) {
                const parsed = JSON.parse(dados);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.autores = parsed;
                    return;
                }
            }
            if (this.dadosPadrao) {
                this.autores = JSON.parse(JSON.stringify(this.dadosPadrao));
            }
        } catch (e) {
            console.error('Erro ao carregar autores:', e);
            if (this.dadosPadrao) {
                this.autores = JSON.parse(JSON.stringify(this.dadosPadrao));
            }
        }
    }
};

// Inicializa o banco de dados local
autoresDB.init();