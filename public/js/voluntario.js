/**
 * Sistema de Voluntariado - BlogSocial
 * 
 * Esta classe gerencia o formulário de cadastro de voluntários,
 * oferecendo validação em tempo real de telefone brasileiro.
 * 
 * Funcionalidades:
 * - Máscara e formatação automática de telefone: (XX) XXXXX-XXXX
 * - Validação de DDD e tipo de telefone (fixo ou celular)
 * - Feedback visual em tempo real (borda verde/vermelha)
 * - Modal de confirmação após cadastro bem-sucedido
 * - Envio dos dados para a API do backend
 * - Fallback para localStorage se o servidor estiver offline
 * - Suporte a colagem (paste) de números
 * - Navegação por teclado preservada
 */
var VoluntarioManager = function() {
    // Referência ao formulário
    this.form = null;
    
    // Referência ao campo de telefone
    this.telefoneInput = null;
    
    // Elemento que exibe feedback de validação do telefone
    this.feedbackTelefone = null;
    
    // Estado da validação do telefone
    this.telefoneValido = false;
    
    // Referência ao modal de confirmação
    this.modalOverlay = null;
    
    this.init();
};

/**
 * Inicializa o gerenciador de voluntariado
 */
VoluntarioManager.prototype.init = function() {
    this.carregarElementos();
    
    // Só prossegue se os elementos essenciais existirem na página
    if (!this.form || !this.telefoneInput) return;
    
    this.criarModal();
    this.configurarEventos();
    this.logInstrucoes();
};

/**
 * Obtém referências para os elementos DOM necessários
 */
VoluntarioManager.prototype.carregarElementos = function() {
    this.form = document.getElementById('formVoluntario');
    this.telefoneInput = document.getElementById('telefone');
    this.feedbackTelefone = document.getElementById('feedbackTelefone');
};

// ==========================================
// MODAL DE CONFIRMAÇÃO
// ==========================================

/**
 * Cria o modal de confirmação de cadastro
 * O modal é criado dinamicamente e adicionado ao final do body
 */
VoluntarioManager.prototype.criarModal = function() {
    // Remove modal existente se houver (evita duplicatas)
    var existente = document.getElementById('modalSucesso');
    if (existente) existente.remove();

    this.modalOverlay = document.createElement('div');
    this.modalOverlay.id = 'modalSucesso';
    this.modalOverlay.className = 'modal-overlay';
    this.modalOverlay.innerHTML = 
        '<div class="modal-container">' +
            '<div class="modal-header">' +
                '<h2>✅ Cadastro Realizado!</h2>' +
                '<button class="modal-close-btn" id="modalCloseBtn">✕</button>' +
            '</div>' +
            '<div class="modal-body">' +
                '<div class="modal-icon">🎉</div>' +
                '<h3 id="modalTitulo">Obrigado por se cadastrar!</h3>' +
                '<p id="modalMensagem">Entraremos em contato em breve.</p>' +
                '<div class="modal-info" id="modalInfo"></div>' +
                '<button class="modal-confirm-btn" id="modalConfirmBtn">Entendido</button>' +
            '</div>' +
        '</div>';
    
    document.body.appendChild(this.modalOverlay);

    var self = this;
    
    // Fecha o modal ao clicar no X
    document.getElementById('modalCloseBtn').addEventListener('click', function() {
        self.fecharModal();
    });
    
    // Fecha o modal ao clicar no botão "Entendido"
    document.getElementById('modalConfirmBtn').addEventListener('click', function() {
        self.fecharModal();
    });
    
    // Fecha o modal ao clicar fora dele (no overlay)
    this.modalOverlay.addEventListener('click', function(e) {
        if (e.target === self.modalOverlay) {
            self.fecharModal();
        }
    });
    
    // Fecha o modal ao pressionar a tecla Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && self.modalOverlay.classList.contains('visivel')) {
            self.fecharModal();
        }
    });
};

/**
 * Exibe o modal com os dados do voluntário cadastrado
 * @param {object} voluntario - Dados do voluntário (nome, email, telefone)
 */
