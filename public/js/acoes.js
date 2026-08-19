/**
 * Carrossel de Ações Sociais - BlogSocial
 * 
 * Esta classe gerencia o carrossel de ações sociais exibido na página inicial.
 * Cada slide representa uma iniciativa da ONG (educação, meio ambiente, saúde, etc.)
 * 
 * Funcionalidades:
 * - Navegação por botões (anterior/próximo)
 * - Navegação por teclado (setas esquerda/direita)
 * - Navegação por touch/swipe em dispositivos móveis
 * - Indicadores visuais de slide atual
 * - Autoplay com pausa ao passar o mouse
 * - Contador numérico (ex: "2 / 4")
 * - Animação de transição suave entre slides
 */
class AcoesCarrossel {
    constructor() {
        // Índice do slide atualmente visível (começa em 0)
        this.slideAtual = 0;
        
        // Total de slides no carrossel (preenchido após carregar elementos)
        this.totalSlides = 0;
        
        // Referências aos elementos DOM
        this.slidesContainer = null;      // Container que desliza horizontalmente
        this.indicadoresContainer = null;  // Container das bolinhas indicadoras
        this.contadorElement = null;       // Elemento que mostra "1 / 4"
        this.btnAnterior = null;           // Botão de navegação esquerda
        this.btnProximo = null;            // Botão de navegação direita
        
        // Configuração do autoplay
        this.autoplayInterval = null;      // Referência para o setInterval
        this.autoplayDelay = 5000;         // Tempo entre trocas automáticas (5 segundos)

        this.init();
    }

    /**
     * Inicializa o carrossel carregando elementos DOM e configurando eventos
     */
    init() {
        this.carregarElementos();
        
        // Se o container de slides não existir na página, encerra
        if (!this.slidesContainer) return;

        // Conta quantos slides existem
        this.totalSlides = this.slidesContainer.querySelectorAll('.acao-slide').length;
        if (this.totalSlides === 0) return;

        console.log('🎠 Carrossel de ações inicializado com ' + this.totalSlides + ' slides');

        this.criarIndicadores();
        this.configurarEventos();
        this.atualizarCarrossel();
        this.iniciarAutoplay();
    }

    /**
     * Obtém referências para todos os elementos DOM necessários
     */
    carregarElementos() {
        this.slidesContainer = document.getElementById('acoesSlides');
        this.indicadoresContainer = document.getElementById('acoesIndicadores');
        this.contadorElement = document.getElementById('acoesContador');
        this.btnAnterior = document.getElementById('acoesAnterior');
        this.btnProximo = document.getElementById('acoesProximo');
    }

    /**
     * Cria dinamicamente as bolinhas indicadoras de slide
     * Uma para cada slide existente no carrossel
     */
    criarIndicadores() {
        if (!this.indicadoresContainer) return;
        this.indicadoresContainer.innerHTML = '';

        for (let i = 0; i < this.totalSlides; i++) {
            const indicador = document.createElement('button');
            indicador.className = 'acoes-indicador';
            indicador.setAttribute('aria-label', 'Ir para slide ' + (i + 1));
            
            // Ao clicar em um indicador, navega diretamente para aquele slide
            indicador.addEventListener('click', () => this.irParaSlide(i));
            
            this.indicadoresContainer.appendChild(indicador);
        }
    }

    /**
     * Configura todos os listeners de eventos:
     * - Botões de navegação
     * - Teclado (setas)
     * - Mouse (pausar autoplay)
     * - Touch (swipe em dispositivos móveis)
     */
    configurarEventos() {
        // Navegação por botões
        if (this.btnAnterior) {
            this.btnAnterior.addEventListener('click', () => this.slideAnterior());
        }
        if (this.btnProximo) {
            this.btnProximo.addEventListener('click', () => this.proximoSlide());
        }

        // Navegação por teclado (funciona apenas quando o carrossel está visível)
        document.addEventListener('keydown', (e) => {
            const carrossel = document.querySelector('.acoes-carrossel');
            if (!carrossel) return;

            // Verifica se o carrossel está visível na tela
            const rect = carrossel.getBoundingClientRect();
            const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
            if (!isVisible) return;

            if (e.key === 'ArrowLeft') this.slideAnterior();
            if (e.key === 'ArrowRight') this.proximoSlide();
        });

        // Pausa o autoplay quando o mouse está sobre o carrossel
        const carrossel = document.querySelector('.acoes-carrossel');
        if (carrossel) {
            carrossel.addEventListener('mouseenter', () => this.pararAutoplay());
            carrossel.addEventListener('mouseleave', () => this.iniciarAutoplay());
        }

        this.configurarTouch();
    }

