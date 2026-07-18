/**
 * Utilitários Gerais - BlogSocial
 * 
 * Este módulo contém funções utilitárias compartilhadas entre
 * as diferentes páginas do site:
 * - Criação de cards de artigo (reutilizado em várias páginas)
 * - Configuração do menu mobile (hamburguer)
 * - Configuração do formulário de newsletter
 * - Event listeners globais
 */
var BlogUtils = {
    /**
     * Gera o HTML de um card de artigo para exibição em grid
     * 
     * Este método é usado tanto na página inicial (artigos recentes)
     * quanto na página de listagem de artigos, garantindo consistência visual.
     * 
     * @param {object} artigo - Dados do artigo (titulo, imagem, palavrasChave, etc.)
     * @returns {string} HTML completo do card de artigo
     */
    criarCardArtigo: function(artigo) {
        // Normaliza as palavras-chave para array (podem vir como string separada por vírgula)
        var palavras = artigo.palavrasChave || [];
        if (typeof palavras === 'string') {
            palavras = palavras.split(',');
        }
        
        // Obtém o nome do autor (campo pode variar dependendo da fonte)
        var autorNome = artigo.autor_nome || artigo.autor || '';
        
        // Obtém e formata a data de publicação
        var dataPub = artigo.dataPublicacao || artigo.data_publicacao || '';
        var dataFormatada = new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR');

        // Define imagem fallback para quando não há imagem cadastrada
        var imagemUrl = artigo.imagem || 'https://via.placeholder.com/400x200';
        var imagemAlt = artigo.titulo || 'Artigo sem título';

        // Monta o HTML do card com evento de clique para navegação
        return '<article class="artigo-card" onclick="window.location.href=\'/artigo?id=' + artigo.id + '\'">' +
            '<div class="artigo-imagem">' +
                '<img src="' + imagemUrl + '" ' +
                     'alt="' + imagemAlt + '" ' +
                     'loading="lazy" ' +
                     'onerror="this.src=\'https://via.placeholder.com/400x200?text=Sem+imagem\'">' +
            '</div>' +
            '<div class="artigo-info">' +
                '<h3>' + artigo.titulo + '</h3>' +
                '<div class="palavras-chave">' +
                    palavras.map(function(k) {
                        var palavra = typeof k === 'string' ? k.trim() : '';
                        return '<span class="keyword-tag">' + palavra + '</span>';
                    }).join('') +
                '</div>' +
                '<div class="artigo-meta">' +
                    '<span>📅 ' + dataFormatada + '</span>' +
                    '<span>👤 ' + autorNome + '</span>' +
                '</div>' +
            '</div>' +
        '</article>';
    },

    /**
     * Configura o menu mobile (hamburguer)
     * 
     * Em telas menores que 768px, o menu de navegação é substituído
     * por um botão que abre/fecha o menu em tela cheia.
     */
    setupMobileMenu: function() {
        var btn = document.querySelector('.mobile-menu-btn');
        var nav = document.querySelector('.nav-links');
        
        if (btn && nav) {
            btn.addEventListener('click', function() {
                // Alterna a classe 'active' que controla a visibilidade do menu
                nav.classList.toggle('active');
                
                // Alterna o ícone do botão entre ☰ e ✕
                if (nav.classList.contains('active')) {
                    btn.textContent = '✕';
                } else {
                    btn.textContent = '☰';
                }
            });
        }
    },

    /**
     * Configura o formulário de newsletter no footer
     * 
     * Intercepta o envio do formulário, envia os dados para a API
     * e fornece feedback visual ao usuário.
     */
    setupNewsletter: function() {
        var forms = document.querySelectorAll('.newsletter-form');
        
        forms.forEach(function(form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault(); // Impede o envio tradicional do formulário
                
                var email = form.querySelector('input[type="email"]').value.trim();
                if (!email) return; // Campo vazio, não faz nada
                
                var btn = form.querySelector('button');
                var textoOriginal = btn.textContent;
                
                // Feedback visual durante o envio
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Inscrevendo...';
                }
                
                // Envia para a API de newsletter
                fetch('/api/newsletter', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email })
                })
                .then(function(r) { return r.json(); })
                .then(function() {
                    alert('✅ Inscrição realizada com sucesso!');
                    form.reset();
                })
                .catch(function() {
                    alert('❌ Erro ao realizar inscrição. Tente novamente.');
                })
                .finally(function() {
                    // Restaura o botão
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = textoOriginal;
                    }
                });
            });
        });
    }
};

// Inicializa os utilitários quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', function() {
    BlogUtils.setupMobileMenu();
    BlogUtils.setupNewsletter();
    console.log('✅ BlogUtils inicializado - Menu mobile e newsletter configurados');
});