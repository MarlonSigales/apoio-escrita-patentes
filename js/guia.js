/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * MODO GUIADO (padrão): uma tarefa por tela, para quem nunca fez um pedido. Usa os mesmos dados e as mesmas ações das telas
 * completas, que continuam a um toque em "Ver todas as telas". Traz também as explicações dos termos técnicos e a procura
 * automática das classes pelo resumo da ideia.
 */

'use strict';

const CHAVE_GUIADO = 'pe_guiado';
function guiado() { try { return localStorage.getItem(CHAVE_GUIADO) !== '0'; } catch (e) { return true; } }

// ------------------------------------------------------------ classes pela ideia
/** Procura e marca as classes a partir da ideia e do resumo. Troca só o que marcou antes sozinha; respeita o que a pessoa marcou ou desmarcou. */
function marcarClassesPelaIdeia(p) {
    if (ehRegistro(p) || palavras(p.ideia.texto) + palavras(p.resumo) < 10) return [];
    const c = p.classes, sug = sugerirClasses(p, 6).filter(s => !Classes.pronto || s.nota >= 65).filter(s => s.nota >= 40 && s.pts >= 4 && !c.recusadas.includes(s.codigo)).slice(0, 3);   // com a tabela completa, só as que ficam perto da primeira
    c.marcadas = c.marcadas.filter(x => !c.auto.includes(x));
    c.auto = sug.map(s => s.codigo).filter(x => !c.marcadas.includes(x));
    c.marcadas.push(...c.auto);
    return sug;
}
/** Confere com as tabelas oficiais os códigos do pedido (da IA ou digitados) e guarda o título dos que só existem na CPC. */
async function conferirClasses(p) {
    if (ehRegistro(p)) return;
    const cs = classesBusca(p); if (!cs.length) return;
    const ruins = await Classes.inexistentes(cs), antes = JSON.stringify([p.classes.invalidas, p.classes.titulos]);
    p.classes.invalidas = ruins;
    for (const c of cs) if (!ruins.includes(c) && !tituloClasse(c) && !p.classes.titulos[c]) { const x = ((await Classes.cpc(c.slice(0, 4))) || []).find(y => y.c === c); if (x) p.classes.titulos[c] = x.t.replace(/[{}]/g, '') + ' (CPC)'; }
    if (p === App.p && JSON.stringify([ruins, p.classes.titulos]) !== antes) { salvar(); if (['classificacao', 'revisao'].includes(App.pagina)) renderPagina(true); }
}
/** Carrega a tabela completa e refaz as sugestões quando ela chega. */
function classesCompletas(aoChegar) {
    if (Classes.pronto) return aoChegar && aoChegar();
    Classes.carregar().then(() => { marcarClassesPelaIdeia(App.p); salvar(); if (aoChegar) aoChegar(); }).catch(() => { /* sem internet: segue com o catálogo resumido */ });
}
function htmlClassesIdeia(p) {
    const cs = classesBusca(p);
    return cs.length ? `<p class="nota"><b>Assuntos encontrados (classes IPC/CPC):</b></p><ul class="guia-classes">${cs.map(c => `<li><b>${esc(c)}</b> ${esc(tituloClasse(c))}</li>`).join('')}</ul><p class="nota">${Classes.pronto ? 'O app procurou nas 80 mil classes da IPC pelas palavras da sua ideia.' : 'Procurando na tabela completa…'} A IA revisa e completa no próximo passo.</p>`
        : '<p class="nota">Ao escrever, o app procura sozinho as classes IPC/CPC da sua ideia.</p>';
}

