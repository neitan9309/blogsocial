/**
 * Gerenciador da listagem de artigos com busca, ordenação e paginação
 */
var ArtigosManager = function() {
    this.artigosPorPagina = 3;
    this.paginaAtual = 1;
    this.todosArtigos = [];
    this.artigosFiltrados = [];
    this.ordenacao = 'recentes';
    this.termoBusca = '';
    this.init();
};

ArtigosManager.prototype.init = function() {
    this.carregarArtigos();
    this.configurarEventos();
    this.configurarToggleFiltros();
};

ArtigosManager.prototype.carregarArtigos = function() {
    var self = this;
    var container = document.getElementById('todosArtigos');
    if (container) {
        container.innerHTML = '<p style="text-align:center;padding:2rem;">⏳ Carregando artigos...</p>';
    }

    fetch('/api/artigos')
        .then(function(r) { return r.json(); })
        .then(function(artigos) {
            self.todosArtigos = Array.isArray(artigos) ? artigos : [];
            self.aplicarOrdenacao();
            self.artigosFiltrados = [].concat(self.todosArtigos);
            console.log('📚 Artigos carregados:', self.todosArtigos.length);
            self.renderizarArtigos();
        })
        .catch(function(error) {
            console.error('❌ Erro:', error);
            if (container) {
                container.innerHTML = '<p style="text-align:center;padding:2rem;">❌ Erro ao carregar artigos.</p>';
            }
        });
};

ArtigosManager.prototype.configurarToggleFiltros = function() {
    var btnFiltros = document.getElementById('btnMostrarFiltros');
    var filtrosContainer = document.getElementById('filtrosContainer');
    var setaFiltros = document.getElementById('setaFiltros');

    if (btnFiltros && filtrosContainer && setaFiltros) {
        btnFiltros.addEventListener('click', function() {
            var isVisible = filtrosContainer.style.display !== 'none';
            
            if (isVisible) {
                filtrosContainer.style.display = 'none';
                setaFiltros.classList.remove('aberto');
                btnFiltros.classList.remove('ativo');
            } else {
                filtrosContainer.style.display = 'flex';
                setaFiltros.classList.add('aberto');
                btnFiltros.classList.add('ativo');
            }
        });
    }
};

ArtigosManager.prototype.configurarEventos = function() {
    var self = this;

    var buscaInput = document.getElementById('buscaArtigos');
    if (buscaInput) {
        buscaInput.addEventListener('input', function() {
            self.termoBusca = this.value.toLowerCase().trim();
            self.executarFiltros();
        });
    }

    var selectOrdenar = document.getElementById('ordenarArtigos');
    if (selectOrdenar) {
        selectOrdenar.onchange = function() {
            self.ordenacao = this.value;
            self.aplicarOrdenacao();
            self.artigosFiltrados = [].concat(self.todosArtigos);
            if (self.termoBusca) {
                self.executarFiltros();
            } else {
                self.paginaAtual = 1;
                self.renderizarArtigos();
            }
        };
    }

    var selectPagina = document.getElementById('artigosPorPagina');
    if (selectPagina) {
        selectPagina.onchange = function() {
            self.artigosPorPagina = parseInt(this.value);
            self.paginaAtual = 1;
            self.renderizarArtigos();
        };
    }
};

ArtigosManager.prototype.executarFiltros = function() {
    var termo = this.termoBusca;

    if (termo.length > 0) {
        this.artigosFiltrados = this.todosArtigos.filter(function(artigo) {
            var titulo = (artigo.titulo || '').toLowerCase();
            var autor = (artigo.autor_nome || artigo.autor || '').toLowerCase();
            var palavras = artigo.palavrasChave || artigo.palavras || [];
            if (typeof palavras === 'string') palavras = palavras.split(',');

            if (titulo.indexOf(termo) !== -1) return true;
            if (autor.indexOf(termo) !== -1) return true;
            return palavras.some(function(k) {
                var palavra = (typeof k === 'string' ? k : k.palavra || '').toLowerCase();
                return palavra.indexOf(termo) !== -1;
            });
        });
    } else {
        this.artigosFiltrados = [].concat(this.todosArtigos);
    }

    this.paginaAtual = 1;
    this.renderizarArtigos();
};

