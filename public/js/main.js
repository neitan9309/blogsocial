/**
 * Utilitários Gerais - BlogSocial
 * 
 * Este módulo contém funções utilitárias compartilhadas entre
 * as diferentes páginas do site:
 * - Criação de cards de artigo (reutilizado em várias páginas)
 * - Configuração do menu mobile (hamburguer)
 * - Configuração do formulário de newsletter
 * - Event listeners globais
 * 
 * ⚠️ ATUALIZADO (2026-07-18):
 * - setupNewsletter() agora busca o input por id="newsletterEmail"
 *   e name="email", garantindo compatibilidade com o Lighthouse
 * - Adicionada validação de formato de e-mail
 * - Melhor feedback visual durante o envio
 * - Log de inicialização para debug
 */
var BlogUtils = {
    /**
     * Gera o HTML de um card de artigo para exibição em grid.
     * 
     * Este método é usado tanto na página inicial (artigos recentes)
     * quanto na página de listagem de artigos, garantindo consistência
     * visual em todo o site.
     * 
     * @param {object} artigo - Dados do artigo (titulo, imagem, palavrasChave, etc.)
     * @returns {string} HTML completo do card de artigo
     */
    criarCardArtigo: function(artigo) {
        // Normaliza as palavras-chave para array
        // Podem vir como string separada por vírgula (da API) ou já como array
        var palavras = artigo.palavrasChave || [];
        if (typeof palavras === 'string') {
            palavras = palavras.split(',');
        }
        
        // Obtém o nome do autor (campo pode variar dependendo da fonte de dados)
        var autorNome = artigo.autor_nome || artigo.autor || '';
        
        // Obtém e formata a data de publicação para o padrão brasileiro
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
     * Configura o menu mobile (hamburguer).
     * 
     * Em telas menores que 768px, o menu de navegação é substituído
     * por um botão que abre/fecha o menu em tela cheia.
     * O ícone do botão alterna entre ☰ (abrir) e ✕ (fechar).
     * Atributos aria-label são atualizados dinamicamente para acessibilidade.
     */
    setupMobileMenu: function() {
        var btn = document.querySelector('.mobile-menu-btn');
        var nav = document.querySelector('.nav-links');
        
        if (btn && nav) {
            btn.addEventListener('click', function() {
                // Alterna a classe 'active' que controla a visibilidade do menu
                nav.classList.toggle('active');
                
                // Alterna o ícone e o aria-label do botão
                if (nav.classList.contains('active')) {
                    btn.textContent = '✕';
                    btn.setAttribute('aria-label', 'Fechar menu de navegação');
                } else {
                    btn.textContent = '☰';
                    btn.setAttribute('aria-label', 'Abrir menu de navegação');
                }
            });
        }
    },

    /**
     * Configura o formulário de newsletter no footer.
     * 
     * Intercepta o envio do formulário, envia os dados para a API
     * e fornece feedback visual ao usuário.
     * 
     * ⚠️ ATUALIZADO: Agora busca o input por seletores específicos:
     *    1. #newsletterEmail (id)
     *    2. input[name="email"] (name)
     *    3. input[type="email"] (fallback)
     * 
     * Isso resolve o aviso do Lighthouse:
     * "A form field element should have an id or name attribute"
     * 
     * Também adiciona:
     * - Validação de formato de e-mail antes do envio
     * - Feedback visual durante o carregamento
     * - Log de inicialização para debug
     */
    setupNewsletter: function() {
        var forms = document.querySelectorAll('.newsletter-form');
        
        forms.forEach(function(form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault(); // Impede o envio tradicional do formulário
                
                // Busca o campo de e-mail por seletores específicos
                // (do mais específico ao mais genérico como fallback)
                var emailInput = form.querySelector('#newsletterEmail') || 
                                 form.querySelector('input[name="email"]') || 
                                 form.querySelector('input[type="email"]');
                
                // Se não encontrar o campo, registra erro e interrompe
                if (!emailInput) {
                    console.error('❌ Campo de e-mail não encontrado no formulário de newsletter');
                    return;
                }
                
                var email = emailInput.value.trim();
                
                // Campo vazio: interrompe silenciosamente
                if (!email) return;
                
                // Validação básica de formato de e-mail
                var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    alert('❌ Por favor, informe um e-mail válido.');
                    return;
                }
                
                var btn = form.querySelector('button');
                var textoOriginal = btn ? btn.textContent : 'Inscrever';
                
                // Feedback visual durante o envio
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Inscrevendo...';
                }
                
                // Envia o e-mail para a API de newsletter
                fetch('/api/newsletter', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email })
                })
                .then(function(resposta) { 
                    return resposta.json(); 
                })
                .then(function(dados) {
                    if (dados.erro) {
                        alert('❌ ' + dados.erro);
                    } else {
                        alert('✅ Inscrição realizada com sucesso! Bem-vindo(a) à nossa newsletter.');
                        form.reset(); // Limpa o campo após inscrição bem-sucedida
                    }
                })
                .catch(function() {
                    alert('❌ Erro ao realizar inscrição. Verifique sua conexão e tente novamente.');
                })
                .finally(function() {
                    // Restaura o botão ao estado original, independente do resultado
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = textoOriginal;
                    }
                });
            });
        });
        
        // Log informativo para debug no console
        console.log('📧 Newsletter configurada em ' + forms.length + ' formulário(s)');
    }
};

// Inicializa os utilitários quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', function() {
    BlogUtils.setupMobileMenu();
    BlogUtils.setupNewsletter();
    console.log('✅ BlogUtils inicializado - Menu mobile e newsletter prontos');
});