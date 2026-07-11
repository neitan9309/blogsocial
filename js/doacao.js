/**
 * Sistema de Doação PIX - BlogSocial
 */
document.addEventListener('DOMContentLoaded', function() {
    // ==========================================
    // CONFIGURE SEUS DADOS PIX AQUI
    // ==========================================
    var CHAVE_PIX = 'natanael06124@gmail.com';
    var NOME = 'Natanael Pinto de Andrades';
    var CIDADE = 'BRASILIA';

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
    
    // Inserir após a imagem do QR Code
    if (imgQR && imgQR.parentNode) {
        imgQR.parentNode.insertBefore(loadingEl, imgQR.nextSibling);
    }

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
        var payload = '000201' + merchantInfo + '52040000' + '5303986' + '54' + v.length.toString().padStart(2, '0') + v + '5802BR' + '59' + nomeLimpo.length.toString().padStart(2, '0') + nomeLimpo + '60' + cidadeLimpa.length.toString().padStart(2, '0') + cidadeLimpa + '62070503***' + '6304';
        var crc = crc16(payload);
        return payload + crc;
    }

    function mostrarQR(valor) {
        if (valor === valorSelecionadoAtual) return;
        valorSelecionadoAtual = valor;

        codigoPIX = gerarPayload(valor);
        var url = 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' + encodeURIComponent(codigoPIX) + '&bgcolor=ffffff&color=6C5CE7';

        // Mostrar área do QR Code
        placeholder.style.display = 'none';
        ativo.style.display = 'flex';
        txtValor.textContent = 'R$ ' + valor.toFixed(2).replace('.', ',');
        txtChave.textContent = 'Chave: ' + CHAVE_PIX;
        
        // Mostrar loading, esconder imagem atual
        imgQR.style.display = 'none';
        loadingEl.style.display = 'flex';
        
        // Carregar nova imagem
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

        console.log('QR Code gerado para R$' + valor.toFixed(2));
    }

    botoes.forEach(function(btn) {
        btn.addEventListener('click', function() {
            botoes.forEach(function(b) { b.classList.remove('ativo'); });
            var v = this.getAttribute('data-valor');
            if (v === 'outro') {
                this.classList.add('ativo');
                campoOutro.style.display = 'flex';
                valorOutro.focus();
                return;
            }
            this.classList.add('ativo');
            campoOutro.style.display = 'none';
            mostrarQR(parseFloat(v));
        });
    });

    valorOutro.addEventListener('input', function() {
        var v = parseFloat(this.value);
        if (v > 0 && v <= 9999) mostrarQR(v);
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

    console.log('✅ Sistema de doação PIX inicializado');
});