ArtigosManager.prototype.aplicarOrdenacao = function() {
    if (this.ordenacao === 'recentes') {
        this.todosArtigos.sort(function(a, b) {
            return new Date(b.dataPublicacao || b.data_publicacao || '') - new Date(a.dataPublicacao || a.data_publicacao || '');
        });
    } else if (this.ordenacao === 'antigos') {
        this.todosArtigos.sort(function(a, b) {
            return new Date(a.dataPublicacao || a.data_publicacao || '') - new Date(b.dataPublicacao || b.data_publicacao || '');
        });
    } else if (this.ordenacao === 'titulo-asc') {
        this.todosArtigos.sort(function(a, b) {
            return (a.titulo || '').localeCompare(b.titulo || '');
        });
    } else if (this.ordenacao === 'titulo-desc') {
        this.todosArtigos.sort(function(a, b) {
            return (b.titulo || '').localeCompare(a.titulo || '');
        });
    } else if (this.ordenacao === 'autor-asc') {
        this.todosArtigos.sort(function(a, b) {
            var autorA = a.autor_nome || a.autor || '';
            var autorB = b.autor_nome || b.autor || '';
            return autorA.localeCompare(autorB);
        });
    } else if (this.ordenacao === 'autor-desc') {
        this.todosArtigos.sort(function(a, b) {
            var autorA = a.autor_nome || a.autor || '';
            var autorB = b.autor_nome || b.autor || '';
            return autorB.localeCompare(autorA);
        });
    }
};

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

    container.innerHTML = artigosPagina.map(function(a) {
        var palavras = a.palavrasChave || a.palavras || [];
        if (typeof palavras === 'string') palavras = palavras.split(',');
        var autorNome = a.autor_nome || a.autor || '';
        var dataPub = a.dataPublicacao || a.data_publicacao || '';

        return '<article class="artigo-card" onclick="window.location.href=\'artigo.html?id=' + a.id + '\'">' +
            '<div class="artigo-imagem">' +
                '<img src="' + (a.imagem || 'https://via.placeholder.com/400x200') + '" alt="' + a.titulo + '" loading="lazy" onerror="this.src=\'https://via.placeholder.com/400x200?text=Sem+imagem\'">' +
            '</div>' +
            '<div class="artigo-info">' +
                '<h3>' + a.titulo + '</h3>' +
                '<div class="palavras-chave">' +
                    palavras.map(function(k) { return '<span class="keyword-tag">' + (typeof k === 'string' ? k.trim() : '') + '</span>'; }).join('') +
                '</div>' +
                '<div class="artigo-meta">' +
                    '<span>📅 ' + new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR') + '</span>' +
                    '<span>👤 ' + autorNome + '</span>' +
                '</div>' +
            '</div>' +
        '</article>';
    }).join('');

    this.renderizarPaginacao();
};

ArtigosManager.prototype.renderizarPaginacao = function() {
    var container = document.getElementById('paginacao');
    var totalPaginas = Math.ceil(this.artigosFiltrados.length / this.artigosPorPagina);

    if (totalPaginas <= 1) {
        container.innerHTML = '';
        return;
    }

    var html = '<div class="paginacao-botoes">';
    html += '<button class="pagina-btn" onclick="artigosManager.irParaPagina(' + (this.paginaAtual - 1) + ')" ' + 
            (this.paginaAtual === 1 ? 'disabled' : '') + '>←</button>';

    for (var i = 1; i <= totalPaginas; i++) {
        html += '<button class="pagina-btn ' + (i === this.paginaAtual ? 'active' : '') + '" ' +
                'onclick="artigosManager.irParaPagina(' + i + ')">' + i + '</button>';
    }

    html += '<button class="pagina-btn" onclick="artigosManager.irParaPagina(' + (this.paginaAtual + 1) + ')" ' + 
            (this.paginaAtual === totalPaginas ? 'disabled' : '') + '>→</button>';
    html += '</div>';
    container.innerHTML = html;
};

ArtigosManager.prototype.irParaPagina = function(pagina) {
    var totalPaginas = Math.ceil(this.artigosFiltrados.length / this.artigosPorPagina);
    if (pagina < 1 || pagina > totalPaginas) return;
    this.paginaAtual = pagina;
    this.renderizarArtigos();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

var artigosManager;
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔄 Inicializando página de artigos...');
    artigosManager = new ArtigosManager();
});