VoluntarioManager.prototype.mostrarModal = function(voluntario) {
    document.getElementById('modalTitulo').textContent = 'Obrigado, ' + voluntario.nome.split(' ')[0] + '!';
    document.getElementById('modalMensagem').textContent = 'Seu cadastro foi realizado com sucesso. Entraremos em contato em breve!';
    document.getElementById('modalInfo').innerHTML = 
        '<div class="modal-info-item">' +
            '<span class="modal-info-icon">👤</span>' +
            '<span><strong>Nome:</strong> ' + voluntario.nome + '</span>' +
        '</div>' +
        '<div class="modal-info-item">' +
            '<span class="modal-info-icon">📧</span>' +
            '<span><strong>E-mail:</strong> ' + voluntario.email + '</span>' +
        '</div>' +
        '<div class="modal-info-item">' +
            '<span class="modal-info-icon">📱</span>' +
            '<span><strong>Telefone:</strong> ' + voluntario.telefoneFormatado + '</span>' +
        '</div>';
    
    this.modalOverlay.classList.add('visivel');
    document.body.style.overflow = 'hidden'; // Impede rolagem do fundo
};

/**
 * Fecha o modal e restaura a rolagem da página
 */
VoluntarioManager.prototype.fecharModal = function() {
    this.modalOverlay.classList.remove('visivel');
    document.body.style.overflow = ''; // Restaura rolagem
};

// ==========================================
// FORMATAÇÃO DE TELEFONE
// ==========================================

/**
 * Remove todos os caracteres não numéricos de uma string
 * @param {string} valor - String com possíveis caracteres não numéricos
 * @returns {string} Apenas os dígitos numéricos
 */
VoluntarioManager.prototype.extrairNumeros = function(valor) {
    return valor.replace(/\D/g, '');
};

/**
 * Aplica a máscara de telefone brasileiro
 * Formatos suportados:
 * - 10 dígitos (fixo): (XX) XXXX-XXXX
 * - 11 dígitos (celular): (XX) XXXXX-XXXX
 * 
 * @param {string} valor - Números puros (apenas dígitos)
 * @returns {string} Número formatado com máscara
 */
VoluntarioManager.prototype.formatarTelefone = function(valor) {
    var numeros = this.extrairNumeros(valor);
    numeros = numeros.substring(0, 11); // Limita a 11 dígitos (máximo Brasil)
    
    if (numeros.length === 0) return '';
    if (numeros.length <= 2) return '(' + numeros;
    if (numeros.length <= 6) return '(' + numeros.substring(0, 2) + ') ' + numeros.substring(2);
    if (numeros.length <= 10) return '(' + numeros.substring(0, 2) + ') ' + numeros.substring(2, 6) + '-' + numeros.substring(6);
    return '(' + numeros.substring(0, 2) + ') ' + numeros.substring(2, 7) + '-' + numeros.substring(7);
};

/**
 * Calcula a posição correta do cursor após a formatação
 * Isso garante que o cursor não pule para o final ao editar o meio do número
 * 
 * @param {string} valorAntigo - Valor antes da formatação
 * @param {string} valorNovo - Valor após formatação
 * @param {number} cursorPosAntigo - Posição do cursor antes
 * @returns {number} Nova posição do cursor
 */
VoluntarioManager.prototype.calcularPosicaoCursor = function(valorAntigo, valorNovo, cursorPosAntigo) {
    var numerosAntigos = this.extrairNumeros(valorAntigo);
    if (numerosAntigos.length === 0) return valorNovo.length;
    
    // Conta quantos caracteres de formatação existem antes do cursor
    var caracteresFormatacaoAntes = 0;
    for (var i = 0; i < cursorPosAntigo && i < valorAntigo.length; i++) {
        if (/\D/.test(valorAntigo[i])) {
            caracteresFormatacaoAntes++;
        }
    }
    
    // Posição em termos de números (ignorando formatação)
    var posicaoNumeros = cursorPosAntigo - caracteresFormatacaoAntes;
    
    // Encontra a posição correspondente no novo valor formatado
    var posicaoAtual = 0;
    var numerosContados = 0;
    for (var i = 0; i < valorNovo.length; i++) {
        if (/\d/.test(valorNovo[i])) {
            if (numerosContados >= posicaoNumeros) break;
            numerosContados++;
        }
        posicaoAtual = i + 1;
    }
    
    return numerosContados < posicaoNumeros ? valorNovo.length : posicaoAtual;
};

