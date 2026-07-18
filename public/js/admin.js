/**
 * Gerenciador do Painel Administrativo - BlogSocial
 * 
 * Esta classe gerencia todas as funcionalidades do painel administrativo:
 * - Publicação, edição e exclusão de artigos
 * - Gerenciamento de autores (apenas para admin master)
 * - Gerenciamento de perfil do usuário logado
 * - Upload e preview de imagens
 * - Sistema de abas de navegação
 * - Modal de confirmação para ações
 * - Menu de usuário responsivo (desktop/mobile)
 */
var AdminManager = function() {
    // Armazena a imagem em base64 para preview antes do upload
    this.imagemBase64 = null;
    
    // Controla qual aba está ativa no painel
    this.abaAtiva = 'publicar';
    
    // Indica se o usuário logado é administrador master
    this.isMaster = false;
    
    // Dados do usuário logado na sessão
    this.usuarioLogado = null;
    
    // Dados completos do autor (incluindo foto, bio, etc.)
    this.autorDados = null;
    
    // Referência ao elemento do modal de confirmação
    this.modalOverlay = null;
    
    // Armazena o autor que está sendo editado (null = novo cadastro)
    this.autorEmEdicao = null;
    
    // Armazena o artigo que está sendo editado (null = nova publicação)
    this.artigoEmEdicao = null;
    
    this.init();
};

/**
 * Inicializa o painel administrativo
 * Verifica autenticação, carrega dados e configura eventos
 */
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

/**
 * Verifica se o usuário está autenticado
 * Redireciona para o login se não estiver
 */
AdminManager.prototype.verificarAutenticacao = function() {
    if (!sessionStorage.getItem('adminAutenticado')) {
        window.location.href = '/login';
    }
};

/**
 * Verifica o nível de permissão do usuário (master ou autor comum)
 */
AdminManager.prototype.verificarPermissao = function() {
    this.isMaster = AuthManager.isMasterAdmin();
    var dados = sessionStorage.getItem('usuarioLogado');
    if (dados) {
        this.usuarioLogado = JSON.parse(dados);
    }
};

/**
 * Busca os dados completos do perfil do usuário na API
 */
