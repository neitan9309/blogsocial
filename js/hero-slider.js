/**
 * Slider de Imagens da Hero Section
 */
document.addEventListener('DOMContentLoaded', function() {
    var slides = document.querySelectorAll('.hero-slide');
    if (!slides || slides.length < 2) return;

    var indiceAtual = 0;
    var totalSlides = slides.length;

    // Iniciar primeiro slide
    slides[0].classList.add('ativo');

    function proximoSlide() {
        // Remover ativo do slide atual
        slides[indiceAtual].classList.remove('ativo');
        
        // Resetar transform do slide que saiu
        slides[indiceAtual].style.transition = 'none';
        slides[indiceAtual].style.transform = 'scale(1)';
        void slides[indiceAtual].offsetWidth;
        slides[indiceAtual].style.transition = '';

        // Avançar
        indiceAtual = (indiceAtual + 1) % totalSlides;

        // Ativar próximo slide
        slides[indiceAtual].classList.add('ativo');
    }

    // Iniciar slider
    setInterval(proximoSlide, 8000);

    console.log('🖼️ Hero slider iniciado com ' + totalSlides + ' imagens');
});