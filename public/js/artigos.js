/**
 * Gerenciador da Listagem de Artigos - BlogSocial
 * 
 * Esta classe gerencia a página de listagem de artigos, oferecendo:
 * - Busca textual por título, autor e palavras-chave
 * - Ordenação por data, título ou autor
 * - Paginação configurável (3, 6, 9 ou 12 artigos por página)
 * - Filtros expansíveis com interface amigável
 * - Carregamento dinâmico da API
 */
var ArtigosManager = function() {
    // Configuração de paginação: quantos artigos por página
    this.artigosPorPagina = 3;
    
    // Página atual sendo exibida
    this.paginaAtual = 1;
    
    // Array com todos os artigos carregados da API
    this.todosArtigos = [];
    
    // Array com artigos após aplicação de filtros
    this.artigosFiltrados = [];
    
    // Critério de ordenação atual
    this.ordenacao = 'recentes';
    
    // Termo de busca digitado pelo usuário
    this.termoBusca = '';
    
    this.init();
};

/**
 * Inicializa o gerenciador carregando artigos e configurando eventos
 */
ArtigosManager.prototype.init = function() {
    this.carregarArtigos();
    this.configurarEventos();
    this.configurarToggleFiltros();
};

/**
 * Busca todos os artigos da API e os armazena localmente
 */
ArtigosManager.prototype.carregarArtigos = function() {
    var self = this;
    var container = document.getElementById('todosArtigos');
    
    if (container) {
        container.innerHTML = '<p style="text-align:center;padding:2rem;">⏳ Carregando artigos...</p>';
    }

    fetch('/api/artigos')
        .then(function(resposta) { return resposta.json(); })
        .then(function(artigos) {
            // Garante que temos um array válido
            self.todosArtigos = Array.isArray(artigos) ? artigos : [];
            
            // Aplica a ordenação padrão e cria cópia para filtros
            self.aplicarOrdenacao();
            self.artigosFiltrados = [].concat(self.todosArtigos);
            
            console.log('📚 ' + self.todosArtigos.length + ' artigos carregados com sucesso');
            self.renderizarArtigos();
        })
        .catch(function(erro) {
            console.error('❌ Erro ao carregar artigos:', erro);
            if (container) {
                container.innerHTML = '<p style="text-align:center;padding:2rem;">❌ Erro ao carregar artigos. Verifique se o servidor está rodando.</p>';
            }
        });
};

/**
 * Configura o botão de toggle para mostrar/esconder os filtros avançados
 */
ArtigosManager.prototype.configurarToggleFiltros = function() {
    var btnFiltros = document.getElementById('btnMostrarFiltros');
    var filtrosContainer = document.getElementById('filtrosContainer');
    var setaFiltros = document.getElementById('setaFiltros');

    if (btnFiltros && filtrosContainer && setaFiltros) {
        btnFiltros.addEventListener('click', function() {
            var isVisible = filtrosContainer.style.display !== 'none';
            
            if (isVisible) {
                // Esconde os filtros
                filtrosContainer.style.display = 'none';
                setaFiltros.classList.remove('aberto');
                btnFiltros.classList.remove('ativo');
            } else {
                // Mostra os filtros
                filtrosContainer.style.display = 'flex';
                setaFiltros.classList.add('aberto');
                btnFiltros.classList.add('ativo');
            }
        });
    }
};

/**
 * Configura listeners para campos de busca, ordenação e paginação
 */
ArtigosManager.prototype.configurarEventos = function() {
    var self = this;

    // Campo de busca textual com filtro em tempo real
    var buscaInput = document.getElementById('buscaArtigos');
    if (buscaInput) {
        buscaInput.addEventListener('input', function() {
            self.termoBusca = this.value.toLowerCase().trim();
            self.executarFiltros();
        });
    }

    // Select de ordenação
    var selectOrdenar = document.getElementById('ordenarArtigos');
    if (selectOrdenar) {
        selectOrdenar.onchange = function() {
            self.ordenacao = this.value;
            self.aplicarOrdenacao();
            // Reseta os filtros após reordenar
            self.artigosFiltrados = [].concat(self.todosArtigos);
            if (self.termoBusca) {
                self.executarFiltros();
            } else {
                self.paginaAtual = 1;
                self.renderizarArtigos();
            }
        };
    }

    // Select de quantidade de artigos por página
    var selectPagina = document.getElementById('artigosPorPagina');
    if (selectPagina) {
        selectPagina.onchange = function() {
            self.artigosPorPagina = parseInt(this.value);
            self.paginaAtual = 1; // Volta para primeira página
            self.renderizarArtigos();
        };
    }
};

