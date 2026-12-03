// =========================================
// CONFIGURAÇÕES
// =========================================
const VIDAS_INICIAIS = 3;
const RECEITAS_POR_PAGINA = 4;
const PERMITIR_CONSULTAR_LIVRO = true; // false = o jogador não pode abrir o livro durante o jogo

// Receitas (o livro é montado automaticamente a partir desta lista)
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
const totalReceitas = receitas.length;

// Falas do mascote
const FALAS = {
    menu: ['Oi! Vamos criar DNA, nya~?', 'Pronto para o laboratório, nya?'],
    livro: ['Estude bem as receitas, nya!', 'Decore as sequências!'],
    acerto: ['Nya! Acertou!', 'Perfeito, nya~!', 'Você é demais!'],
    erro: ['Nyaa... tente de novo!', 'Quase! Lembre da receita.', 'Ops! Olhe o livro na próxima.'],
    vitoria: 'Nyaa! Você completou tudo! 🎉',
    derrota: 'Não desanime, nya! Estude de novo!'
};

// =========================================
// ESTADO
// =========================================
let ordem = [];
let posicao = 0;            // quantas receitas já foram acertadas
let vidas = VIDAS_INICIAIS;
let sequenciaJogador = [];
let bloqueado = false;      // trava cliques durante as animações
let jogoAtivo = false;
let tempoInicio = Date.now();
let paginaLivro = 0;
let livroOrigem = 'menu';   // 'menu' ou 'jogo'
let timers = [];
let timerFeedback = null;
let timerFala = null;

// =========================================
// ELEMENTOS
// =========================================
const $ = (id) => document.getElementById(id);
const elStart = $('start-screen');
const elInstr = $('instructions-screen');
const elBook = $('book-screen');
const elApp = $('app');
const elVidas = $('lives');
const elProgresso = $('progress');
const elBarra = $('progress-bar');
const elGeneName = $('gene-name');
const elGeneHint = $('gene-hint');
const elJogadorDNA = $('player-dna');
const btnValidar = $('btn-validate');
const btnVerLivro = $('btn-open-book');
const elFeedback = $('feedback-message');
const elEndScreen = $('end-screen');
const elEndTitle = $('end-title');
const elEndText = $('end-text');
const elMascote = $('mascote');
const elFala = $('mascote-fala');

// =========================================
// CONTRATO DO PORTAL
// =========================================
function enviarMensagemPortal(msg) {
    try { window.parent.postMessage(msg, '*'); } catch (e) { /* ignora */ }
}
function enviarTamanho() {
    enviarMensagemPortal({ type: 'vrgame:resize', height: document.body.scrollHeight });
}
enviarMensagemPortal({ type: 'vrgame:ready' });
window.addEventListener('resize', enviarTamanho);
enviarTamanho();

window.addEventListener('message', (event) => {
    if (event.data === 'vrgame:fullscreen') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else document.exitFullscreen();
    }
});

// =========================================
// UTILIDADES
// =========================================
const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

function embaralhar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function agendar(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
}
function limparTimers() {
    timers.forEach(clearTimeout);
    timers = [];
}

function formatarTempo(ms) {
    const total = Math.round(ms / 1000);
    const m = Math.floor(total / 60);
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
}

// =========================================
// MASCOTE
// =========================================
function falar(texto, ms = 2800) {
    elFala.textContent = texto;
    elFala.classList.add('visivel');
    clearTimeout(timerFala);
    timerFala = setTimeout(() => elFala.classList.remove('visivel'), ms);
}

function mascoteReagir(estado, fala) {
    elMascote.classList.remove('feliz', 'triste');
    void elMascote.offsetWidth; // reinicia a animação
    elMascote.classList.add(estado);
    setTimeout(() => elMascote.classList.remove(estado), 1000);
    if (fala) falar(fala);
}

// =========================================
// TELAS
// =========================================
function mostrarTela(tela) {
    // tela: menu | instrucoes | livro | livro-jogo | jogo | fim
    document.body.dataset.tela = tela === 'livro-jogo' ? 'jogo' : tela;
    elStart.classList.toggle('hidden', tela !== 'menu');
    elInstr.classList.toggle('hidden', tela !== 'instrucoes');
    elBook.classList.toggle('hidden', tela !== 'livro' && tela !== 'livro-jogo');
    elApp.classList.toggle('hidden', !['jogo', 'livro-jogo', 'fim'].includes(tela));
    setTimeout(enviarTamanho, 50);
}

$('btn-play').addEventListener('click', () => mostrarTela('instrucoes'));
$('btn-start-game').addEventListener('click', () => abrirLivro('menu'));

$('btn-restart').addEventListener('click', () => {
    limparTimers();
    jogoAtivo = false;
    elEndScreen.classList.add('hidden');
    mostrarTela('menu');
    falar(sortear(FALAS.menu));
});

$('btn-again').addEventListener('click', () => {
    elEndScreen.classList.add('hidden');
    abrirLivro('menu'); // estuda de novo antes de jogar
});