AdminManager.prototype.carregarDadosUsuario = function() {
    if (!this.usuarioLogado) return;
    
    var self = this;
    fetch('/api/meu-perfil', { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(dados) {
            if (dados && !dados.erro) {
                self.autorDados = dados;
                self.exibirInfoUsuario();
                self.setupUserMenu();
            }
        })
        .catch(function() {
            // Silenciosamente ignora erros de rede
        });
};

/**
 * Atualiza o texto da aba de autores baseado no nível de permissão
 */
AdminManager.prototype.atualizarTextoAbas = function() {
    var aba = document.getElementById('abaAutoresBtn');
    if (aba) {
        aba.textContent = this.isMaster ? '👥 Gerenciar Autores' : '👤 Minha Conta';
    }
};

/**
 * Cria o elemento do modal de confirmação e adiciona ao DOM
 */
AdminManager.prototype.criarModal = function() {
    // Remove modal existente se houver
    var existente = document.getElementById('modalAdmin');
    if (existente) existente.remove();
    
    this.modalOverlay = document.createElement('div');
    this.modalOverlay.id = 'modalAdmin';
    this.modalOverlay.className = 'modal-overlay-admin';
    this.modalOverlay.innerHTML = 
        '<div class="modal-container-admin">' +
            '<div class="modal-header-admin">' +
                '<h2 id="modalAdminTitulo">✅ Sucesso!</h2>' +
                '<button class="modal-close-btn-admin" id="modalAdminCloseBtn">✕</button>' +
            '</div>' +
            '<div class="modal-body-admin">' +
                '<div class="modal-icon-admin" id="modalAdminIcon">🎉</div>' +
                '<h3 id="modalAdminSubtitulo"></h3>' +
                '<p id="modalAdminMensagem"></p>' +
                '<div class="modal-info-admin" id="modalAdminInfo"></div>' +
                '<button class="modal-confirm-btn-admin" id="modalAdminConfirmBtn">Entendido</button>' +
            '</div>' +
        '</div>';
    
    document.body.appendChild(this.modalOverlay);
    
    var self = this;
    document.getElementById('modalAdminCloseBtn').addEventListener('click', function() {
        self.fecharModal();
    });
    document.getElementById('modalAdminConfirmBtn').addEventListener('click', function() {
        self.fecharModal();
    });
    this.modalOverlay.addEventListener('click', function(e) {
        if (e.target === self.modalOverlay) self.fecharModal();
    });
};

/**
 * Exibe o modal de confirmação com mensagem personalizada
 * @param {string} titulo - Título do modal
 * @param {string} subtitulo - Subtítulo
 * @param {string} mensagem - Mensagem principal
 * @param {string} icone - Emoji do ícone
 * @param {string} info - HTML adicional de informações
 */
AdminManager.prototype.mostrarModal = function(titulo, subtitulo, mensagem, icone, info) {
    document.getElementById('modalAdminTitulo').textContent = titulo;
    document.getElementById('modalAdminSubtitulo').textContent = subtitulo;
    document.getElementById('modalAdminMensagem').textContent = mensagem;
    document.getElementById('modalAdminIcon').textContent = icone || '🎉';
    document.getElementById('modalAdminInfo').innerHTML = info || '';
    this.modalOverlay.classList.add('visivel');
};

/**
 * Fecha o modal de confirmação
 */
AdminManager.prototype.fecharModal = function() {
    this.modalOverlay.classList.remove('visivel');
};

/**
 * Configura o menu de usuário mobile com dropdown
 */
AdminManager.prototype.setupUserMenu = function() {
    var btn = document.getElementById('adminUserMenuBtn');
    var dropdown = document.getElementById('adminUserDropdown');
    var arrow = document.getElementById('adminUserMenuArrow');
    
    if (!btn || !dropdown) return;
    
    if (this.autorDados) {
        document.getElementById('adminUserMenuAvatar').src = this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=32&background=6C5CE7&color=fff';
        document.getElementById('adminUserMenuName').textContent = (this.autorDados.nome || 'U').split(' ')[0];
        document.getElementById('adminDropdownAvatar').src = this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=50&background=6C5CE7&color=fff';
        document.getElementById('adminDropdownName').textContent = this.autorDados.nome || 'Usuário';
        document.getElementById('adminDropdownTag').textContent = this.isMaster ? '👑 Admin Master' : '✍️ Autor';
    }
    
    btn.onclick = function(e) {
        e.stopPropagation();
        dropdown.classList.toggle('visible');
        arrow.classList.toggle('open');
    };
    
    document.addEventListener('click', function(e) {
        if (!btn.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.remove('visible');
            arrow.classList.remove('open');
        }
    });
};

/**
 * Configura a navegação por abas no painel
 */
AdminManager.prototype.setupAbas = function() {
    var self = this;
    document.querySelectorAll('.admin-aba').forEach(function(aba) {
        aba.addEventListener('click', function() {
            self.trocarAba(this.getAttribute('data-aba'));
        });
    });
};

/**
 * Alterna entre as abas do painel administrativo
 * @param {string} aba - Identificador da aba ('publicar', 'autores')
 */
AdminManager.prototype.trocarAba = function(aba) {
    this.abaAtiva = aba;
    
    // Atualiza classes ativas nos botões
    document.querySelectorAll('.admin-aba').forEach(function(a) {
        a.classList.toggle('ativa', a.getAttribute('data-aba') === aba);
    });
    
    // Esconde todas as abas
    document.getElementById('aba-publicar').style.display = 'none';
    document.getElementById('aba-autores-master').style.display = 'none';
    document.getElementById('aba-minha-conta').style.display = 'none';
    
    // Mostra apenas a aba selecionada
    if (aba === 'publicar') {
        document.getElementById('aba-publicar').style.display = 'block';
    } else if (aba === 'autores') {
        if (this.isMaster) {
            document.getElementById('aba-autores-master').style.display = 'block';
            this.renderizarListaAutores();
        } else {
            document.getElementById('aba-minha-conta').style.display = 'block';
        }
    }
};

/**
 * Configura os formulários de artigo, autor e perfil
 */
AdminManager.prototype.setupForms = function() {
    var self = this;
    
    // Formulário de artigo (publicar/editar)
    var formArtigo = document.getElementById('formArtigo');
    if (formArtigo) {
        formArtigo.addEventListener('submit', function(e) {
            e.preventDefault();
            self.publicarArtigo();
        });
    }
    
    // Formulário de cadastro de autor (apenas master)
    var formAutor = document.getElementById('formAutor');
    if (formAutor) {
        formAutor.addEventListener('submit', function(e) {
            e.preventDefault();
            self.cadastrarAutor();
        });
    }
    
    // Formulário de edição do próprio perfil
    var formMinhaConta = document.getElementById('formMinhaConta');
    if (formMinhaConta) {
        if (this.autorDados) {
            document.getElementById('minhaContaNome').value = this.autorDados.nome || '';
            document.getElementById('minhaContaEmail').value = this.autorDados.email || '';
            document.getElementById('minhaContaEspecialidade').value = this.autorDados.especialidade || '';
            document.getElementById('minhaContaBio').value = this.autorDados.bio || '';
        }
        formMinhaConta.addEventListener('submit', function(e) {
            e.preventDefault();
            self.atualizarMinhaConta();
        });
    }
};

/**
 * Configura o preview de imagem ao selecionar um arquivo
 */
AdminManager.prototype.setupPreviewImagem = function() {
    var self = this;
    var inputFile = document.getElementById('imagemArquivo');
    if (inputFile) {
        inputFile.addEventListener('change', function(e) {
            if (e.target.files && e.target.files[0]) {
                self.processarImagem(e.target.files[0]);
            }
        });
    }
};

/**
 * Preenche automaticamente o campo de autor com o nome do usuário logado
 */
AdminManager.prototype.preencherAutorLogado = function() {
    var inputAutor = document.getElementById('autor');
    if (!inputAutor) return;
    
    var nome = AuthManager.getNomeAutorLogado();
    if (nome) {
        inputAutor.value = nome;
        inputAutor.readOnly = true;
        inputAutor.style.background = '#f0f0ff';
        inputAutor.style.cursor = 'default';
    }
};

/**
 * Exibe as informações do usuário logado no header
 */
AdminManager.prototype.exibirInfoUsuario = function() {
    var container = document.getElementById('usuarioInfo');
    if (!container || !this.autorDados) return;
    
    container.innerHTML = 
        '<div class="usuario-logado-info">' +
            '<img src="' + (this.autorDados.foto || 'https://ui-avatars.com/api/?name=U&size=40&background=6C5CE7&color=fff') + '" class="usuario-logado-foto">' +
            '<div>' +
                '<strong>' + this.autorDados.nome + '</strong>' +
                '<span class="usuario-logado-tag">' + (this.isMaster ? '👑 Admin' : '✍️ Autor') + '</span>' +
            '</div>' +
        '</div>';
};

/**
 * Processa uma imagem selecionada para preview
 * Valida formato e tamanho do arquivo
 * @param {File} arquivo - Arquivo de imagem selecionado
 */
AdminManager.prototype.processarImagem = function(arquivo) {
    // Valida o formato da imagem
    var formatosPermitidos = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!formatosPermitidos.includes(arquivo.type)) {
        alert('Formato não suportado. Use JPG, PNG, GIF ou WebP.');
        return;
    }
    
    // Valida o tamanho (máximo 5MB)
    if (arquivo.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
    }
    
    var self = this;
    var reader = new FileReader();
    
    reader.onload = function(e) {
        self.imagemBase64 = e.target.result;
        var preview = document.getElementById('previewImagem');
        if (preview) {
            preview.innerHTML = '<img src="' + self.imagemBase64 + '"><small>✅ Imagem carregada</small>';
            preview.style.display = 'block';
        }
    };
    
    reader.readAsDataURL(arquivo);
};

