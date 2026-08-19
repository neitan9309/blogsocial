/**
 * Banco de Dados de Artigos (Frontend) - BlogSocial
 * 
 * Este módulo fornece uma camada de dados local para artigos,
 * utilizada como fallback quando o backend não está disponível.
 * 
 * Na versão atual, os dados são gerenciados pelo backend SQLite,
 * mas este módulo permanece para funcionalidades offline e testes.
 * 
 * ⚠️ NOTA: As operações principais agora são feitas via API.
 * Este arquivo serve como cache local e referência de dados.
 */
const artigosDB = {
    // Dados iniciais de exemplo (fallback)
    artigos: [
        {
            id: 1,
            titulo: "Tecnologia Sustentável: O Futuro da Energia Limpa",
            palavrasChave: ["tecnologia", "sustentabilidade", "energia", "renovável", "futuro"],
            imagem: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800",
            conteudo: "<h2>O Futuro da Energia Limpa</h2><p>A tecnologia sustentável está revolucionando a forma como produzimos e consumimos energia.</p>",
            dataPublicacao: "2024-01-15",
            autor: "Maria Silva"
        },
        {
            id: 2,
            titulo: "Impacto Social: Como Pequenas Ações Transformam Comunidades",
            palavrasChave: ["social", "comunidade", "voluntariado", "impacto", "transformação"],
            imagem: "https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800",
            conteudo: "<h2>Transformando Comunidades</h2><p>O impacto social começa com pequenas iniciativas.</p>",
            dataPublicacao: "2024-01-20",
            autor: "João Santos"
        }
    ],

    dadosPadrao: null,

    /**
     * Inicializa o banco de dados local
     */
    init() {
        if (!this.dadosPadrao) {
            this.dadosPadrao = JSON.parse(JSON.stringify(this.artigos));
        }
        this.carregarDados();
        console.log('🗄️ Database local inicializado com ' + this.artigos.length + ' artigos');
    },

    /**
     * Retorna os artigos mais recentes
     * @param {number} quantidade - Quantidade de artigos (padrão: 3)
     */
    getArtigosRecentes(quantidade = 3) {
        this.carregarDados();
        return [...this.artigos]
            .sort((a, b) => new Date(b.dataPublicacao) - new Date(a.dataPublicacao))
            .slice(0, quantidade);
    },

    /**
     * Retorna todos os artigos ordenados por data
     */
    getTodosArtigos() {
        this.carregarDados();
        return [...this.artigos]
            .sort((a, b) => new Date(b.dataPublicacao) - new Date(a.dataPublicacao));
    },

    /**
     * Busca um artigo pelo ID
     */
    getArtigoPorId(id) {
        this.carregarDados();
        return this.artigos.find(artigo => artigo.id === parseInt(id));
    },

    /**
     * Salva dados no localStorage
     */
    salvarDados() {
        try {
            localStorage.setItem('artigosDB', JSON.stringify(this.artigos));
        } catch (error) {
            console.error('Erro ao salvar artigos no localStorage:', error);
        }
    },

    /**
     * Carrega dados do localStorage
     */
    carregarDados() {
        try {
            const dados = localStorage.getItem('artigosDB');
            if (dados) {
                const parsed = JSON.parse(dados);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.artigos = parsed;
                    return;
                }
            }
            if (this.dadosPadrao) {
                this.artigos = JSON.parse(JSON.stringify(this.dadosPadrao));
            }
        } catch (error) {
            console.error('Erro ao carregar artigos:', error);
            if (this.dadosPadrao) {
                this.artigos = JSON.parse(JSON.stringify(this.dadosPadrao));
            }
        }
    }
};

// Inicializa o banco de dados local
artigosDB.init();