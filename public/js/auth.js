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
 * Utiliza sessionStorage para manter o estado da autenticação
 * e se comunica com a API para validação de credenciais.
 */
var AuthManager = function() {
    this.init();
};

/**
 * Inicializa o gerenciador de autenticação
 * Configura o formulário de login se estiver na página de login
 * e verifica autenticação se estiver em página protegida
 */
AuthManager.prototype.init = function() {
    var self = this;
    var loginForm = document.getElementById('loginForm');
    
    // Se existe formulário de login, configura o evento de submit
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            self.realizarLogin();
        });
    }
    
    // Se está em uma página que requer autenticação, verifica
    if (this.isPaginaProtegida()) {
        this.verificarAutenticacao();
    }
    
    // Exibe informações do usuário no header (se aplicável)
    this.exibirInfoUsuario();
};

/**
 * Verifica se a página atual requer autenticação
 * @returns {boolean} True se for uma página protegida
 */
AuthManager.prototype.isPaginaProtegida = function() {
    return window.location.pathname.indexOf('/admin') !== -1;
};

/**
 * Processa o formulário de login
 * Envia credenciais para a API e gerencia a resposta
 */
AuthManager.prototype.realizarLogin = function() {
    var email = document.getElementById('email').value.trim();
    var senha = document.getElementById('senha').value;
    var mensagemErro = document.getElementById('mensagemErro');
    
    // Validação básica dos campos
    if (!email || !senha) {
        if (mensagemErro) {
            mensagemErro.textContent = 'Preencha todos os campos.';
            mensagemErro.style.display = 'block';
        }
        return;
    }
    
    // Proteção contra entradas muito longas
    if (email.length > 100 || senha.length > 50) {
        if (mensagemErro) {
            mensagemErro.textContent = 'Dados muito longos. Verifique suas credenciais.';
            mensagemErro.style.display = 'block';
        }
        return;
    }
    
    // Feedback visual durante o carregamento
    var btnLogin = document.querySelector('.btn-login');
    if (btnLogin) {
        btnLogin.disabled = true;
        btnLogin.textContent = 'Entrando...';
    }
    
    // Envia credenciais para a API
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, senha: senha })
    })
    .then(function(resposta) { return resposta.json(); })
    .then(function(dados) {
        // Caso a API retorne erro
        if (dados.erro) {
            if (mensagemErro) {
                mensagemErro.textContent = dados.erro;
                mensagemErro.style.display = 'block';
            }
            if (btnLogin) {
                btnLogin.disabled = false;
                btnLogin.textContent = 'Entrar';
            }
            return;
        }
        
        // Login bem-sucedido: armazena dados na sessão
        sessionStorage.setItem('adminAutenticado', 'true');
        sessionStorage.setItem('usuarioLogado', JSON.stringify({
            id: dados.id,
            nome: dados.nome,
            email: dados.email,
            isMasterAdmin: dados.isMasterAdmin || false
        }));
        
        // Redireciona para o painel administrativo
        window.location.href = '/admin';
    })
    .catch(function() {
        // Erro de rede ou servidor indisponível
        if (mensagemErro) {
            mensagemErro.textContent = 'Erro de conexão. Verifique se o servidor está rodando.';
            mensagemErro.style.display = 'block';
        }
        if (btnLogin) {
            btnLogin.disabled = false;
            btnLogin.textContent = 'Entrar';
        }
    });
};

/**
 * Verifica se o usuário está autenticado
 * Redireciona para o login se não estiver
 */
AuthManager.prototype.verificarAutenticacao = function() {
    if (!sessionStorage.getItem('adminAutenticado')) {
        window.location.href = '/login';
    }
};

/**
 * Exibe as informações do usuário logado no header da página
 * Mostra avatar, nome e tag (Admin ou Autor)
 */
AuthManager.prototype.exibirInfoUsuario = function() {
    var container = document.getElementById('usuarioInfo');
    if (!container) return;
    
    var dados = sessionStorage.getItem('usuarioLogado');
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
    } catch(e) {
        // Ignora erros de parsing
    }
};

/**
 * Obtém os dados do usuário logado do sessionStorage
 * @returns {object|null} Dados do usuário ou null
 */
AuthManager.getUsuarioLogado = function() {
    var dados = sessionStorage.getItem('usuarioLogado');
    return dados ? JSON.parse(dados) : null;
};

/**
 * Obtém apenas o nome do usuário logado
 * @returns {string|null} Nome do usuário ou null
 */
AuthManager.getNomeAutorLogado = function() {
    var usuario = AuthManager.getUsuarioLogado();
    return usuario ? usuario.nome : null;
};

/**
 * Verifica se o usuário logado é administrador master
 * @returns {boolean} True se for admin master
 */
AuthManager.isMasterAdmin = function() {
    var usuario = AuthManager.getUsuarioLogado();
    return usuario && usuario.isMasterAdmin === true;
};

/**
 * Realiza logout do usuário
 * Limpa sessionStorage e notifica o servidor
 */
AuthManager.logout = function() {
    // Notifica o servidor para destruir a sessão
    fetch('/api/logout', { method: 'POST' });
    
    // Limpa dados locais
    sessionStorage.clear();
    
    // Redireciona para a página de login
    window.location.href = '/login';
};

// Inicializa o gerenciador quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    new AuthManager();
});