// ==========================================
// GERENCIAMENTO DE ARTIGOS
// ==========================================

/**
 * Publica um novo artigo ou atualiza um existente
 * Envia os dados para a API via fetch
 */
AdminManager.prototype.publicarArtigo = function() {
    // Se estiver editando, chama o método de atualização
    if (this.artigoEmEdicao) {
        this.atualizarArtigo();
        return;
    }
    
    // Obtém os valores do formulário
    var titulo = document.getElementById('titulo').value.trim();
    var palavras = document.getElementById('palavrasChave').value
        .split(',')
        .map(function(k) { return k.trim(); })
        .filter(function(k) { return k; });
    var conteudo = document.getElementById('conteudo').value.trim();
    var tipoImg = document.getElementById('tipoImagem').value;
    var urlImg = document.getElementById('imagemUrl');
    var fileImg = document.getElementById('imagemArquivo');
    
    // Validação básica
    if (!titulo || !palavras.length || !conteudo) {
        alert('Preencha todos os campos obrigatórios.');
        return;
    }
    
    // Prepara o FormData para envio (suporta upload de arquivo)
    var formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('conteudo', conteudo);
    formData.append('palavrasChave', JSON.stringify(palavras));
    
    // Adiciona imagem (arquivo ou URL)
    if (tipoImg === 'arquivo' && fileImg && fileImg.files && fileImg.files[0]) {
        formData.append('imagemFile', fileImg.files[0]);
    } else if (urlImg && urlImg.value.trim()) {
        formData.append('imagemUrl', urlImg.value.trim());
    }
    
    var self = this;
    fetch('/api/artigos', {
        method: 'POST',
        credentials: 'include',
        body: formData
    })
        .then(function(r) { return r.json(); })
        .then(function(dados) {
            if (dados.erro) {
                alert(dados.erro);
                return;
            }
            self.mostrarModal('✅ Publicado!', 'Sucesso', 'Artigo #' + dados.id + ' publicado com sucesso.', '📰');
            self.limparFormularioArtigo();
            self.renderizarListaArtigos();
        })
        .catch(function() {
            alert('Erro ao publicar artigo. Verifique sua conexão.');
        });
};