/**
 * Manipulador do evento input no campo de telefone
 * Formata o valor e atualiza o feedback de validação
 */
VoluntarioManager.prototype.handleTelefoneInput = function(e) {
    var valorAntigo = e.target.value;
    var cursorPosAntigo = e.target.selectionStart;
    
    var numeros = this.extrairNumeros(valorAntigo);
    var valorFormatado = this.formatarTelefone(numeros);
    
    e.target.value = valorFormatado;
    
    // Reposiciona o cursor no local correto
    var novaPosicao = this.calcularPosicaoCursor(valorAntigo, valorFormatado, cursorPosAntigo);
    e.target.setSelectionRange(novaPosicao, novaPosicao);
    
    this.atualizarFeedback(valorFormatado);
};

/**
 * Manipulador do evento keypress - bloqueia teclas não numéricas
 * Permite teclas de navegação e controle (setas, backspace, etc.)
 */
VoluntarioManager.prototype.handleTelefoneKeypress = function(e) {
    // Permite teclas de controle (Ctrl+C, Ctrl+V, etc.)
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    
    // Lista de teclas permitidas além dos números
    var teclasPermitidas = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab'];
    if (teclasPermitidas.includes(e.key)) return;
    
    // Bloqueia qualquer tecla que não seja número
    if (!/\d/.test(e.key)) {
        e.preventDefault();
    }
};

/**
 * Manipulador do evento paste (colagem) no campo de telefone
 * Extrai apenas números do texto colado e formata adequadamente
 */
VoluntarioManager.prototype.handleTelefonePaste = function(e) {
    e.preventDefault();
    
    var textoCopiado = (e.clipboardData || window.clipboardData).getData('text');
    var numerosColados = this.extrairNumeros(textoCopiado);
    
    if (numerosColados.length === 0) return;
    
    var cursorPos = this.telefoneInput.selectionStart;
    var valorAtual = this.telefoneInput.value;
    
    // Divide o texto atual na posição do cursor
    var numerosAntes = this.extrairNumeros(valorAtual.substring(0, cursorPos));
    var numerosDepois = this.extrairNumeros(valorAtual.substring(cursorPos));
    
    // Combina: números antes + colados + depois
    var novosNumeros = numerosAntes + numerosColados + numerosDepois;
    var valorFormatado = this.formatarTelefone(novosNumeros);
    
    this.telefoneInput.value = valorFormatado;
    
    // Posiciona o cursor após os números colados
    var posicaoCursor = this.calcularPosicaoCursorAposColagem(valorFormatado, numerosAntes.length + numerosColados.length);
    this.telefoneInput.setSelectionRange(posicaoCursor, posicaoCursor);
    
    this.atualizarFeedback(valorFormatado);
};

/**
 * Calcula a posição do cursor após uma operação de colagem
 * @param {string} valorFormatado - Valor formatado final
 * @param {number} posicaoNumeros - Posição em termos de números
 * @returns {number} Posição do cursor no texto formatado
 */
VoluntarioManager.prototype.calcularPosicaoCursorAposColagem = function(valorFormatado, posicaoNumeros) {
    var contadorNumeros = 0;
    for (var i = 0; i < valorFormatado.length; i++) {
        if (/\d/.test(valorFormatado[i])) {
            if (contadorNumeros >= posicaoNumeros) return i;
            contadorNumeros++;
        }
    }
    return valorFormatado.length;
};

// ==========================================
// VALIDAÇÃO DE TELEFONE
// ==========================================

/**
 * Valida um número de telefone brasileiro
 * 
 * Regras:
 * - Deve ter 10 ou 11 dígitos
 * - DDD deve estar entre 11 e 99
 * - Fixo (10 dígitos): não pode começar com 9
 * - Celular (11 dígitos): deve começar com 9
 * 
 * @param {string} numeroLimpo - Apenas dígitos numéricos
 * @returns {object} Resultado da validação com status e mensagem
 */
