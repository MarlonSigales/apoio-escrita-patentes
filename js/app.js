/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * APLICAÇÃO: casca (menu, rotas #/etapa, XP no topo), ligação dos campos aos dados (data-c), salvar automático,
 * ações dos botões (data-acao), caderno de fontes lateral (estilo NotebookLM), janelas e tour.
 */

'use strict';

const App = { p: null, pagina: 'inicio', placar: null, campoAtivo: null, _t: null };

function $(s, r = document) { return r.querySelector(s); }
function $$(s, r = document) { return [...r.querySelectorAll(s)]; }
function avisar(msg, tipo = 'ok', ms = 3500) {
    const a = $('#aviso'); a.textContent = msg; a.className = 'aviso-flutuante visivel ' + tipo;
    clearTimeout(avisar._t); avisar._t = setTimeout(() => a.classList.remove('visivel'), ms);
}
function baixarArquivo(blob, nome) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function escolherArquivo(accept, multiplo = false) {
    return new Promise(ok => {
        const el = $('#arq'); el.value = ''; el.accept = accept; el.multiple = multiplo;
        el.onchange = () => ok(el.files ? [...el.files] : []); el.click();
    });
}
async function copiarTexto(t) {
    try { await navigator.clipboard.writeText(t); avisar('Copiado!'); }
    catch (e) { janelaTexto('Copie o texto', t, null); }
}

function valorDe(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.c && /\.dep$/.test(el.dataset.c)) return el.value ? Number(el.value) : null;
    return el.value;
}