/**
 * Carrega um artigo para edição
 * Preenche o formulário com os dados existentes
 * @param {number} id - ID do artigo a ser editado
 */
AdminManager.prototype.editarArtigo = function(id) {
    var self = this;
    fetch('/api/artigos/' + id, { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(artigo) {
            if (!artigo || artigo.erro) return;
            
            self.artigoEmEdicao = artigo;
            
            // Preenche o formulário com os dados do artigo
            document.getElementById('titulo').value = artigo.titulo || '';
            document.getElementById('palavrasChave').value = (artigo.palavrasChave || []).join(', ');
            document.getElementById('conteudo').value = artigo.conteudo || '';
            document.getElementById('imagemUrl').value = artigo.imagem || '';
            document.getElementById('tipoImagem').value = 'url';
            document.getElementById('grupoImagemUrl').style.display = 'block';
            document.getElementById('grupoImagemArquivo').style.display = 'none';
            
            // Muda o texto do botão
            var btn = document.querySelector('#formArtigo .btn-publicar');
            if (btn) btn.textContent = '💾 Atualizar Artigo';
            
            // Adiciona botão de cancelar edição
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
            
            // Destaca o formulário visualmente
            form.scrollIntoView({ behavior: 'smooth' });
            form.style.border = '2px solid var(--primary-color)';
            form.style.boxShadow = '0 0 20px rgba(108,92,231,0.3)';
        });
};

/**
 * Atualiza um artigo existente com os dados do formulário
 */
AdminManager.prototype.atualizarArtigo = function() {
    if (!this.artigoEmEdicao) return;
    
    var titulo = document.getElementById('titulo').value.trim();
    var palavras = document.getElementById('palavrasChave').value
        .split(',')
        .map(function(k) { return k.trim(); })
        .filter(function(k) { return k; });
    var conteudo = document.getElementById('conteudo').value.trim();
    var imagem = document.getElementById('imagemUrl').value.trim();
    
    if (!titulo || !palavras.length || !conteudo) {
        alert('Preencha todos os campos obrigatórios.');
        return;
    }
    
    var self = this;
    fetch('/api/artigos/' + this.artigoEmEdicao.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
            titulo: titulo,
            conteudo: conteudo,
            imagem: imagem,
            palavrasChave: palavras
        })
    })
        .then(function(r) { return r.json(); })
        .then(function() {
            self.mostrarModal('✅ Atualizado!', 'Sucesso', 'Artigo atualizado com sucesso.', '📰');
            self.cancelarEdicaoArtigo();
            self.renderizarListaArtigos();
        })
        .catch(function() {
            alert('Erro ao atualizar artigo.');
        });
};