// ------------------------------------------------------------ passos
const IAS = [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app']];
const rodadasDe = p => (ehRegistro(p) ? regAtual(p).rodadas : p.ideia.rodadas);
const ultimaDe = p => rodadasDe(p)[rodadasDe(p).length - 1];
const textoIdeia = p => (ehRegistro(p) ? regAtual(p).ideia : p.ideia.texto);
const buscaTrazida = p => !!p.busca.retorno || p.busca.registroColado.length > 0 || p.busca.resultados.length > 0;
const semCabecalho = (h, marca) => h.slice(Math.max(0, h.indexOf(marca)));

const CHAVE_IA = 'pe_ia';
/** IA escolhida: Claude, se a pessoa não tiver trocado. */
function iaEscolhida() { try { return Math.max(0, IAS.findIndex(([n]) => n === localStorage.getItem(CHAVE_IA))); } catch (e) { return 0; } }
const botoesIA = qual => `<div class="guia-ias"><label>Qual IA você vai usar?<select id="guia-qual-ia">${IAS.map(([n], i) => `<option value="${i}"${i === iaEscolhida() ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <button type="button" class="btn btn-primary" data-acao="guia-ia" data-abrir="1" data-qual="${qual}">Copiar e abrir o <span class="guia-ia-nome">${IAS[iaEscolhida()][0]}</span></button></div>
    <button type="button" class="btn-link" data-acao="guia-ia" data-qual="${qual}">Só copiar o pedido</button><div id="guia-ia-aviso" role="status"></div>`;
const ajudaResposta = `<details class="guia-ajuda"><summary>A resposta não funcionou?</summary><ul><li>Copie a resposta inteira, da primeira chave { até a última }.</li><li>Se a IA parou no meio, escreva para ela: "continue de onde parou".</li><li>Se ela respondeu em texto comum, mande esta frase:</li></ul>
    <button type="button" class="btn btn-secondary btn-sm" data-acao="copiar" data-texto="Responda de novo, somente com o bloco json completo no formato que pedi, sem texto antes ou depois.">Copiar a frase de correção</button></details>`;

const PASSOS = {
    tipo: { t: 'O que você quer proteger?', curto: 'Tipo', quem: 'Você', d: 'Toque em uma opção. Na dúvida, pergunte ao orientador.', ok: p => !!p.guia.tipo || !!textoIdeia(p),
        h: p => `<div class="comecar-opcoes">${Object.entries(TIPOS_PI).map(([k, t]) => `<button type="button" class="opcao ${p.guia.tipo && p.modo === k ? 'ativo' : ''}" data-acao="guia-tipo" data-v="${k}"><b>${t.icone} ${t.nome}</b><span>${t.frase}</span></button>`).join('')}</div>
            <div class="botoes"><button type="button" class="btn btn-secondary" data-acao="abrir">📂 Continuar um pedido salvo</button><button type="button" class="btn btn-secondary" data-acao="guia-exemplo">Ver um exemplo pronto</button></div>` },
    ideia: { t: 'Conte a sua ideia', curto: 'Ideia', quem: 'Você', d: 'Escreva como se explicasse a um colega. Não precisa de palavras técnicas.', ok: p => palavras(textoIdeia(p)) >= (ehRegistro(p) ? 10 : 15),
        h: p => `${campo(ehRegistro(p) ? `registro.${p.modo}.ideia` : 'ideia.texto', ehRegistro(p) ? esc(PERGUNTA_REG[p.modo]) : 'O que é, que problema resolve, como funciona e o que tem de diferente do que já existe?', { tipo: 'textarea', largo: true, linhas: 9, contar: true, ph: ehRegistro(p) ? '' : 'Ex.: é um aparelho que vai no trator e mede a pressão das mangueiras sem fio. Hoje isso é feito parando a máquina…' })}
            ${ehRegistro(p) ? '' : `<div id="classes-ideia">${htmlClassesIdeia(p)}</div>`}` },
    ia: { t: 'Peça ajuda a uma IA', curto: 'IA', quem: 'Você', d: 'O app já escreveu o pedido para a IA. Você só copia, cola na conversa e envia.', ok: p => rodadasDe(p).length > 0,
        h: p => `<ol class="passos"><li>Toque no botão verde. O pedido é copiado e a IA abre em outra aba.</li><li>Cole na conversa e envie.</li><li>Espere terminar e copie a resposta inteira. Ela parece um código: é assim mesmo.</li><li>Volte aqui e continue.</li></ol>${botoesIA('ideia')}
            <p class="nota">Nomes, CPF e endereços não vão no pedido. A ideia ainda é segredo: antes, desligue na IA o uso das conversas para treinamento.</p>` },
    colar: { t: 'Cole a resposta da IA', curto: 'Resposta', quem: 'Você', d: 'O app lê a resposta e preenche o pedido.', ok: p => rodadasDe(p).length > 0,
        h: p => `${rodadasDe(p).length ? `<p class="guia-feito">✅ Resposta ${rodadasDe(p).length} já recebida.</p>` : ''}<textarea id="${ehRegistro(p) ? 'resposta-registro' : 'resposta-ideia'}" rows="8" aria-label="Resposta da IA" placeholder="Cole aqui"></textarea>
            <div class="botoes"><button type="button" class="btn btn-primary grande" data-acao="guia-aplicar">Preencher o pedido</button>${(ehRegistro(p) ? DesfazerReg.tem() : DesfazerIdeia.tem()) ? `<button type="button" class="btn-link" data-acao="${ehRegistro(p) ? 'reg-desfazer' : 'desfazer-ideia'}">Desfazer a última resposta</button>` : ''}</div>${ajudaResposta}` },
    perguntas: { t: 'Responda às perguntas da IA', curto: 'Perguntas', quem: 'Você e o orientador', d: 'Suas respostas deixam o pedido mais forte. O que não souber, pergunte ao orientador.', ok: p => { const u = ultimaDe(p); return !!u && (rodadasDe(p).length > 1 || !u.perguntas.length); },
        h: p => { const u = ultimaDe(p); if (!u) return '<p>Primeiro cole a resposta da IA no passo anterior.</p>';
            return `${u.perguntas.length ? `<ol class="passos">${u.perguntas.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '<p>A IA não deixou perguntas.</p>'}${htmlExame(u.exame)}
            ${campo(ehRegistro(p) ? `registro.${p.modo}.respostas` : 'ideia.respostas', 'Suas respostas', { tipo: 'textarea', largo: true, linhas: 6, ph: '1. …' })}
            <p><b>Depois de responder, faça mais uma rodada:</b> mande de novo para a IA e cole a nova resposta. Duas ou três rodadas costumam bastar.</p>${botoesIA('ideia')}
            <div class="botoes"><button type="button" class="btn btn-secondary" data-acao="guia-ir" data-p="colar">Já tenho a nova resposta</button></div>`; } },
    busca: { t: 'Veja se já existe algo igual', curto: 'Busca', quem: 'Você', d: 'A IA procura primeiro no Espacenet e depois no INPI, PATENTSCOPE, USPTO, Google Patents e artigos.', ok: buscaTrazida,
        h: p => `${buscaTrazida(p) ? `<p class="guia-feito">✅ Busca recebida: ${p.busca.resultados.length} documento(s).${p.busca.conferencia ? ` Resultado: <b>${esc(p.busca.conferencia.veredito || '')}</b>.` : ''} <a href="#/buscas">Ver detalhes</a></p>` : ''}
            <ol class="passos"><li>Copie o pedido da busca e cole na IA. Ela precisa navegar na internet; no computador, o Claude faz isso pela extensão do Chrome.</li><li>Se um site pedir para provar que você é humano ou fazer login, resolva você mesmo.</li><li>Copie a resposta inteira e cole aqui.</li></ol>${botoesIA('busca')}
            <textarea id="retorno-busca" rows="6" aria-label="Resposta da busca" placeholder="Cole aqui a resposta da busca"></textarea><div class="botoes"><button type="button" class="btn btn-primary" data-acao="colar-retorno">Ler a busca</button></div>${ajudaResposta}` },
    figuras: { t: 'Coloque as figuras', curto: 'Figuras', quem: 'Você', d: 'Desenhos em preto e branco, vistos de frente, de lado ou em corte. Evite fotos.', ok: p => p.desenhos.length > 0 && p.desenhos.every(d => d.img || (d.elementos || []).length),
        h: p => `${p.desenhos.length ? p.desenhos.map((d, i) => `<div class="guia-fig"><div><b>Figura ${i + 1}</b> ${esc(d.legenda || 'sem legenda')}</div>${d.img ? `<img data-img="${escAttr(d.img)}" alt="Figura ${i + 1}">` : (d.elementos || []).length ? '<p class="nota">Desenhada no app.</p>' : ''}<button type="button" class="btn btn-secondary btn-sm" data-acao="imagem-desenho" data-id="${d.id}">${d.img ? 'Trocar imagem' : 'Escolher imagem'}</button></div>`).join('') : '<p>Nenhuma figura ainda.</p>'}
            <div class="botoes"><button type="button" class="btn btn-secondary" data-acao="add-desenho">＋ Figura</button><a class="btn btn-secondary" href="#/desenhos">Numerar as peças</a></div><p class="nota">Cada peça recebe um número (01, 02…), o mesmo usado no texto. ${p.natureza === 'MU' ? 'No modelo de utilidade, os desenhos são obrigatórios.' : ''}</p>` },
    conferir: { t: 'Confira o pedido', curto: 'Conferir', quem: 'Você e o orientador', d: 'Leia tudo. A IA pode errar: o que não for verdade, corrija.', ok: p => !errosGuia(p).length,
        h: p => ehRegistro(p) ? semCabecalho(PAGINAS.registro.render(p), '<div class="card"><h2>') + listaErros(p)
            : `<h3>Já mostrou a ideia a alguém de fora?</h3><p class="nota">Defesa de TCC, feira, artigo, vídeo e rede social contam. Depois da primeira vez, você tem 12 meses para depositar.</p>
            <label class="campo-inline"><input type="checkbox" data-c="revisao.semDivulgacao" ${p.revisao.semDivulgacao ? 'checked' : ''}> Não, ninguém de fora viu</label> <a href="#/divulgacao">Sim, informar a data</a>${p.contexto.divulgacoes.filter(d => d.data).map(d => `<p class="nota">${dataBR(d.data)}: depositar até ${dataBR(somarMeses(d.data, 12))}.</p>`).join('')}
            <h3>Tipo de patente</h3><div class="comecar-opcoes">${[['PI', 'Patente de invenção', 'Funciona de um jeito novo, ou é um processo.'], ['MU', 'Modelo de utilidade', 'Um objeto conhecido com forma nova, que melhora o uso.']].map(([v, a, b]) => `<button type="button" class="opcao ${p.natureza === v ? 'ativo' : ''}" data-acao="natureza" data-v="${v}"><b>${a} (${v})</b><span>${b}</span></button>`).join('')}</div>
            <div class="grade-campos">${campo('titulo', 'Título', { largo: true })}${campo('resumo', 'Resumo', { tipo: 'textarea', largo: true, linhas: 7, contar: true, dica: 'de 50 a 200 palavras' })}</div>
            <h3>O que fica protegido (reivindicações)</h3>${p.reivindicacoes.filter(r => r.texto.trim()).length ? `<ol class="passos">${p.reivindicacoes.filter(r => r.texto.trim()).map(r => `<li>${esc(textoReivindicacao(p, r))}</li>`).join('')}</ol>` : '<p>Nenhuma ainda.</p>'}
            <p><a href="#/reivindicacoes">Editar as reivindicações</a> · <a href="#/relatorio">Ler o relatório completo</a></p>${listaErros(p)}` },
    equipe: { t: 'Quem participou?', curto: 'Equipe', quem: 'Você', d: 'Cadastre quem criou de fato, com os dados completos. A participação soma 100%.', ok: p => !errosGuia(p, true).length,
        h: p => semCabecalho(PAGINAS.inventores.render(p), '<div class="card aviso-privado">') },
    entregar: { t: 'Baixe e entregue', curto: 'Entregar', quem: 'Você', d: 'Sua parte termina aqui. O depósito é feito pela universidade.', ok: p => (ehRegistro(p) ? !!regAtual(p).baixou : !!p.jogo.baixouTudo),
        h: p => { const e = errosGuia(p).concat(errosGuia(p, true)), s = ehRegistro(p) ? TIPOS_PI[p.modo].sistema : 'INPI';
            return `${e.length ? `<p><b>Ainda falta:</b></p>${listaErros(p, e)}` : '<p class="guia-feito">✅ Nada obrigatório faltando.</p>'}
            <div class="botoes"><button type="button" class="btn btn-primary grande" data-acao="baixar-tudo">⬇ Baixar os documentos</button><button type="button" class="btn btn-secondary" data-acao="exportar-json">💾 Salvar para continuar depois</button></div>
            <h3>O que acontece agora</h3><ul class="guia-quem">
            <li><span class="quem">Você</span> Envie os documentos ao orientador e revisem juntos.</li>
            <li><span class="quem orientador">Orientador</span> Abre o processo sigiloso no SEI com o memorando e anexa os documentos. Use o arquivo do computador: o memorando já vem pronto.</li>
            <li><span class="quem nit">NIT</span> Confere, paga a GRU e faz o pedido no ${s}.</li>
            <li><span class="quem nit">NIT</span> Informa o número do pedido e acompanha os prazos.</li></ul>
            <p><b>Até o depósito, não publique nem apresente a ideia.</b></p>${ehRegistro(p) ? '<p><a href="#/registro-fim">Ver os passos do depósito e os prazos</a></p>' : '<p><a href="#/universidade">Conferir os formulários da universidade</a> · <a href="#/deposito">Ver os passos do depósito</a></p>'}`; } }
};
const ORDEM_GUIA = {
    patente: ['tipo', 'ideia', 'ia', 'colar', 'perguntas', 'busca', 'figuras', 'conferir', 'equipe', 'entregar'],
    marca: ['tipo', 'ideia', 'ia', 'colar', 'perguntas', 'conferir', 'entregar'],
    software: ['tipo', 'ideia', 'ia', 'colar', 'perguntas', 'conferir', 'equipe', 'entregar'],
    topografia: ['tipo', 'ideia', 'ia', 'colar', 'perguntas', 'conferir', 'equipe', 'entregar']
};
const passosGuia = p => ORDEM_GUIA[p.modo];
/** Erros da conferência; pessoas = só os da equipe. */
function errosGuia(p, pessoas = false) {
    if (pessoas && p.modo === 'marca') return [];
    // na equipe, tudo conta: sem nomes, CPF ou soma de 100% os formulários da universidade saem incompletos
    const v = verificarAtual(p).filter(x => (pessoas ? x.onde === 'inventores' : x.nivel === 'erro' && x.onde !== 'inventores')), us = p.universidade.inventores.filter(i => i.nome);
    if (pessoas && !ehRegistro(p)) for (const i of us) if (!i.cpf && !v.some(x => x.msg.includes(i.nome))) v.push({ nivel: 'erro', onde: 'inventores', msg: `${i.nome}: falta o CPF.` });
    return v;
}
function listaErros(p, e = errosGuia(p)) { return e.length ? `<ul class="alertas">${e.map(x => `<li class="erro">${esc(x.msg)}${ehRegistro(p) && x.onde === 'registro' ? '' : ` <a href="#/${x.onde}">corrigir</a>`}</li>`).join('')}</ul>` : ''; }
function passoAtual(p) {
    const o = passosGuia(p);
    return o.includes(p.guia.passo) ? p.guia.passo : o.find(k => !PASSOS[k].ok(p)) || 'entregar';
}
function irPasso(k) {
    const p = App.p;
    p.guia.passo = k;
    if (!ehRegistro(p)) {
        marcarClassesPelaIdeia(p);
        if (['equipe', 'entregar'].includes(k)) sincronizarInventores(p, 'ficha');
        if (!['tipo', 'ideia', 'ia'].includes(k) && temBase(p)) autoPreencher(p);
    }
    if (!ehRegistro(p) && !['tipo', 'ideia'].includes(k)) conferirClasses(p);
    salvar(); atualizarPlacar(false);
    if (App.pagina !== 'inicio') location.hash = '#/inicio'; else renderPagina();
}