VoluntarioManager.prototype.validarTelefone = function(numeroLimpo) {
    // Verifica quantidade de dígitos
    if (numeroLimpo.length < 10 || numeroLimpo.length > 11) {
        return {
            valido: false,
            mensagem: 'Telefone deve ter 10 ou 11 dígitos.',
            tipo: 'erro'
        };
    }
    
    // Valida DDD (códigos válidos: 11 a 99)
    var ddd = parseInt(numeroLimpo.substring(0, 2));
    if (ddd < 11 || ddd > 99) {
        return {
            valido: false,
            mensagem: 'DDD inválido.',
            tipo: 'erro'
        };
    }
    
    // Validação para telefone fixo (10 dígitos)
    if (numeroLimpo.length === 10) {
        if (numeroLimpo[2] === '9') {
            return {
                valido: false,
                mensagem: 'Telefone fixo não deve começar com 9.',
                tipo: 'erro'
            };
        }
        return {
            valido: true,
            mensagem: '✅ Telefone fixo válido',
            tipo: 'sucesso',
            formatado: '(' + numeroLimpo.substring(0, 2) + ') ' + numeroLimpo.substring(2, 6) + '-' + numeroLimpo.substring(6),
            tipoTelefone: 'fixo'
        };
    }
    
    // Validação para celular (11 dígitos)
    if (numeroLimpo[2] !== '9') {
        return {
            valido: false,
            mensagem: 'Celular deve começar com 9.',
            tipo: 'erro'
        };
    }
    
    return {
        valido: true,
        mensagem: '✅ Celular válido',
        tipo: 'sucesso',
        formatado: '(' + numeroLimpo.substring(0, 2) + ') ' + numeroLimpo.substring(2, 3) + ' ' + numeroLimpo.substring(3, 7) + '-' + numeroLimpo.substring(7),
        tipoTelefone: 'celular'
    };
};

/**
 * Atualiza o feedback visual da validação do telefone
 * Mostra mensagem e altera classes CSS para indicar estado
 * 
 * @param {string} valorFormatado - Número formatado com máscara
 */
VoluntarioManager.prototype.atualizarFeedback = function(valorFormatado) {
    var numerosLimpos = this.extrairNumeros(valorFormatado);
    
    // Remove classes de validação anteriores
    this.telefoneInput.classList.remove('valido', 'invalido');
    this.feedbackTelefone.className = 'feedback-telefone';
    
    if (numerosLimpos.length === 0) {
        // Campo vazio
        this.feedbackTelefone.textContent = '';
        this.telefoneValido = false;
    } else if (numerosLimpos.length < 10) {
        // Número incompleto
        var faltam = 10 - numerosLimpos.length;
        this.feedbackTelefone.textContent = '⚠️ Digite mais ' + faltam + ' dígito' + (faltam > 1 ? 's' : '');
        this.feedbackTelefone.className = 'feedback-telefone erro';
        this.telefoneInput.classList.add('invalido');
        this.telefoneValido = false;
    } else {
        // Número completo - valida
        var validacao = this.validarTelefone(numerosLimpos);
        if (validacao.valido) {
            this.feedbackTelefone.textContent = validacao.mensagem + ' - ' + validacao.tipoTelefone;
            this.feedbackTelefone.className = 'feedback-telefone sucesso';
            this.telefoneInput.classList.add('valido');
            this.telefoneValido = true;
        } else {
            this.feedbackTelefone.textContent = '❌ ' + validacao.mensagem;
            this.feedbackTelefone.className = 'feedback-telefone erro';
            this.telefoneInput.classList.add('invalido');
            this.telefoneValido = false;
        }
    }
};

// ==========================================
// CONFIGURAÇÃO DE EVENTOS
// ==========================================

/**
 * Configura os listeners de eventos do formulário
 */
VoluntarioManager.prototype.configurarEventos = function() {
    var self = this;
    
    // Evento input: acionado a cada digitação
    this.telefoneInput.addEventListener('input', function(e) {
        self.handleTelefoneInput(e);
    });
    
    // Evento keypress: bloqueia teclas não numéricas
    this.telefoneInput.addEventListener('keypress', function(e) {
        self.handleTelefoneKeypress(e);
    });
    
    // Evento paste: trata colagem de texto
    this.telefoneInput.addEventListener('paste', function(e) {
        self.handleTelefonePaste(e);
    });
    
    // Evento submit: envia o formulário
    this.form.addEventListener('submit', function(e) {
        self.handleSubmit(e);
    });
};