// ------------------------------------------------------------ salvar e redesenhar
function salvar() {
    if (restaurarTravados(App.p)) { avisar('🔒 Patente pronta: os documentos travados não mudam (a alteração foi desfeita).', 'aviso', 5000); App._redesenhar = true; }
    if (App._redesenhar && !App._desenhando) { App._redesenhar = false; App._desenhando = true; setTimeout(() => { App._desenhando = false; renderPagina(true); }, 0); }
    clearTimeout(App._t);
    App._t = setTimeout(() => {
        if (!Armazem.salvar(App.p)) avisar('Não consegui salvar no navegador (memória cheia?). Baixe o ZIP.', 'erro', 6000);
        $('#topbar-selo').textContent = 'salvo ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }, 400);
}

function atualizarPlacar(comemorar = true) {
    const antes = App.placar;
    App.placar = placar(App.p);
    const pl = App.placar;
    if (comemorar && antes && !guiado()) {
        const ganho = pl.xp - antes.xp;
        if (ganho > 0) soltarXP(ganho);
        const novas = pl.medalhas.filter(m => m.ok && !antes.medalhas.find(x => x.id === m.id).ok);
        if (novas.length) comemorarMedalha(novas[0]);
        if (pl.nivel[1] !== antes.nivel[1] && pl.xp > antes.xp) avisar(`${pl.nivel[2]} Subiu de nível: ${pl.nivel[1]}!`, 'ok', 5000);
    }
    $('#xp-topo').innerHTML = `<span title="Nível">${pl.nivel[2]} <b>${esc(pl.nivel[1])}</b></span><span class="barra-xp mini"><i style="width:${pl.prox ? Math.round(100 * (pl.xp - pl.nivel[0]) / (pl.prox[0] - pl.nivel[0])) : 100}%"></i></span><span class="xp-num">${pl.xp} XP</span>`;
    montarMenu();
}

function soltarXP(n) {
    const el = document.createElement('div'); el.className = 'xp-voa'; el.textContent = '+' + n + ' XP';
    document.body.appendChild(el); setTimeout(() => el.remove(), 1400);
}
function comemorarMedalha(m) {
    const el = document.createElement('div'); el.className = 'medalha-pop';
    el.innerHTML = `<span>${m.icone}</span><div><small>Nova medalha!</small><b>${esc(m.nome)}</b><small>${esc(m.desc)}</small></div>`;
    document.body.appendChild(el); setTimeout(() => el.classList.add('sai'), 3200); setTimeout(() => el.remove(), 3800);
    confete();
}
function confete() {
    const c = document.createElement('div'); c.className = 'confete';
    for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = ['#a8e156', '#409580', '#d4a017', '#085357', '#e57373'][i % 5]; s.style.animationDelay = Math.random() * 0.4 + 's'; c.appendChild(s); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 2200);
}

function montarMenu() {
    const pl = App.placar, prox = proximaEtapa();
    let grupo = '', h = '';
    for (const e of etapasDe(App.p)) {
        if (e.grupo !== grupo) { grupo = e.grupo; h += `<span class="sidebar-grupo">${esc(grupo)}</span>`; }
        const st = estadoEtapa(pl, e.id);
        h += `<a href="#/${e.id}" class="sidebar-link ${App.pagina === e.id ? 'ativo' : ''} ${st ? 'etapa-' + st : ''} ${prox === e.id ? 'etapa-proxima' : ''}"><span class="sidebar-num">${st === 'feito' ? '✓' : e.icone}</span>${esc(e.titulo)}</a>`;
    }
    document.body.dataset.guiado = guiado() ? '1' : '0';
    $('#sidebar-nav').innerHTML = guiado() ? menuGuia(App.p) : h;
    $('#topbar-projeto-nome').textContent = nomeDoPedido(App.p) || 'Sem título';
    if (document.body.dataset.modo !== App.p.modo) {
        document.body.dataset.modo = App.p.modo;
        $('.topbar-zip').textContent = ehRegistro(App.p) ? '⬇ Documentos' : '⬇ 8 documentos';
        $('.topbar-zip').title = ehRegistro(App.p) ? 'Baixar os documentos e o pedido' : 'Baixar os 8 documentos e o projeto';
        $('.sidebar-arquivo [data-acao="baixar-tudo"]').textContent = ehRegistro(App.p) ? '⬇ Baixar ZIP (documentos)' : '⬇ Baixar ZIP (8 documentos)';
    }
}

function renderPagina(manter = false) {
    const y = window.scrollY;
    const pg = PAGINAS[App.pagina] || PAGINAS.inicio;
    App.placar = App.placar || placar(App.p);
    $('#app').innerHTML = `<div class="container">${pg.render(App.p)}</div>`;
    if (pg.depois) pg.depois(App.p);
    const ets = etapasDe(App.p), i = ets.findIndex(e => e.id === App.pagina);
    const ant = ets[i - 1], prox = ets[i + 1];
    $('#etapa-nav').innerHTML = (ant ? `<a class="btn btn-secondary" href="#/${ant.id}"><small>◀ anterior</small>${esc(ant.titulo)}</a>` : '') + (prox ? `<a class="btn btn-primary etapa-nav-proxima" href="#/${prox.id}"><small>próxima ▶</small>${esc(prox.titulo)}</a>` : '');
    if (guiado()) {
        $('#etapa-nav').innerHTML = '';
        if (App.pagina !== 'inicio') $('#app .container').insertAdjacentHTML('afterbegin', '<div class="guia-volta"><button type="button" class="btn btn-primary btn-sm" data-acao="guia-ir" data-p="' + passoAtual(App.p) + '">Voltar ao passo a passo</button></div>');
    }
    explicarTermos($('#app'));
    aplicarTravaNaTela();
    hidratarImagens();
    montarMenu();
    if (manter) window.scrollTo(0, y); else window.scrollTo(0, 0);
    if (App.rolarPara) { const c = document.getElementById(App.rolarPara); App.rolarPara = null; if (c) c.scrollIntoView({ block: 'start' }); }
}

async function hidratarImagens() {
    for (const img of $$('img[data-img]')) { const u = await Imagens.url(img.dataset.img); if (u) img.src = u; }
}

function rota() {
    let id = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || 'inicio';
    const ancora = { entenda: 'pi-ou-mu', divulgacao: 'divulgacoes' }[id];
    if (ancora) { id = 'ficha'; App.rolarPara = ancora; }
    App.pagina = PAGINAS[id] && etapasDe(App.p).some(e => e.id === id) ? id : 'inicio';
    const patente = !ehRegistro(App.p);
    if (patente && ['inventores', 'universidade', 'entrega', 'revisao'].includes(App.pagina)) sincronizarInventores(App.p, 'ficha');
    if (patente && ['classificacao', 'buscas'].includes(App.pagina)) marcarClassesPelaIdeia(App.p);
    if (patente && App.pagina !== 'inicio' && App.pagina !== 'ficha' && temBase(App.p)) {
        const feito = autoPreencher(App.p);
        if (feito.length) { salvar(); atualizarPlacar(); avisar('⚡ Pré-preenchido com o que você já escreveu: ' + feito.slice(0, 6).join(', ') + (feito.length > 6 ? '…' : ''), 'ok', 6000); }
    }
    document.body.classList.remove('sidebar-aberta');
    renderPagina();
}

/** Com a patente pronta travada: aviso no topo das páginas travadas e campos/botões que mudariam os documentos desligados. */
const ACOES_TRAVADAS = { relatorio: ['rascunho-tudo', 'aplicar-relatorio-ia', 'desfazer-relatorio-ia'], reivindicacoes: ['rascunho-reivindicacoes', 'add-reiv-ind', 'add-reiv-dep', 'subir-reiv'],
    desenhos: ['add-desenho', 'fig-mover', 'fig-tool', 'fig-grade', 'imagem-desenho', 'fig-tirar-fundo'], resumo: [] };
function aplicarTravaNaTela() {
    const p = App.p;
    if (!caminhosTravados(p).length) return;
    const pagTrav = p.trava.partes.includes(App.pagina);
    if (pagTrav) {
        const c = $('#app .container');
        if (c) c.insertAdjacentHTML('afterbegin', `<div class="card aviso-trava">🔒 <b>Patente pronta:</b> ${esc(NOMES_TRAVA[App.pagina])} travado${App.pagina === 'reivindicacoes' || App.pagina === 'desenhos' ? 's' : ''} desde ${dataBR(p.trava.data)}. Dá para ler, baixar e usar nas buscas, mas nada é alterado. <label class="campo-inline"><input type="checkbox" data-acao="trava" checked> manter travado</label></div>`);
    }
    for (const el of $$('#app [data-c]')) if (campoTravado(p, el.dataset.c)) { el.disabled = true; el.title = 'Travado: patente pronta'; }
    const acoes = Object.entries(ACOES_TRAVADAS).filter(([k]) => p.trava.partes.includes(k)).flatMap(([, a]) => a);
    for (const el of $$('#app [data-acao]')) {
        const a = el.dataset.acao;
        const bloq = acoes.includes(a) || (a === 'remover' && p.trava.partes.includes(el.dataset.lista)) || (a === 'rascunho' && campoTravado(p, el.dataset.c || '')) ||
            (a === 'rascunho-tudo' && p.trava.partes.includes(el.dataset.parte)) || (a === 'importar-doc' && p.trava.partes.includes(el.dataset.doc));
        if (bloq) { el.disabled = true; el.title = 'Travado: patente pronta'; }
    }
    if (p.trava.partes.includes('desenhos')) for (const f of $$('#app .fig-celula')) f.classList.add('travada');
}

/** Liga ou desliga a trava "patente pronta". */
function mudarTrava(ligar, el) {
    const p = App.p;
    if (ligar) {
        p.trava.ativo = true;
        const novas = travarPreenchidos(p);
        avisar(novas.length ? '🔒 Travados: ' + novas.map(k => NOMES_TRAVA[k]).join(', ') + ' (e o título). Nada neles será alterado.' : '🔒 Trava ligada: o que você importar agora (relatório, reivindicações, desenhos, resumo) fica travado.', 'ok', 7000);
    } else {
        if (!confirm('Destravar a patente pronta? Relatório, reivindicações, desenhos, resumo e título voltam a poder ser alterados (inclusive pelo pré-preenchimento).')) { if (el) el.checked = true; return; }
        destravar(p); avisar('Trava desligada: os documentos podem ser alterados.', 'aviso', 5000);
    }
    mudou();
}

/** Mudança feita fora de um campo (botão): salva, recalcula e redesenha a página mantendo a rolagem. */
function mudou() { salvar(); atualizarPlacar(); renderPagina(true); }

// ------------------------------------------------------------ edição dos campos
document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.c) {
        gravarCaminho(App.p, el.dataset.c, valorDe(el));
        salvar();
        const conta = $(`[data-conta="${CSS.escape(el.dataset.c)}"]`);
        if (conta) conta.textContent = palavras(el.value) + ' palavras';
        if (/^registro\.\w+\.dados\.titulo$/.test(el.dataset.c)) $('#topbar-projeto-nome').textContent = el.value || 'Sem título';
        if (el.dataset.c === 'titulo') $('#topbar-projeto-nome').textContent = el.value || 'Sem título';
        const m = el.dataset.c.match(/^reivindicacoes\.#([^.]+)\./);
        if (m) {
            const r = App.p.reivindicacoes.find(x => x.id === m[1]), card = el.closest('.reivindicacao');
            if (r && card) { $('.pr-pre', card).textContent = preambuloReiv(App.p, r); $('.pr-exp', card).textContent = expressaoReiv(App.p, r); $('.pr-txt', card).textContent = String(r.texto || '').trim().replace(/\.+$/, '') || '…'; }
        }
        clearTimeout(App._tp); App._tp = setTimeout(() => atualizarPlacar(), 700);
    } else if (el.dataset.acaoTraducao !== undefined) {
        App.p.busca.traducoes[el.dataset.acaoTraducao] = el.value; salvar();
    } else if (el.dataset.acao === 'busca-n') {
        const ex = App.p.busca.executadas[el.dataset.id] = App.p.busca.executadas[el.dataset.id] || {};
        ex[el.dataset.campo] = el.value === '' ? '' : Number(el.value); salvar();
    }
});
document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.acao === 'trava') { mudarTrava(el.checked, el); return; }
    // selects, datas, checkboxes e rádios que mudam a página (ex.: tipo da reivindicação, vínculo)
    if (el.dataset.c && (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' || el.type === 'date')) {
        gravarCaminho(App.p, el.dataset.c, valorDe(el)); mudou();
    } else if (el.dataset.c && el.tagName === 'TEXTAREA' && /desenhos|busca\.termos|ficha\.componentes|resultados/.test(el.dataset.c)) {
        mudou();
    } else if (el.dataset.c && /^busca\.resultados\.#[^.]+\.num$/.test(el.dataset.c)) {
        const id = el.dataset.c.split('#')[1].split('.')[0], rs = App.p.busca.resultados, r = rs.find(x => x.id === id);
        const ja = r && r.num && rs.find(x => x !== r && x.num && mesmoDocumento(x.num, r.num));
        if (ja) { juntarDocumento(ja, r); rs.splice(rs.indexOf(r), 1); avisar(`O documento ${ja.num} já estava na lista: as informações foram juntadas nele, sem criar outra entrada.`, 'aviso', 6000); }
        mudou();
    } else if (el.dataset.c && el.closest('.fig-celula')) {
        salvar(); atualizarPlacar();          // no editor de figuras não redesenha a página (não perde o clique na figura)
    } else if (el.dataset.c && /^universidade\.inventores\.#[^.]+\.nome$/.test(el.dataset.c)) {
        sincronizarInventores(App.p, 'tabela'); salvar(); atualizarPlacar();
    } else if (el.dataset.c && /busca\.termos|ficha\.componentes|classes\.manuais|busca\.depositantes/.test(el.dataset.c)) {
        mudou();
    } else if (el.dataset.acao === 'marcar-classe') {
        const m = App.p.classes.marcadas, c = el.dataset.cod;
        if (el.checked && !m.includes(c)) m.push(c); else if (!el.checked && m.includes(c)) m.splice(m.indexOf(c), 1);
        if (el.checked && el.dataset.tit) App.p.classes.titulos[c] = el.dataset.tit;
        const k = App.p.classes; k.auto = k.auto.filter(x => x !== c); k.recusadas = k.recusadas.filter(x => x !== c); if (!el.checked) k.recusadas.push(c);
        mudou();
    } else if (el.dataset.acao === 'busca-feita') {
        const b = gerarBuscas(App.p).find(x => x.id === el.dataset.id) || {};
        const ex = App.p.busca.executadas[el.dataset.id] = App.p.busca.executadas[el.dataset.id] || {};
        Object.assign(ex, { feita: el.checked, data: hojeISO(), base: b.base, est: b.est, consulta: b.consulta });
        mudou();
    } else if (el.dataset.acao === 'notificante') {
        App.p.universidade.inventores.forEach(i => { i.notificante = i.id === el.dataset.id ? el.checked : false; }); mudou();
    } else if (el.dataset.acao === 'area') {
        const a = App.p.universidade.areasAbrangidas, v = el.dataset.v;
        if (el.checked && !a.includes(v)) a.push(v); else if (!el.checked) a.splice(a.indexOf(v), 1);
        mudou();
    } else if (el.dataset.acao === 'busca-n') mudou();
});
document.addEventListener('focusin', e => { if (e.target.matches('textarea[data-c], input[type=text][data-c]')) App.campoAtivo = e.target.dataset.c; });

