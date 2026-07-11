var AdminManager = function() {
    this.imagemBase64 = null;
    this.abaAtiva = 'publicar';
    this.isMaster = false;
    this.usuarioLogado = null;
    this.autorDados = null;
    this.modalOverlay = null;
    this.autorEmEdicao = null;
    this.artigoEmEdicao = null;
    this.init();
};

AdminManager.prototype.init = function() {
    this.verificarAutenticacao();
    this.verificarPermissao();
    this.carregarDadosUsuario();
    this.criarModal();
    this.setupForms();
    this.setupPreviewImagem();
    this.setupAbas();
    this.setupUserMenu();
    this.preencherAutorLogado();
    this.renderizarListaArtigos();
    this.renderizarConteudoAutores();
    this.exibirInfoUsuario();
    this.atualizarTextoAbas();
};

AdminManager.prototype.verificarAutenticacao = function() {
    if (!sessionStorage.getItem('adminAutenticado')) window.location.href = 'login.html';
};

AdminManager.prototype.verificarPermissao = function() {
    this.isMaster = AuthManager.isMasterAdmin();
    var d = sessionStorage.getItem('usuarioLogado');
    if (d) this.usuarioLogado = JSON.parse(d);
};

AdminManager.prototype.carregarDadosUsuario = function() {
    if (!this.usuarioLogado) return;
    var self = this;
    fetch('/api/meu-perfil', { credentials: 'include' })
        .then(r => r.json())
        .then(d => { if (d && !d.erro) { self.autorDados = d; self.exibirInfoUsuario(); self.setupUserMenu(); } })
        .catch(() => {});
};

AdminManager.prototype.atualizarTextoAbas = function() {
    var aba = document.getElementById('abaAutoresBtn');
    if (aba) aba.textContent = this.isMaster ? '👥 Gerenciar Autores' : '👤 Minha Conta';
};

AdminManager.prototype.criarModal = function() {
    var e = document.getElementById('modalAdmin');
    if (e) e.remove();
    this.modalOverlay = document.createElement('div');
    this.modalOverlay.id = 'modalAdmin';
    this.modalOverlay.className = 'modal-overlay-admin';
    this.modalOverlay.innerHTML = '<div class="modal-container-admin"><div class="modal-header-admin"><h2 id="modalAdminTitulo">✅ Sucesso!</h2><button class="modal-close-btn-admin" id="modalAdminCloseBtn">✕</button></div><div class="modal-body-admin"><div class="modal-icon-admin" id="modalAdminIcon">🎉</div><h3 id="modalAdminSubtitulo"></h3><p id="modalAdminMensagem"></p><div class="modal-info-admin" id="modalAdminInfo"></div><button class="modal-confirm-btn-admin" id="modalAdminConfirmBtn">Entendido</button></div></div>';
    document.body.appendChild(this.modalOverlay);
    var s = this;
    document.getElementById('modalAdminCloseBtn').addEventListener('click', () => s.fecharModal());
    document.getElementById('modalAdminConfirmBtn').addEventListener('click', () => s.fecharModal());
    this.modalOverlay.addEventListener('click', function(e) { if (e.target === s.modalOverlay) s.fecharModal(); });
};

AdminManager.prototype.mostrarModal = function(t, s, m, i, info) {
    document.getElementById('modalAdminTitulo').textContent = t;
    document.getElementById('modalAdminSubtitulo').textContent = s;
    document.getElementById('modalAdminMensagem').textContent = m;
    document.getElementById('modalAdminIcon').textContent = i || '🎉';
    document.getElementById('modalAdminInfo').innerHTML = info || '';
    this.modalOverlay.classList.add('visivel');
};

AdminManager.prototype.fecharModal = function() { this.modalOverlay.classList.remove('visivel'); };

AdminManager.prototype.setupUserMenu = function() {
    var btn = document.getElementById('adminUserMenuBtn'), dd = document.getElementById('adminUserDropdown'), arrow = document.getElementById('adminUserMenuArrow');
    if (!btn || !dd) return;
    if (this.autorDados) {
        document.getElementById('adminUserMenuAvatar').src = this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=32&background=6C5CE7&color=fff';
        document.getElementById('adminUserMenuName').textContent = (this.autorDados.nome || 'U').split(' ')[0];
        document.getElementById('adminDropdownAvatar').src = this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=50&background=6C5CE7&color=fff';
        document.getElementById('adminDropdownName').textContent = this.autorDados.nome || 'Usuário';
        document.getElementById('adminDropdownTag').textContent = this.isMaster ? '👑 Admin Master' : '✍️ Autor';
    }
    btn.onclick = function(e) { e.stopPropagation(); dd.classList.toggle('visible'); arrow.classList.toggle('open'); };
    document.addEventListener('click', function(e) { if (!btn.contains(e.target) && !dd.contains(e.target)) { dd.classList.remove('visible'); arrow.classList.remove('open'); } });
};

