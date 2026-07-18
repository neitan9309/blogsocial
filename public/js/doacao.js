/**
 * Sistema de Doação PIX - BlogSocial
 * 
 * Este script gerencia o sistema de doações via PIX na página de doação.
 * 
 * Funcionalidades:
 * - Geração de payload PIX compatível com o padrão brasileiro
 * - Cálculo de CRC16 para validação do código
 * - Geração de QR Code via API externa (api.qrserver.com)
 * - Seleção de valores pré-definidos ou personalizados
 * - Cópia do código PIX para a área de transferência
 * - Feedback visual durante o carregamento do QR Code
 * 
 * ⚠️ IMPORTANTE: Configure os dados do PIX abaixo:
 *    - CHAVE_PIX: Sua chave PIX (CPF, e-mail, telefone ou chave aleatória)
 *    - NOME: Nome do beneficiário (até 25 caracteres, sem acentos)
 *    - CIDADE: Cidade do beneficiário (até 15 caracteres, sem acentos)
 */
document.addEventListener('DOMContentLoaded', function() {
    // ==========================================
    // CONFIGURAÇÃO DOS DADOS PIX
    // Altere aqui para seus dados reais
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
    
    // Estado atual
    var codigoPIX = '';
    var valorSelecionadoAtual = 0;

    // Cria elemento de carregamento para o QR Code
    var loadingEl = document.createElement('div');
    loadingEl.className = 'qrcode-loading';
    loadingEl.innerHTML = '<div class="qrcode-spinner"></div><p>Gerando QR Code...</p>';
    loadingEl.style.display = 'none';
    
    if (imgQR && imgQR.parentNode) {
        imgQR.parentNode.insertBefore(loadingEl, imgQR.nextSibling);
    }

    /**
     * Calcula o CRC16 para validação do payload PIX
     * O CRC16 é obrigatório no padrão PIX para verificar a integridade dos dados
     * @param {string} str - String do payload sem o CRC
     * @returns {string} CRC16 em hexadecimal (4 caracteres)
     */
    function crc16(str) {
        var crc = 0xFFFF;
        for (var i = 0; i < str.length; i++) {
            crc ^= str.charCodeAt(i) << 8;
            for (var j = 0; j < 8; j++) {
                if (crc & 0x8000) {
                    crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    crc = (crc << 1) & 0xFFFF;
                }
            }
        }
        var hex = crc.toString(16).toUpperCase();
        return ('0000' + hex).slice(-4);
    }

    /**
     * Remove acentos e caracteres especiais de uma string
     * O padrão PIX exige texto limpo para nome e cidade
     * @param {string} str - String original
     * @param {number} max - Tamanho máximo permitido
     * @returns {string} String limpa e truncada
     */
    function limpar(str, max) {
        return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9 ]/g, '')
            .trim()
            .substring(0, max);
    }

    /**
     * Gera o payload completo do PIX no formato padrão brasileiro
     * Formato: <id_payload><merchant_info><merchant_category><currency><amount><country><name><city><additional><crc>
     * @param {number} valor - Valor da doação
     * @returns {string} Payload PIX completo com CRC16
     */
    function gerarPayload(valor) {
        var v = valor.toFixed(2);
        var nomeLimpo = limpar(NOME, 25);
        var cidadeLimpa = limpar(CIDADE, 15);
        
        // Merchant Account Information (chave PIX)
        var gui = '0014br.gov.bcb.pix01' + CHAVE_PIX.length.toString().padStart(2, '0') + CHAVE_PIX;
        var merchantInfo = '26' + gui.length.toString().padStart(2, '0') + gui;
        
        // Montagem do payload completo
        var payload = '000201' +                           // Payload Format Indicator
                      merchantInfo +                        // Merchant Account Information
                      '52040000' +                          // Merchant Category Code
                      '5303986' +                           // Transaction Currency (986 = BRL)
                      '54' + v.length.toString().padStart(2, '0') + v +  // Transaction Amount
                      '5802BR' +                            // Country Code
                      '59' + nomeLimpo.length.toString().padStart(2, '0') + nomeLimpo +  // Merchant Name
                      '60' + cidadeLimpa.length.toString().padStart(2, '0') + cidadeLimpa +  // Merchant City
                      '62070503***' +                       // Additional Data Field
                      '6304';                               // CRC16 placeholder
        
        var crc = crc16(payload);
        return payload + crc;
    }

    /**
     * Exibe o QR Code para o valor selecionado
     * Usa a API api.qrserver.com para gerar a imagem do QR Code
     * @param {number} valor - Valor da doação
     */
    function mostrarQR(valor) {
        // Evita regenerar se o valor não mudou
        if (valor === valorSelecionadoAtual) return;
        valorSelecionadoAtual = valor;

        codigoPIX = gerarPayload(valor);
        
        // URL da API de QR Code com parâmetros de cor e tamanho
        var url = 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=' + 
                  encodeURIComponent(codigoPIX) + 
                  '&bgcolor=ffffff&color=6C5CE7';

        // Mostra a área do QR Code e esconde o placeholder
        placeholder.style.display = 'none';
        ativo.style.display = 'flex';
        txtValor.textContent = 'R$ ' + valor.toFixed(2).replace('.', ',');
        txtChave.textContent = 'Chave: ' + CHAVE_PIX;
        
        // Mostra loading enquanto carrega a imagem
        imgQR.style.display = 'none';
        loadingEl.style.display = 'flex';
        
        // Carrega a nova imagem do QR Code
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

    // Configura os botões de valores pré-definidos
    botoes.forEach(function(btn) {
        btn.addEventListener('click', function() {
            // Remove classe ativo de todos os botões
            botoes.forEach(function(b) { b.classList.remove('ativo'); });
            
            var valor = this.getAttribute('data-valor');
            
            // Se for "outro valor", mostra o campo personalizado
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

    // Campo de valor personalizado: gera QR Code conforme digita
    valorOutro.addEventListener('input', function() {
        var valor = parseFloat(this.value);
        if (valor > 0 && valor <= 9999) {
            mostrarQR(valor);
        }
    });

    // Botão de copiar código PIX
    btnCopiar.addEventListener('click', function() {
        if (codigoPIX) {
            navigator.clipboard.writeText(codigoPIX).then(function() {
                btnCopiar.textContent = '✅ Copiado!';
                setTimeout(function() {
                    btnCopiar.textContent = '📋 Copiar código PIX';
                }, 2000);
            }).catch(function() {
                // Fallback para navegadores que não suportam clipboard API
                alert('Código PIX:\n\n' + codigoPIX);
            });
        }
    });

    console.log('✅ Sistema de doação PIX inicializado com sucesso');
});