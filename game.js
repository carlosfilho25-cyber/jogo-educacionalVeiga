// Variáveis principais do jogo
const totalReceitas = 8;
let receitaAtual = 0;
let vidas = 3;
let sequenciaJogador = [];
let tempoInicio = Date.now();

// Lista de receitas (os desafios de DNA)
const receitas = [
    { alvo: ['A', 'T', 'C', 'G'], nome: 'Olho Azul' },
    { alvo: ['T', 'A', 'G', 'C'], nome: 'Cabelo Liso' },
    { alvo: ['C', 'G', 'A', 'T'], nome: 'Pele Clara' },
    { alvo: ['G', 'C', 'T', 'A'], nome: 'Sardas' },
    { alvo: ['A', 'A', 'T', 'T'], nome: 'Gene Dominante' },
    { alvo: ['C', 'C', 'G', 'G'], nome: 'Gene Recessivo' },
    { alvo: ['T', 'G', 'A', 'C'], nome: 'Gene Mutante' },
    { alvo: ['G', 'T', 'C', 'A'], nome: 'Fator RH' }
];

// Elementos da tela
const elVidas = document.getElementById('lives');
const elProgresso = document.getElementById('progress');
const elAlvoDNA = document.getElementById('target-dna');
const elJogadorDNA = document.getElementById('player-dna');
const elInventario = document.getElementById('inventory');
const btnValidar = document.getElementById('btn-validate');
const elFeedback = document.getElementById('feedback-message');
const elEndScreen = document.getElementById('end-screen');
const elEndTitle = document.getElementById('end-title');
const elEndText = document.getElementById('end-text');
const btnRestart = document.getElementById('btn-restart');

// Contrato do portal (Avisar que o jogo carregou)
window.parent.postMessage({ type: "vrgame:ready" }, "*");

// Configurar tamanho da tela
function enviarTamanho() {
    window.parent.postMessage({ type: "vrgame:resize", height: document.body.scrollHeight }, "*");
}
window.addEventListener('resize', enviarTamanho);
enviarTamanho();

// Iniciar o jogo
function iniciarJogo() {
    receitaAtual = 0;
    vidas = 3;
    tempoInicio = Date.now();
    elEndScreen.classList.add('hidden');
    atualizarStatus();
    carregarReceita();
}

// Carregar a receita atual
function carregarReceita() {
    if (receitaAtual >= totalReceitas) {
        finalizarJogo(true);
        return;
    }

    const receita = receitas[receitaAtual];
    elAlvoDNA.innerHTML = '';
    
    // Mostra o nome do gene (ex: Olho Azul)
    const tituloGene = document.createElement('div');
    tituloGene.style.width = '100%';
    tituloGene.style.textAlign = 'center';
    tituloGene.style.fontWeight = 'bold';
    tituloGene.style.marginBottom = '10px';
    tituloGene.innerText = `Gene: ${receita.nome}`;
    elAlvoDNA.appendChild(tituloGene);

    // Cria as peças alvo
    receita.alvo.forEach(base => {
        const box = document.createElement('div');
        box.className = 'base-box';
        box.innerText = base;
        elAlvoDNA.appendChild(box);
    });

    sequenciaJogador = [];
    renderizarBancada();
}

// Desenhar os espaços vazios na bancada
function renderizarBancada() {
    elJogadorDNA.innerHTML = '';
    const receita = receitas[receitaAtual];

    receita.alvo.forEach((_, index) => {
        const slot = document.createElement('div');
        slot.className = 'base-box dropzone';
        slot.dataset.index = index;

        // Se o jogador já colocou uma peça aqui
        if (sequenciaJogador[index]) {
            slot.innerText = sequenciaJogador[index];
            slot.classList.remove('dropzone');
            slot.classList.add('draggable');
            // Clicar remove a peça (ajuda no celular)
            slot.addEventListener('click', () => {
                sequenciaJogador[index] = null;
                renderizarBancada();
            });
        } else {
            // Configurar área de Drop (Arrastar e Soltar)
            slot.addEventListener('dragover', (e) => {
                e.preventDefault();
                slot.classList.add('hover');
            });
            slot.addEventListener('dragleave', () => slot.classList.remove('hover'));
            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                slot.classList.remove('hover');
                const baseArrastada = e.dataTransfer.getData('text');
                sequenciaJogador[index] = baseArrastada;
                renderizarBancada();
            });
        }

        elJogadorDNA.appendChild(slot);
    });

    // Só libera o botão de validar se todos os espaços estiverem preenchidos
    const preenchido = sequenciaJogador.length === receita.alvo.length && sequenciaJogador.every(b => b !== null);
    btnValidar.disabled = !preenchido;
}