AdminManager.prototype.setupAbas = function() {
    var s = this;
    document.querySelectorAll('.admin-aba').forEach(function(a) {
        a.addEventListener('click', function() { s.trocarAba(this.getAttribute('data-aba')); });
    });
};

AdminManager.prototype.trocarAba = function(aba) {
    this.abaAtiva = aba;
    document.querySelectorAll('.admin-aba').forEach(a => a.classList.toggle('ativa', a.getAttribute('data-aba') === aba));
    document.getElementById('aba-publicar').style.display = 'none';
    document.getElementById('aba-autores-master').style.display = 'none';
    document.getElementById('aba-minha-conta').style.display = 'none';
    if (aba === 'publicar') document.getElementById('aba-publicar').style.display = 'block';
    else if (aba === 'autores') {
        if (this.isMaster) { document.getElementById('aba-autores-master').style.display = 'block'; this.renderizarListaAutores(); }
        else document.getElementById('aba-minha-conta').style.display = 'block';
    }
};

AdminManager.prototype.renderizarConteudoAutores = function() {
    document.getElementById('aba-autores-master').style.display = 'none';
    document.getElementById('aba-minha-conta').style.display = 'none';
};

AdminManager.prototype.setupForms = function() {
    var s = this;
    var f1 = document.getElementById('formArtigo');
    if (f1) f1.addEventListener('submit', function(e) { e.preventDefault(); s.publicarArtigo(); });
    var f2 = document.getElementById('formAutor');
    if (f2) f2.addEventListener('submit', function(e) { e.preventDefault(); s.cadastrarAutor(); });
    var f3 = document.getElementById('formMinhaConta');
    if (f3) {
        if (this.autorDados) {
            document.getElementById('minhaContaNome').value = this.autorDados.nome || '';
            document.getElementById('minhaContaEmail').value = this.autorDados.email || '';
            document.getElementById('minhaContaEspecialidade').value = this.autorDados.especialidade || '';
            document.getElementById('minhaContaBio').value = this.autorDados.bio || '';
        }
        f3.addEventListener('submit', function(e) { e.preventDefault(); s.atualizarMinhaConta(); });
    }
};

AdminManager.prototype.setupPreviewImagem = function() {
    var s = this;
    var inp = document.getElementById('imagemArquivo');
    if (inp) inp.addEventListener('change', function(e) { if (e.target.files && e.target.files[0]) s.processarImagem(e.target.files[0]); });
};

AdminManager.prototype.preencherAutorLogado = function() {
    var inp = document.getElementById('autor');
    if (!inp) return;
    var nome = AuthManager.getNomeAutorLogado();
    if (nome) { inp.value = nome; inp.readOnly = true; inp.style.background = '#f0f0ff'; inp.style.cursor = 'default'; }
};

