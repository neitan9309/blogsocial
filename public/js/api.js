/**
 * API Client - BlogSocial
 * 
 * Este módulo centraliza todas as chamadas à API do backend,
 * garantindo comunicação segura e tratamento consistente de erros.
 * 
 * Funcionalidades:
 * - Autenticação (login/logout/verificação de sessão)
 * - CRUD de artigos (público e autenticado)
 * - CRUD de autores (apenas admin master)
 * - Gerenciamento de perfil do usuário
 * - Cadastro de voluntários e newsletter
 * 
 * Todas as requisições incluem credenciais (cookies de sessão)
 * e tratam erros 401 (não autorizado) e 403 (acesso negado).
 */
var API = {
    // URL base para todas as requisições da API
    BASE_URL: '/api',

    /**
     * Função interna que executa requisições fetch com configurações padrão.
     * Gerencia automaticamente:
     * - Inclusão de credenciais (cookies)
     * - Headers Content-Type apropriados
     * - Redirecionamento em caso de sessão expirada
     * - Conversão da resposta para JSON
     * 
     * @param {string} url - Caminho relativo da API (ex: '/artigos')
     * @param {object} options - Opções adicionais do fetch (method, body, etc.)
     * @returns {Promise} Promise com os dados da resposta em JSON
     */
    _fetch: function(url, options) {
        options = options || {};
        options.credentials = 'include'; // Envia cookies de sessão
        options.headers = options.headers || {};
        
        // Para FormData (upload de arquivos), o navegador define o Content-Type
        // automaticamente com o boundary correto. Não sobrescrevemos.
        if (!(options.body instanceof FormData) && options.method !== 'GET' && options.method !== 'DELETE') {
            if (!options.headers['Content-Type']) {
                options.headers['Content-Type'] = 'application/json';
            }
        }
        
        return fetch(this.BASE_URL + url, options).then(function(resposta) {
            // Sessão expirada: limpa storage e redireciona para login
            if (resposta.status === 401) {
                sessionStorage.clear();
                if (window.location.pathname.indexOf('/admin') !== -1) {
                    window.location.href = '/login';
                }
                throw new Error('Não autorizado');
            }
            
            // Acesso negado (ex: autor tentando acessar rota de admin master)
            if (resposta.status === 403) {
                throw new Error('Acesso negado');
            }
            
            return resposta.json();
        });
    },

    // ==========================================
    // AUTENTICAÇÃO
    // ==========================================

    /**
     * Realiza login do usuário
     * @param {string} email - E-mail do usuário
     * @param {string} senha - Senha do usuário
     * @returns {Promise} Dados do usuário autenticado
     */
    login: function(email, senha) {
        return this._fetch('/login', {
            method: 'POST',
            body: JSON.stringify({ email: email, senha: senha })
        });
    },

    /**
     * Realiza logout e destrói a sessão no servidor
     */
    logout: function() {
        return this._fetch('/logout', { method: 'POST' });
    },

    /**
     * Verifica se existe uma sessão ativa
     * @returns {Promise} Status da sessão e dados do usuário
     */
    verificarSessao: function() {
        return this._fetch('/sessao');
    },

    // ==========================================
    // ARTIGOS (ACESSO PÚBLICO)
    // ==========================================

    /**
     * Lista todos os artigos publicados
     * @returns {Promise} Array de artigos com dados do autor
     */
    getArtigos: function() {
        return this._fetch('/artigos');
    },

    /**
     * Busca um artigo específico pelo ID
     * @param {number} id - ID do artigo
     * @returns {Promise} Dados completos do artigo
     */
    getArtigo: function(id) {
        return this._fetch('/artigos/' + id);
    },

    // ==========================================
    // ARTIGOS (REQUER AUTENTICAÇÃO)
    // ==========================================

    /**
     * Cria um novo artigo (requer login)
     * @param {FormData} dados - Dados do artigo (pode incluir arquivo de imagem)
     * @returns {Promise} Artigo criado com ID
     */
    criarArtigo: function(dados) {
        return this._fetch('/artigos', {
            method: 'POST',
            body: dados // FormData para suportar upload de imagem
        });
    },

    /**
     * Atualiza um artigo existente (requer ser o autor ou admin master)
     * @param {number} id - ID do artigo
     * @param {object} dados - Novos dados do artigo
     * @returns {Promise} Confirmação da atualização
     */
    atualizarArtigo: function(id, dados) {
        return this._fetch('/artigos/' + id, {
            method: 'PUT',
            body: JSON.stringify(dados)
        });
    },

    /**
     * Exclui um artigo (requer ser o autor ou admin master)
     * @param {number} id - ID do artigo
     * @returns {Promise} Confirmação da exclusão
     */
    excluirArtigo: function(id) {
        return this._fetch('/artigos/' + id, { method: 'DELETE' });
    },

    // ==========================================
    // AUTORES (APENAS ADMIN MASTER)
    // ==========================================

    /**
     * Lista todos os autores cadastrados
     * @returns {Promise} Array de autores
     */
    getAutores: function() {
        return this._fetch('/autores');
    },

    /**
     * Busca um autor específico pelo ID
     * @param {number} id - ID do autor
     * @returns {Promise} Dados do autor
     */
    getAutor: function(id) {
        return this._fetch('/autores/' + id);
    },

    /**
     * Cadastra um novo autor
     * @param {FormData} dados - Dados do autor (pode incluir foto)
     * @returns {Promise} Autor criado
     */
    criarAutor: function(dados) {
        return this._fetch('/autores', {
            method: 'POST',
            body: dados // FormData para suportar upload de foto
        });
    },

    /**
     * Atualiza dados de um autor
     * @param {number} id - ID do autor
     * @param {FormData} dados - Novos dados (pode incluir foto)
     * @returns {Promise} Confirmação
     */
    atualizarAutor: function(id, dados) {
        return this._fetch('/autores/' + id, {
            method: 'PUT',
            body: dados
        });
    },

    /**
     * Remove um autor do sistema
     * @param {number} id - ID do autor
     * @returns {Promise} Confirmação
     */
    excluirAutor: function(id) {
        return this._fetch('/autores/' + id, { method: 'DELETE' });
    },

    // ==========================================
    // PERFIL DO USUÁRIO LOGADO
    // ==========================================

    /**
     * Obtém os dados do perfil do usuário logado
     * @returns {Promise} Dados do perfil
     */
    getMeuPerfil: function() {
        return this._fetch('/meu-perfil');
    },

    /**
     * Atualiza o perfil do usuário logado
     * @param {FormData} dados - Novos dados (pode incluir foto)
     * @returns {Promise} Confirmação
     */
    atualizarMeuPerfil: function(dados) {
        return this._fetch('/meu-perfil', {
            method: 'PUT',
            body: dados
        });
    },

    // ==========================================
    // VOLUNTÁRIOS (ACESSO PÚBLICO)
    // ==========================================

    /**
     * Cadastra um novo voluntário
     * @param {object} dados - Dados do voluntário (nome, email, telefone)
     * @returns {Promise} Confirmação
     */
    cadastrarVoluntario: function(dados) {
        return this._fetch('/voluntarios', {
            method: 'POST',
            body: JSON.stringify(dados)
        });
    },

    // ==========================================
    // NEWSLETTER (ACESSO PÚBLICO)
    // ==========================================

    /**
     * Inscreve um email na newsletter
     * @param {string} email - E-mail para inscrição
     * @returns {Promise} Confirmação
     */
    inscreverNewsletter: function(email) {
        return this._fetch('/newsletter', {
            method: 'POST',
            body: JSON.stringify({ email: email })
        });
    }
};

console.log('✅ API Client carregado - Pronto para comunicação com o servidor');