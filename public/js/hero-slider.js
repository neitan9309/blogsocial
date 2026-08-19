/**
 * Slider de Imagens da Hero Section - BlogSocial
 * 
 * Este script gerencia o slideshow de imagens de fundo na seção
 * principal (hero) da página inicial.
 * 
 * Funcionamento:
 * - As imagens trocam automaticamente a cada 8 segundos
 * - Cada slide tem uma animação de zoom suave (zoomIn)
 * - O efeito cria profundidade e dinamismo na página
 * - A transição entre slides é feita com fade (opacity)
 * 
 * O slider só é iniciado se houver 2 ou mais slides no HTML
 */
document.addEventListener('DOMContentLoaded', function() {
    // Obtém todos os elementos com a classe 'hero-slide'
    var slides = document.querySelectorAll('.hero-slide');
    
    // Só inicia o slider se houver pelo menos 2 slides
    if (!slides || slides.length < 2) return;

    // Índice do slide atual (começa no primeiro)
    var indiceAtual = 0;
    var totalSlides = slides.length;

    // Ativa o primeiro slide
    slides[0].classList.add('ativo');

    /**
     * Avança para o próximo slide do carrossel
     * 
     * Para cada transição:
     * 1. Remove a classe 'ativo' do slide atual
     * 2. Reseta a transformação do slide que saiu
     * 3. Avança o índice (circularmente)
     * 4. Ativa o próximo slide
     */
    function proximoSlide() {
        // Remove o slide atual
        slides[indiceAtual].classList.remove('ativo');
        
        // Reseta a transformação do slide que saiu para evitar acúmulo
        slides[indiceAtual].style.transition = 'none';
        slides[indiceAtual].style.transform = 'scale(1)';
        
        // Força o navegador a processar a mudança antes de restaurar a transição
        void slides[indiceAtual].offsetWidth;
        slides[indiceAtual].style.transition = '';

        // Avança para o próximo slide (volta ao primeiro após o último)
        indiceAtual = (indiceAtual + 1) % totalSlides;

        // Ativa o novo slide com animação de zoom
        slides[indiceAtual].classList.add('ativo');
    }

    // Inicia o intervalo de troca automática a cada 8 segundos
    setInterval(proximoSlide, 8000);

    console.log('🖼️ Hero slider iniciado com ' + totalSlides + ' imagens de fundo');
});