AdminManager.prototype.exibirInfoUsuario = function() {
    var c = document.getElementById('usuarioInfo');
    if (!c || !this.autorDados) return;
    c.innerHTML = '<div class="usuario-logado-info"><img src="' + (this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=40&background=6C5CE7&color=fff') + '" class="usuario-logado-foto"><div><strong>' + this.autorDados.nome + '</strong><span class="usuario-logado-tag">' + (this.isMaster ? '👑 Admin' : '✍️ Autor') + '</span></div></div>';
};

AdminManager.prototype.processarImagem = function(arquivo) {
    if (!['image/jpeg','image/png','image/gif','image/webp'].includes(arquivo.type)) { alert('Formato não suportado.'); return; }
    if (arquivo.size > 5*1024*1024) { alert('Máximo 5MB.'); return; }
    var s = this;
    var reader = new FileReader();
    reader.onload = function(e) {
        s.imagemBase64 = e.target.result;
        var prev = document.getElementById('previewImagem');
        if (prev) { prev.innerHTML = '<img src="' + s.imagemBase64 + '"><small>✅ Imagem carregada</small>'; prev.style.display = 'block'; }
    };
    reader.readAsDataURL(arquivo);
};

// ==========================================
// ARTIGOS
// ==========================================

AdminManager.prototype.publicarArtigo = function() {
    if (this.artigoEmEdicao) { this.atualizarArtigo(); return; }
    
    var titulo = document.getElementById('titulo').value.trim();
    var palavras = document.getElementById('palavrasChave').value.split(',').map(k => k.trim()).filter(k => k);
    var conteudo = document.getElementById('conteudo').value.trim();
    var tipoImg = document.getElementById('tipoImagem').value;
    var urlImg = document.getElementById('imagemUrl');
    var fileImg = document.getElementById('imagemArquivo');
    if (!titulo || !palavras.length || !conteudo) { alert('Preencha todos os campos.'); return; }

    var formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('conteudo', conteudo);
    formData.append('palavrasChave', JSON.stringify(palavras));
    if (tipoImg === 'arquivo' && fileImg && fileImg.files && fileImg.files[0]) {
        formData.append('imagemFile', fileImg.files[0]);
    } else if (urlImg && urlImg.value.trim()) {
        formData.append('imagemUrl', urlImg.value.trim());
    }

    var s = this;
    fetch('/api/artigos', { method: 'POST', credentials: 'include', body: formData })
        .then(r => r.json())
        .then(d => {
            if (d.erro) { alert(d.erro); return; }
            s.mostrarModal('✅ Publicado!', 'Sucesso', 'Artigo #' + d.id, '📰');
            s.limparFormularioArtigo();
            s.renderizarListaArtigos();
        })
        .catch(() => alert('Erro ao publicar.'));
};

AdminManager.prototype.editarArtigo = function(id) {
    var s = this;
    fetch('/api/artigos/' + id, { credentials: 'include' })
        .then(r => r.json())
        .then(artigo => {
            if (!artigo || artigo.erro) return;
            s.artigoEmEdicao = artigo;
            
            document.getElementById('titulo').value = artigo.titulo || '';
            document.getElementById('palavrasChave').value = (artigo.palavrasChave || []).join(', ');
            document.getElementById('conteudo').value = artigo.conteudo || '';
            document.getElementById('imagemUrl').value = artigo.imagem || '';
            document.getElementById('tipoImagem').value = 'url';
            document.getElementById('grupoImagemUrl').style.display = 'block';
            document.getElementById('grupoImagemArquivo').style.display = 'none';
            
            var btn = document.querySelector('#formArtigo .btn-publicar');
            if (btn) btn.textContent = '💾 Atualizar Artigo';
            
            var form = document.getElementById('formArtigo');
            var cancelBtn = document.getElementById('cancelarEdicaoArtigoBtn');
            if (!cancelBtn) {
                cancelBtn = document.createElement('button');
                cancelBtn.id = 'cancelarEdicaoArtigoBtn';
                cancelBtn.type = 'button';
                cancelBtn.textContent = '❌ Cancelar Edição';
                cancelBtn.style.cssText = 'background:#6c757d;color:white;border:none;padding:0.8rem 2rem;border-radius:50px;font-size:1rem;cursor:pointer;width:100%;margin-top:0.5rem;';
                cancelBtn.onclick = function() { adminManager.cancelarEdicaoArtigo(); };
                form.appendChild(cancelBtn);
            }
            form.scrollIntoView({ behavior: 'smooth' });
            form.style.border = '2px solid var(--primary-color)';
            form.style.boxShadow = '0 0 20px rgba(108,92,231,0.3)';
        });
};

AdminManager.prototype.atualizarArtigo = function() {
    if (!this.artigoEmEdicao) return;
    var titulo = document.getElementById('titulo').value.trim();
    var palavras = document.getElementById('palavrasChave').value.split(',').map(k => k.trim()).filter(k => k);
    var conteudo = document.getElementById('conteudo').value.trim();
    var imagem = document.getElementById('imagemUrl').value.trim();
    if (!titulo || !palavras.length || !conteudo) { alert('Preencha todos os campos.'); return; }

    var s = this;
    fetch('/api/artigos/' + this.artigoEmEdicao.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ titulo, conteudo, imagem, palavrasChave: palavras })
    })
        .then(r => r.json())
        .then(() => {
            s.mostrarModal('✅ Atualizado!', 'Sucesso', '', '📰');
            s.cancelarEdicaoArtigo();
            s.renderizarListaArtigos();
        })
        .catch(() => alert('Erro ao atualizar.'));
};