// ==========================================
// SUBMISSÃO DO FORMULÁRIO
// ==========================================

/**
 * Processa o envio do formulário de voluntariado
 * Valida todos os campos e envia para a API
 */
VoluntarioManager.prototype.handleSubmit = function(e) {
    e.preventDefault();
    
    var nome = document.getElementById('nome').value.trim();
    var email = document.getElementById('email').value.trim();
    var telefoneFormatado = this.telefoneInput.value;
    var telefoneNumeros = this.extrairNumeros(telefoneFormatado);

    // Validação do nome
    if (!nome || nome.length < 3) {
        alert('Por favor, informe seu nome completo (mínimo 3 caracteres).');
        return;
    }
    
    // Validação do e-mail
    var regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !regexEmail.test(email)) {
        alert('Por favor, informe um e-mail válido.');
        return;
    }
    
    // Validação do telefone
    var validacaoTel = this.validarTelefone(telefoneNumeros);
    if (!validacaoTel.valido) {
        alert('Telefone inválido.\n\n' + validacaoTel.mensagem);
        return;
    }

    // Monta objeto com dados do voluntário
    var voluntario = {
        nome: nome,
        email: email,
        telefone: telefoneNumeros,
        telefoneFormatado: validacaoTel.formatado,
        tipoTelefone: validacaoTel.tipoTelefone,
        dataRegistro: new Date().toISOString()
    };

    // Salva e mostra confirmação
    this.salvarVoluntario(voluntario);
    this.mostrarModal(voluntario);
    this.resetarFormulario();
};

/**
 * Salva os dados do voluntário
 * Tenta enviar para a API; se falhar, salva no localStorage
 * 
 * @param {object} voluntario - Dados completos do voluntário
 */
VoluntarioManager.prototype.salvarVoluntario = function(voluntario) {
    console.group('🌟 Novo Voluntário Cadastrado');
    console.log('📋 Dados:', voluntario);

    // Tentativa de salvar via API
    try {
        fetch('/api/voluntarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(voluntario)
        })
        .then(function(r) { return r.json(); })
        .then(function(data) {
            console.log('✅ Salvo no servidor:', data);
        })
        .catch(function() {
            console.warn('⚠️ Servidor não disponível, salvando localmente');
            // Fallback: salva no localStorage
            var voluntarios = JSON.parse(localStorage.getItem('voluntarios') || '[]');
            voluntarios.push(voluntario);
            localStorage.setItem('voluntarios', JSON.stringify(voluntarios));
            console.log('💾 Salvo localmente (fallback)');
        });
    } catch (error) {
        console.warn('⚠️ Erro ao salvar, usando localStorage');
        var voluntariosLocal = JSON.parse(localStorage.getItem('voluntarios') || '[]');
        voluntariosLocal.push(voluntario);
        localStorage.setItem('voluntarios', JSON.stringify(voluntariosLocal));
    }

    var totalLocal = JSON.parse(localStorage.getItem('voluntarios') || '[]').length;
    console.log('📊 Total de voluntários (local):', totalLocal);
    console.groupEnd();
};

/**
 * Reseta o formulário para o estado inicial
 */
VoluntarioManager.prototype.resetarFormulario = function() {
    this.form.reset();
    this.telefoneInput.classList.remove('valido', 'invalido');
    this.feedbackTelefone.textContent = '';
    this.feedbackTelefone.className = 'feedback-telefone';
    this.telefoneValido = false;
};

/**
 * Exibe instruções no console para desenvolvedores
 */
VoluntarioManager.prototype.logInstrucoes = function() {
    console.log('📱 Sistema de Voluntariado - BlogSocial');
    console.log('💡 Digite apenas números no campo de telefone');
    console.log('✅ Formatos aceitos: (XX) XXXX-XXXX ou (XX) XXXXX-XXXX');
};

// Inicializa o gerenciador quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    window.voluntarioManager = new VoluntarioManager();
});