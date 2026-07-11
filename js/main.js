var BlogUtils = {
    criarCardArtigo: function(artigo) {
        var palavras = artigo.palavrasChave || [];
        if (typeof palavras === 'string') palavras = palavras.split(',');
        var autorNome = artigo.autor_nome || artigo.autor || '';
        var dataPub = artigo.dataPublicacao || artigo.data_publicacao || '';
        return '<article class="artigo-card" onclick="window.location.href=\'artigo.html?id=' + artigo.id + '\'">' +
            '<div class="artigo-imagem"><img src="' + (artigo.imagem || 'https://via.placeholder.com/400x200') + '" alt="' + artigo.titulo + '" loading="lazy" onerror="this.src=\'https://via.placeholder.com/400x200?text=Sem+imagem\'"></div>' +
            '<div class="artigo-info"><h3>' + artigo.titulo + '</h3>' +
            '<div class="palavras-chave">' + palavras.map(function(k) { return '<span class="keyword-tag">' + (typeof k === 'string' ? k.trim() : '') + '</span>'; }).join('') + '</div>' +
            '<div class="artigo-meta"><span>' + new Date(dataPub + 'T12:00:00').toLocaleDateString('pt-BR') + '</span><span>' + autorNome + '</span></div>' +
            '</div></article>';
    },

    setupMobileMenu: function() {
        var btn = document.querySelector('.mobile-menu-btn');
        var nav = document.querySelector('.nav-links');
        if (btn && nav) btn.addEventListener('click', function() { nav.classList.toggle('active'); });
    },

    setupNewsletter: function() {
        var forms = document.querySelectorAll('.newsletter-form');
        forms.forEach(function(form) {
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                var email = form.querySelector('input[type="email"]').value.trim();
                if (!email) return;
                var btn = form.querySelector('button');
                if (btn) { btn.disabled = true; btn.textContent = '...'; }
                
                fetch('/api/newsletter', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: email })
                })
                .then(function(r) { return r.json(); })
                .then(function() { alert('Inscrito com sucesso!'); form.reset(); })
                .catch(function() { alert('Erro ao inscrever.'); })
                .finally(function() { if (btn) { btn.disabled = false; btn.textContent = 'Inscrever'; } });
            });
        });
    }
};

document.addEventListener('DOMContentLoaded', function() {
    BlogUtils.setupMobileMenu();
    BlogUtils.setupNewsletter();
});