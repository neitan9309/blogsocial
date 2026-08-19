/**
 * Sistema de Doação PIX - BlogSocial
 * 
 * Este script gerencia o sistema de doações via PIX na página de doação.
 * 
 * ⚠️ ATUALIZADO (2026-08-19):
 * - Adicionados pop-ups para frases de impacto
 * - Adicionados pop-ups para estatísticas
 * - Scroll restaurado ao fechar modais
 */
document.addEventListener('DOMContentLoaded', function() {
    // ==========================================
    // CONFIGURAÇÃO DOS DADOS PIX
    // ==========================================
    var CHAVE_PIX = 'natanael06124@gmail.com';
    var NOME = 'Natanael Pinto de Andrades';
    var CIDADE = 'BRASILIA';

    // Elementos da interface
    var botoes = document.querySelectorAll('.doacao-valor-btn');
    var campoOutro = document.getElementById('campoOutro');
    var valorOutro = document.getElementById('valorOutro');
    var placeholder = document.getElementById('qrcodePlaceholder');
    var ativo = document.getElementById('qrcodeAtivo');
    var imgQR = document.getElementById('qrcodeImagem');
    var txtValor = document.getElementById('valorSelecionado');
    var txtChave = document.getElementById('chavePix');
    var btnCopiar = document.getElementById('btnCopiarPix');
    
    var codigoPIX = '';
    var valorSelecionadoAtual = 0;

    // Elemento de carregamento
    var loadingEl = document.createElement('div');
    loadingEl.className = 'qrcode-loading';
    loadingEl.innerHTML = '<div class="qrcode-spinner"></div><p>Gerando QR Code...</p>';
    loadingEl.style.display = 'none';
    
    if (imgQR && imgQR.parentNode) {
        imgQR.parentNode.insertBefore(loadingEl, imgQR.nextSibling);
    }

    // ==========================================
    // FUNÇÕES DO PIX
    // ==========================================

    function crc16(str) {
        var crc = 0xFFFF;
        for (var i = 0; i < str.length; i++) {
            crc ^= str.charCodeAt(i) << 8;
            for (var j = 0; j < 8; j++) {
                if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
                else crc = (crc << 1) & 0xFFFF;
            }
        }
        var hex = crc.toString(16).toUpperCase();
        return ('0000' + hex).slice(-4);
    }

    function limpar(str, max) {
        return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9 ]/g, '').trim().substring(0, max);
    }

    function gerarPayload(valor) {
        var v = valor.toFixed(2);
        var nomeLimpo = limpar(NOME, 25);
        var cidadeLimpa = limpar(CIDADE, 15);
        
        var gui = '0014br.gov.bcb.pix01' + CHAVE_PIX.length.toString().padStart(2, '0') + CHAVE_PIX;
        var merchantInfo = '26' + gui.length.toString().padStart(2, '0') + gui;
        var payload = '000201' + merchantInfo + '52040000' + '5303986' + 
                      '54' + v.length.toString().padStart(2, '0') + v + 
                      '5802BR' + '59' + nomeLimpo.length.toString().padStart(2, '0') + nomeLimpo + 
                      '60' + cidadeLimpa.length.toString().padStart(2, '0') + cidadeLimpa + 
                      '62070503***' + '6304';
        
        var crc = crc16(payload);
        return payload + crc;
    }

    function mostrarQR(valor) {
        if (valor === valorSelecionadoAtual) return;
        valorSelecionadoAtual = valor;

        codigoPIX = gerarPayload(valor);
        var url = 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' + 
                  encodeURIComponent(codigoPIX) + '&bgcolor=ffffff&color=6C5CE7';

        placeholder.style.display = 'none';
        ativo.style.display = 'flex';
        txtValor.textContent = 'R$ ' + valor.toFixed(2).replace('.', ',');
        txtChave.textContent = 'Chave: ' + CHAVE_PIX;
        
        imgQR.style.display = 'none';
        loadingEl.style.display = 'flex';
        
        var novaImg = new Image();
        novaImg.onload = function() {
            imgQR.src = url;
            imgQR.style.display = 'block';
            loadingEl.style.display = 'none';
        };
        novaImg.onerror = function() {
            loadingEl.innerHTML = '<p style="color:#dc3545;">❌ Erro ao gerar QR Code</p>';
            setTimeout(function() {
                loadingEl.style.display = 'none';
                loadingEl.innerHTML = '<div class="qrcode-spinner"></div><p>Gerando QR Code...</p>';
            }, 3000);
        };
        novaImg.src = url;

        console.log('💳 QR Code PIX gerado para R$ ' + valor.toFixed(2));
    }

    // Configura botões de valores
    botoes.forEach(function(btn) {
        btn.addEventListener('click', function() {
            botoes.forEach(function(b) { b.classList.remove('ativo'); });
            var valor = this.getAttribute('data-valor');
            
            if (valor === 'outro') {
                this.classList.add('ativo');
                campoOutro.style.display = 'flex';
                valorOutro.focus();
                return;
            }
            
            this.classList.add('ativo');
            campoOutro.style.display = 'none';
            mostrarQR(parseFloat(valor));
        });
    });

    valorOutro.addEventListener('input', function() {
        var valor = parseFloat(this.value);
        if (valor > 0 && valor <= 9999) mostrarQR(valor);
    });

    btnCopiar.addEventListener('click', function() {
        if (codigoPIX) {
            navigator.clipboard.writeText(codigoPIX).then(function() {
                btnCopiar.textContent = '✅ Copiado!';
                setTimeout(function() { btnCopiar.textContent = '📋 Copiar código PIX'; }, 2000);
            }).catch(function() {
                alert('Código PIX:\n\n' + codigoPIX);
            });
        }
    });

    // ==========================================
    // ⚠️ NOVO: POP-UPS PARA FRASES DE IMPACTO
    // ==========================================

    function abrirModalFrase(icone, valor, descricao) {
        var existente = document.getElementById('modalFraseOverlay');
        if (existente) existente.remove();
        
        var overlay = document.createElement('div');
        overlay.id = 'modalFraseOverlay';
        overlay.className = 'modal-objetivo-overlay';
        overlay.innerHTML = 
            '<div class="modal-objetivo-container">' +
                '<div class="modal-objetivo-header">' +
                    '<button class="modal-objetivo-close" id="modalFraseClose" aria-label="Fechar modal">✕</button>' +
                    '<div class="modal-objetivo-icone">' + icone + '</div>' +
                    '<h2>' + valor + '</h2>' +
                '</div>' +
                '<div class="modal-objetivo-body">' +
                    '<p>' + descricao + '</p>' +
                    '<button class="modal-objetivo-btn" id="modalFraseBtn">Entendi</button>' +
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
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            }, 300);
            
            document.removeEventListener('keydown', escHandler);
        };
        
        document.getElementById('modalFraseClose').addEventListener('click', fechar);
        document.getElementById('modalFraseBtn').addEventListener('click', fechar);
        
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) fechar();
        });
        
        var escHandler = function(e) {
            if (e.key === 'Escape') fechar();
        };
        document.addEventListener('keydown', escHandler);
        
        setTimeout(function() {
            document.getElementById('modalFraseClose').focus();
        }, 100);
        
        document.body.style.overflow = 'hidden';
    }

    // Configura pop-ups nas frases de impacto
    var frasesImpacto = document.querySelectorAll('.impacto-frase');
    frasesImpacto.forEach(function(frase) {
        frase.style.cursor = 'pointer';
        frase.setAttribute('tabindex', '0');
        frase.setAttribute('role', 'button');
        
        var icone = frase.querySelector('.icone') ? frase.querySelector('.icone').textContent : '💚';
        var valor = frase.querySelector('.valor') ? frase.querySelector('.valor').textContent : '';
        var descricao = frase.querySelector('p:last-child') ? frase.querySelector('p:last-child').textContent : '';
        
        frase.setAttribute('aria-label', 'Clique para saber mais sobre o impacto de ' + valor);
        
        frase.addEventListener('click', function() {
            abrirModalFrase(icone, valor, descricao);
        });
        
        frase.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.click();
            }
        });
    });

    // ==========================================
    // ⚠️ NOVO: POP-UPS PARA ESTATÍSTICAS
    // ==========================================

    function abrirModalEstatistica(icone, numero, label) {
        var existente = document.getElementById('modalEstatisticaOverlay');
        if (existente) existente.remove();
        
        var overlay = document.createElement('div');
        overlay.id = 'modalEstatisticaOverlay';
        overlay.className = 'modal-objetivo-overlay';
        overlay.innerHTML = 
            '<div class="modal-objetivo-container">' +
                '<div class="modal-objetivo-header">' +
                    '<button class="modal-objetivo-close" id="modalEstatisticaClose" aria-label="Fechar modal">✕</button>' +
                    '<div class="modal-objetivo-icone">' + icone + '</div>' +
                    '<h2>' + numero + '</h2>' +
                '</div>' +
                '<div class="modal-objetivo-body">' +
                    '<p>' + label + '</p>' +
                    '<button class="modal-objetivo-btn" id="modalEstatisticaBtn">Entendi</button>' +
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
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            }, 300);
            
            document.removeEventListener('keydown', escHandler);
        };
        
        document.getElementById('modalEstatisticaClose').addEventListener('click', fechar);
        document.getElementById('modalEstatisticaBtn').addEventListener('click', fechar);
        
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) fechar();
        });
        
        var escHandler = function(e) {
            if (e.key === 'Escape') fechar();
        };
        document.addEventListener('keydown', escHandler);
        
        setTimeout(function() {
            document.getElementById('modalEstatisticaClose').focus();
        }, 100);
        
        document.body.style.overflow = 'hidden';
    }

    // Configura pop-ups nas estatísticas
    var cardsEstatistica = document.querySelectorAll('.impacto-card');
    cardsEstatistica.forEach(function(card) {
        card.style.cursor = 'pointer';
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        
        var icone = card.querySelector('.icone') ? card.querySelector('.icone').textContent : '📊';
        var numero = card.querySelector('.numero') ? card.querySelector('.numero').textContent : '';
        var label = card.querySelector('.label') ? card.querySelector('.label').textContent : '';
        
        card.setAttribute('aria-label', 'Clique para saber mais sobre ' + label);
        
        card.addEventListener('click', function() {
            abrirModalEstatistica(icone, numero, label);
        });
        
        card.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.click();
            }
        });
    });

    console.log('✅ Sistema de doação PIX inicializado');
    console.log('📋 Pop-ups configurados para frases e estatísticas');
});