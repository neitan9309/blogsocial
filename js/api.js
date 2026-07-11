/**
 * API Client - BlogSocial
 * Comunicação segura com o backend
 */
var API = {
    BASE_URL: '/api',

    /**
     * Função interna para requisições fetch com credenciais
     */
    _fetch: function(url, options) {
        options = options || {};
        options.credentials = 'include';
        options.headers = options.headers || {};
        
        // Se for FormData, não definir Content-Type (navegador define automaticamente com boundary)
        if (!(options.body instanceof FormData) && options.method !== 'GET' && options.method !== 'DELETE') {
            if (!options.headers['Content-Type']) {
                options.headers['Content-Type'] = 'application/json';
            }
        }
        
        return fetch(this.BASE_URL + url, options).then(function(r) {
            // Sessão expirou
            if (r.status === 401) {
                sessionStorage.clear();
                if (window.location.pathname.indexOf('admin.html') !== -1) {
                    window.location.href = 'login.html';
                }
                throw new Error('Não autorizado');
            }
            // Acesso negado
            if (r.status === 403) {
                throw new Error('Acesso negado');
            }
            return r.json();
        });
    },

    // ==========================================
    // AUTENTICAÇÃO
    // ==========================================

    login: function(email, senha) {
        return this._fetch('/login', {
            method: 'POST',
            body: JSON.stringify({ email: email, senha: senha })
        });
    },

    logout: function() {
        return this._fetch('/logout', { method: 'POST' });
    },

    verificarSessao: function() {
        return this._fetch('/sessao');
    },

    // ==========================================
    // ARTIGOS (PÚBLICO)
    // ==========================================

    getArtigos: function() {
        return this._fetch('/artigos');
    },

    getArtigo: function(id) {
        return this._fetch('/artigos/' + id);
    },

    // ==========================================
    // ARTIGOS (AUTENTICADO)
    // ==========================================

    criarArtigo: function(dados) {
        return this._fetch('/artigos', {
            method: 'POST',
            body: dados // FormData para upload de imagem
        });
    },

    atualizarArtigo: function(id, dados) {
        return this._fetch('/artigos/' + id, {
            method: 'PUT',
            body: JSON.stringify(dados)
        });
    },

    excluirArtigo: function(id) {
        return this._fetch('/artigos/' + id, { method: 'DELETE' });
    },

    // ==========================================
    // AUTORES (ADMIN MASTER)
    // ==========================================

    getAutores: function() {
        return this._fetch('/autores');
    },

    getAutor: function(id) {
        return this._fetch('/autores/' + id);
    },

    criarAutor: function(dados) {
        return this._fetch('/autores', {
            method: 'POST',
            body: dados // FormData para upload de foto
        });
    },

    atualizarAutor: function(id, dados) {
        return this._fetch('/autores/' + id, {
            method: 'PUT',
            body: dados // FormData para upload de foto
        });
    },

    excluirAutor: function(id) {
        return this._fetch('/autores/' + id, { method: 'DELETE' });
    },

    // ==========================================
    // PERFIL (AUTENTICADO)
    // ==========================================

    getMeuPerfil: function() {
        return this._fetch('/meu-perfil');
    },

    atualizarMeuPerfil: function(dados) {
        return this._fetch('/meu-perfil', {
            method: 'PUT',
            body: dados // FormData para upload de foto
        });
    },

    // ==========================================
    // VOLUNTÁRIOS (PÚBLICO)
    // ==========================================

    cadastrarVoluntario: function(dados) {
        return this._fetch('/voluntarios', {
            method: 'POST',
            body: JSON.stringify(dados)
        });
    },

    // ==========================================
    // NEWSLETTER (PÚBLICO)
    // ==========================================

    inscreverNewsletter: function(email) {
        return this._fetch('/newsletter', {
            method: 'POST',
            body: JSON.stringify({ email: email })
        });
    }
};

console.log('✅ API Client carregado - BASE_URL: ' + API.BASE_URL);