AdminManager.prototype.cancelarEdicaoArtigo = function() {
    this.artigoEmEdicao = null;
    var form = document.getElementById('formArtigo');
    if (form) { form.reset(); form.style.border = ''; form.style.boxShadow = ''; this.preencherAutorLogado(); }
    var btn = document.querySelector('#formArtigo .btn-publicar');
    if (btn) btn.textContent = '📤 Publicar Artigo';
    var cb = document.getElementById('cancelarEdicaoArtigoBtn');
    if (cb) cb.remove();
    var prev = document.getElementById('previewImagem');
    if (prev) { prev.innerHTML = ''; prev.style.display = 'none'; }
    this.imagemBase64 = null;
};

AdminManager.prototype.excluirArtigo = function(id) {
    var s = this;
    if (!confirm('Excluir artigo?')) return;
    fetch('/api/artigos/' + id, { method: 'DELETE', credentials: 'include' })
        .then(() => { s.mostrarModal('🗑️ Excluído', '', '', '🗑️'); s.renderizarListaArtigos(); })
        .catch(() => alert('Erro.'));
};

AdminManager.prototype.limparFormularioArtigo = function() {
    var f = document.getElementById('formArtigo');
    if (f) { f.reset(); this.preencherAutorLogado(); }
    var p = document.getElementById('previewImagem');
    if (p) { p.innerHTML = ''; p.style.display = 'none'; }
    this.imagemBase64 = null;
    document.getElementById('tipoImagem').value = 'url';
    document.getElementById('grupoImagemUrl').style.display = 'block';
    document.getElementById('grupoImagemArquivo').style.display = 'none';
};

AdminManager.prototype.renderizarListaArtigos = function() {
    var c = document.getElementById('artigosExistentes');
    if (!c) return;
    c.innerHTML = '<div class="sem-dados"><p>⏳ Carregando...</p></div>';
    var s = this;
    fetch('/api/artigos', { credentials: 'include' })
        .then(r => r.json())
        .then(artigos => {
            if (!Array.isArray(artigos) || !artigos.length) { c.innerHTML = '<div class="sem-dados"><p>📭 Nenhum artigo.</p></div>'; return; }
            var nomeLogado = AuthManager.getNomeAutorLogado();
            var filtrados = s.isMaster ? artigos : artigos.filter(a => (a.autor_nome || a.autor) === nomeLogado);
            if (!filtrados.length) { c.innerHTML = '<div class="sem-dados"><p>📭 Nenhum artigo.</p></div>'; return; }
            c.innerHTML = filtrados.map(a => {
                var autorNome = a.autor_nome || a.autor || '';
                var podeEditar = s.isMaster || autorNome === nomeLogado;
                var palavras = a.palavrasChave || [];
                if (typeof palavras === 'string') palavras = palavras.split(',');
                var dataPub = a.dataPublicacao || a.data_publicacao || '';
                var botoes = '<div class="admin-item-actions">';
                if (podeEditar) botoes += '<button class="btn-editar" onclick="adminManager.editarArtigo(' + a.id + ')">✏️ Editar</button>';
                if (podeEditar) botoes += '<button class="btn-excluir" onclick="adminManager.excluirArtigo(' + a.id + ')">🗑️</button>';
                botoes += '</div>';
                return '<div class="admin-item"><div class="admin-item-info"><h3>' + a.titulo + '</h3><div class="admin-item-meta"><span>👤 ' + autorNome + '</span><span>📅 ' + new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR') + '</span><span>🆔 ' + a.id + '</span></div><div class="palavras-chave">' + palavras.map(k => '<span class="keyword-tag">' + (typeof k === 'string' ? k.trim() : '') + '</span>').join('') + '</div></div>' + botoes + '</div>';
            }).join('');
        })
        .catch(() => { c.innerHTML = '<div class="sem-dados"><p>❌ Erro.</p></div>'; });
};

// ==========================================
// AUTORES
// ==========================================