    /**
     * Configura navegação por gestos de swipe em telas touch
     * Detecta a direção do deslize e navega para o slide correspondente
     */
    configurarTouch() {
        const carrossel = document.querySelector('.acoes-carrossel');
        if (!carrossel) return;

        let touchStartX = 0;
        let touchEndX = 0;

        carrossel.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        carrossel.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            this.processarSwipe(touchStartX, touchEndX);
        }, { passive: true });
    }

    /**
     * Processa o gesto de swipe baseado na diferença entre início e fim do toque
     * @param {number} startX - Posição X inicial do toque
     * @param {number} endX - Posição X final do toque
     */
    processarSwipe(startX, endX) {
        const diff = startX - endX;
        // Só considera swipe se o movimento for maior que 50px
        if (Math.abs(diff) > 50) {
            // diff positivo = arrastou para esquerda = próximo slide
            // diff negativo = arrastou para direita = slide anterior
            diff > 0 ? this.proximoSlide() : this.slideAnterior();
        }
    }

    /**
     * Navega diretamente para um slide específico
     * @param {number} index - Índice do slide de destino (0-based)
     */
    irParaSlide(index) {
        if (index < 0 || index >= this.totalSlides) return;

        // Aplica efeito de fade out no slide atual
        const slides = this.slidesContainer.querySelectorAll('.acao-slide');
        if (slides[this.slideAtual]) {
            slides[this.slideAtual].style.opacity = '0.5';
            slides[this.slideAtual].style.transition = 'opacity 0.3s';
        }

        this.slideAtual = index;
        this.atualizarCarrossel();
        this.reiniciarAutoplay();
    }

    /**
     * Navega para o slide anterior (com comportamento circular)
     */
    slideAnterior() {
        const novoIndex = this.slideAtual === 0 ? this.totalSlides - 1 : this.slideAtual - 1;
        this.irParaSlide(novoIndex);
    }

    /**
     * Navega para o próximo slide (com comportamento circular)
     */
    proximoSlide() {
        const novoIndex = this.slideAtual === this.totalSlides - 1 ? 0 : this.slideAtual + 1;
        this.irParaSlide(novoIndex);
    }

    /**
     * Atualiza a posição do carrossel, indicadores e contador
     * Também reinicia a animação de entrada do conteúdo do slide
     */
    atualizarCarrossel() {
        // Move o track de slides horizontalmente
        if (this.slidesContainer) {
            this.slidesContainer.style.transform = 'translateX(-' + (this.slideAtual * 100) + '%)';
        }

        // Restaura opacidade e anima o conteúdo do slide ativo
        const slides = this.slidesContainer.querySelectorAll('.acao-slide');
        slides.forEach((slide, index) => {
            slide.style.opacity = '1';

            if (index === this.slideAtual) {
                const conteudo = slide.querySelector('.acao-conteudo');
                if (conteudo) {
                    // Reinicia a animação de entrada do conteúdo
                    conteudo.style.animation = 'none';
                    void conteudo.offsetHeight; // Força reflow para reiniciar animação
                    conteudo.style.animation = 'fadeInRight 0.6s ease-out';
                }
            }
        });

        // Atualiza as bolinhas indicadoras
        if (this.indicadoresContainer) {
            const indicadores = this.indicadoresContainer.querySelectorAll('.acoes-indicador');
            indicadores.forEach((ind, i) => {
                ind.classList.toggle('ativo', i === this.slideAtual);
            });
        }

        // Atualiza o contador numérico
        if (this.contadorElement) {
            this.contadorElement.textContent = (this.slideAtual + 1) + ' / ' + this.totalSlides;
        }
    }

    /**
     * Inicia a troca automática de slides
     * Só funciona se houver mais de um slide
     */
    iniciarAutoplay() {
        if (this.totalSlides <= 1) return;
        this.pararAutoplay();
        this.autoplayInterval = setInterval(() => this.proximoSlide(), this.autoplayDelay);
    }

    /**
     * Para a troca automática de slides
     */
    pararAutoplay() {
        if (this.autoplayInterval) {
            clearInterval(this.autoplayInterval);
            this.autoplayInterval = null;
        }
    }

    /**
     * Reinicia o temporizador do autoplay
     * Útil após interação manual do usuário
     */
    reiniciarAutoplay() {
        this.pararAutoplay();
        this.iniciarAutoplay();
    }
}

// Inicializa o carrossel quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', () => {
    window.acoesCarrossel = new AcoesCarrossel();
});