/**
 * Filtra artigos baseado no termo de busca
 * Busca no título, nome do autor e palavras-chave
 */
ArtigosManager.prototype.executarFiltros = function() {
    var termo = this.termoBusca;

    if (termo.length > 0) {
        this.artigosFiltrados = this.todosArtigos.filter(function(artigo) {
            var titulo = (artigo.titulo || '').toLowerCase();
            var autor = (artigo.autor_nome || artigo.autor || '').toLowerCase();
            var palavras = artigo.palavrasChave || artigo.palavras || [];
            
            // Normaliza palavras-chave (pode vir como string ou array)
            if (typeof palavras === 'string') {
                palavras = palavras.split(',');
            }

            // Verifica se o termo aparece no título
            if (titulo.indexOf(termo) !== -1) return true;
            
            // Verifica se o termo aparece no nome do autor
            if (autor.indexOf(termo) !== -1) return true;
            
            // Verifica se o termo aparece em alguma palavra-chave
            return palavras.some(function(k) {
                var palavra = (typeof k === 'string' ? k : k.palavra || '').toLowerCase();
                return palavra.indexOf(termo) !== -1;
            });
        });
    } else {
        // Sem termo de busca, mostra todos
        this.artigosFiltrados = [].concat(this.todosArtigos);
    }

    this.paginaAtual = 1; // Reseta para primeira página
    this.renderizarArtigos();
};

/**
 * Aplica o critério de ordenação selecionado ao array de artigos
 */
ArtigosManager.prototype.aplicarOrdenacao = function() {
    switch (this.ordenacao) {
        case 'recentes':
            // Ordena por data de publicação (mais recente primeiro)
            this.todosArtigos.sort(function(a, b) {
                return new Date(b.dataPublicacao || b.data_publicacao || '') - 
                       new Date(a.dataPublicacao || a.data_publicacao || '');
            });
            break;
            
        case 'antigos':
            // Ordena por data de publicação (mais antigo primeiro)
            this.todosArtigos.sort(function(a, b) {
                return new Date(a.dataPublicacao || a.data_publicacao || '') - 
                       new Date(b.dataPublicacao || b.data_publicacao || '');
            });
            break;
            
        case 'titulo-asc':
            // Ordena por título em ordem alfabética crescente
            this.todosArtigos.sort(function(a, b) {
                return (a.titulo || '').localeCompare(b.titulo || '');
            });
            break;
            
        case 'titulo-desc':
            // Ordena por título em ordem alfabética decrescente
            this.todosArtigos.sort(function(a, b) {
                return (b.titulo || '').localeCompare(a.titulo || '');
            });
            break;
            
        case 'autor-asc':
            // Ordena por nome do autor (A-Z)
            this.todosArtigos.sort(function(a, b) {
                var autorA = a.autor_nome || a.autor || '';
                var autorB = b.autor_nome || b.autor || '';
                return autorA.localeCompare(autorB);
            });
            break;
            
        case 'autor-desc':
            // Ordena por nome do autor (Z-A)
            this.todosArtigos.sort(function(a, b) {
                var autorA = a.autor_nome || a.autor || '';
                var autorB = b.autor_nome || b.autor || '';
                return autorB.localeCompare(autorA);
            });
            break;
    }
};

/**
 * Renderiza os artigos da página atual no grid
 */
/**
 * Renderiza os artigos da página atual no grid
 * ⚠️ ATUALIZADO: Cards agora têm classe revelar-item para animação
 */
