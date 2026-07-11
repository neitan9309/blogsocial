var AuthManager = function() {
    this.init();
};

AuthManager.prototype.init = function() {
    var self = this;
    var loginForm = document.getElementById('loginForm');
    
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

AuthManager.prototype.isPaginaProtegida = function() {
    return window.location.pathname.indexOf('admin.html') !== -1;
};

AuthManager.prototype.realizarLogin = function() {
    var email = document.getElementById('email').value.trim();
    var senha = document.getElementById('senha').value;
    var mensagemErro = document.getElementById('mensagemErro');
    
    if (!email || !senha) {
        if (mensagemErro) { mensagemErro.textContent = 'Preencha todos os campos.'; mensagemErro.style.display = 'block'; }
        return;
    }
    
    if (email.length > 100 || senha.length > 50) {
        if (mensagemErro) { mensagemErro.textContent = 'Dados muito longos.'; mensagemErro.style.display = 'block'; }
        return;
    }
    
    var btnLogin = document.querySelector('.btn-login');
    if (btnLogin) { btnLogin.disabled = true; btnLogin.textContent = 'Entrando...'; }
    
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, senha: senha })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
        if (data.erro) {
            if (mensagemErro) { mensagemErro.textContent = data.erro; mensagemErro.style.display = 'block'; }
            if (btnLogin) { btnLogin.disabled = false; btnLogin.textContent = 'Entrar'; }
            return;
        }
        
        sessionStorage.setItem('adminAutenticado', 'true');
        sessionStorage.setItem('usuarioLogado', JSON.stringify({
            id: data.id, nome: data.nome, email: data.email,
            isMasterAdmin: data.isMasterAdmin || false
        }));
        window.location.href = 'admin.html';
    })
    .catch(function() {
        if (mensagemErro) { mensagemErro.textContent = 'Erro de conexão.'; mensagemErro.style.display = 'block'; }
        if (btnLogin) { btnLogin.disabled = false; btnLogin.textContent = 'Entrar'; }
    });
};

AuthManager.prototype.verificarAutenticacao = function() {
    if (!sessionStorage.getItem('adminAutenticado')) {
        window.location.href = 'login.html';
    }
};

AuthManager.prototype.exibirInfoUsuario = function() {
    var container = document.getElementById('usuarioInfo');
    if (!container) return;
    var dados = sessionStorage.getItem('usuarioLogado');
    if (!dados) return;
    try {
        var u = JSON.parse(dados);
        container.innerHTML = '<div class="usuario-logado-info"><img src="https://ui-avatars.com/api/?name=' + encodeURIComponent(u.nome) + '&size=40&background=6C5CE7&color=fff" class="usuario-logado-foto"><div><strong>' + u.nome + '</strong><span class="usuario-logado-tag">' + (u.isMasterAdmin ? '👑 Admin' : '✍️ Autor') + '</span></div></div>';
    } catch(e) {}
};

AuthManager.getUsuarioLogado = function() {
    var d = sessionStorage.getItem('usuarioLogado');
    return d ? JSON.parse(d) : null;
};

AuthManager.getNomeAutorLogado = function() {
    var u = AuthManager.getUsuarioLogado();
    return u ? u.nome : null;
};

AuthManager.isMasterAdmin = function() {
    var u = AuthManager.getUsuarioLogado();
    return u && u.isMasterAdmin === true;
};

AuthManager.logout = function() {
    fetch('/api/logout', { method: 'POST' });
    sessionStorage.clear();
    window.location.href = 'login.html';
};

document.addEventListener('DOMContentLoaded', function() { new AuthManager(); });