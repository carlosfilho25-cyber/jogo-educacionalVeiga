// Variáveis principais
const totalReceitas = 8;
let receitaAtual = 0;
let vidas = 3;
let sequenciaJogador = [];
let tempoInicio = Date.now();

// Receitas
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

// Elementos
const elStartScreen = document.getElementById('start-screen');
const elInstructionsScreen = document.getElementById('instructions-screen');
const elApp = document.getElementById('app');

const elVidas = document.getElementById('lives');
const elProgresso = document.getElementById('progress');
const elAlvoDNA = document.getElementById('target-dna');
const elJogadorDNA = document.getElementById('player-dna');
const btnValidar = document.getElementById('btn-validate');
const elFeedback = document.getElementById('feedback-message');
const elEndScreen = document.getElementById('end-screen');
const elEndTitle = document.getElementById('end-title');
const elEndText = document.getElementById('end-text');

// Contrato do portal
window.parent.postMessage({ type: "vrgame:ready" }, "*");
function enviarTamanho() {
    window.parent.postMessage({ type: "vrgame:resize", height: document.body.scrollHeight }, "*");
}
window.addEventListener('resize', enviarTamanho);
enviarTamanho();

// FLUXO DE TELAS
document.getElementById('btn-play').addEventListener('click', () => {
    elStartScreen.classList.add('hidden');
    elInstructionsScreen.classList.remove('hidden');
});

document.getElementById('btn-start-game').addEventListener('click', () => {
    elInstructionsScreen.classList.add('hidden');
    elApp.classList.remove('hidden');
    iniciarJogo();
});

document.getElementById('btn-restart').addEventListener('click', () => {
    elEndScreen.classList.add('hidden');
    elApp.classList.add('hidden');
    elStartScreen.classList.remove('hidden'); // Volta pro menu inicial
});

// INICIAR O JOGO
function iniciarJogo() {
    receitaAtual = 0;
    vidas = 3;
    tempoInicio = Date.now();
    atualizarStatus();
    carregarReceita();
}

function carregarReceita() {
    if (receitaAtual >= totalReceitas) {
        finalizarJogo(true);
        return;
    }

    const receita = receitas[receitaAtual];
    elAlvoDNA.innerHTML = '';
    
    const tituloGene = document.createElement('div');
    tituloGene.style.width = '100%';
    tituloGene.style.textAlign = 'center';
    tituloGene.style.fontWeight = 'bold';
    tituloGene.style.marginBottom = '10px';
    tituloGene.innerText = `Gene: ${receita.nome}`;
    elAlvoDNA.appendChild(tituloGene);

    receita.alvo.forEach(base => {
        const box = document.createElement('div');
        box.className = 'base-box';
        box.innerText = base;
        elAlvoDNA.appendChild(box);
    });

    sequenciaJogador = [];
    renderizarBancada();
}

function renderizarBancada() {
    elJogadorDNA.innerHTML = '';
    const receita = receitas[receitaAtual];

    receita.alvo.forEach((_, index) => {
        const slot = document.createElement('div');
        slot.className = 'base-box dropzone';
        slot.dataset.index = index;

        if (sequenciaJogador[index]) {
            slot.innerText = sequenciaJogador[index];
            slot.classList.remove('dropzone');
            slot.classList.add('draggable');
            
            slot.addEventListener('click', () => {
                sequenciaJogador[index] = null;
                renderizarBancada();
            });
        } else {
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

    const preenchido = sequenciaJogador.length === receita.alvo.length && sequenciaJogador.every(b => b !== null);
    btnValidar.disabled = !preenchido;
}

// Configuração do Inventário (Arrastar e Clicar)
document.querySelectorAll('.draggable').forEach(item => {
    item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text', e.target.dataset.base);
    });

    item.addEventListener('click', () => {
        // Impede clique se o jogo estiver escondido ou finalizado
        if (elApp.classList.contains('hidden') || !elEndScreen.classList.contains('hidden')) return;

        const receita = receitas[receitaAtual];
        const espacoVazio = sequenciaJogador.findIndex(b => b === null || b === undefined);
        
        if (espacoVazio !== -1 || sequenciaJogador.length < receita.alvo.length) {
            const index = espacoVazio !== -1 ? espacoVazio : sequenciaJogador.length;
            sequenciaJogador[index] = item.dataset.base;
            renderizarBancada();
        }
    });
});

function atualizarStatus() {
    elVidas.innerText = `Vidas: ${'❤️'.repeat(vidas)}`;
    elProgresso.innerText = `Receitas: ${receitaAtual} / ${totalReceitas}`;
}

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
        sequenciaJogador = [];
        setTimeout(renderizarBancada, 1000);

        if (vidas <= 0) {
            setTimeout(() => finalizarJogo(false), 1500);
        }
    }
});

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

    const tempoTotal = Date.now() - tempoInicio;
    window.parent.postMessage({
        type: "vrgame:finish",
        score: vitoria ? totalReceitas : receitaAtual,
        maxScore: totalReceitas,
        timeMs: tempoTotal,
        detail: { jogo: "bancada-genetica" }
    }, "*");
}

// Contrato Portal (Fullscreen)
window.addEventListener('message', (event) => {
    if (event.data === "vrgame:fullscreen") {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
});