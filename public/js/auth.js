/**
 * Gerenciador de Autenticação - BlogSocial
 * 
 * Esta classe gerencia o fluxo de autenticação do sistema:
 * - Login de usuários (autores e admin master)
 * - Verificação de sessão ativa
 * - Proteção de páginas restritas
 * - Exibição de informações do usuário logado
 * - Logout com limpeza de sessão
 * 
 * ⚠️ CORRIGIDO (2026-07-19):
 * - sessionStorage substituído por localStorage para
 *   compartilhar autenticação entre todas as abas
 * - window.location.replace em vez de href
 * - Verificação de sessão no init() e na API
 */

var AuthManager = function() {
    this.init();
};

/**
 * Inicializa o gerenciador de autenticação
 * ⚠️ CORRIGIDO: Se já estiver logado (localStorage),
 * redireciona para /admin. Usa localStorage para
 * compartilhar estado entre abas.
 */
AuthManager.prototype.init = function() {
    var self = this;
    var loginForm = document.getElementById('loginForm');
    
    // ⚠️ CORRIGIDO: Verifica localStorage (compartilhado entre abas)
    // Se já estiver autenticado e está na página de login,
    // redireciona para /admin imediatamente.
    if (loginForm && localStorage.getItem('adminAutenticado')) {
        window.location.replace('/admin');
        return;
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            self.realizarLogin();
        });
    }
    
    if (this.isPaginaProtegida()) {
        this.verificarAutenticacao();
    }
    
    this.exibirInfoUsuario();
};

/**
 * Verifica se a página atual requer autenticação
 */
AuthManager.prototype.isPaginaProtegida = function() {
    return window.location.pathname.indexOf('/admin') !== -1;
};

/**
 * Processa o formulário de login
 * ⚠️ CORRIGIDO: Usa localStorage e window.location.replace
 */
AuthManager.prototype.realizarLogin = function() {
    var email = document.getElementById('email').value.trim();
    var senha = document.getElementById('senha').value;
    var mensagemErro = document.getElementById('mensagemErro');
    
    if (!email || !senha) {
        if (mensagemErro) { mensagemErro.textContent = 'Preencha todos os campos.'; mensagemErro.style.display = 'block'; }
        return;
    }
    
    if (email.length > 100 || senha.length > 50) {
        if (mensagemErro) { mensagemErro.textContent = 'Dados muito longos. Verifique suas credenciais.'; mensagemErro.style.display = 'block'; }
        return;
    }
    
    var btnLogin = document.querySelector('.btn-login');
    if (btnLogin) { btnLogin.disabled = true; btnLogin.textContent = 'Entrando...'; }
    
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, senha: senha })
    })
    .then(function(resposta) { return resposta.json(); })
    .then(function(dados) {
        if (dados.erro) {
            if (mensagemErro) { mensagemErro.textContent = dados.erro; mensagemErro.style.display = 'block'; }
            if (btnLogin) { btnLogin.disabled = false; btnLogin.textContent = 'Entrar'; }
            return;
        }
        
        // ⚠️ CORRIGIDO: Usa localStorage (compartilhado entre abas)
        localStorage.setItem('adminAutenticado', 'true');
        localStorage.setItem('usuarioLogado', JSON.stringify({
            id: dados.id,
            nome: dados.nome,
            email: dados.email,
            isMasterAdmin: dados.isMasterAdmin || false
        }));
        
        // ⚠️ CORRIGIDO: replace não adiciona ao histórico
        window.location.replace('/admin');
    })
    .catch(function() {
        if (mensagemErro) { mensagemErro.textContent = 'Erro de conexão. Verifique se o servidor está rodando.'; mensagemErro.style.display = 'block'; }
        if (btnLogin) { btnLogin.disabled = false; btnLogin.textContent = 'Entrar'; }
    });
};

/**
 * Verifica se o usuário está autenticado
 * ⚠️ CORRIGIDO: Verifica localStorage (compartilhado entre abas)
 * e confirma com o servidor via API.
 */
AuthManager.prototype.verificarAutenticacao = function() {
    // ⚠️ CORRIGIDO: Verifica localStorage primeiro (compartilhado entre abas)
    if (!localStorage.getItem('adminAutenticado')) {
        window.location.replace('/login');
        return;
    }
    
    // Confirmação com o servidor
    fetch('/api/sessao', { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(dados) {
            if (!dados.autenticado) {
                // Sessão expirou no servidor
                localStorage.removeItem('adminAutenticado');
                localStorage.removeItem('usuarioLogado');
                window.location.replace('/login');
            }
            // Se autenticado, não faz nada - a página carrega normalmente
        })
        .catch(function() {
            // Erro de rede: mantém na página atual
            console.warn('⚠️ Não foi possível verificar a sessão no servidor.');
        });
};

/**
 * Exibe informações do usuário no header
 * ⚠️ CORRIGIDO: Lê do localStorage
 */
AuthManager.prototype.exibirInfoUsuario = function() {
    var container = document.getElementById('usuarioInfo');
    if (!container) return;
    
    var dados = localStorage.getItem('usuarioLogado');
    if (!dados) return;
    
    try {
        var usuario = JSON.parse(dados);
        container.innerHTML = 
            '<div class="usuario-logado-info">' +
                '<img src="https://ui-avatars.com/api/?name=' + encodeURIComponent(usuario.nome) + '&size=40&background=6C5CE7&color=fff" class="usuario-logado-foto" alt="Avatar">' +
                '<div>' +
                    '<strong>' + usuario.nome + '</strong>' +
                    '<span class="usuario-logado-tag">' + (usuario.isMasterAdmin ? '👑 Admin' : '✍️ Autor') + '</span>' +
                '</div>' +
            '</div>';
    } catch(e) {}
};

/**
 * Obtém dados do usuário logado
 * ⚠️ CORRIGIDO: Lê do localStorage
 */
AuthManager.getUsuarioLogado = function() {
    var dados = localStorage.getItem('usuarioLogado');
    return dados ? JSON.parse(dados) : null;
};

/**
 * Obtém nome do usuário logado
 */
AuthManager.getNomeAutorLogado = function() {
    var usuario = AuthManager.getUsuarioLogado();
    return usuario ? usuario.nome : null;
};

/**
 * Verifica se é admin master
 */
AuthManager.isMasterAdmin = function() {
    var usuario = AuthManager.getUsuarioLogado();
    return usuario && usuario.isMasterAdmin === true;
};

/**
 * Realiza logout do usuário
 * ⚠️ CORRIGIDO: Limpa localStorage e usa replace
 */
AuthManager.logout = function() {
    fetch('/api/logout', { method: 'POST' })
        .finally(function() {
            // ⚠️ CORRIGIDO: Limpa localStorage (todas as abas)
            localStorage.removeItem('adminAutenticado');
            localStorage.removeItem('usuarioLogado');
            window.location.replace('/login');
        });
};

// Inicializa quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    new AuthManager();
});