ArtigosManager.prototype.renderizarArtigos = function() {
    var container = document.getElementById('todosArtigos');
    if (!container) return;

    var inicio = (this.paginaAtual - 1) * this.artigosPorPagina;
    var fim = inicio + this.artigosPorPagina;
    var artigosPagina = this.artigosFiltrados.slice(inicio, fim);

    if (artigosPagina.length === 0) {
        container.innerHTML = '<p style="text-align:center;padding:2rem;">Nenhum artigo encontrado.</p>';
        document.getElementById('paginacao').innerHTML = '';
        return;
    }

    // ⚠️ ATUALIZADO: Adiciona classe revelar-item e chama setupScrollReveal após renderizar
    container.innerHTML = artigosPagina.map(function(artigo, index) {
        var palavras = artigo.palavrasChave || artigo.palavras || [];
        if (typeof palavras === 'string') palavras = palavras.split(',');
        
        var autorNome = artigo.autor_nome || artigo.autor || '';
        var dataPub = artigo.dataPublicacao || artigo.data_publicacao || '';
        var dataFormatada = new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR');

        return '<article class="artigo-card revelar-item" onclick="window.location.href=\'/artigo?id=' + artigo.id + '\'" style="transition-delay:' + (index * 0.1) + 's">' +
            '<div class="artigo-imagem">' +
                '<img src="' + (artigo.imagem || 'https://via.placeholder.com/400x200') + '" ' +
                     'alt="' + artigo.titulo + '" ' +
                     'loading="lazy" ' +
                     'onerror="this.src=\'https://via.placeholder.com/400x200?text=Sem+imagem\'">' +
            '</div>' +
            '<div class="artigo-info">' +
                '<h3>' + artigo.titulo + '</h3>' +
                '<div class="palavras-chave">' +
                    palavras.map(function(k) {
                        return '<span class="keyword-tag">' + (typeof k === 'string' ? k.trim() : '') + '</span>';
                    }).join('') +
                '</div>' +
                '<div class="artigo-meta">' +
                    '<span>📅 ' + dataFormatada + '</span>' +
                    '<span>👤 ' + autorNome + '</span>' +
                '</div>' +
            '</div>' +
        '</article>';
    }).join('');

    this.renderizarPaginacao();
    
    // ⚠️ ATUALIZADO: Re-observa os novos cards adicionados ao DOM
    if (typeof setupScrollReveal === 'function') {
        setupScrollReveal();
    }
};

/**
 * Renderiza os controles de paginação
 */
ArtigosManager.prototype.renderizarPaginacao = function() {
    var container = document.getElementById('paginacao');
    var totalPaginas = Math.ceil(this.artigosFiltrados.length / this.artigosPorPagina);

    // Não mostra paginação se houver apenas uma página
    if (totalPaginas <= 1) {
        container.innerHTML = '';
        return;
    }

    var html = '<div class="paginacao-botoes">';
    
    // Botão "Anterior"
    html += '<button class="pagina-btn" onclick="artigosManager.irParaPagina(' + (this.paginaAtual - 1) + ')" ' + 
            (this.paginaAtual === 1 ? 'disabled' : '') + '>←</button>';

    // Botões numerados
    for (var i = 1; i <= totalPaginas; i++) {
        html += '<button class="pagina-btn ' + (i === this.paginaAtual ? 'active' : '') + '" ' +
                'onclick="artigosManager.irParaPagina(' + i + ')">' + i + '</button>';
    }

    // Botão "Próximo"
    html += '<button class="pagina-btn" onclick="artigosManager.irParaPagina(' + (this.paginaAtual + 1) + ')" ' + 
            (this.paginaAtual === totalPaginas ? 'disabled' : '') + '>→</button>';
    
    html += '</div>';
    container.innerHTML = html;
};

/**
 * Navega para uma página específica
 * @param {number} pagina - Número da página de destino
 */
ArtigosManager.prototype.irParaPagina = function(pagina) {
    var totalPaginas = Math.ceil(this.artigosFiltrados.length / this.artigosPorPagina);
    
    // Valida se a página existe
    if (pagina < 1 || pagina > totalPaginas) return;
    
    this.paginaAtual = pagina;
    this.renderizarArtigos();
    
    // Rola a tela para o topo suavemente
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Variável global para acesso ao gerenciador
var artigosManager;

// Inicializa quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔄 Inicializando página de artigos...');
    artigosManager = new ArtigosManager();
});