// =========================================
// LIVRO DE RECEITAS
// =========================================
function construirLivro() {
    const container = $('book-pages');
    container.innerHTML = '';
    const totalPaginas = Math.ceil(totalReceitas / RECEITAS_POR_PAGINA);

    for (let p = 0; p < totalPaginas; p++) {
        const pagina = document.createElement('div');
        pagina.className = 'page';

        const titulo = document.createElement('h3');
        titulo.textContent = `Página ${p + 1}`;
        pagina.appendChild(titulo);

        receitas.slice(p * RECEITAS_POR_PAGINA, (p + 1) * RECEITAS_POR_PAGINA).forEach((r, i) => {
            const card = document.createElement('div');
            card.className = 'recipe-card';

            const num = document.createElement('span');
            num.className = 'recipe-num';
            num.textContent = p * RECEITAS_POR_PAGINA + i + 1;

            const nome = document.createElement('span');
            nome.className = 'recipe-name';
            nome.textContent = r.nome;

            const bases = document.createElement('span');
            bases.className = 'recipe-bases';
            r.alvo.forEach((b) => {
                const mini = document.createElement('span');
                mini.className = `mini-base base-${b}`;
                mini.textContent = b;
                bases.appendChild(mini);
            });

            card.append(num, nome, bases);
            pagina.appendChild(card);
        });

        container.appendChild(pagina);
    }
}

function irParaPagina(n) {
    const paginas = document.querySelectorAll('#book-pages .page');
    paginaLivro = Math.max(0, Math.min(n, paginas.length - 1));
    paginas.forEach((p, i) => p.classList.toggle('ativa', i === paginaLivro));
    $('book-indicator').textContent = `Página ${paginaLivro + 1} de ${paginas.length}`;
    $('btn-prev-page').disabled = paginaLivro === 0;
    $('btn-next-page').disabled = paginaLivro === paginas.length - 1;
}

function abrirLivro(origem) {
    livroOrigem = origem;
    irParaPagina(0);
    $('btn-book-ok').textContent = origem === 'jogo' ? '↩ Voltar ao jogo' : 'Já decorei! Jogar';
    mostrarTela(origem === 'jogo' ? 'livro-jogo' : 'livro');
    falar(sortear(FALAS.livro));
}

function fecharLivro() {
    if (livroOrigem === 'jogo') {
        mostrarTela('jogo');
    } else {
        mostrarTela('jogo');
        iniciarJogo();
    }
}

$('btn-prev-page').addEventListener('click', () => irParaPagina(paginaLivro - 1));
$('btn-next-page').addEventListener('click', () => irParaPagina(paginaLivro + 1));
$('btn-book-ok').addEventListener('click', fecharLivro);

if (PERMITIR_CONSULTAR_LIVRO) {
    btnVerLivro.addEventListener('click', () => {
        if (jogoAtivo && !bloqueado) abrirLivro('jogo');
    });
} else {
    btnVerLivro.classList.add('hidden');
}

// =========================================
// JOGO
// =========================================
function iniciarJogo() {
    limparTimers();
    ordem = embaralhar(receitas.map((_, i) => i));
    posicao = 0;
    vidas = VIDAS_INICIAIS;
    bloqueado = false;
    jogoAtivo = true;
    tempoInicio = Date.now();
    elEndScreen.classList.add('hidden');
    atualizarStatus();
    carregarReceita();
    falar('Boa sorte, nya!');
}

function receitaDaVez() {
    return receitas[ordem[posicao]];
}

function carregarReceita() {
    if (posicao >= totalReceitas) {
        finalizarJogo(true);
        return;
    }
    const receita = receitaDaVez();
    elGeneName.textContent = `🧬 ${receita.nome}`;
    elGeneHint.textContent = `Monte a sequência de ${receita.alvo.length} bases. Lembre do livro!`;
    sequenciaJogador = Array(receita.alvo.length).fill(null);
    elJogadorDNA.classList.remove('erro-shake');
    bloqueado = false;
    renderizarBancada();
}

function renderizarBancada(marcas) {
    elJogadorDNA.innerHTML = '';

    sequenciaJogador.forEach((base, index) => {
        const slot = document.createElement('div');
        slot.className = 'base-box';
        slot.dataset.index = index;

        if (base) {
            slot.textContent = base;
            slot.classList.add(`base-${base}`);
            if (marcas && marcas[index]) {
                slot.classList.add(marcas[index]);
            }
            slot.title = 'Clique para remover';
            slot.addEventListener('click', () => removerBase(index));
        } else {
            slot.classList.add('dropzone');
            slot.addEventListener('dragover', (e) => {
                e.preventDefault();
                slot.classList.add('hover');
            });
            slot.addEventListener('dragleave', () => slot.classList.remove('hover'));
            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                slot.classList.remove('hover');
                const baseArrastada = e.dataTransfer.getData('text/plain');
                if (['A', 'T', 'C', 'G'].includes(baseArrastada) && !bloqueado && jogoAtivo) {
                    sequenciaJogador[index] = baseArrastada;
                    renderizarBancada();
                }
            });
        }
        elJogadorDNA.appendChild(slot);
    });

    const preenchido = sequenciaJogador.length > 0 && !sequenciaJogador.includes(null);
    btnValidar.disabled = !preenchido || bloqueado;
}