// ------------------------------------------------------------ ações
const ACOES = {
    'ir-pi-mu'() { const c = document.getElementById('pi-ou-mu'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    'natureza'(el) { App.p.natureza = el.dataset.v; mudou(); },
    'add-divulgacao'() { App.p.contexto.divulgacoes.push({ id: uid(), data: '', meio: '' }); mudou(); },
    'add-componente'() { const n = App.p.ficha.componentes.length + 1; App.p.ficha.componentes.push({ id: uid(), num: String(n).padStart(2, '0'), nome: '', funcao: '' }); mudou(); },
    'componentes-do-texto'() {
        const p = App.p;
        const achados = componentesDoTexto([p.ficha.solucao, ...Object.values(p.relatorio), p.resumo, ...p.reivindicacoes.map(r => r.texto)].join(' '));
        const novos = achados.filter(a => !p.ficha.componentes.some(c => c.num === a.num));
        p.ficha.componentes.push(...novos); p.ficha.componentes.sort((a, b) => a.num.localeCompare(b.num));
        avisar(novos.length ? `${novos.length} componente(s) encontrado(s). Confira os nomes.` : 'Nenhum "nome (01)" novo nos textos.'); mudou();
    },
    'remover'(el) {
        const lista = lerCaminho(App.p, el.dataset.lista);
        const i = lista.findIndex(x => x.id === el.dataset.id);
        if (i >= 0 && confirm('Remover este item?')) {
            lista.splice(i, 1);
            if (el.dataset.lista === 'reivindicacoes') for (const r of lista) { if (r.dep === i + 1) r.dep = r.dep > 1 ? r.dep - 1 : null; else if (r.dep > i + 1) r.dep--; }
            if (el.dataset.lista === 'universidade.inventores') sincronizarInventores(App.p, 'tabela');
            mudou();
        }
    },
    'add-fonte-arquivo': async () => {
        const arqs = await escolherArquivo('.docx,.txt,.md,.csv,.html,.pdf', true);
        for (const a of arqs) {
            try { const f = await lerArquivoFonte(a); App.p.fontes.push({ id: uid(), ...f, data: hojeISO(), ativa: true }); avisar('Fonte adicionada: ' + f.nome); }
            catch (e) { avisar(e.message, 'erro', 7000); }
        }
        mudou();
    },
    'add-fonte-texto'() {
        janelaTexto('Colar texto como fonte', '', (t, nome) => { if (t.trim()) { App.p.fontes.push({ id: uid(), nome: nome || 'Texto colado', tipo: 'texto', texto: t, data: hojeISO(), ativa: true }); mudou(); } }, { nome: true });
    },
    'abrir-caderno'() { abrirCaderno(); },
    'perguntar'(el) { abrirCaderno(el.dataset.q); },
    'perguntar-campo'(el) {
        App.campoAtivo = el.dataset.c;
        const rot = el.closest('label') ? el.closest('label').firstChild.textContent.trim() : '';
        abrirCaderno(rot + ' ' + (App.p.titulo || ''));
    },
    'inserir-trecho'(el) {
        if (!App.campoAtivo) return avisar('Clique antes no campo onde quer inserir.', 'erro');
        const atual = String(lerCaminho(App.p, App.campoAtivo) || '');
        gravarCaminho(App.p, App.campoAtivo, (atual ? atual.trim() + '\n\n' : '') + el.dataset.texto + ` [fonte ${el.dataset.n}]`);
        avisar('Trecho inserido. Reescreva com as suas palavras e tire a marca [fonte].'); mudou();
    },
    'copiar-pacote'() { copiarTexto(pacoteIA(App.p, App.pagina)); },
    'colar-ia'() {
        janelaTexto('Cole a resposta da IA', '', t => {
            try { const feito = aplicarRespostaIA(App.p, extrairJsonIA(t)); avisar(feito.length ? 'Preenchido: ' + feito.join(', ') : 'Nada novo (só preencho o que está vazio).', 'ok', 6000); mudou(); }
            catch (e) { avisar(e.message, 'erro', 6000); }
        });
    },
    'add-resultado'(el) {
        const ja = el.dataset.num && App.p.busca.resultados.find(r => r.num && mesmoDocumento(r.num, el.dataset.num));
        if (ja) { avisar(`O documento ${ja.num} já está registrado na busca: não foi criada outra entrada.`, 'aviso', 5000); return; }
        App.p.busca.resultados.push({ id: uid(), num: el.dataset.num || '', titulo: '', base: '', link: '', relevancia: 3, lido: 'resumo', nota: '', carac: {}, categoria: 'A', tipoDoc: 'Patente ou MU', publicacao: '' }); if (el.dataset.num) avisar('Registrado em Buscas → Documentos encontrados.'); mudou(); },
    'marcar-top'() { for (const s of sugerirClasses(App.p, 3)) if (!App.p.classes.marcadas.includes(s.codigo)) App.p.classes.marcadas.push(s.codigo); mudou(); },
    'preencher-termos'() { preencherTermos(App.p); mudou(); },
    'copiar'(el) { copiarTexto(el.dataset.texto); },
    'copiar-md'() { copiarTexto(gerarMD(App.p)); },
    'baixar-md'() { baixarArquivo(new Blob([gerarMD(App.p)], { type: 'text/markdown' }), 'prompt-busca-' + nomeSeguro(App.p.titulo) + '.md'); },
    'importar-md': async () => {
        const [a] = await escolherArquivo('.md,.txt');
        if (!a) return;
        const feito = aplicarMD(App.p, await a.text());
        preencherTermos(App.p);
        avisar(feito.length ? 'Preenchido pelo .md: ' + feito.slice(0, 8).join(', ') + (feito.length > 8 ? '…' : '') : 'Nada novo no .md (só preencho o que está vazio).', 'ok', 7000);
        mudou();
    },
    'importar-docx'() { return ACOES['importar-doc']({ dataset: { doc: 'pedido' } }); },
    'importar-doc': async (el) => {
        const id = el.dataset.doc || 'pedido';
        const arqs = await escolherArquivo('.docx', id === 'pedido');
        if (!arqs.length) return;
        const lidos = [];
        for (const a of arqs) {
            try { lidos.push(Object.assign(await lerDocumentoDocx(a, id), { nome: a.name })); }
            catch (e) { avisar(`${a.name}: ${e.message}`, 'erro', 8000); }
        }
        if (!lidos.length) return;
        const travadas = lidos.flatMap(l => l.ocupa).filter(k => parteTravada(App.p, k));
        if (travadas.length) avisar('🔒 Patente pronta: ' + [...new Set(travadas)].map(k => NOMES_TRAVA[k]).join(', ') + ' continuam como estão (travados).', 'aviso', 7000);
        const ocupados = [...new Set(lidos.flatMap(l => importacaoSobrescreve(App.p, l)))].filter(k => !parteTravada(App.p, k));
        let modo = 'completar';
        if (ocupados.length) modo = confirm(`Já há conteúdo em: ${ocupados.map(k => NOMES_IMPORT[k]).join(', ')}.\n\nOK = substituir pelo que está no arquivo\nCancelar = só completar o que está vazio\n\n(Dá para desfazer.)`) ? 'substituir' : 'completar';
        DesfazerImport.guardar(JSON.parse(JSON.stringify(App.p)));
        const feito = [], ordem = ['pedido', 'relatorio', 'reivindicacoes', 'desenhos', 'resumo', 'memorando', 'infotec', 'formbusca', 'relbusca'];
        lidos.sort((a, b) => ordem.indexOf(a.ocupa.length > 1 ? 'pedido' : a.ocupa[0]) - ordem.indexOf(b.ocupa.length > 1 ? 'pedido' : b.ocupa[0]));   // relatório antes: dá as legendas e os componentes
        for (const l of lidos) {
            try {
                const f = await aplicarDocumentoDocx(App.p, l, modo);
                feito.push(...f);
                App.p.fontes.push({ id: uid(), nome: l.nome, tipo: 'docx', texto: l.est.linhas.map(x => x.texto).filter(Boolean).join('\n'), data: hojeISO(), ativa: false });
            } catch (e) { avisar(`${l.nome}: ${e.message}`, 'erro', 8000); }
        }
        if (lidos.some(l => l.ocupa.some(k => ['relatorio', 'reivindicacoes', 'desenhos', 'resumo'].includes(k)))) feito.push(...completarFichaImportada(App.p));
        restaurarTravados(App.p);
        const novasTrav = travarPreenchidos(App.p);
        if (novasTrav.length) feito.push('🔒 travados: ' + novasTrav.map(k => NOMES_TRAVA[k]).join(', '));
        App.placar = null;
        avisar(feito.length ? `Importado (${lidos.map(l => NOMES_IMPORT[l.id === 'pedido' ? (l.ocupa.length === 1 ? l.ocupa[0] : 'pedido') : l.id]).join(', ')}): ${feito.slice(0, 10).join(', ')}${feito.length > 10 ? '…' : ''}` : 'Nada novo para preencher (escolha "substituir" para trocar o que já existe).', feito.length ? 'ok' : 'aviso', 9000);
        mudou();
    },
    'desfazer-importacao'() {
        if (!confirm('Voltar o pedido para antes da última importação?')) return;
        const ant = DesfazerImport.tirar();
        if (!ant) return avisar('Não há importação para desfazer.', 'erro');
        App.p = ant; App.placar = null; avisar('Importação desfeita.'); mudou();
    },
    'exemplo': async (el) => {
        if (ehRegistro(App.p)) {
            const r = regAtual(App.p);
            if ((r.ideia || r.dados.titulo) && !confirm('Trocar os dados deste registro pelo exemplo fictício?')) return;
            try { await carregarExemploRegistro(App.p, App.p.modo); } catch (e) { return avisar('Não consegui carregar o exemplo: ' + e.message, 'erro', 6000); }
            App.placar = null; mudou();
            return avisar('Exemplo fictício carregado.');
        }
        if (temConteudo() && !confirm('Trocar o pedido atual pelo exemplo? (baixe o ZIP antes se quiser guardar)')) return;
        App.p = exemploPressao();
        await carregarFigurasExemplo(App.p);
        App.placar = null; salvar(); atualizarPlacar(false); location.hash = '#/inicio'; renderPagina();
        avisar('Exemplo carregado. Explore as etapas!');
    },
    'novo': async () => {
        if (temConteudo() && !confirm('Apagar tudo e começar do zero? O pedido atual, as fontes e as figuras serão apagados deste navegador (baixe o ZIP antes se quiser guardar).')) return;
        clearTimeout(App._t); clearTimeout(App._tp);
        const modo = App.p.modo;
        Armazem.apagar(); DesfazerReg.limpar(); DesfazerIdeia.limpar(); DesfazerImport.limpar();
        await Imagens.limpar();
        App.p = normalizarPedido(Object.assign(pedidoVazio(), { modo }));
        Armazem.salvar(App.p);
        App.placar = null; atualizarPlacar(false);
        $('#topbar-selo').textContent = 'pedido novo';
        if (ehRegistro(App.p) || guiado()) { if (/^#?\/?(inicio)?$/.test(location.hash)) renderPagina(); else location.hash = '#/inicio'; return avisar('Tudo limpo.'); }
        if (location.hash === '#/ficha') renderPagina(); else location.hash = '#/ficha';
        avisar('Tudo limpo. Comece pela ficha "Sua invenção".', 'ok', 5000);
    },
    'abrir': async () => {
        const [a] = await escolherArquivo('.json,.zip');
        if (!a) return;
        try {
            const novo = /\.zip$/i.test(a.name) ? await lerZipProjeto(a) : await importarPedidoJSON(await a.text());
            if (temConteudo() && !confirm(`Abrir "${nomeDoPedido(novo) || a.name}"? O pedido que está aberto agora será substituído (exporte o JSON dele antes, se quiser guardar).`)) return;
            App.p = novo; App.placar = null; Armazem.salvar(App.p); atualizarPlacar(false);
            const prox = guiado() ? 'inicio' : proximaEtapa();
            App.p.guia.tipo = true;
            avisar(`Pedido "${nomeDoPedido(App.p) || 'sem título'}" aberto. Continue de onde parou.`, 'ok', 5000);
            if (prox && location.hash !== '#/' + prox) location.hash = '#/' + prox; else renderPagina();
        } catch (e) { avisar('Não consegui abrir: ' + e.message, 'erro', 7000); }
    },
    'exportar-json': async () => {
        try {
            baixarArquivo(new Blob([await exportarPedidoJSON(App.p)], { type: 'application/json' }), nomePeloTitulo(App.p, 'json'));
            App.p.jogo.exportouEm = new Date().toISOString(); salvar();
            avisar(`Exportado: "${nomePeloTitulo(App.p, 'json')}". Para continuar depois, use "Continuar um pedido".`, 'ok', 6000);
        } catch (e) { avisar('Erro ao exportar: ' + e.message, 'erro', 6000); }
    },
    'rascunho'(el) {
        const k = el.dataset.k, c = el.dataset.c;
        const txt = (RASCUNHOS[k] || (() => ''))(App.p);
        if (!txt) return avisar('Preencha antes a ficha da invenção: o rascunho sai dela.', 'erro', 5000);
        const atual = String(lerCaminho(App.p, c) || '').trim();
        if (atual && !confirm('O campo já tem texto. Substituir pelo rascunho?')) return;
        gravarCaminho(App.p, c, txt); avisar('Rascunho pronto. Revise e complete onde estiver [COMPLETAR].'); mudou();
    },
    'rascunho-tudo'() {
        let n = 0;
        for (const k of Object.keys(App.p.relatorio)) { if (!App.p.relatorio[k].trim()) { const t = RASCUNHOS[k](App.p); if (t) { App.p.relatorio[k] = t; n++; } } }
        avisar(n ? `${n} seção(ões) com rascunho. Revise tudo!` : 'Nada vazio para preencher (ou a ficha está vazia).'); mudou();
    },
    'rascunho-reivindicacoes'() { App.p.reivindicacoes = rascunhoReivindicacoes(App.p); mudou(); },
    'add-reivindicacao'() { ACOES[App.p.reivindicacoes.length ? 'add-reiv-dep' : 'add-reiv-ind']({ dataset: {} }); },
    'add-reiv-ind'() { App.p.reivindicacoes.push({ id: uid(), dep: null, preambulo: '', expressao: '', texto: '' }); mudou(); focarUltimaReiv(); },
    'add-reiv-dep'(el) {
        const rs = App.p.reivindicacoes;
        if (!rs.length) return ACOES['add-reiv-ind']();
        // depende da indicada; sem indicação, da independente mais recente
        let n = Number(el.dataset.n) || 0;
        if (!n) { for (let i = rs.length - 1; i >= 0; i--) if (!rs[i].dep) { n = i + 1; break; } n = n || 1; }
        const mae = rs[n - 1];
        const nova = { id: uid(), dep: n, preambulo: mae.preambulo || '', expressao: mae.expressao || '', texto: '' };
        // entra logo depois da última dependente da mesma família, para manter a numeração em ordem
        let pos = n; while (pos < rs.length && rs[pos].dep && rs[pos].dep >= n) pos++;
        const deslocadas = rs.slice(pos);
        rs.splice(pos, 0, nova);
        for (const r of deslocadas) if (r.dep && r.dep > pos) r.dep++;
        mudou(); focarReiv(nova.id);
    },
    'subir-reiv'(el) {
        const rs = App.p.reivindicacoes, i = rs.findIndex(r => r.id === el.dataset.id);
        if (i <= 0) return;
        if (rs[i].dep === i) return avisar('Ela depende da reivindicação de cima: não dá para passar à frente dela.', 'erro');
        [rs[i - 1], rs[i]] = [rs[i], rs[i - 1]];
        for (const r of rs) { if (r.dep === i) r.dep = i + 1; else if (r.dep === i + 1) r.dep = i; }
        mudou();
    },
    'add-desenho'(el) {
        const pos = el && el.dataset && el.dataset.pos !== undefined ? Number(el.dataset.pos) : App.p.desenhos.length;
        const d = normalizarFigura({ id: uid(), legenda: '', img: '', elementos: [] });
        App.p.desenhos.splice(pos, 0, d);
        if (pos < App.p.desenhos.length - 1 && Number(App.p.figuraResumo) > pos) App.p.figuraResumo = String(Number(App.p.figuraResumo) + 1);
        mudou();
        setTimeout(() => { const c = $(`.fig-celula[data-fig="${d.id}"]`); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    },
    'imagem-desenho': async (el) => {
        const [a] = await escolherArquivo('image/*,.svg');
        if (!a) return;
        const d = App.p.desenhos.find(x => x.id === el.dataset.id);
        d.img = await Imagens.guardar(a);
        if (!(d.elementos || []).length) await ajustarTamanhoPelaImagem(d, a);
        mudou();
    },
    'fig-tool'(el) { Ed.tool[el.dataset.fig] = el.dataset.tool; if (el.dataset.tool !== 'sel') Ed.sel[el.dataset.fig] = null; if (el.dataset.tool !== 'area') Ed.area[el.dataset.fig] = null; marcarFerramenta(el.dataset.fig); redesenhar(el.dataset.fig); },
    'fig-area-apagar'(el) { apagarArea(el.dataset.fig); },
    'fig-area-soltar'(el) { soltarArea(el.dataset.fig); },
    'fig-apagar'(el) { apagarSelecionado(el.dataset.fig); },
    'fig-simbolo'(el) { const id = el.dataset.fig; Ed.tool[id] = 'sim'; Ed.forma[id] = el.dataset.forma; Ed.sel[id] = null; marcarFerramenta(id); redesenhar(id); },
    'fig-girar'(el) { girarSelecionado(el.dataset.fig); },
    'fig-espelhar'(el) { espelharSelecionado(el.dataset.fig); },
    'fig-duplicar'(el) { duplicarSelecionado(el.dataset.fig); },
    'fig-grade'(el) { const id = el.dataset.fig; Ed.grade[id] = Ed.grade[id] === false; el.classList.toggle('ativo', Ed.grade[id] !== false); redesenharJa(id); },
    'fig-desfazer'(el) { desfazerFigura(el.dataset.fig); },
    'fig-tirar-fundo'(el) { const d = figura(el.dataset.fig); if (d && confirm('Tirar a imagem de fundo desta figura? (os desenhos ficam)')) { d.img = ''; mudou(); } },
    'fig-mover'(el) {
        const ds = App.p.desenhos, i = ds.findIndex(x => x.id === el.dataset.fig), j = i + Number(el.dataset.dir);
        if (i < 0 || j < 0 || j >= ds.length) return;
        [ds[i], ds[j]] = [ds[j], ds[i]];
        const fr = Number(App.p.figuraResumo); if (fr === i + 1) App.p.figuraResumo = String(j + 1); else if (fr === j + 1) App.p.figuraResumo = String(i + 1);
        mudou();
    },
    'fig-traduzir'(el) { const d = figura(el.dataset.fig); const n = traduzirTextosFigura(App.p, d); avisar(n ? `${n} tradução(ões) preenchida(s). Confira.` : 'Nada para traduzir pelo dicionário: escreva à mão.', n ? 'ok' : 'erro'); mudou(); },
    'fig-relatorio'() {
        const t = RASCUNHOS.desenhos(App.p);
        if (!t) return avisar('Crie ao menos uma figura.', 'erro');
        if (App.p.relatorio.desenhos.trim() && App.p.relatorio.desenhos.trim() !== t && !confirm('Reescrever a "Breve descrição dos desenhos" do relatório com as legendas e as setas atuais?')) return;
        App.p.relatorio.desenhos = t; App.p.autoFeito['relatorio.desenhos'] = 1;
        avisar('Breve descrição dos desenhos atualizada no relatório.'); mudou();
    },
    'add-inventor'() { const i = inventorVazio(); if (!App.p.universidade.inventores.length) i.notificante = true; App.p.universidade.inventores.push(i); mudou(); },
    'exportar-inventores'() {
        const u = App.p.universidade;
        if (!u.inventores.some(i => i.nome) && !u.colaboradores.some(i => i.nome)) return avisar('Cadastre os inventores antes de exportar.', 'erro');
        const nome = 'Inventores - ' + nomePeloTitulo(App.p, 'json');
        baixarArquivo(new Blob([exportarInventoresJSON(App.p)], { type: 'application/json' }), nome);
        avisar(`Exportado: "${nome}". Em outro pedido, use "Importar inventores". Atenção: tem CPF e endereço.`, 'ok', 7000);
    },
    'importar-inventores': async () => {
        const [a] = await escolherArquivo('.json');
        if (!a) return;
        try {
            const r = importarInventoresJSON(App.p, await a.text());
            avisar(`Inventores importados: ${r.novos} novo(s), ${r.atualizados} completado(s)${r.colab ? `, ${r.colab} colaborador(es)` : ''}. Confira a participação (%).`, 'ok', 7000);
            mudou();
        } catch (e) { avisar('Não consegui importar: ' + e.message, 'erro', 7000); }
    },
    'add-colaborador'() { App.p.universidade.colaboradores.push(Object.assign(inventorVazio(), { inventor: false })); mudou(); },
    'dividir-igual'() { const t = App.p.universidade.inventores.concat(App.p.universidade.colaboradores); if (!t.length) return; const v = Math.floor(10000 / t.length) / 100; t.forEach((x, i) => { x.percentual = String(i === 0 ? Math.round((100 - v * (t.length - 1)) * 100) / 100 : v); }); mudou(); },
    'baixar-doc': async (el) => {
        const d = DOCUMENTOS.find(x => x.id === el.dataset.doc);
        try { baixarArquivo(await gerarDocumento(App.p, d.id), nomeArquivoDoc(App.p, d)); } catch (e) { avisar('Erro ao gerar: ' + e.message, 'erro', 6000); }
    },
    'baixar-tudo': async () => {
        try {
            if (ehRegistro(App.p)) {
                baixarArquivo(await zipRegistro(App.p), nomePeloTitulo(App.p, 'zip'));
                regAtual(App.p).baixou = true; return mudou();
            }
            baixarArquivo(await zipFinal(App.p), nomePeloTitulo(App.p, 'zip').replace(/\.zip$/, ' - 8 documentos.zip'));
            if (!App.p.jogo.baixouTudo) { App.p.jogo.baixouTudo = true; confete(); }
            mudou();
        } catch (e) { avisar('Erro ao gerar o ZIP: ' + e.message, 'erro', 6000); }
    },
    'pre-preencher'() {
        const feito = autoPreencher(App.p);
        avisar(feito.length ? '⚡ Pré-preenchido: ' + feito.slice(0, 10).join(', ') + (feito.length > 10 ? '…' : '') : 'Nada novo para pré-preencher (só completo o que está vazio).', 'ok', 7000);
        mudou();
    },
    'modelo-resumo'() {
        if (App.p.resumo.trim() && !confirm('Substituir o resumo pelo modelo?')) return;
        App.p.resumo = `O presente ${nomeNatureza(App.p)} trata de [o que é] (FIGURA 1) com [componente principal] (01) que [o que faz].\n\n[Como funciona, citando os componentes] (02), (03).\n\nAlém disso, [vantagem].\n\nEsse dispositivo será aplicado em [aplicações].`;
        mudou();
    },
    'colar-retorno'() {
        const t = ($('#retorno-busca') || {}).value || '';
        if (!t.trim()) return avisar('Cole o retorno da busca no campo antes.', 'erro');
        const r = aplicarRetorno(App.p, t);
        autoPreencher(App.p);
        avisar(`${r.json ? 'JSON' : 'Texto'} lido: ${r.nr} contagem(ns), ${r.nd} documento(s) novo(s)${r.nrep ? `, ${r.nrep} já registrado(s) (juntado(s), sem duplicar)` : ''}${r.nota ? ' e a conclusão' : ''}. Já estão no Formulário de Busca de Anterioridade.`, r.nr || r.nd ? 'ok' : 'erro', 7000);
        mudou();
    },
    'arquivo-retorno': async () => {
        const [a] = await escolherArquivo('.json,.txt,.md');
        if (!a) return;
        const t = await a.text();
        const r = aplicarRetorno(App.p, t); autoPreencher(App.p);
        avisar(`${r.json ? 'JSON' : 'Texto'} lido: ${r.nr} contagem(ns), ${r.nd} documento(s) novo(s)${r.nrep ? `, ${r.nrep} já registrado(s) (juntado(s), sem duplicar)` : ''}${r.nota ? ' e a conclusão' : ''}.`, r.nr || r.nd ? 'ok' : 'erro', 7000);
        mudou();
    },
    'limpar-retorno'() {
        if (!confirm('Apagar o retorno colado e as contagens lidas? (os documentos ficam)')) return;
        Object.assign(App.p.busca, { retorno: '', registroColado: [], notaRetorno: '', analise: { diferenciais: [], ameacas: [], lacunas: [], recomendacoes: [], prazos: '', data: '' } }); mudou();
    },
    'add-registro'() { App.p.busca.registroColado.push({ id: uid(), base: 'inpi', consulta: '', n: '', triados: '' }); mudou(); },
    'copiar-converter-pdf'() { copiarTexto(promptConverterBusca(App.p)); avisar('Pedido copiado. Cole numa IA, anexe o PDF da busca e traga o JSON de volta para este campo.', 'ok', 6000); },
    'copiar-prompt-relatorio'() { copiarTexto(promptMelhorarRelatorio(App.p)); },
    'exportar-busca'() {
        const o = exportarBuscaJSON(App.p);
        if (!o.documentos.length && !o.registro.length) return avisar('Ainda não há busca para exportar: importe o retorno ou adicione documentos.', 'erro');
        baixarArquivo(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), 'Busca de anterioridade - ' + nomePeloTitulo(App.p, 'json'));
        avisar(`Busca exportada: ${o.documentos.length} documento(s) e ${o.registro.length} consulta(s). Na Gestão de Projetos: aba Pesquisa → "Importar busca do Apoio à Escrita de Patentes".`, 'ok', 8000);
    },
    'copiar-prompt-ideia'() {
        if (palavras(App.p.ideia.texto) < 15 && !App.p.ideia.rodadas.length) return avisar('Conte a ideia antes (15 palavras ou mais).', 'erro');
        copiarTexto(promptIdeia(App.p)); avisar('Prompt copiado. Cole numa IA e traga o JSON de volta para o campo 2.', 'ok', 6000);
    },
    'baixar-prompt-ideia'() { baixarArquivo(new Blob([promptIdeia(App.p)], { type: 'text/markdown' }), `Prompt pedido rodada ${App.p.ideia.rodadas.length + 1} - ` + nomePeloTitulo(App.p, 'md')); },
    'aplicar-ideia'(el) {
        const t = ($('#resposta-ideia') || {}).value || '';
        if (!t.trim()) return avisar('Cole a resposta da IA no campo 2 antes.', 'erro');
        const modo = el.dataset.modo === 'melhorar' ? 'melhorar' : 'completar';
        if (modo === 'melhorar' && temConteudo() && !confirm('Substituir os campos que a IA devolveu preenchidos? (dá para desfazer)')) return;
        const copia = JSON.parse(JSON.stringify(App.p));
        try {
            const feito = aplicarRespostaIdeia(App.p, t, modo);
            DesfazerIdeia.guardar(copia);
            avisar(feito.length ? `Rodada ${App.p.ideia.rodadas.length}: ${feito.slice(0, 8).join(', ')}${feito.length > 8 ? '…' : ''}` : 'Rodada registrada. Nada novo para preencher (use "Aplicar as melhorias" para substituir).', 'ok', 8000);
            App.placar = null; mudou();
        } catch (e) { App.p = normalizarPedido(copia); avisar('Não consegui ler: ' + e.message, 'erro', 8000); }
    },
    'desfazer-ideia'() {
        if (!confirm('Voltar o pedido para antes da última aplicação da IA?')) return;
        const ant = DesfazerIdeia.tirar();
        if (!ant) return avisar('Não há o que desfazer.', 'erro');
        App.p = ant; App.placar = null; avisar('Pedido voltou para antes da última aplicação.'); mudou();
    },
    'baixar-prompt-relatorio'() { baixarArquivo(new Blob([promptMelhorarRelatorio(App.p)], { type: 'text/markdown' }), 'Prompt relatorio - ' + nomePeloTitulo(App.p, 'md')); },
    'aplicar-relatorio-ia'() {
        const t = ($('#resposta-relatorio') || {}).value || '';
        if (!t.trim()) return avisar('Cole a resposta da IA no campo antes.', 'erro');
        if (Object.values(App.p.relatorio).some(x => x.trim()) && !confirm('Substituir as seções do relatório pela versão da IA? (a atual fica guardada para voltar)')) return;
        try {
            const m = aplicarMelhoriaRelatorio(App.p, t);
            avisar(`Relatório atualizado: ${m.secoes.length} seção(ões).${m.semSuporte.length ? ' Veja as características sem suporte.' : ''}${m.pendencias.length ? ' Há pendências.' : ''}`, 'ok', 7000);
            mudou();
        } catch (e) { avisar('Não consegui ler: ' + e.message, 'erro', 8000); }
    },
    'desfazer-relatorio-ia'() {
        if (!App.p.relatorioAnterior || !confirm('Voltar o relatório para a versão antes da IA?')) return;
        const atual = App.p.relatorio; App.p.relatorio = App.p.relatorioAnterior; App.p.relatorioAnterior = atual;
        avisar('Versão anterior restaurada (dá para alternar de novo).'); mudou();
    },
    'tour'() { iniciarTour(true); },
    'fechar-menu'() { document.body.classList.remove('sidebar-aberta'); }
};

Object.assign(ACOES, ACOES_REG, ACOES_GUIA);

document.addEventListener('click', e => {
    const el = e.target.closest('[data-acao]');
    if (!el || el.tagName === 'INPUT') return;
    const f = ACOES[el.dataset.acao];
    if (f) { e.preventDefault(); f(el); }
});

/** Há de onde pré-preencher? (ficha da invenção, resumo ou reivindicações) */
function focarReiv(id) { setTimeout(() => { const t = $(`textarea[data-c="reivindicacoes.#${id}.texto"]`); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); } }, 60); }
function focarUltimaReiv() { const rs = App.p.reivindicacoes; if (rs.length) focarReiv(rs[rs.length - 1].id); }
function temBase(p) { const f = p.ficha; return !!(f.campo.trim() || f.solucao.trim() || f.problema.trim() || f.componentes.length || p.resumo.trim() || p.reivindicacoes.some(r => r.texto.trim())); }
function temConteudo() { const p = App.p; return !!(p.titulo || p.ficha.solucao || p.reivindicacoes.length || p.resumo || temConteudoRegistro(p)); }

// ------------------------------------------------------------ caderno lateral (perguntar às fontes)
function abrirCaderno(pergunta = '') {
    document.body.classList.add('caderno-aberto');
    const q = $('#caderno-q'); q.value = pergunta.trim(); responderCaderno();
    q.focus();
}
function responderCaderno() {
    const p = App.p, q = $('#caderno-q').value;
    const chips = perguntasSugeridas(p, App.pagina).map(t => `<button type="button" class="chip" data-acao="perguntar" data-q="${escAttr(t)}">${esc(t)}</button>`).join('');
    let corpo;
    if (!p.fontes.length) corpo = '<div class="vazio">Sem fontes ainda. <a href="#/fontes">Adicione o TCC ou um relatório</a>.</div>';
    else if (!q.trim()) corpo = `<p class="nota">${p.fontes.filter(f => f.ativa).length} fonte(s) ativa(s). Pergunte algo ou escolha uma sugestão.</p>`;
    else {
        const rs = perguntarFontes(p, q, 6);
        corpo = rs.length ? rs.map(r => `<div class="trecho"><small>[${r.n}] ${esc(r.fonte.nome)}</small><p>${esc(r.texto.length > 420 ? r.texto.slice(0, 420) + '…' : r.texto)}</p><button type="button" class="btn btn-secondary btn-sm" data-acao="inserir-trecho" data-n="${r.n}" data-texto="${escAttr(r.texto)}">⤵ Inserir no campo ${App.campoAtivo ? 'ativo' : '(clique antes num campo)'}</button></div>`).join('') : '<p class="nota">Nada encontrado nas fontes para essa pergunta. Tente outras palavras.</p>';
    }
    $('#caderno-corpo').innerHTML = `<div class="chips">${chips}</div>${corpo}`;
}

// ------------------------------------------------------------ janela de texto
function janelaTexto(titulo, texto, aoConfirmar, o = {}) {
    const j = document.createElement('div'); j.className = 'janela';
    j.innerHTML = `<div class="janela-caixa" role="dialog" aria-modal="true"><h2>${esc(titulo)}</h2>${o.nome ? '<label>Nome da fonte<input type="text" class="j-nome" placeholder="Ex.: TCC — capítulo 3"></label>' : ''}<textarea class="j-texto" rows="14">${esc(texto)}</textarea>
        <div class="botoes"><button type="button" class="btn btn-secondary" data-j="fechar">Fechar</button>${aoConfirmar ? '<button type="button" class="btn btn-primary" data-j="ok">Usar</button>' : ''}</div></div>`;
    document.body.appendChild(j);
    const ta = $('.j-texto', j); ta.focus(); if (texto) ta.select();
    j.addEventListener('click', e => {
        if (e.target === j || e.target.dataset.j === 'fechar') j.remove();
        if (e.target.dataset.j === 'ok') { const nome = $('.j-nome', j); j.remove(); aoConfirmar(ta.value, nome ? nome.value : ''); }
    });
}

// ------------------------------------------------------------ tour
function iniciarTour(forcar = false) {
    const CH = 'pe_tour_visto';
    try { if (!forcar && localStorage.getItem(CH)) return; } catch (e) { /* ok */ }
    const passos = [
        ['.escolha-tipo', '<b>Comece por aqui.</b> Escolha o que proteger: patente, marca, programa de computador ou topografia de circuito integrado.'],
        ['#xp-topo', '<b>Seu nível e XP.</b> Cada missão cumprida dá pontos e medalhas.'],
        ['#sidebar-nav', '<b>As etapas, em ordem,</b> seguindo o Guia Básico do INPI e o caminho pela universidade.'],
        ['.topbar-caderno', '<b>Caderno de fontes.</b> Pergunte às suas fontes e insira trechos no campo, como no NotebookLM.'],
        ['.topbar-zip', '<b>No fim, os 8 documentos.</b> Tudo fica salvo neste navegador; o ZIP leva para outro computador.']
    ].map(([s, t]) => ({ el: $$(s).find(x => x.getClientRects().length), t })).filter(x => x.el);
    if (!passos.length) return;
    let i = 0;
    const c = document.createElement('div'); c.className = 'tour';
    c.innerHTML = '<div class="tour-foco"></div><div class="tour-balao" role="dialog"><div class="tour-texto"></div><div class="tour-botoes"><button type="button" class="btn btn-secondary btn-sm" data-t="pular">Pular</button><button type="button" class="btn btn-primary btn-sm" data-t="prox">Próximo</button></div></div>';
    document.body.appendChild(c);
    const fim = () => { c.remove(); try { localStorage.setItem(CH, '1'); } catch (e) { /* ok */ } };
    const mostra = () => {
        const p = passos[i]; p.el.scrollIntoView({ block: 'center' });
        const r = p.el.getBoundingClientRect(), f = $('.tour-foco', c), b = $('.tour-balao', c);
        Object.assign(f.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
        $('.tour-texto', c).innerHTML = p.t;
        b.style.top = Math.min(window.innerHeight - 160, r.bottom + 14) + 'px';
        b.style.left = Math.max(10, Math.min(window.innerWidth - 330, r.left)) + 'px';
        $('[data-t="prox"]', c).textContent = i === passos.length - 1 ? 'Começar' : 'Próximo';
    };
    c.addEventListener('click', e => { if (e.target.dataset.t === 'pular') fim(); if (e.target.dataset.t === 'prox') { i++; i < passos.length ? mostra() : fim(); } });
    mostra();
}

// ------------------------------------------------------------ início
function iniciar() {
    App.p = Armazem.carregar() || normalizarPedido(pedidoVazio());
    App.placar = placar(App.p);
    atualizarPlacar(false);
    window.addEventListener('hashchange', rota);
    window.addEventListener('pagehide', () => { Armazem.salvar(App.p); });   // não perde o que foi digitado logo antes de fechar
    rota();
    $('.sidebar-toggle').addEventListener('click', () => document.body.classList.toggle('sidebar-aberta'));
    $('#caderno-q').addEventListener('input', () => { clearTimeout(App._tc); App._tc = setTimeout(responderCaderno, 250); });
    $('#caderno-fechar').addEventListener('click', () => document.body.classList.remove('caderno-aberto'));
    setTimeout(() => { if (!guiado()) iniciarTour(); }, 600);
}
document.addEventListener('DOMContentLoaded', iniciar);
