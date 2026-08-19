/**
 * Utilitários Gerais - BlogSocial
 * 
 * Este módulo contém funções utilitárias compartilhadas entre
 * as diferentes páginas do site.
 * 
 * ⚠️ CORRIGIDO (2026-08-19):
 * - Modal de sedes agora funciona corretamente
 * - Adicionado setupModalSedes() na inicialização
 * - Todos os modais com restauração de scroll garantida
 */
var BlogUtils = {
    /**
     * Gera o HTML de um card de artigo.
     */
    criarCardArtigo: function(artigo) {
        var palavras = artigo.palavrasChave || [];
        if (typeof palavras === 'string') {
            palavras = palavras.split(',');
        }
        
        var autorNome = artigo.autor_nome || artigo.autor || '';
        var dataPub = artigo.dataPublicacao || artigo.data_publicacao || '';
        var dataFormatada = new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR');
        var imagemUrl = artigo.imagem || 'https://via.placeholder.com/400x200';
        var imagemAlt = artigo.titulo || 'Artigo sem título';

        return '<article class="artigo-card" onclick="window.location.href=\'/artigo?id=' + artigo.id + '\'">' +
            '<div class="artigo-imagem">' +
                '<img src="' + imagemUrl + '" alt="' + imagemAlt + '" loading="lazy" ' +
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
     */
    setupMobileMenu: function() {
        var btn = document.querySelector('.mobile-menu-btn');
        var nav = document.querySelector('.nav-links');
        
        if (btn && nav) {
            btn.addEventListener('click', function() {
                nav.classList.toggle('active');
                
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
     * Configura o formulário de newsletter.
     */
    setupNewsletter: function() {
        var forms = document.querySelectorAll('.newsletter-form');
        
        forms.forEach(function(form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                var emailInput = form.querySelector('#newsletterEmail') || 
                                 form.querySelector('input[name="email"]') || 
                                 form.querySelector('input[type="email"]');
                
                if (!emailInput) {
                    console.error('❌ Campo de e-mail não encontrado');
                    return;
                }
                
                var email = emailInput.value.trim();
                if (!email) return;
                
                var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    alert('❌ Por favor, informe um e-mail válido.');
                    return;
                }
                
                var btn = form.querySelector('button');
                var textoOriginal = btn ? btn.textContent : 'Inscrever';
                
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Inscrevendo...';
                }
                
                fetch('/api/newsletter', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email })
                })
                .then(function(resposta) { return resposta.json(); })
                .then(function(dados) {
                    if (dados.erro) {
                        alert('❌ ' + dados.erro);
                    } else {
                        alert('✅ Inscrição realizada com sucesso!');
                        form.reset();
                    }
                })
                .catch(function() {
                    alert('❌ Erro ao realizar inscrição.');
                })
                .finally(function() {
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = textoOriginal;
                    }
                });
            });
        });
        
        console.log('📧 Newsletter configurada em ' + forms.length + ' formulário(s)');
    },

    /**
     * Configura os modais dos cards de objetivos.
     */
    setupModaisObjetivos: function() {
        var cards = document.querySelectorAll('.objetivo-card');
        
        if (!cards.length) return;
        
        cards.forEach(function(card) {
            card.style.cursor = 'pointer';
            card.setAttribute('tabindex', '0');
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', 'Clique para saber mais sobre ' + 
                (card.getAttribute('data-objetivo') || 'este pilar'));
            
            card.style.outline = 'none';
            
            card.addEventListener('click', function() {
                var objetivo = this.getAttribute('data-objetivo');
                var icone = this.getAttribute('data-icone');
                var titulo = this.querySelector('h3') ? this.querySelector('h3').textContent : '';
                var descricao = this.getAttribute('data-descricao');
                var topicos = this.getAttribute('data-topicos');
                
                BlogUtils.abrirModalObjetivo(objetivo, icone, titulo, descricao, topicos);
            });
            
            card.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.click();
                }
            });
        });
        
        console.log('📋 Modais de objetivos configurados para ' + cards.length + ' cards');
    },

    /**
     * Abre o modal de um objetivo específico.
     */
    abrirModalObjetivo: function(objetivo, icone, titulo, descricao, topicos) {
        var existente = document.getElementById('modalObjetivoOverlay');
        if (existente) existente.remove();
        
        var listaTopicos = topicos ? topicos.split(',').map(function(t) { return t.trim(); }) : [];
        
        var topicosHTML = '';
        if (listaTopicos.length > 0) {
            topicosHTML = '<div class="modal-objetivo-topicos">' +
                '<h4>🌟 O que fazemos:</h4>' +
                '<ul>' +
                    listaTopicos.map(function(t) { return '<li>' + t + '</li>'; }).join('') +
                '</ul>' +
            '</div>';
        }
        
        var overlay = document.createElement('div');
        overlay.id = 'modalObjetivoOverlay';
        overlay.className = 'modal-objetivo-overlay';
        overlay.innerHTML = 
            '<div class="modal-objetivo-container">' +
                '<div class="modal-objetivo-header">' +
                    '<button class="modal-objetivo-close" id="modalObjetivoClose" aria-label="Fechar modal">✕</button>' +
                    '<div class="modal-objetivo-icone">' + icone + '</div>' +
                    '<h2>' + titulo + '</h2>' +
                '</div>' +
                '<div class="modal-objetivo-body">' +
                    '<p>' + descricao + '</p>' +
                    topicosHTML +
                    '<button class="modal-objetivo-btn" id="modalObjetivoBtn">Entendi</button>' +
                '</div>' +
            '</div>';
        
        document.body.appendChild(overlay);
        
        setTimeout(function() {
            overlay.classList.add('visivel');
        }, 50);
        
        var fechar = function() {
            overlay.classList.remove('visivel');
            document.body.style.overflow = '';
            
            setTimeout(function() {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            }, 300);
            
            document.removeEventListener('keydown', escHandler);
        };
        
        document.getElementById('modalObjetivoClose').addEventListener('click', fechar);
        document.getElementById('modalObjetivoBtn').addEventListener('click', fechar);
        
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) fechar();
        });
        
        var escHandler = function(e) {
            if (e.key === 'Escape') {
                fechar();
            }
        };
        document.addEventListener('keydown', escHandler);
        
        setTimeout(function() {
            var closeBtn = document.getElementById('modalObjetivoClose');
            if (closeBtn) closeBtn.focus();
        }, 100);
        
        document.body.style.overflow = 'hidden';
    },

    /**
     * Configura os modais dos slides do carrossel.
     */
    setupModaisAcoes: function() {
        var slides = document.querySelectorAll('.acao-slide');
        
        if (!slides.length) return;
        
        slides.forEach(function(slide) {
            slide.style.cursor = 'pointer';
            slide.setAttribute('role', 'button');
            slide.setAttribute('tabindex', '0');
            slide.setAttribute('aria-label', 'Clique para saber mais sobre esta ação');
            
            slide.addEventListener('click', function(e) {
                if (e.target.closest('a') || e.target.closest('button')) return;
                
                var categoria = this.querySelector('.acao-categoria') ? this.querySelector('.acao-categoria').textContent : '';
                var titulo = this.querySelector('h3') ? this.querySelector('h3').textContent : '';
                var descricao = this.querySelector('.acao-descricao') ? this.querySelector('.acao-descricao').textContent : '';
                var selo = this.querySelector('.acao-selo') ? this.querySelector('.acao-selo').textContent : '';
                
                var detalhes = [];
                var detalheItems = this.querySelectorAll('.acao-detalhe-item');
                detalheItems.forEach(function(item) {
                    detalhes.push(item.textContent.trim());
                });
                
                BlogUtils.abrirModalAcao(categoria, titulo, descricao, detalhes, selo);
            });
            
            slide.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.click();
                }
            });
        });
        
        console.log('📋 Modais de ações configurados para ' + slides.length + ' slides');
    },

    /**
     * Abre o modal de uma ação social específica.
     */
    abrirModalAcao: function(categoria, titulo, descricao, detalhes, selo) {
        var existente = document.getElementById('modalAcaoOverlay');
        if (existente) existente.remove();
        
        var detalhesHTML = '';
        if (detalhes && detalhes.length > 0) {
            detalhesHTML = '<div class="modal-objetivo-topicos">' +
                '<h4>📊 Números do Projeto:</h4>' +
                '<ul>' +
                    detalhes.map(function(d) { return '<li>' + d + '</li>'; }).join('') +
                '</ul>' +
            '</div>';
        }
        
        var seloHTML = '';
        if (selo) {
            seloHTML = '<span class="modal-acao-selo">' + selo + '</span>';
        }
        
        var overlay = document.createElement('div');
        overlay.id = 'modalAcaoOverlay';
        overlay.className = 'modal-objetivo-overlay';
        overlay.innerHTML = 
            '<div class="modal-objetivo-container">' +
                '<div class="modal-objetivo-header">' +
                    '<button class="modal-objetivo-close" id="modalAcaoClose" aria-label="Fechar modal">✕</button>' +
                    '<div class="modal-objetivo-icone">📋</div>' +
                    '<h2>' + titulo + '</h2>' +
                    seloHTML +
                '</div>' +
                '<div class="modal-objetivo-body">' +
                    '<p><strong>' + categoria + '</strong></p>' +
                    '<p>' + descricao + '</p>' +
                    detalhesHTML +
                    '<button class="modal-objetivo-btn" id="modalAcaoBtn">Entendi</button>' +
                '</div>' +
            '</div>';
        
        document.body.appendChild(overlay);
        
        setTimeout(function() {
            overlay.classList.add('visivel');
        }, 50);
        
        var fechar = function() {
            overlay.classList.remove('visivel');
            document.body.style.overflow = '';
            
            setTimeout(function() {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            }, 300);
            
            document.removeEventListener('keydown', escHandler);
        };
        
        document.getElementById('modalAcaoClose').addEventListener('click', fechar);
        document.getElementById('modalAcaoBtn').addEventListener('click', fechar);
        
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) fechar();
        });
        
        var escHandler = function(e) {
            if (e.key === 'Escape') {
                fechar();
            }
        };
        document.addEventListener('keydown', escHandler);
        
        setTimeout(function() {
            var closeBtn = document.getElementById('modalAcaoClose');
            if (closeBtn) closeBtn.focus();
        }, 100);
        
        document.body.style.overflow = 'hidden';
    },

    /**
     * Configura o modal de outras sedes.
     * ⚠️ CORRIGIDO: Agora configurado corretamente.
     */
    setupModalSedes: function() {
        var btn = document.getElementById('btnOutrasSedes');
        
        if (!btn) {
            console.warn('⚠️ Botão "Ver Outras Sedes" não encontrado');
            return;
        }
        
        btn.addEventListener('click', function() {
            BlogUtils.abrirModalSedes();
        });
        
        console.log('🗺️ Modal de sedes configurado');
    },

    /**
     * Abre o modal com as opções de sedes.
     * ⚠️ CORRIGIDO: Usa classes CSS que já existem no style.css.
     */
    abrirModalSedes: function() {
        var existente = document.getElementById('modalSedesOverlay');
        if (existente) existente.remove();
        
        var overlay = document.createElement('div');
        overlay.id = 'modalSedesOverlay';
        overlay.className = 'modal-objetivo-overlay modal-sedes-overlay';
        overlay.innerHTML = 
            '<div class="modal-objetivo-container modal-sedes-container">' +
                '<div class="modal-objetivo-header modal-sedes-header">' +
                    '<button class="modal-objetivo-close modal-sedes-close" id="modalSedesClose" aria-label="Fechar modal">✕</button>' +
                    '<div class="modal-objetivo-icone">📍</div>' +
                    '<h2>Nossas Outras Sedes</h2>' +
                '</div>' +
                '<div class="modal-objetivo-body modal-sedes-body">' +
                    '<div class="modal-sedes-lista">' +
                        '<button class="sede-btn" data-sede="rodoviaria">' +
                            '<span class="sede-icone">🚌</span>' +
                            '<span class="sede-info">' +
                                '<span class="sede-nome">Rodoviária do Plano Piloto</span>' +
                                '<span class="sede-descricao">Terminal rodoviário central de Brasília</span>' +
                            '</span>' +
                        '</button>' +
                        '<button class="sede-btn" data-sede="asa-norte">' +
                            '<span class="sede-icone">🏢</span>' +
                            '<span class="sede-info">' +
                                '<span class="sede-nome">Asa Norte</span>' +
                                '<span class="sede-descricao">Região administrativa norte de Brasília</span>' +
                            '</span>' +
                        '</button>' +
                        '<button class="sede-btn" data-sede="asa-sul">' +
                            '<span class="sede-icone">🏛️</span>' +
                            '<span class="sede-info">' +
                                '<span class="sede-nome">Asa Sul</span>' +
                                '<span class="sede-descricao">Região administrativa sul de Brasília</span>' +
                            '</span>' +
                        '</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        
        document.body.appendChild(overlay);
        
        setTimeout(function() {
            overlay.classList.add('visivel');
        }, 50);
        
        var fechar = function() {
            overlay.classList.remove('visivel');
            document.body.style.overflow = '';
            
            setTimeout(function() {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            }, 300);
            
            document.removeEventListener('keydown', escHandler);
        };
        
        document.getElementById('modalSedesClose').addEventListener('click', fechar);
        
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) fechar();
        });
        
        var escHandler = function(e) {
            if (e.key === 'Escape') {
                fechar();
            }
        };
        document.addEventListener('keydown', escHandler);
        
        // Configura os botões de cada sede
        var botoesSede = overlay.querySelectorAll('.sede-btn');
        botoesSede.forEach(function(btnSede) {
            btnSede.addEventListener('click', function() {
                var sede = this.getAttribute('data-sede');
                BlogUtils.atualizarMapaSede(sede);
                fechar();
            });
        });
        
        setTimeout(function() {
            var closeBtn = document.getElementById('modalSedesClose');
            if (closeBtn) closeBtn.focus();
        }, 100);
        
        document.body.style.overflow = 'hidden';
    },

    /**
     * Atualiza o iframe do mapa com a localização da sede selecionada.
     */
    atualizarMapaSede: function(sede) {
        var iframe = document.getElementById('mapaPrincipal');
        if (!iframe) return;
        
        var mapas = {
            'rodoviaria': 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3839.196484521055!2d-47.885096024741564!3d-15.793590322935502!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x935a3ae1c26d3f1b%3A0xb063a94cdc919e9c!2sRodovi%C3%A1ria%20Plano%20Piloto%20-%20Plano%20Piloto%2C%20Bras%C3%ADlia%20-%20DF!5e0!3m2!1spt-BR!2sbr!4v1783620690772!5m2!1spt-BR!2sbr',
            'asa-norte': 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d30718.174641079728!2d-47.9078006824491!3d-15.76320518183819!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x935a3a5234fcfd1f%3A0x8eff4eece5843e21!2sAsa%20Norte%2C%20Bras%C3%ADlia%20-%20DF!5e0!3m2!1spt-BR!2sbr!4v1787158984139!5m2!1spt-BR!2sbr',
            'asa-sul': 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d30709.651612750706!2d-47.92183048237435!3d-15.819425078742798!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x935a3ac9f5dc25bd%3A0xb3f9fcf19595135c!2sAsa%20Sul%2C%20Bras%C3%ADlia%20-%20DF!5e0!3m2!1spt-BR!2sbr!4v1787158940602!5m2!1spt-BR!2sbr'
        };
        
        if (mapas[sede]) {
            iframe.src = mapas[sede];
            console.log('📍 Mapa atualizado para: ' + sede);
        }
    }
};