function colocarBase(base) {
    if (!jogoAtivo || bloqueado) return;
    const vazio = sequenciaJogador.indexOf(null);
    if (vazio === -1) return;
    sequenciaJogador[vazio] = base;
    renderizarBancada();
}

function removerBase(index) {
    if (!jogoAtivo || bloqueado) return;
    sequenciaJogador[index] = null;
    renderizarBancada();
}

// Inventário: arrastar, clicar ou usar o teclado
document.querySelectorAll('#inventory .draggable').forEach((item) => {
    item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.dataset.base);
        e.dataTransfer.effectAllowed = 'copy';
    });
    item.addEventListener('click', () => colocarBase(item.dataset.base));
    item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            colocarBase(item.dataset.base);
        }
    });
});

// Atalhos: A T C G adicionam, Backspace remove, Enter valida, Esc fecha o livro
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !elBook.classList.contains('hidden') && livroOrigem === 'jogo') {
        fecharLivro();
        return;
    }
    if (!jogoAtivo || bloqueado) return;
    if (!elBook.classList.contains('hidden') || !elEndScreen.classList.contains('hidden')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const tecla = e.key.toUpperCase();
    if (e.key.length === 1 && 'ATCG'.includes(tecla)) {
        colocarBase(tecla);
    } else if (e.key === 'Backspace') {
        for (let i = sequenciaJogador.length - 1; i >= 0; i--) {
            if (sequenciaJogador[i]) { removerBase(i); break; }
        }
    } else if (e.key === 'Enter' && !btnValidar.disabled && !e.target.closest('button')) {
        validar();
    }
});

function atualizarStatus() {
    elVidas.textContent = `Vidas: ${'❤️'.repeat(vidas)}${'🖤'.repeat(VIDAS_INICIAIS - vidas)}`;
    elProgresso.textContent = `Receitas: ${posicao} / ${totalReceitas}`;
    elBarra.style.width = `${(posicao / totalReceitas) * 100}%`;
}

function mostrarFeedback(texto, tipo) {
    elFeedback.textContent = texto;
    elFeedback.className = tipo === 'sucesso' ? 'feedback-success' : 'feedback-error';
    clearTimeout(timerFeedback);
    timerFeedback = setTimeout(() => { elFeedback.className = 'hidden'; }, 2000);
}

// =========================================
// VALIDAÇÃO
// =========================================
btnValidar.addEventListener('click', validar);

function validar() {
    if (bloqueado || !jogoAtivo || sequenciaJogador.includes(null)) return;

    const receita = receitaDaVez();
    bloqueado = true; // evita clicar duas vezes e contar em dobro
    btnValidar.disabled = true;

    const marcas = sequenciaJogador.map((base, i) => (base === receita.alvo[i] ? 'certo' : 'errado'));
    const acertou = marcas.every((m) => m === 'certo');

    renderizarBancada(marcas);

    if (acertou) {
        posicao++;
        atualizarStatus();
        mostrarFeedback('DNA Perfeito! Você criou o gene.', 'sucesso');
        mascoteReagir('feliz', sortear(FALAS.acerto));
        agendar(carregarReceita, 1500);
    } else {
        vidas--;
        atualizarStatus();
        elJogadorDNA.classList.add('erro-shake');
        mostrarFeedback('Errado! O DNA não combina.', 'erro');
        mascoteReagir('triste', sortear(FALAS.erro));

        if (vidas <= 0) {
            agendar(() => finalizarJogo(false), 1500);
        } else {
            agendar(() => {
                sequenciaJogador = Array(receita.alvo.length).fill(null);
                elJogadorDNA.classList.remove('erro-shake');
                bloqueado = false;
                renderizarBancada();
            }, 1200);
        }
    }
}

// =========================================
// FIM DE JOGO
// =========================================
function finalizarJogo(vitoria) {
    jogoAtivo = false;
    bloqueado = true;
    mostrarTela('fim');
    elEndScreen.classList.remove('hidden');

    const tempoTotal = Date.now() - tempoInicio;

    if (vitoria) {
        elEndTitle.textContent = 'Parabéns! 🎉';
        elEndTitle.style.color = 'var(--success)';
        elEndText.textContent = `Você montou todos os DNAs e completou a Bancada Genética! Tempo: ${formatarTempo(tempoTotal)}.`;
        mascoteReagir('feliz', FALAS.vitoria);
    } else {
        elEndTitle.textContent = 'Fim de Jogo';
        elEndTitle.style.color = 'var(--error)';
        elEndText.textContent = `Você ficou sem vidas e acertou ${posicao} de ${totalReceitas} receitas. Tente novamente!`;
        mascoteReagir('triste', FALAS.derrota);
    }

    enviarMensagemPortal({
        type: 'vrgame:finish',
        score: vitoria ? totalReceitas : posicao,
        maxScore: totalReceitas,
        timeMs: tempoTotal,
        detail: { jogo: 'bancada-genetica' }
    });
}

// =========================================
// INÍCIO
// =========================================
construirLivro();
irParaPagina(0);
mostrarTela('menu');
setTimeout(() => falar(sortear(FALAS.menu)), 700);a