AdminManager.prototype.cadastrarAutor = function() {
    if (this.autorEmEdicao) { this.salvarEdicaoAutor(); return; }
    var nome = document.getElementById('autorNome').value.trim();
    var email = document.getElementById('autorEmail').value.trim();
    var senha = document.getElementById('autorSenha').value.trim();
    var esp = document.getElementById('autorEspecialidade').value.trim();
    var bio = document.getElementById('autorBio').value.trim();
    var fotoInp = document.getElementById('autorFoto');
    if (!nome || !email || !senha || senha.length < 4) { alert('Preencha todos os campos.'); return; }
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    formData.append('senha', senha);
    if (esp) formData.append('especialidade', esp);
    if (bio) formData.append('bio', bio);
    if (fotoInp && fotoInp.files && fotoInp.files[0]) formData.append('fotoFile', fotoInp.files[0]);
    var s = this;
    fetch('/api/autores', { method: 'POST', credentials: 'include', body: formData })
        .then(r => r.json())
        .then(d => {
            if (d.erro) { alert(d.erro); return; }
            s.mostrarModal('✅ Cadastrado!', 'Sucesso', nome, '👤');
            document.getElementById('formAutor').reset();
            s.renderizarListaAutores();
        })
        .catch(() => alert('Erro.'));
};

AdminManager.prototype.editarAutor = function(id) {
    var s = this;
    console.log('🔍 Editando autor ID:', id);
    
    fetch('/api/autores/' + id, { credentials: 'include' })
        .then(function(r) { 
            console.log('📡 Status:', r.status);
            if (!r.ok) throw new Error('Erro ' + r.status);
            return r.json(); 
        })
        .then(function(autor) {
            console.log('✅ Autor carregado:', autor.nome);
            
            if (!autor || autor.erro) {
                alert('Autor não encontrado.');
                return;
            }
            
            s.autorEmEdicao = autor;
            
            document.getElementById('autorNome').value = autor.nome || '';
            document.getElementById('autorEmail').value = autor.email || '';
            document.getElementById('autorSenha').value = '';
            document.getElementById('autorSenha').placeholder = 'Deixe em branco para manter';
            document.getElementById('autorSenha').required = false;
            document.getElementById('autorEspecialidade').value = autor.especialidade || '';
            document.getElementById('autorBio').value = autor.bio || '';
            
            var btn = document.querySelector('#formAutor .btn-publicar');
            if (btn) btn.textContent = '💾 Salvar Alterações';
            
            var form = document.getElementById('formAutor');
            var cancelBtn = document.getElementById('cancelarEdicaoBtn');
            if (!cancelBtn) {
                cancelBtn = document.createElement('button');
                cancelBtn.id = 'cancelarEdicaoBtn';
                cancelBtn.type = 'button';
                cancelBtn.textContent = '❌ Cancelar';
                cancelBtn.style.cssText = 'background:#6c757d;color:white;border:none;padding:0.8rem 2rem;border-radius:50px;font-size:1rem;cursor:pointer;width:100%;margin-top:0.5rem;';
                cancelBtn.onclick = function() { adminManager.cancelarEdicao(); };
                form.appendChild(cancelBtn);
            }
            
            form.scrollIntoView({ behavior: 'smooth' });
            form.style.border = '2px solid var(--primary-color)';
            form.style.boxShadow = '0 0 20px rgba(108,92,231,0.3)';
        })
        .catch(function(error) {
            console.error('❌ Erro ao carregar autor:', error);
            alert('Erro ao carregar autor. Verifique o console.');
        });
};

AdminManager.prototype.salvarEdicaoAutor = function() {
    if (!this.autorEmEdicao) return;
    var nome = document.getElementById('autorNome').value.trim();
    var email = document.getElementById('autorEmail').value.trim();
    var senha = document.getElementById('autorSenha').value.trim();
    var esp = document.getElementById('autorEspecialidade').value.trim();
    var bio = document.getElementById('autorBio').value.trim();
    var fotoInp = document.getElementById('autorFoto');
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    if (senha) formData.append('senha', senha);
    if (esp) formData.append('especialidade', esp);
    if (bio) formData.append('bio', bio);
    if (fotoInp && fotoInp.files && fotoInp.files[0]) formData.append('fotoFile', fotoInp.files[0]);
    var s = this;
    fetch('/api/autores/' + this.autorEmEdicao.id, { method: 'PUT', credentials: 'include', body: formData })
        .then(() => { s.mostrarModal('✅ Atualizado!', '', '', '👤'); s.cancelarEdicao(); document.getElementById('formAutor').reset(); s.renderizarListaAutores(); })
        .catch(() => alert('Erro.'));
};