/**
 * Configura o Scroll Reveal (revelação ao rolar).
 */
function setupScrollReveal() {
    if (!('IntersectionObserver' in window)) {
        document.querySelectorAll('.revelar-secao, .revelar-esquerda, .revelar-direita, .revelar-item').forEach(function(el) {
            el.classList.add('visivel');
        });
        return;
    }

    var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visivel');
                observer.unobserve(entry.target);
            }
        });
    }, {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    });

    var elementos = document.querySelectorAll('.revelar-secao, .revelar-esquerda, .revelar-direita, .revelar-item');
    elementos.forEach(function(el) {
        observer.observe(el);
    });

    console.log('👁️ Scroll reveal configurado para ' + elementos.length + ' elementos');
}

/**
 * Configura a pausa suave do carrossel de marcas.
 */
function setupMarcasHoverSuave() {
    var track = document.getElementById('marcasTrack');
    var wrapper = document.querySelector('.marcas-carrossel-wrapper');
    
    if (!track || !wrapper) return;
    
    var timeoutPausar = null;
    var timeoutRetomar = null;
    
    function pausarSuavemente() {
        if (timeoutRetomar) {
            clearTimeout(timeoutRetomar);
            timeoutRetomar = null;
        }
        
        timeoutPausar = setTimeout(function() {
            track.classList.add('marcas-pausada');
        }, 150);
    }
    
    function retomarSuavemente() {
        if (timeoutPausar) {
            clearTimeout(timeoutPausar);
            timeoutPausar = null;
        }
        
        track.classList.remove('marcas-pausada');
    }
    
    wrapper.addEventListener('mouseenter', pausarSuavemente);
    wrapper.addEventListener('mouseleave', retomarSuavemente);
    
    wrapper.addEventListener('touchstart', pausarSuavemente);
    wrapper.addEventListener('touchend', retomarSuavemente);
    
    console.log('🖱️ Pausa suave configurada para o carrossel de marcas');
}

// Inicializa todos os utilitários
document.addEventListener('DOMContentLoaded', function() {
    BlogUtils.setupMobileMenu();
    BlogUtils.setupNewsletter();
    BlogUtils.setupModaisObjetivos();
    BlogUtils.setupModaisAcoes();
    BlogUtils.setupModalSedes();
    setupScrollReveal();
    setupMarcasHoverSuave();
    console.log('✅ BlogUtils inicializado');
});