function renderGuia(p) {
    const o = passosGuia(p), k = passoAtual(p), i = o.indexOf(k), x = PASSOS[k], feito = x.ok(p);
    return `<section class="guia" aria-labelledby="guia-t"><div class="guia-topo"><span>Passo ${i + 1} de ${o.length}${i ? ' · ' + esc(TIPOS_PI[p.modo].nome) : ''}</span><span class="quem">${esc(x.quem)}</span></div>
        <div class="barra-xp"><i style="width:${Math.round(100 * (i + 1) / o.length)}%"></i></div>
        <h1 id="guia-t">${esc(x.t)}</h1><p class="guia-d">${esc(x.d)}</p>
        <div class="${['conferir', 'equipe'].includes(k) && (ehRegistro(p) || k === 'equipe') ? '' : 'card'} guia-corpo">${x.h(p)}</div>
        <div class="guia-nav">${i ? `<button type="button" class="btn btn-secondary" data-acao="guia-ir" data-p="${o[i - 1]}">Voltar</button>` : ''}${i && i < o.length - 1 ? `<button type="button" class="btn ${feito ? 'btn-primary' : 'btn-secondary'}" data-acao="guia-ir" data-p="${o[i + 1]}" id="guia-prox">${feito || k === 'ia' ? 'Continuar' : 'Pular por enquanto'}</button>` : ''}</div>
        <p class="guia-todas"><button type="button" class="btn-link" data-acao="guia-modo" data-v="0">Já tenho prática: ver todas as telas</button></p></section>`;
}
{
    const completo = PAGINAS.inicio.render;
    PAGINAS.inicio.render = p => (guiado() ? renderGuia(p) : `<div class="guia-volta"><button type="button" class="btn btn-secondary btn-sm" data-acao="guia-modo" data-v="1">Usar o passo a passo guiado</button></div>` + completo(p));
}
/** Menu lateral do modo guiado: os passos. */
function menuGuia(p) {
    const k = passoAtual(p);
    return `<span class="sidebar-grupo">Passo a passo</span>` + passosGuia(p).map((x, i) => `<a href="#/inicio" data-acao="guia-ir" data-p="${x}" class="sidebar-link ${App.pagina === 'inicio' && k === x ? 'ativo' : ''} ${PASSOS[x].ok(p) ? 'etapa-feito' : ''}"><span class="sidebar-num">${PASSOS[x].ok(p) ? '✓' : i + 1}</span>${esc(PASSOS[x].curto)}</a>`).join('');
}