/**
 * Cancela o modo de edição de artigo e restaura o formulário
 */
AdminManager.prototype.cancelarEdicaoArtigo = function() {
    this.artigoEmEdicao = null;
    
    var form = document.getElementById('formArtigo');
    if (form) {
        form.reset();
        form.style.border = '';
        form.style.boxShadow = '';
        this.preencherAutorLogado();
    }
    
    var btn = document.querySelector('#formArtigo .btn-publicar');
    if (btn) btn.textContent = '📤 Publicar Artigo';
    
    var cancelBtn = document.getElementById('cancelarEdicaoArtigoBtn');
    if (cancelBtn) cancelBtn.remove();
    
    var preview = document.getElementById('previewImagem');
    if (preview) {
        preview.innerHTML = '';
        preview.style.display = 'none';
    }
    
    this.imagemBase64 = null;
};

/**
 * Exclui um artigo após confirmação do usuário
 * @param {number} id - ID do artigo a ser excluído
 */
AdminManager.prototype.excluirArtigo = function(id) {
    if (!confirm('Tem certeza que deseja excluir este artigo? Esta ação não pode ser desfeita.')) return;
    
    var self = this;
    fetch('/api/artigos/' + id, {
        method: 'DELETE',
        credentials: 'include'
    })
        .then(function() {
            self.mostrarModal('🗑️ Excluído', '', 'Artigo removido com sucesso.', '🗑️');
            self.renderizarListaArtigos();
        })
        .catch(function() {
            alert('Erro ao excluir artigo.');
        });
};

/**
 * Limpa o formulário de artigo para uma nova publicação
 */
AdminManager.prototype.limparFormularioArtigo = function() {
    var form = document.getElementById('formArtigo');
    if (form) {
        form.reset();
        this.preencherAutorLogado();
    }
    
    var preview = document.getElementById('previewImagem');
    if (preview) {
        preview.innerHTML = '';
        preview.style.display = 'none';
    }
    
    this.imagemBase64 = null;
    
    document.getElementById('tipoImagem').value = 'url';
    document.getElementById('grupoImagemUrl').style.display = 'block';
    document.getElementById('grupoImagemArquivo').style.display = 'none';
};

/**
 * Renderiza a lista de artigos publicados
 * Filtra por autor se não for admin master
 */