AdminManager.prototype.cancelarEdicao = function() { this.autorEmEdicao = null; this.resetFormAutor(); };

AdminManager.prototype.resetFormAutor = function() {
    var f = document.getElementById('formAutor');
    if (f) { f.reset(); f.style.border = ''; }
    document.getElementById('autorSenha').required = true;
    document.getElementById('autorSenha').placeholder = 'Senha';
    var btn = document.querySelector('#formAutor .btn-publicar');
    if (btn) btn.textContent = '✅ Cadastrar Autor';
    var cb = document.getElementById('cancelarEdicaoBtn');
    if (cb) cb.remove();
};

AdminManager.prototype.excluirAutor = function(id) {
    if (!confirm('Remover autor?')) return;
    var s = this;
    fetch('/api/autores/' + id, { method: 'DELETE', credentials: 'include' })
        .then(() => { s.mostrarModal('🗑️ Removido', '', '', '🗑️'); s.renderizarListaAutores(); })
        .catch(() => alert('Erro.'));
};

AdminManager.prototype.renderizarListaAutores = function() {
    var c = document.getElementById('autoresExistentes');
    if (!c) return;
    c.innerHTML = '<div class="sem-dados"><p>⏳ Carregando...</p></div>';
    var s = this;
    fetch('/api/autores', { credentials: 'include' })
        .then(r => r.json())
        .then(autores => {
            if (!Array.isArray(autores) || !autores.length) { c.innerHTML = '<div class="sem-dados"><p>📭 Nenhum autor.</p></div>'; return; }
            c.innerHTML = autores.map(a => {
                var isMaster = a.isMasterAdmin || a.is_master_admin;
                var btns = !isMaster ? '<div class="admin-item-actions"><button class="btn-editar" onclick="adminManager.editarAutor(' + a.id + ')">✏️ Editar</button><button class="btn-excluir" onclick="adminManager.excluirAutor(' + a.id + ')">🗑️</button></div>' : '<span style="color:#6C5CE7;font-weight:600;">👑 Master</span>';
                return '<div class="admin-item"><div class="admin-item-autor-info"><img src="' + (a.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(a.nome) + '&size=45&background=6C5CE7&color=fff') + '" class="admin-item-avatar"><div class="admin-item-info"><h3>' + a.nome + ' ' + (isMaster ? '👑' : '') + '</h3><p style="font-size:0.85rem;color:#666;margin:0;">' + a.email + ' | ' + (a.especialidade || 'Sem especialidade') + '</p></div></div>' + btns + '</div>';
            }).join('');
        })
        .catch(() => { c.innerHTML = '<div class="sem-dados"><p>❌ Erro.</p></div>'; });
};

AdminManager.prototype.atualizarMinhaConta = function() {
    if (!this.usuarioLogado) return;
    var nome = document.getElementById('minhaContaNome').value.trim();
    var email = document.getElementById('minhaContaEmail').value.trim();
    var senha = document.getElementById('minhaContaSenha').value.trim();
    var esp = document.getElementById('minhaContaEspecialidade').value.trim();
    var bio = document.getElementById('minhaContaBio').value.trim();
    var fotoInp = document.getElementById('minhaContaFoto');
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    if (senha) formData.append('senha', senha);
    if (esp) formData.append('especialidade', esp);
    if (bio) formData.append('bio', bio);
    if (fotoInp && fotoInp.files && fotoInp.files[0]) formData.append('fotoFile', fotoInp.files[0]);
    var s = this;
    fetch('/api/meu-perfil', { method: 'PUT', credentials: 'include', body: formData })
        .then(() => {
            s.usuarioLogado.nome = nome;
            sessionStorage.setItem('usuarioLogado', JSON.stringify(s.usuarioLogado));
            s.carregarDadosUsuario();
            s.preencherAutorLogado();
            s.mostrarModal('✅ Atualizado!', '', '', '👤');
        })
        .catch(() => alert('Erro.'));
};

function toggleTipoImagem() {
    var t = document.getElementById('tipoImagem').value;
    document.getElementById('grupoImagemUrl').style.display = t === 'url' ? 'block' : 'none';
    document.getElementById('grupoImagemArquivo').style.display = t === 'arquivo' ? 'block' : 'none';
}

var adminManager;
document.addEventListener('DOMContentLoaded', function() { adminManager = new AdminManager(); });