// ------------------------------------------------------------ termos técnicos explicados ao toque
const TERMOS = [
    ['JSON', /\bJSON\b/, 'É o formato da resposta da IA: parece um código, com chaves { }. Você só copia e cola; quem lê é o app.'],
    ['prompt', /\bprompt\b/i, 'É o pedido escrito para a IA. O app escreve; você copia e cola na conversa.'],
    ['GRU', /\bGRU\b/, 'Guia de Recolhimento da União: o boleto da taxa do INPI. Na universidade, quem paga é o NIT.'],
    ['NIT', /\bNIT\b/, 'Núcleo de Inovação Tecnológica: o setor da universidade que cuida de patentes e registros.'],
    ['SEI', /\bSEI\b/, 'Sistema de processos da universidade. Quem abre o processo é um servidor, normalmente o orientador.'],
    ['IPC/CPC', /\bIPC\/CPC\b/, 'Códigos que organizam as patentes por assunto, como as estantes de uma biblioteca. Ajudam a achar patentes parecidas.'],
    ['reivindicações', /\breivindicaç(?:ões|ão)\b/i, 'As frases que dizem exatamente o que fica protegido. O que não está nelas não tem proteção.'],
    ['anterioridade', /\banterioridades?\b/i, 'Tudo o que já existia e se parece com a sua ideia: patentes, artigos, produtos.'],
    ['estado da técnica', /\bestado da técnica\b/i, 'O que já era conhecido no mundo antes do seu pedido.'],
    ['depositantes', /\bdepositantes?\b/i, 'Quem faz o pedido de patente: a empresa, a universidade ou a pessoa dona dela.'],
    ['estratégias A–G', /\bestratégias? A[–-]G\b/, 'Sete jeitos de buscar: por palavras, classes, problema, empresas e outros. O app monta todos.'],
    ['S/P/N', /\bS\/P\/N\b/, 'Sim, Parcial ou Não: se o documento achado tem cada característica da sua invenção.'],
    ['hash', /\bhash\b/i, 'Uma impressão digital do arquivo: 128 letras e números que mudam se algo mudar. Prova qual código foi registrado.'],
    ['GDS', /\bGDS\b/, 'O arquivo do layout do chip, exportado pelo programa de projeto de circuitos integrados.'],
    ['classe de Nice', /\bclasses? de Nice\b/i, 'Lista mundial com 45 grupos de produtos e serviços. A marca só vale nos grupos escolhidos.'],
    ['código de Viena', /\bcódigos? de Viena\b/i, 'Números que descrevem os desenhos do logotipo, como gota, folha ou letra estilizada. Servem para achar logos parecidos.'],
    ['Declaração de Veracidade', /\bDeclaração de Veracidade\b/, 'Documento que o INPI gera e o titular assina com certificado digital, confirmando os dados.'],
    ['CAPTCHA', /\bCAPTCHA\b/, 'O teste "não sou um robô" de alguns sites. Resolva você mesmo.'],
    ['know-how', /\bknow-how\b/i, 'O segredo de como fazer bem: ajustes, receitas, fornecedores. Pode ficar fora da patente.']
];
/** Marca a primeira vez que cada termo aparece nos textos da tela (fora de campos, botões, links e mensagens). */
function explicarTermos(raiz) {
    const achou = new Set(), w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement.closest('button,a,label,textarea,select,code,.alertas,.previa,.guia-d,h1,h2,h3,summary,table,.chips') || !n.parentElement.closest('p,li') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const nos = []; while (w.nextNode()) nos.push(w.currentNode);
    for (let n of nos) for (let i = 0; i < TERMOS.length; i++) {
        if (achou.has(i)) continue;
        const m = TERMOS[i][1].exec(n.nodeValue); if (!m) continue;
        achou.add(i);
        const resto = n.splitText(m.index), dep = resto.splitText(m[0].length), b = document.createElement('button');
        b.type = 'button'; b.className = 'termo'; b.dataset.acao = 'termo'; b.dataset.i = i; b.setAttribute('aria-expanded', 'false'); b.textContent = m[0];
        resto.replaceWith(b); nos.push(dep);
    }
}

