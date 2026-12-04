// =========================================
// DNA CAINDO E GIRANDO (fundo animado)
// Aparece no menu, no livro e durante o jogo.
// Arquivo independente: cria o canvas e o CSS sozinho.
// =========================================
(function () {
    'use strict';

    const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // CSS necessário (telas transparentes para o DNA aparecer atrás de tudo)
    const estilo = document.createElement('style');
    estilo.textContent = `
        #dna-fundo { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }
        .screen { background: transparent !important; }
        #app { z-index: 1; }
        #app section { background-color: rgba(255, 255, 255, 0.9); }
    `;
    document.head.appendChild(estilo);

    const canvas = document.createElement('canvas');
    canvas.id = 'dna-fundo';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);

    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    // Estilos de hélice, inspirados nas imagens de referência
    const PALETAS = [
        { a: '#E63946', b: '#4A90E2', rung: '#E63946', estilo: 'fita' },      // fita vermelha e azul
        { a: '#8B5CF6', b: '#F59E0B', rung: '#D97706', estilo: 'fita' },      // roxo e laranja
        { a: '#0EA5B7', b: '#67D4E4', rung: '#22B8CF', estilo: 'escada' },    // escada azul-turquesa
        { a: '#F472B6', b: '#3B5BDB', rung: '#F472B6', estilo: 'bolinhas' },  // bolinhas rosa e azul
        { a: '#84CC16', b: '#5E9E1B', rung: '#84CC16', estilo: 'degraus' },   // degraus verdes
        { a: '#A78BCA', b: '#7C5CA8', rung: '#B79AD6', estilo: 'escada' },    // lilás
        { a: '#14B8A6', b: '#F97316', rung: '#F97316', estilo: 'degraus' }    // turquesa e laranja
    ];

    // Tamanho do DNA: 1 = normal, 0.6 = menor, 0.4 = bem pequeno
    const TAMANHO = 0.55;

    let W = 0;
    let H = 0;
    let helices = [];

    function ajustarTamanho() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const quantidade = W < 700 ? 5 : 9;
        while (helices.length < quantidade) helices.push(nova(true));
        helices.length = Math.min(helices.length, quantidade);
    }

    function nova(inicial) {
        const paleta = PALETAS[Math.floor(Math.random() * PALETAS.length)];
        const escala = (0.6 + Math.random() * 0.7) * TAMANHO;
        const comprimento = 220 * escala + Math.random() * 120 * TAMANHO;
        return {
            p: paleta,
            escala: escala,
            raio: 22 * escala,
            passo: 11 * escala,
            giro: 0.32,
            vel: 28 + Math.random() * 36,
            rot: (0.8 + Math.random() * 1.2) * (Math.random() < 0.5 ? -1 : 1),
            fase: Math.random() * Math.PI * 2,
            cx: Math.random() * W,
            balanco: 10 + Math.random() * 20,
            balancoVel: 0.3 + Math.random() * 0.5,
            balancoFase: Math.random() * Math.PI * 2,
            comprimento: comprimento,
            alfa: 0.4 + Math.random() * 0.3,
            y: inicial
                ? Math.random() * (H + comprimento) - comprimento
                : -comprimento - Math.random() * 200
        };
    }

    function linha(x1, y1, x2, y2, largura, cor) {
        ctx.strokeStyle = cor;
        ctx.lineWidth = largura;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function bolinha(x, y, r, cor) {
        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(r, 0.5), 0, Math.PI * 2);
        ctx.fill();
    }

    function desenhar(h, t) {
        const n = Math.floor(h.comprimento / h.passo);
        const cx = h.cx + Math.sin(t * h.balancoVel + h.balancoFase) * h.balanco;
        const e = h.escala;
        const pts = [];

        for (let i = 0; i < n; i++) {
            const ang = h.fase + i * h.giro + t * h.rot;
            const c = Math.cos(ang);
            const s = Math.sin(ang);
            pts.push({ y: h.y + i * h.passo, x1: cx + h.raio * c, x2: cx - h.raio * c, z: s });
        }

        ctx.globalAlpha = h.alfa;

        // 1) degraus que ligam as duas fitas
        pts.forEach((q) => {
            if (h.p.estilo === 'degraus') {
                linha(q.x1, q.y, q.x2, q.y, 4 * e, h.p.rung);
            } else if (h.p.estilo === 'bolinhas') {
                linha(q.x1, q.y, q.x2, q.y, 1.5 * e, h.p.rung);
            } else {
                linha(q.x1, q.y, q.x2, q.y, 2 * e, h.p.rung);
            }
        });

        // 2) fitas laterais (a que está na frente é desenhada por último)
        if (h.p.estilo === 'fita' || h.p.estilo === 'escada') {
            const segs = [];
            for (let i = 0; i < n - 1; i++) {
                const q = pts[i];
                const r = pts[i + 1];
                segs.push({ x1: q.x1, y1: q.y, x2: r.x1, y2: r.y, z: (q.z + r.z) / 2, cor: h.p.a });
                segs.push({ x1: q.x2, y1: q.y, x2: r.x2, y2: r.y, z: -(q.z + r.z) / 2, cor: h.p.b });
            }
            segs.sort((a, b) => a.z - b.z);
            const base = h.p.estilo === 'fita' ? 3.2 : 2;
            segs.forEach((sg) => {
                linha(sg.x1, sg.y1, sg.x2, sg.y2, (base + sg.z * base * 0.6) * e, sg.cor);
            });
        }

        // 3) bolinhas nas pontas (ordenadas pela profundidade)
        if (h.p.estilo === 'bolinhas' || h.p.estilo === 'degraus') {
            const bolas = [];
            pts.forEach((q) => {
                bolas.push({ x: q.x1, y: q.y, z: q.z, cor: h.p.a });
                bolas.push({ x: q.x2, y: q.y, z: -q.z, cor: h.p.b });
            });
            bolas.sort((a, b) => a.z - b.z);
            const tam = h.p.estilo === 'bolinhas' ? 3.6 : 2.6;
            bolas.forEach((b) => bolinha(b.x, b.y, (tam + b.z * tam * 0.5) * e, b.cor));
        }

        ctx.globalAlpha = 1;
    }

    let ultimo = performance.now();
    const inicio = ultimo;

    function quadro(agora) {
        const dt = Math.min((agora - ultimo) / 1000, 0.05);
        ultimo = agora;
        const t = (agora - inicio) / 1000;

        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < helices.length; i++) {
            const h = helices[i];
            h.y += h.vel * dt;
            if (h.y > H + 20) {
                helices[i] = nova(false);
                continue;
            }
            desenhar(h, t);
        }
        requestAnimationFrame(quadro);
    }

    window.addEventListener('resize', ajustarTamanho);
    ajustarTamanho();

    if (reduzMovimento) {
        // quem prefere menos movimento vê o DNA parado
        helices.forEach((h) => desenhar(h, 0));
    } else {
        requestAnimationFrame(quadro);
    }
})();