// Configurar o inventário (Arrastar e Clicar para celular)
document.querySelectorAll('.draggable').forEach(item => {
    // Para Computador (Arrastar)
    item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text', e.target.dataset.base);
    });

    // Para Celular (Clicar) - acha o primeiro espaço vazio
    item.addEventListener('click', () => {
        const receita = receitas[receitaAtual];
        const espacoVazio = sequenciaJogador.findIndex(b => b === null || b === undefined);
        
        // Se achar um vazio ou ainda não estiver cheio
        if (espacoVazio !== -1 || sequenciaJogador.length < receita.alvo.length) {
            const index = espacoVazio !== -1 ? espacoVazio : sequenciaJogador.length;
            sequenciaJogador[index] = item.dataset.base;
            renderizarBancada();
        }
    });
});

// Atualizar vidas e progresso na tela
function atualizarStatus() {
    elVidas.innerText = `Vidas: ${'❤️'.repeat(vidas)}`;
    elProgresso.innerText = `Receitas: ${receitaAtual} / ${totalReceitas}`;
}

// Mostrar mensagens de acerto ou erro
function mostrarFeedback(texto, tipo) {
    elFeedback.innerText = texto;
    elFeedback.className = tipo === 'sucesso' ? 'feedback-success' : 'feedback-error';
    
    setTimeout(() => {
        elFeedback.className = 'hidden';
    }, 2000);
}

// Botão de Validar
btnValidar.addEventListener('click', () => {
    const receita = receitas[receitaAtual];
    const acertou = sequenciaJogador.every((base, index) => base === receita.alvo[index]);

    if (acertou) {
        mostrarFeedback("DNA Perfeito! Você criou o gene.", 'sucesso');
        receitaAtual++;
        atualizarStatus();
        setTimeout(carregarReceita, 1500);
    } else {
        vidas--;
        atualizarStatus();
        mostrarFeedback("Errado! O DNA não combina.", 'erro');
        sequenciaJogador = []; // Limpa a bancada
        setTimeout(renderizarBancada, 1000);

        if (vidas <= 0) {
            setTimeout(() => finalizarJogo(false), 1500);
        }
    }
});

// Fim de Jogo
function finalizarJogo(vitoria) {
    elEndScreen.classList.remove('hidden');
    
    if (vitoria) {
        elEndTitle.innerText = "Parabéns!";
        elEndTitle.style.color = "var(--success)";
        elEndText.innerText = "Você montou todos os DNAs e completou a Bancada Genética!";
    } else {
        elEndTitle.innerText = "Fim de Jogo";
        elEndTitle.style.color = "var(--error)";
        elEndText.innerText = "Você ficou sem vidas. Tente novamente!";
    }

    // Avisar o portal que o jogo terminou
    const tempoTotal = Date.now() - tempoInicio;
    window.parent.postMessage({
        type: "vrgame:finish",
        score: vitoria ? totalReceitas : receitaAtual,
        maxScore: totalReceitas,
        timeMs: tempoTotal,
        detail: { jogo: "bancada-genetica" }
    }, "*");
}

// Botão de reiniciar
btnRestart.addEventListener('click', iniciarJogo);

// Escutar mensagens do portal (Tema e Tela Cheia)
window.addEventListener('message', (event) => {
    if (event.data === "vrgame:fullscreen") {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
});

// Dá o pontapé inicial
iniciarJogo();