// ------------------------------------------------------------ ações
/** Tela de classificação: tabela completa, caixa de procura e refinamento na CPC. */
const linhaClasse = (p, s) => `<label class="classe ${classesBusca(p).includes(s.codigo) ? 'marcada' : ''}"><input type="checkbox" data-acao="marcar-classe" data-cod="${escAttr(s.codigo)}" data-tit="${escAttr(s.cpc ? s.titulo + ' (CPC)' : '')}" ${p.classes.marcadas.includes(s.codigo) ? 'checked' : ''}><span class="classe-cod">${esc(s.codigo)}</span><span class="classe-tit">${esc(s.titulo)}${s.cpc ? ' <small>CPC, em inglês</small>' : ''}</span><a href="${escAttr(linkIpcpub(s.codigo))}" target="_blank" rel="noopener">conferir ↗</a></label>`;
let buscaClasse = '';
async function procurarClasse() {
    const d = $('#classe-achadas'), t = buscaClasse.trim(); if (!d) return;
    if (t.length < 3) { d.innerHTML = ''; return; }
    if (!Classes.pronto) d.innerHTML = '<p class="nota">Carregando a tabela completa…</p>';
    try { const r = await Classes.procurar(t); if (t === buscaClasse.trim() && $('#classe-achadas')) $('#classe-achadas').innerHTML = r.length ? `<div class="lista-classes">${r.map(s => linhaClasse(App.p, s)).join('')}</div>` : '<p class="nota">Nada encontrado. Tente outra palavra ou um código, como A01C 7/04.</p>'; }
    catch (e) { d.innerHTML = '<p class="nota">Sem conexão para carregar a tabela completa.</p>'; }
}
{
    const base = PAGINAS.classificacao.render;
    PAGINAS.classificacao.render = p => { const h = base(p), i = h.lastIndexOf('<div class="card"><h2>Classes marcadas</h2>');
        return h.slice(0, i) + `<div class="card"><h2>Procurar em toda a IPC e a CPC</h2><label>Palavras ou código<input type="search" id="classe-q" value="${escAttr(buscaClasse)}" placeholder="Ex.: secagem de grãos, ou A01C 7/04"></label><div id="classe-achadas"></div><div id="classe-cpc"></div><p class="nota">IPC 2026.01 em português (INPI/OMPI, CC BY 4.0) e CPC 2027.01 em inglês (EPO/USPTO). Para ver os subgrupos da CPC, digite a subclasse e o grupo, como A01C 7.</p></div>` + h.slice(i); };
    PAGINAS.classificacao.depois = p => {
        if (!Classes.pronto) classesCompletas(() => { if (App.pagina === 'classificacao') renderPagina(true); });
        else {
            const subs = [...new Set(sugerirClasses(p, 5).map(s => s.codigo.slice(0, 4)))].slice(0, 3), en = Object.values(p.busca.termos).flatMap(listaTermos).flatMap(t => traduzir(p, t).en);
            Classes.refinarCPC(subs, en).then(r => { const d = $('#classe-cpc'); if (d && r.length) d.innerHTML = `<h3>Mais específicas na CPC, pelos seus termos</h3><div class="lista-classes">${r.map(s => linhaClasse(App.p, s)).join('')}</div>`; });
        }
        procurarClasse(); conferirClasses(p);
    };
}
document.addEventListener('input', e => { if (e.target.id === 'classe-q') { buscaClasse = e.target.value; clearTimeout(procurarClasse.t); procurarClasse.t = setTimeout(procurarClasse, 350); } });