AdminManager.prototype.renderizarListaArtigos = function() {
    var container = document.getElementById('artigosExistentes');
    if (!container) return;
    
    container.innerHTML = '<div class="sem-dados"><p>⏳ Carregando artigos...</p></div>';
    
    var self = this;
    fetch('/api/artigos', { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(artigos) {
            if (!Array.isArray(artigos) || !artigos.length) {
                container.innerHTML = '<div class="sem-dados"><p>📭 Nenhum artigo publicado ainda.</p></div>';
                return;
            }
            
            var nomeLogado = AuthManager.getNomeAutorLogado();
            
            // Filtra artigos: master vê todos, autor vê apenas os seus
            var filtrados = self.isMaster 
                ? artigos 
                : artigos.filter(function(a) {
                    return (a.autor_nome || a.autor) === nomeLogado;
                });
            
            if (!filtrados.length) {
                container.innerHTML = '<div class="sem-dados"><p>📭 Nenhum artigo encontrado.</p></div>';
                return;
            }
            
            // Renderiza cada artigo como um item da lista
            container.innerHTML = filtrados.map(function(artigo) {
                var autorNome = artigo.autor_nome || artigo.autor || '';
                var podeEditar = self.isMaster || autorNome === nomeLogado;
                var palavras = artigo.palavrasChave || [];
                
                if (typeof palavras === 'string') {
                    palavras = palavras.split(',');
                }
                
                var dataPub = artigo.dataPublicacao || artigo.data_publicacao || '';
                var dataFormatada = new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR');
                
                var botoes = '<div class="admin-item-actions">';
                if (podeEditar) {
                    botoes += '<button class="btn-editar" onclick="adminManager.editarArtigo(' + artigo.id + ')">✏️ Editar</button>';
                    botoes += '<button class="btn-excluir" onclick="adminManager.excluirArtigo(' + artigo.id + ')">🗑️</button>';
                }
                botoes += '</div>';
                
                return '<div class="admin-item">' +
                    '<div class="admin-item-info">' +
                        '<h3>' + artigo.titulo + '</h3>' +
                        '<div class="admin-item-meta">' +
                            '<span>👤 ' + autorNome + '</span>' +
                            '<span>📅 ' + dataFormatada + '</span>' +
                            '<span>🆔 #' + artigo.id + '</span>' +
                        '</div>' +
                        '<div class="palavras-chave">' +
                            palavras.map(function(k) {
                                return '<span class="keyword-tag">' + (typeof k === 'string' ? k.trim() : '') + '</span>';
                            }).join('') +
                        '</div>' +
                    '</div>' +
                    botoes +
                '</div>';
            }).join('');
        })
        .catch(function() {
            container.innerHTML = '<div class="sem-dados"><p>❌ Erro ao carregar artigos.</p></div>';
        });
};

// ==========================================
// GERENCIAMENTO DE AUTORES
// ==========================================

/**
 * Cadastra um novo autor ou salva edição de autor existente
 */
AdminManager.prototype.cadastrarAutor = function() {
    if (this.autorEmEdicao) {
        this.salvarEdicaoAutor();
        return;
    }
    
    var nome = document.getElementById('autorNome').value.trim();
    var email = document.getElementById('autorEmail').value.trim();
    var senha = document.getElementById('autorSenha').value.trim();
    var especialidade = document.getElementById('autorEspecialidade').value.trim();
    var bio = document.getElementById('autorBio').value.trim();
    var fotoInput = document.getElementById('autorFoto');
    
    if (!nome || !email || !senha || senha.length < 4) {
        alert('Preencha todos os campos obrigatórios. A senha deve ter no mínimo 4 caracteres.');
        return;
    }
    
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    formData.append('senha', senha);
    if (especialidade) formData.append('especialidade', especialidade);
    if (bio) formData.append('bio', bio);
    if (fotoInput && fotoInput.files && fotoInput.files[0]) {
        formData.append('fotoFile', fotoInput.files[0]);
    }
    
    var self = this;
    fetch('/api/autores', {
        method: 'POST',
        credentials: 'include',
        body: formData
    })
        .then(function(r) { return r.json(); })
        .then(function(dados) {
            if (dados.erro) {
                alert(dados.erro);
                return;
            }
            self.mostrarModal('✅ Cadastrado!', 'Sucesso', nome + ' foi cadastrado com sucesso.', '👤');
            document.getElementById('formAutor').reset();
            self.renderizarListaAutores();
        })
        .catch(function() {
            alert('Erro ao cadastrar autor.');
        });
};

/**
 * Carrega os dados de um autor para edição
 * @param {number} id - ID do autor
 */
AdminManager.prototype.editarAutor = function(id) {
    var self = this;
    
    fetch('/api/autores/' + id, { credentials: 'include' })
        .then(function(r) {
            if (!r.ok) throw new Error('Erro ' + r.status);
            return r.json();
        })
        .then(function(autor) {
            if (!autor || autor.erro) {
                alert('Autor não encontrado.');
                return;
            }
            
            self.autorEmEdicao = autor;
            
            // Preenche o formulário com dados do autor
            document.getElementById('autorNome').value = autor.nome || '';
            document.getElementById('autorEmail').value = autor.email || '';
            document.getElementById('autorSenha').value = '';
            document.getElementById('autorSenha').placeholder = 'Deixe em branco para manter a senha atual';
            document.getElementById('autorSenha').required = false;
            document.getElementById('autorEspecialidade').value = autor.especialidade || '';
            document.getElementById('autorBio').value = autor.bio || '';
            
            // Altera o botão
            var btn = document.querySelector('#formAutor .btn-publicar');
            if (btn) btn.textContent = '💾 Salvar Alterações';
            
            // Adiciona botão cancelar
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
            console.error('Erro ao carregar autor:', error);
            alert('Erro ao carregar dados do autor.');
        });
};

/**
 * Salva as alterações de um autor em edição
 */
AdminManager.prototype.salvarEdicaoAutor = function() {
    if (!this.autorEmEdicao) return;
    
    var nome = document.getElementById('autorNome').value.trim();
    var email = document.getElementById('autorEmail').value.trim();
    var senha = document.getElementById('autorSenha').value.trim();
    var especialidade = document.getElementById('autorEspecialidade').value.trim();
    var bio = document.getElementById('autorBio').value.trim();
    var fotoInput = document.getElementById('autorFoto');
    
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    if (senha) formData.append('senha', senha);
    if (especialidade) formData.append('especialidade', especialidade);
    if (bio) formData.append('bio', bio);
    if (fotoInput && fotoInput.files && fotoInput.files[0]) {
        formData.append('fotoFile', fotoInput.files[0]);
    }
    
    var self = this;
    fetch('/api/autores/' + this.autorEmEdicao.id, {
        method: 'PUT',
        credentials: 'include',
        body: formData
    })
        .then(function() {
            self.mostrarModal('✅ Atualizado!', '', 'Dados do autor atualizados com sucesso.', '👤');
            self.cancelarEdicao();
            document.getElementById('formAutor').reset();
            self.renderizarListaAutores();
        })
        .catch(function() {
            alert('Erro ao atualizar autor.');
        });
};

/**
 * Cancela o modo de edição de autor
 */
AdminManager.prototype.cancelarEdicao = function() {
    this.autorEmEdicao = null;
    this.resetFormAutor();
};

/**
 * Restaura o formulário de autor para o estado inicial
 */
AdminManager.prototype.resetFormAutor = function() {
    var form = document.getElementById('formAutor');
    if (form) {
        form.reset();
        form.style.border = '';
    }
    
    document.getElementById('autorSenha').required = true;
    document.getElementById('autorSenha').placeholder = 'Senha';
    
    var btn = document.querySelector('#formAutor .btn-publicar');
    if (btn) btn.textContent = '✅ Cadastrar Autor';
    
    var cancelBtn = document.getElementById('cancelarEdicaoBtn');
    if (cancelBtn) cancelBtn.remove();
};

/**
 * Remove um autor do sistema
 * @param {number} id - ID do autor
 */
AdminManager.prototype.excluirAutor = function(id) {
    if (!confirm('Tem certeza que deseja remover este autor?')) return;
    
    var self = this;
    fetch('/api/autores/' + id, {
        method: 'DELETE',
        credentials: 'include'
    })
        .then(function() {
            self.mostrarModal('🗑️ Removido', '', 'Autor removido com sucesso.', '🗑️');
            self.renderizarListaAutores();
        })
        .catch(function() {
            alert('Erro ao remover autor.');
        });
};

/**
 * Renderiza a lista de autores cadastrados
 */
AdminManager.prototype.renderizarListaAutores = function() {
    var container = document.getElementById('autoresExistentes');
    if (!container) return;
    
    container.innerHTML = '<div class="sem-dados"><p>⏳ Carregando autores...</p></div>';
    
    var self = this;
    fetch('/api/autores', { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(autores) {
            if (!Array.isArray(autores) || !autores.length) {
                container.innerHTML = '<div class="sem-dados"><p>📭 Nenhum autor cadastrado.</p></div>';
                return;
            }
            
            container.innerHTML = autores.map(function(autor) {
                var isMaster = autor.is_master_admin === 1;
                
                // Admin master não pode ser editado ou removido
                var botoes = !isMaster 
                    ? '<div class="admin-item-actions">' +
                        '<button class="btn-editar" onclick="adminManager.editarAutor(' + autor.id + ')">✏️ Editar</button>' +
                        '<button class="btn-excluir" onclick="adminManager.excluirAutor(' + autor.id + ')">🗑️</button>' +
                      '</div>'
                    : '<span style="color:#6C5CE7;font-weight:600;">👑 Master</span>';
                
                var fotoUrl = autor.foto || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(autor.nome) + '&size=45&background=6C5CE7&color=fff';
                
                return '<div class="admin-item">' +
                    '<div class="admin-item-autor-info">' +
                        '<img src="' + fotoUrl + '" class="admin-item-avatar" alt="' + autor.nome + '">' +
                        '<div class="admin-item-info">' +
                            '<h3>' + autor.nome + ' ' + (isMaster ? '👑' : '') + '</h3>' +
                            '<p style="font-size:0.85rem;color:#666;margin:0;">' +
                                autor.email + ' | ' + (autor.especialidade || 'Sem especialidade') +
                            '</p>' +
                        '</div>' +
                    '</div>' +
                    botoes +
                '</div>';
            }).join('');
        })
        .catch(function() {
            container.innerHTML = '<div class="sem-dados"><p>❌ Erro ao carregar autores.</p></div>';
        });
};

/**
 * Atualiza os dados do perfil do usuário logado
 */
AdminManager.prototype.atualizarMinhaConta = function() {
    if (!this.usuarioLogado) return;
    
    var nome = document.getElementById('minhaContaNome').value.trim();
    var email = document.getElementById('minhaContaEmail').value.trim();
    var senha = document.getElementById('minhaContaSenha').value.trim();
    var especialidade = document.getElementById('minhaContaEspecialidade').value.trim();
    var bio = document.getElementById('minhaContaBio').value.trim();
    var fotoInput = document.getElementById('minhaContaFoto');
    
    var formData = new FormData();
    formData.append('nome', nome);
    formData.append('email', email);
    if (senha) formData.append('senha', senha);
    if (especialidade) formData.append('especialidade', especialidade);
    if (bio) formData.append('bio', bio);
    if (fotoInput && fotoInput.files && fotoInput.files[0]) {
        formData.append('fotoFile', fotoInput.files[0]);
    }
    
    var self = this;
    fetch('/api/meu-perfil', {
        method: 'PUT',
        credentials: 'include',
        body: formData
    })
        .then(function() {
            self.usuarioLogado.nome = nome;
            sessionStorage.setItem('usuarioLogado', JSON.stringify(self.usuarioLogado));
            self.carregarDadosUsuario();
            self.preencherAutorLogado();
            self.mostrarModal('✅ Atualizado!', '', 'Perfil atualizado com sucesso.', '👤');
        })
        .catch(function() {
            alert('Erro ao atualizar perfil.');
        });
};

/**
 * Alterna entre os campos de URL e upload de arquivo para imagem
 * Função global chamada pelo evento onchange do select
 */
function toggleTipoImagem() {
    var tipo = document.getElementById('tipoImagem').value;
    document.getElementById('grupoImagemUrl').style.display = tipo === 'url' ? 'block' : 'none';
    document.getElementById('grupoImagemArquivo').style.display = tipo === 'arquivo' ? 'block' : 'none';
}

// Variável global para acesso ao gerenciador do admin
var adminManager;

// Inicializa o painel quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    adminManager = new AdminManager();
});