const ACOES_GUIA = {
    'guia-ir'(el) { irPasso(el.dataset.p); document.body.classList.remove('sidebar-aberta'); },
    'guia-tipo'(el) { const p = App.p; p.modo = el.dataset.v; p.guia.tipo = true; ajustarPessoasExemplo(p); App.placar = null; irPasso('ideia'); },
    'guia-modo'(el) {
        try { localStorage.setItem(CHAVE_GUIADO, el.dataset.v); } catch (e) { /* vale só agora */ }
        App.placar = null; atualizarPlacar(false); if (App.pagina !== 'inicio') location.hash = '#/inicio'; else renderPagina();
    },
    'guia-exemplo': async () => { const p0 = App.p; await ACOES.exemplo({ dataset: {} }); if (App.p !== p0 || ehRegistro(App.p)) { App.p.guia.tipo = true; irPasso('conferir'); } },
    'guia-ia': async el => {
        const p = App.p, ia = el.dataset.abrir && IAS[iaEscolhida()], busca = el.dataset.qual === 'busca';
        if (!busca && !PASSOS.ideia.ok(p)) return avisar('Conte um pouco mais da ideia antes (passo 2).', 'erro', 5000);
        const t = busca ? gerarMD(p) : ehRegistro(p) ? promptRegistro(p) : promptIdeia(p);
        try { await navigator.clipboard.writeText(t); } catch (e) { return janelaTexto('Copie todo o texto e cole na IA', t, null); }
        const aba = ia && window.open(ia[1], '_blank');
        if (aba) aba.opener = null;
        const a = $('#guia-ia-aviso'); if (a) a.innerHTML = `<p class="guia-feito">✅ Copiado. ${ia ? (aba ? `O ${ia[0]} abriu em outra aba.` : `<a href="${ia[1]}" target="_blank" rel="noopener">Abrir o ${ia[0]}</a>.`) : 'Abra a sua IA.'} Cole na conversa e envie.</p>`;
    },
    'guia-aplicar'() {
        const n = rodadasDe(App.p).length ? ultimaDe(App.p).n : 0;
        ACOES[ehRegistro(App.p) ? 'reg-aplicar' : 'aplicar-ideia']({ dataset: { modo: n ? 'melhorar' : 'completar' } });
        if (rodadasDe(App.p).length && ultimaDe(App.p).n > n) { irPasso('perguntas'); avisar('Pronto: o pedido foi preenchido.', 'ok', 3000); } else { const d = $('.guia-ajuda'); if (d) d.open = true; }
    },
    'termo'(el) {
        const pai = el.closest('p,li'), id = 'exp-' + el.dataset.i, ja = pai.querySelector('#' + id);
        if (ja) { ja.remove(); el.setAttribute('aria-expanded', 'false'); return; }
        const s = document.createElement('span'); s.id = id; s.className = 'termo-exp'; s.setAttribute('role', 'note'); s.textContent = TERMOS[el.dataset.i][2];
        pai.appendChild(s); el.setAttribute('aria-expanded', 'true');
    }
};
document.addEventListener('change', e => {
    if (e.target.id !== 'guia-qual-ia') return;
    const n = IAS[e.target.value][0]; try { localStorage.setItem(CHAVE_IA, n); } catch (x) { /* vale o Claude */ }
    for (const s of $$('.guia-ia-nome')) s.textContent = n;
});
let tempoClasses;
document.addEventListener('input', e => {
    const c = e.target.dataset && e.target.dataset.c; if (!c) return;
    if (c === 'ideia.texto' || /^registro\.\w+\.ideia$/.test(c)) {
        setTimeout(() => { const b = $('#guia-prox'); if (!b) return; const ok = PASSOS.ideia.ok(App.p); b.textContent = ok ? 'Continuar' : 'Pular por enquanto'; b.className = 'btn ' + (ok ? 'btn-primary' : 'btn-secondary'); }, 0);
    }
    if (c === 'ideia.texto' || c === 'resumo') { clearTimeout(tempoClasses); tempoClasses = setTimeout(() => { const mostra = () => { marcarClassesPelaIdeia(App.p); salvar(); const d = $('#classes-ideia'); if (d) d.innerHTML = htmlClassesIdeia(App.p); }; mostra(); if (palavras(App.p.ideia.texto) + palavras(App.p.resumo) >= 10) classesCompletas(mostra); }, 500); }
});
