/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * PRÉ-PREENCHIMENTO EM CADEIA: o aluno começa pelo RESUMO e pelas REIVINDICAÇÕES; daí saem a ficha (campo, solução,
 * componentes, vantagens, aplicações), os termos e as classes da busca, o relatório, os desenhos e os formulários da
 * universidade. Também lê o RETORNO DA BUSCA colado (relatório de IA, PDF, planilha, formulário antigo) e leva as
 * contagens por base e os documentos para o Formulário de Busca de Anterioridade.
 * Regra: só preenche o que está vazio, e cada campo só uma vez (se o aluno apagar, não volta).
 */

'use strict';

function frases(t) { return String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]?/g)?.map(s => s.trim()).filter(s => s.length > 8) || []; }
function semFinal(t) { return String(t || '').trim().replace(/[.;:,]+$/, ''); }

/** Núcleo do resumo: "O presente modelo de utilidade trata de X (FIGURA 1) ..." → X. */
function objetoDoResumo(resumo) {
    const f = frases(resumo)[0] || '';
    const m = f.match(/(?:trata(?:-se)?|refere-se|consiste)\s+(?:de|a|em)\s+(.+)$/i);
    let x = m ? m[1] : f;
    x = x.replace(/\s*\(FIGURA\s*\d+\)/gi, '');
    return semFinal(x.split(/\s+que\s+(?:irá|vai|será|é|permite|possui)(?=\s)/i)[0]);
}

/** Pré-preenchimento em cadeia; com a patente travada, nada muda nas partes travadas (e o aviso não as cita). */
function autoPreencher(p) {
    const trav = caminhosTravados(p);
    if (!trav.length) return autoPreencherLivre(p);
    const feito = autoPreencherLivre(p);
    restaurarTravados(p);
    const deParte = f => /^resumo$/.test(f) ? 'resumo' : /reivindica/.test(f) ? 'reivindicacoes' : /figura|FIGURA/.test(f) ? 'desenhos' : /^relatório:/.test(f) ? 'relatorio' : '';
    return feito.filter(f => !trav.includes(deParte(f)));
}

function autoPreencherLivre(p) {
    const feito = [];
    const put = (caminho, valor, rot) => {
        if (!valor || p.autoFeito[caminho]) return;
        const atual = lerCaminho(p, caminho);
        if (String(atual || '').trim()) return;
        gravarCaminho(p, caminho, valor); p.autoFeito[caminho] = 1; feito.push(rot || caminho);
    };
    const rs = p.reivindicacoes.filter(r => r.texto.trim());
    const ind = rs.find(r => !r.dep);
    const nucleo = [p.resumo, ...rs.map(r => r.texto)].join(' \n ');

    // 1) resumo + reivindicações → ficha
    if (!p.ficha.componentes.length && !p.autoFeito.componentes) {
        const c = componentesDoTexto(nucleo + ' ' + Object.values(p.relatorio).join(' '));
        if (c.length) { p.ficha.componentes = c; p.autoFeito.componentes = 1; feito.push(`${c.length} componentes`); }
    }
    if (p.resumo) {
        put('ficha.campo', objetoDoResumo(p.resumo), 'para que serve');
        const fs = frases(p.resumo);
        put('ficha.aplicacoes', semFinal((fs.find(s => /aplicad|aplica[çc][ãa]o|utilizad|empregad/i.test(s)) || '').replace(/^.*?\b(?:aplicad[oa]s?|utilizad[oa]s?|empregad[oa]s?)\s+(?:em|no|na|nos|nas)\s+/i, '')), 'aplicações');
        put('ficha.vantagens', semFinal(fs.find(s => /possibilit|permit|garant|vantag|reduz|melhor|facilit|evita/i.test(s)) || ''), 'vantagens');
        const fig = p.resumo.match(/FIGURA\s*(\d+)/i); if (fig && !p.autoFeito.figuraResumo) { p.figuraResumo = fig[1]; p.autoFeito.figuraResumo = 1; }
    }
    if (ind) put('ficha.solucao', `${primeiraMinuscula(p.titulo || 'a invenção')} caracterizado por ${semFinal(ind.texto)}`, 'solução');
    if (rs.length > 1) put('ficha.vantagens', rs.filter(r => r.dep).slice(0, 3).map(r => semFinal(r.texto)).join('; '), 'vantagens');

    // 1b) ficha → resumo e reivindicações (quando o aluno começou pela ficha)
    const f0 = p.ficha;
    const fichaTem = !!(f0.campo.trim() || f0.solucao.trim()) && !!p.titulo.trim();
    if (fichaTem && !p.resumo.trim() && !p.autoFeito.resumo) {
        const t = RASCUNHOS.resumo(p);
        if (t) { p.resumo = t; p.autoFeito.resumo = 1; feito.push('resumo'); }
    }
    if (fichaTem && (f0.solucao.trim() || f0.componentes.length) && !p.reivindicacoes.some(r => r.texto.trim()) && !p.autoFeito.reivindicacoes) {
        p.reivindicacoes = rascunhoReivindicacoes(p); p.autoFeito.reivindicacoes = 1; feito.push(p.reivindicacoes.length + ' reivindicações');
    }
    if (!p.contexto.depositante && p.contexto.instituicao && !p.autoFeito.depositante) { p.contexto.depositante = p.contexto.instituicao; p.autoFeito.depositante = 1; }

    // 2) ficha → busca (termos) e classificação
    const antes = JSON.stringify(p.busca.termos);
    if (!p.autoFeito.termos && (p.titulo || p.ficha.solucao)) { preencherTermos(p); if (JSON.stringify(p.busca.termos) !== antes) { p.autoFeito.termos = 1; feito.push('termos da busca'); } }
    if (!p.classes.marcadas.length && !p.autoFeito.classes) {
        const sug = sugerirClasses(p, 3).filter(s => s.nota >= 40);
        if (sug.length) { p.classes.marcadas = sug.map(s => s.codigo); p.autoFeito.classes = 1; feito.push('classes (por aproximação)'); }
    }

    // 3) desenhos: o resumo e as reivindicações dizem quantas figuras há
    const figs = Math.max(0, ...[...nucleo.matchAll(/FIGURA\s*(\d+)/gi)].map(m => Number(m[1])));
    if (figs && p.desenhos.length < figs && !p.autoFeito.desenhos) {
        while (p.desenhos.length < figs) p.desenhos.push({ id: uid(), legenda: '', img: '' });
        p.autoFeito.desenhos = 1; feito.push(`${figs} figura(s)`);
    }
    p.desenhos.forEach((d, i) => {
        if (d.legenda || p.autoFeito['leg' + d.id]) return;
        const nums = componentesCitadosPerto(nucleo, i + 1);
        const comps = nums.map(n => componentePorNum(p, n)).filter(Boolean).map(c => `${c.nome.toLowerCase()} (${c.num})`);
        const leg = String(i + 1) === String(p.figuraResumo) ? `ilustra ${p.ficha.campo ? primeiraMinuscula(p.ficha.campo) : 'a invenção'}${comps.length ? ', com ' + listaComE(comps) : ''}` : (comps.length ? `ilustra ${listaComE(comps)}` : '');
        if (leg) { d.legenda = leg; p.autoFeito['leg' + d.id] = 1; feito.push(`legenda da FIGURA ${i + 1}`); }
    });

    // 4) relatório: rascunhos das seções vazias (usa a ficha e o retorno das buscas)
    for (const k of Object.keys(p.relatorio)) {
        if (k === 'fundamentos' && !p.busca.resultados.length && !p.ficha.estadoTecnica) continue;   // espera a busca
        put('relatorio.' + k, RASCUNHOS[k] ? RASCUNHOS[k](p) : '', 'relatório: ' + k);
    }

    // 5) universidade: tudo o que dá para tirar dos campos anteriores
    const u = p.universidade, f = p.ficha, r = p.relatorio;
    put('universidade.contexto', f.problema || paragrafos(r.problemaSolucao)[0], 'formulário 1.8a');
    put('universidade.comoHoje', f.estadoTecnica || paragrafos(r.fundamentos)[0], 'formulário 1.8b');
    put('universidade.resultado', f.vantagens || paragrafos(r.problemaSolucao).slice(-1)[0], 'formulário 1.8c');
    put('universidade.aplicacoesIndustriais', f.aplicacoes, 'formulário 1.8d');
    put('universidade.outrasAplicacoes', paragrafos(r.exemplos)[0], 'formulário 1.8e');
    put('universidade.empresasMercado', f.concorrentes, 'formulário 2.4');
    if (empresasNosFormularios(p)) feito.push('empresas da busca (formulário 2.4 e 2.5)');
    if (p.titulo) put('universidade.objetoProjeto', `O desenvolvimento do ${maiusculo(p.titulo)} faz parte de ${{ TCC: 'um Trabalho de Conclusão de Curso', Tese: 'uma Tese', 'Dissertação': 'uma Dissertação', Pesquisa: 'um projeto de pesquisa', 'Extensão': 'um projeto de extensão' }[u.tipoProjeto] || 'um projeto'}${f.campo ? ' e tem o objetivo de oferecer ' + primeiraMinuscula(f.campo) : ''}.`, 'objeto do projeto');
    if (p.titulo) put('universidade.memorando.data', hojeISO(), 'data do memorando');
    if (!u.areasAbrangidas.length && !p.autoFeito.areas) {
        const subs = classesBusca(p).map(subclasse);
        const a = new Set();
        subs.forEach(s => { if (/^A01/.test(s)) a.add('Eng. Agrícola'); if (/^(G01|G05|G08|H01|H02|H04|G16)/.test(s)) a.add('Eng. Elétrica'); if (/^(B65|F15|F16|B29|B33)/.test(s)) a.add('Engenharia Mecânica'); if (/^G06/.test(s)) a.add('Ciência da Computação'); });
        if (a.size) { u.areasAbrangidas = [...a]; p.autoFeito.areas = 1; feito.push('áreas abrangidas'); }
    }
    if (sincronizarInventores(p, 'ficha')) feito.push('inventores');
    return feito;
}

// ------------------------------------------------------------ inventores: ficha "Sua invenção" <-> aba Inventores
const chaveNome = s => semAcento(String(s || '')).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
function nomesDaFicha(p) { return String(p.contexto.inventores || '').split(/\n|;/).map(s => s.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean); }
function temDadosPessoais(i) { return !!(i.cpf || i.email || i.celular || i.endereco || i.cep || i.percentual); }

/**
 * Mantém a lista de nomes da ficha e a aba Inventores iguais.
 *  origem 'ficha': nomes novos da ficha viram inventores; quem saiu da ficha e foi criado por ela (sem dados pessoais) sai da aba.
 *  origem 'tabela': a ficha passa a listar os nomes da aba (na ordem dela).
 * Devolve true se mudou algo.
 */
function sincronizarInventores(p, origem = 'ficha') {
    const u = p.universidade;
    const antes = JSON.stringify([p.contexto.inventores, u.inventores.map(i => i.nome)]);
    if (origem === 'tabela') {
        p.contexto.inventores = u.inventores.map(i => i.nome.trim()).filter(Boolean).join('\n');
    } else {
        const nomes = nomesDaFicha(p), chaves = nomes.map(chaveNome);
        // sai: criado pela ficha, sem dados, e não está mais na lista
        u.inventores = u.inventores.filter(i => !(i.daFicha && !temDadosPessoais(i) && !chaves.includes(chaveNome(i.nome))));
        // entra: nome da ficha que ainda não está na aba (aproveita um inventor sem nome, se houver)
        nomes.forEach(n => {
            if (u.inventores.some(i => chaveNome(i.nome) === chaveNome(n))) return;
            const vazio = u.inventores.find(i => !i.nome.trim());
            if (vazio) Object.assign(vazio, { nome: n, daFicha: true });
            else u.inventores.push(Object.assign(inventorVazio(), { nome: n, daFicha: true }));
        });
        // ordem: a da ficha primeiro, depois quem só existe na aba
        u.inventores.sort((a, b) => { const ia = chaves.indexOf(chaveNome(a.nome)), ib = chaves.indexOf(chaveNome(b.nome)); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
        // quem só existe na aba também aparece na ficha
        const extra = u.inventores.filter(i => i.nome.trim() && !chaves.includes(chaveNome(i.nome))).map(i => i.nome.trim());
        if (extra.length) p.contexto.inventores = [...nomes, ...extra].join('\n');
    }
    if (u.inventores.length && !u.inventores.some(i => i.notificante)) u.inventores[0].notificante = true;
    return antes !== JSON.stringify([p.contexto.inventores, u.inventores.map(i => i.nome)]);
}

// ------------------------------------------------------------ inventores em JSON (para reaproveitar em outros pedidos)
const FORMATO_INVENTORES = 'apoio-escrita-patentes-inventores';
const CAMPOS_PESSOA = ['nome', 'cpf', 'celular', 'email', 'endereco', 'cep', 'cidade', 'uf', 'nacionalidade', 'qualificacao', 'vinculo', 'instituicao', 'inventor', 'notificante', 'percentual'];
function soPessoa(i) { const o = {}; for (const k of CAMPOS_PESSOA) o[k] = i[k] ?? ''; return o; }

function exportarInventoresJSON(p) {
    const u = p.universidade;
    return JSON.stringify({ formato: FORMATO_INVENTORES, versao: 1, exportadoEm: new Date().toISOString(), pedido: p.titulo || '', instituicao: u.sigla || u.nome || '',
        aviso: 'Contém dados pessoais (CPF, endereço, telefone): não publique.',
        inventores: u.inventores.filter(i => i.nome.trim()).map(soPessoa), colaboradores: u.colaboradores.filter(i => i.nome.trim()).map(soPessoa) }, null, 1);
}

/** Junta os inventores do arquivo aos do pedido: quem já existe (mesmo CPF ou nome) só tem os campos vazios completados. */
function importarInventoresJSON(p, texto) {
    const o = JSON.parse(texto);
    let lista, colabs = [];
    if (o && o.formato === FORMATO_INVENTORES) { lista = o.inventores || []; colabs = o.colaboradores || []; }
    else if (o && o.formato === 'apoio-escrita-patentes-pedido' && o.pedido && o.pedido.universidade) { lista = o.pedido.universidade.inventores || []; colabs = o.pedido.universidade.colaboradores || []; }
    else if (Array.isArray(o)) lista = o;
    else throw new Error('o arquivo não é uma lista de inventores deste app.');
    const u = p.universidade, r = { novos: 0, atualizados: 0, colab: 0 };
    const soCpf = s => String(s || '').replace(/\D/g, '');
    const juntar = (alvo, x, ehColab) => {
        const ja = alvo.find(i => (soCpf(i.cpf) && soCpf(i.cpf) === soCpf(x.cpf)) || (chaveNome(i.nome) && chaveNome(i.nome) === chaveNome(x.nome)));
        if (ja) { let mudou = false; for (const k of CAMPOS_PESSOA) if (k !== 'notificante' && (ja[k] === '' || ja[k] == null) && x[k] !== '' && x[k] != null) { ja[k] = x[k]; mudou = true; } if (mudou && !ehColab) r.atualizados++; return; }
        const novo = Object.assign(inventorVazio(), soPessoa(Object.assign(inventorVazio(), x)), { id: uid(), notificante: !ehColab && !!x.notificante && !alvo.some(i => i.notificante) });
        if (ehColab) novo.inventor = false;
        alvo.push(novo); ehColab ? r.colab++ : r.novos++;
    };
    lista.filter(x => x && x.nome).forEach(x => juntar(u.inventores, x, false));
    colabs.filter(x => x && x.nome).forEach(x => juntar(u.colaboradores, x, true));
    sincronizarInventores(p, 'tabela');
    if (u.inventores.length && !u.inventores.some(i => i.notificante)) u.inventores[0].notificante = true;
    return r;
}

/** Números de componentes citados na mesma frase que "FIGURA n" (ou, na falta, os do resumo). */
function componentesCitadosPerto(texto, n) {
    const fs = frases(texto).filter(s => new RegExp('FIGURA\\s*' + n + '\\b', 'i').test(s));
    return numerosNoTexto((fs.length ? fs : frases(texto).slice(0, 3)).join(' '));
}

// ------------------------------------------------------------ retorno da busca colado
const NOMES_BASE = [
    ['inpi', /\binpi\b|pepi/i], ['google', /google\s*patents|patents\.google/i], ['espacenet', /espacenet|\bepo\b/i],
    ['patentscope', /patentscope|\bwipo\b|\bompi\b/i], ['uspto', /uspto|ppubs|patft/i], ['scholar', /google\s*(acad[eê]mico|scholar)/i],
    ['scielo', /scielo/i], ['capes', /capes/i]
];
function baseDoTexto(t) { const b = NOMES_BASE.find(([, rx]) => rx.test(t)); return b ? b[0] : ''; }
const RX_PATENTE = /\b(?:BR|PI|MU|US|EP|WO|CN|DE|JP|ES|AR|GB|FR|CA|AU|KR|RU)\s?\d[\d\s.\-\/]{4,18}\d(?:\s?[A-Z]\d?)?\b/g;
function normNum(n) { return String(n || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function relevanciaDe(t) {
    const s = semAcento(t);
    const n = s.match(/\b([1-5])\b/); if (n) return Number(n[1]);
    if (/muito alta|altissima/.test(s)) return 5; if (/media.?alta|alta/.test(s)) return 4; if (/media/.test(s)) return 3; if (/baixa/.test(s)) return 2;
    return 3;
}

/**
 * Lê o texto colado e devolve { registro: [{base, consulta, n, triados}], resultados: [...], nota, achou }.
 * Entende tabelas em Markdown (| a | b |), tabelas com tabulação e linhas "palavra-chave / 123" debaixo do nome da base.
 */
function lerRetornoBusca(texto) {
    const linhas = String(texto || '').split(/\r?\n/);
    const registro = [], resultados = [];
    let base = '', nota = '', achou = null;
    const celulas = l => (l.includes('|') ? l.replace(/^\s*\||\|\s*$/g, '').split('|') : l.split('\t')).map(c => c.trim());
    const ehSeparador = l => /^\s*\|?\s*:?-{3,}/.test(l);
    for (let i = 0; i < linhas.length; i++) {
        const l = linhas[i];
        // tabela: linhas seguidas com | ou tab
        if ((l.includes('|') && (l.match(/\|/g) || []).length >= 2) || (l.split('\t').length >= 3)) {
            const bloco = [];
            while (i < linhas.length && ((linhas[i].includes('|') && (linhas[i].match(/\|/g) || []).length >= 2) || linhas[i].split('\t').length >= 3)) { if (!ehSeparador(linhas[i])) bloco.push(celulas(linhas[i])); i++; }
            i--;
            lerTabela(bloco, registro, resultados, base);
            continue;
        }
        const b = baseDoTexto(l);
        if (b && l.length < 120) base = b;
        // "Manômetro digital / 16"
        const m = l.match(/^\s*[-•*]?\s*(.+?)\s*\/\s*([\d.\s]+)\s*$/);
        if (m && base && !/\.\.\.|…/.test(m[1])) registro.push({ id: uid(), base, consulta: m[1].replace(/^\.+/, '').trim(), n: Number(m[2].replace(/[.\s]/g, '')), triados: '' });
        // documentos citados em listas ("- BR 10 2016 023064 B1 — título …")
        if (/^\s*([-•*]|\d+[.)])\s+/.test(l)) for (const x of l.matchAll(RX_PATENTE)) resultados.push({ num: x[0].trim(), titulo: semFinal(l.slice(x.index + x[0].length).replace(/^[\s—:–-]+/, '').split(/[.;]/)[0]).slice(0, 140), base: base ? BASES[base].nome : '', relevancia: relevanciaDe(l) });
        // conclusão / nota explicativa
        if (!nota && /resumo executivo|conclus|nota explicativa|avalia[cç][aã]o preliminar/i.test(l) && l.length < 90) {
            const corpo = [];
            for (let j = i + 1; j < linhas.length && corpo.join(' ').length < 900; j++) { const t = linhas[j].trim(); if (!t) { if (corpo.length) break; continue; } if (/^#|^\d+\.\s+[A-Z]/.test(t) && corpo.length) break; corpo.push(t.replace(/^[-•*]\s*/, '')); }
            nota = corpo.join(' ').replace(/\*\*/g, '').slice(0, 900);
        }
        if (/foram encontradas anterioridades/i.test(l)) achou = /\[\s*x\s*\]\s*sim|\(\s*x\s*\)\s*sim/i.test(l) ? true : /\[\s*x\s*\]\s*n[ãa]o|\(\s*x\s*\)\s*n[ãa]o/i.test(l) ? false : null;
    }
    // números citados em links do Google Patents
    for (const m of String(texto).matchAll(/patents\.google\.com\/patent\/([A-Z]{2}[0-9A-Z]+)/g)) resultados.push({ num: m[1], titulo: '', base: 'Google Patents', relevancia: 3, link: 'https://patents.google.com/patent/' + m[1] });
    // sem duplicados (a primeira ocorrência, mais completa, fica)
    const vistos = new Map();
    for (const r of resultados) { const k = normNum(r.num); if (!k) continue; const v = vistos.get(k); if (!v) vistos.set(k, r); else for (const c of Object.keys(r)) if (!v[c] && r[c]) v[c] = r[c]; }
    return { registro, resultados: [...vistos.values()], nota, achou };
}

function lerTabela(bloco, registro, resultados, baseAtual) {
    if (bloco.length < 2) return;
    const cab = bloco[0].map(c => semAcento(c.replace(/\*\*/g, '')));
    const col = rx => cab.findIndex(c => rx.test(c));
    const iSeq = col(/sequencia|palavra|consulta|query|termo|estrategia exata/), iN = col(/^resultados?$|localizad|retorno|encontrad|n.? de doc|qtd|quantidade|^n$/);
    const iBase = col(/^base|banco/), iTri = col(/triad/);
    const iNum = col(/^n[ºo°.]?$|numero|documento|registro|pedido|^doc/), iTit = col(/titulo|^nome/), iDep = col(/depositante|titular|assignee/);
    const iRel = col(/relev|proximidade|nivel/), iLink = col(/link|url/), iCat = col(/categoria|^cat/), iPub = col(/publica|prioridade/), iObs = col(/observa|diferen|coment|onde se encaixa|resumo|nota/), iSit = col(/situa/);
    const linhas = bloco.slice(1);
    if (iSeq >= 0 && iN >= 0) {
        for (const l of linhas) {
            const n = String(l[iN] || '').replace(/[.\s]/g, '').match(/\d+/);
            const b = baseDoTexto(iBase >= 0 ? l[iBase] : '') || baseAtual || 'outra';
            if (l[iSeq]) registro.push({ id: uid(), base: b, consulta: l[iSeq].replace(/`/g, ''), n: n ? Number(n[0]) : '', triados: iTri >= 0 ? (String(l[iTri]).match(/\d+/) || [''])[0] : '' });
        }
        return;
    }
    const temPatente = linhas.some(l => l.some(c => new RegExp(RX_PATENTE.source).test(c)));
    if (!temPatente && iNum < 0) return;
    for (const l of linhas) {
        const celNum = iNum >= 0 ? l[iNum] : l.find(c => new RegExp(RX_PATENTE.source).test(c));
        const num = ((celNum || '').match(new RegExp(RX_PATENTE.source)) || [celNum || ''])[0].trim();
        if (!num || num.length < 5) continue;
        const data = iPub >= 0 ? (String(l[iPub]).match(/(\d{2})\/(\d{2})\/(\d{4})/) || null) : null;
        resultados.push({
            num, titulo: iTit >= 0 ? l[iTit].replace(/\*\*/g, '') : '', depositante: iDep >= 0 ? l[iDep] : '', base: iBase >= 0 ? l[iBase] : (baseAtual ? BASES[baseAtual].nome : ''),
            relevancia: iRel >= 0 ? relevanciaDe(l[iRel]) : 3, link: iLink >= 0 ? (String(l[iLink]).match(/https?:\/\/\S+/) || [''])[0].replace(/[)\]]+$/, '') : '',
            categoria: iCat >= 0 ? (String(l[iCat]).match(/\b[XYAOL]\b/) || ['A'])[0] : '', publicacao: data ? `${data[3]}-${data[2]}-${data[1]}` : '',
            nota: [iObs >= 0 ? l[iObs] : '', iSit >= 0 && l[iSit] ? 'Situação: ' + l[iSit] : ''].filter(Boolean).join(' · ').replace(/\*\*/g, '').slice(0, 300)
        });
    }
}

const FORMATO_BUSCA = 'apoio-escrita-patentes-busca';
const VEREDITOS = ['nada parecido', 'parecido', 'muito parecido'];
const SITUACOES_REIV = ['livre', 'parcialmente antecipada', 'antecipada', 'não verificada'];
const BASES_JSON = { inpi: 'inpi', pepi: 'inpi', google: 'google', 'google patents': 'google', espacenet: 'espacenet', epo: 'espacenet', patentscope: 'patentscope', wipo: 'patentscope', uspto: 'uspto', ppubs: 'uspto', scholar: 'scholar', 'google acadêmico': 'scholar', 'google academico': 'scholar', scielo: 'scielo', capes: 'capes' };
function baseJSON(b) { const k = semAcento(String(b || '')).trim(); return BASES_JSON[k] || baseDoTexto(k) || (k ? 'outra' : ''); }
const umDe = (v, lista, padrao) => { const x = String(v || '').trim(); return lista.find(o => semAcento(o) === semAcento(x)) || padrao; };
const dataISO = v => { const s = String(v || '').trim(); const a = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (a) return a[0]; const b = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/); return b ? `${b[3]}-${b[2]}-${b[1]}` : ''; };
const lista = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => String(typeof x === 'object' ? (x.texto || x.descricao || JSON.stringify(x)) : x).trim()).filter(Boolean);

/**
 * Lê o JSON padronizado pedido no prompt (formato "apoio-escrita-patentes-busca"). Aceita o JSON puro ou dentro de
 * um bloco ```json. Devolve null se o texto não for esse JSON (aí vale a leitura de texto livre).
 */
function lerRetornoJSON(texto) {
    const t = String(texto || '');
    const bloco = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    let fonte = bloco ? bloco[1] : t;
    const ini = fonte.indexOf('{'), fim = fonte.lastIndexOf('}');
    if (ini < 0 || fim <= ini) return null;
    let o;
    try { o = JSON.parse(fonte.slice(ini, fim + 1)); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || (!o.registro && !o.documentos)) return null;
    if (o.formato && o.formato !== FORMATO_BUSCA) return null;
    const registro = (Array.isArray(o.registro) ? o.registro : []).map(r => ({
        id: uid(), base: baseJSON(r.base), est: String(r.estrategia || '').trim().slice(0, 1).toUpperCase(), consulta: String(r.consulta || r.sequencia || '').trim(),
        n: r.resultados === '' || r.resultados == null || isNaN(Number(r.resultados)) ? '' : Number(r.resultados),
        triados: r.triados === '' || r.triados == null || isNaN(Number(r.triados)) ? '' : Number(r.triados),
        acessada: r.acessada !== false, obs: String(r.obs || '').trim()
    })).filter(r => r.consulta);
    const resultados = (Array.isArray(o.documentos) ? o.documentos : []).map(d => {
        const carac = {};
        for (const [k, v] of Object.entries(d.caracteristicas || {})) { const m = String(k).match(/C?(\d+)/i); const val = String(v || '').trim().toUpperCase().slice(0, 1); if (m && 'SPN?'.includes(val)) carac['C' + m[1]] = val; }
        const rel = Math.min(5, Math.max(1, Math.round(Number(d.relevancia) || 3)));
        return {
            num: String(d.numero || d.num || '').trim(), titulo: String(d.titulo || '').trim(), depositante: String(d.depositante || '').trim(),
            prioridade: dataISO(d.prioridade), publicacao: dataISO(d.publicacao), pais: String(d.pais || '').trim(), situacao: String(d.situacao || '').trim(),
            link: /^https?:\/\//.test(String(d.link || '')) ? String(d.link).trim() : '', base: BASES[baseJSON(d.base)] ? BASES[baseJSON(d.base)].nome : String(d.base || '').trim(),
            tipoDoc: umDe(d.tipo, TIPOS_DOC, 'Patente ou MU'), categoria: umDe(d.categoria, Object.keys(CATEGORIAS), 'A'), relevancia: rel,
            lido: umDe(d.lido, ['título', 'resumo', 'reivindicações', 'texto completo'], 'resumo'),
            nota: [String(d.diferenca || d.observacao || '').trim(), d.situacao ? 'Situação: ' + String(d.situacao).trim() : ''].filter(Boolean).join(' · '), carac
        };
    }).filter(d => d.num || d.titulo);
    const achou = typeof o.anterioridades_encontradas === 'boolean' ? o.anterioridades_encontradas : null;
    const cf = o.conferencia && typeof o.conferencia === 'object' ? o.conferencia : null;
    const conferencia = cf ? {
        veredito: umDe(cf.veredito, VEREDITOS, ''), maisProximo: String(cf.documento_mais_proximo || '').trim(), data: dataISO(o.data_busca) || hojeISO(),
        reivindicacoes: (Array.isArray(cf.reivindicacoes) ? cf.reivindicacoes : []).map(r => ({
            numero: Number(r.numero) || 0, situacao: umDe(r.situacao, SITUACOES_REIV, 'não verificada'), documentos: lista(r.documentos),
            nova: String(r.caracteristica_nova || '').trim(), obs: String(r.obs || '').trim()
        })).filter(r => r.numero > 0)
    } : null;
    return {
        json: true, registro, resultados, nota: String(o.nota_explicativa || '').trim(), achou, conferencia,
        analise: { diferenciais: lista(o.diferenciais), ameacas: lista(o.ameacas), lacunas: lista(o.lacunas), recomendacoes: lista(o.recomendacoes), prazos: String(o.alerta_prazos || '').trim(), data: dataISO(o.data_busca) }
    };
}

/**
 * Exporta a busca feita no mesmo formato do retorno ("apoio-escrita-patentes-busca"), com a estratégia junto.
 * Serve para levar a busca para a seção Pesquisa do sistema de Gestão de Projetos (e para reabrir aqui).
 * Só conteúdo técnico: nada de dados pessoais dos inventores.
 */
function exportarBuscaJSON(p) {
    const b = p.busca, u = p.universidade, buscas = gerarBuscas(p);
    const nomeBase = k => (BASES[k] ? BASES[k].nome : k || '');
    const registro = [];
    for (const [id, e] of Object.entries(b.executadas || {})) {
        if (!e || !e.feita) continue;
        const x = buscas.find(y => y.id === id) || {};
        registro.push({ base: x.base || e.base || 'outra', estrategia: x.est || '', consulta: String(e.consulta || x.consulta || ''), resultados: e.n === '' || e.n == null ? '' : Number(e.n), triados: e.triados === '' || e.triados == null ? '' : Number(e.triados), acessada: true, data: e.data || '', obs: '' });
    }
    for (const r of b.registroColado) if (!registro.some(x => x.base === r.base && x.consulta === r.consulta)) registro.push({ base: r.base || 'outra', estrategia: r.est || r.estrategia || '', consulta: r.consulta, resultados: r.n === '' || r.n == null ? '' : Number(r.n), triados: r.triados === '' || r.triados == null ? '' : Number(r.triados), acessada: r.acessada !== false, data: r.data || '', obs: r.obs || '' });
    const situacaoDe = r => r.situacao || (String(r.nota || '').match(/Situa[cç][aã]o:\s*([^·]+)/i) || [, ''])[1].trim();
    const documentos = b.resultados.filter(r => r.num || r.titulo).sort((a, c) => (c.relevancia || 0) - (a.relevancia || 0)).map(r => ({
        numero: r.num || '', titulo: r.titulo || '', depositante: r.depositante || '', prioridade: r.prioridade || '', publicacao: r.publicacao || '', pais: r.pais || (String(r.num || '').match(/^[A-Z]{2}/) || [''])[0],
        situacao: situacaoDe(r) || 'não verificada', link: r.link || '', base: baseJSON(r.base) || r.base || '', tipo: r.tipoDoc || 'Patente ou MU', categoria: r.categoria || 'A', relevancia: Number(r.relevancia) || 3,
        lido: r.lido || 'resumo', diferenca: String(r.nota || '').replace(/\s*·?\s*Situa[cç][aã]o:[^·]*/i, '').trim(), caracteristicas: r.carac || {}
    }));
    const datas = registro.map(r => r.data).filter(Boolean).sort();
    const bases = [...new Set([...registro.map(r => r.base), ...b.resultados.flatMap(r => String(r.base || '').split(/\s*,\s*/))].filter(Boolean).map(x => { const k = baseJSON(x); return k && k !== 'outra' ? nomeBase(k) : x; }))];
    return {
        formato: FORMATO_BUSCA, versao: 1, origem: 'Apoio à Escrita de Patentes', exportado_em: hojeISO(),
        titulo_pedido: tituloPedido(p), natureza: p.natureza || '',
        data_busca: b.analise.data || datas[datas.length - 1] || hojeISO(),
        estrategia: {
            objetivo: `Busca de anterioridade para o pedido de ${nomeNatureza(p).toLowerCase()} "${tituloPedido(p)}"`,
            palavras_chave: [...new Set(Object.values(b.termos).flatMap(listaTermos))],
            classificacao: classesBusca(p), bases, depositantes: listaTermos(b.depositantes),
            caracteristicas: caracteristicasComparacao(p).map((c, i) => ({ codigo: 'C' + (i + 1), texto: c }))
        },
        registro, documentos,
        anterioridades_encontradas: u.buscaResultado ? u.buscaResultado === 'Sim' : documentos.some(d => d.categoria === 'X' || d.categoria === 'Y'),
        nota_explicativa: b.notaRetorno || u.notaBusca || '',
        diferenciais: b.analise.diferenciais || [], ameacas: b.analise.ameacas || [], lacunas: b.analise.lacunas || [], recomendacoes: b.analise.recomendacoes || [], alerta_prazos: b.analise.prazos || ''
    };
}

/**
 * Conferência automática pelo quadro S/P/N: proximidade de cada documento (S = 1, P = 0,5 sobre o nº de características),
 * características que nenhum documento divulga e um veredito. Só lê o pedido: não altera nenhum documento.
 */
function conferirPedido(p) {
    const car = caracteristicasComparacao(p), n = car.length;
    const val = (r, i) => ((r.carac || {})['C' + i] || '?');
    const docs = p.busca.resultados.filter(r => r.num || r.titulo).map(r => {
        const c = { S: 0, P: 0, N: 0, '?': 0 };
        for (let i = 1; i <= n; i++) c[val(r, i)] = (c[val(r, i)] || 0) + 1;
        return { r, s: c.S, p: c.P, nn: c.N, q: c['?'], pct: n ? Math.round(100 * (c.S + 0.5 * c.P) / n) : 0 };
    }).sort((a, b) => b.pct - a.pct || (b.r.relevancia || 0) - (a.r.relevancia || 0));
    const comQuadro = docs.filter(d => d.q < n);
    const caracs = car.map((texto, k) => {
        const i = k + 1;
        return { codigo: 'C' + i, texto, divulgam: comQuadro.filter(d => val(d.r, i) === 'S').map(d => d.r.num || d.r.titulo), parciais: comQuadro.filter(d => val(d.r, i) === 'P').map(d => d.r.num || d.r.titulo), nova: comQuadro.length > 0 && comQuadro.every(d => val(d.r, i) === 'N') };
    });
    const topo = comQuadro[0];
    let veredito = '';
    if (docs.length) {
        if (docs.some(d => d.r.categoria === 'X') || (topo && n && topo.s === n)) veredito = 'muito parecido';
        else if (docs.some(d => d.r.categoria === 'Y') || (topo && topo.pct >= 50)) veredito = 'parecido';
        else if (comQuadro.length) veredito = 'nada parecido';
    }
    return { car, docs, caracs, veredito, semQuadro: docs.length > 0 && !comQuadro.length, maisProximo: topo ? (topo.r.num || topo.r.titulo) : '' };
}

/** Depositantes que são empresas (deixa de fora universidades, institutos e pessoas físicas). */
function ehEmpresa(nome, sozinho = true) {
    const n = String(nome || '').trim();
    if (!n || /univers|ufpel|instituto|embrapa|faculdade|funda[cç][aã]o|individual|n[aã]o verificad|outros$/i.test(n)) return false;
    if (/\b(ltda|ltd|s\.?\/?a\.?|inc|corp|corporation|co|company|gmbh|ag|ab|bv|spa|srl|s\.l|kg|llc|limited|holding|ind[uú]stria|industrial|implementos|m[aá]quinas|manufactur\w*|brasil|pl[aá]sticos|chemical|maquinari|agr[ií]col\w*|tecnologia|technolog\w*|equipamentos|metal[uú]rgica|me|epp|eireli)\b/i.test(n)) return true;
    return sozinho && !/\s/.test(n.replace(/\s*\([^)]*\)/g, '').trim());       // depositante de uma palavra só (ex.: Marchesan, Agromac) costuma ser marca ou empresa
}
/** Empresas que depositaram os documentos da busca, da mais próxima para a menos, com o documento de origem. */
function empresasDaBusca(p) {
    const vistas = new Map();
    for (const r of [...p.busca.resultados].sort((a, b) => (b.relevancia || 0) - (a.relevancia || 0))) {
        const nomes = String(r.depositante || '').split(/\s*;\s*/).filter(Boolean);
        for (const nome of nomes) {
            const limpo = nome.replace(/\s*\((?:inv\.|PATENTSCOPE|Google)[^)]*\)/gi, '').trim();
            if (!ehEmpresa(limpo, nomes.length === 1)) continue;
            const k = semAcento(limpo).toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!vistas.has(k)) vistas.set(k, { nome: limpo, docs: [] });
            if (r.num) vistas.get(k).docs.push(String(r.num).split(' / ')[0]);
        }
    }
    return [...vistas.values()];
}
/**
 * Leva as empresas da busca para os formulários da UFPel: 2.4 (empresas do mercado) e 2.5 (possíveis interessadas,
 * para ofertar a tecnologia). Só acrescenta as que ainda não estão escritas; nunca apaga o que o aluno escreveu.
 */
function empresasNosFormularios(p) {
    const u = p.universidade, emp = empresasDaBusca(p);
    if (!emp.length) return 0;
    const tem = (txt, nome) => semAcento(String(txt || '')).toLowerCase().includes(semAcento(nome).toLowerCase());
    let n = 0;
    const novasM = emp.filter(e => !tem(u.empresasMercado, e.nome));
    if (novasM.length) { u.empresasMercado = [u.empresasMercado, novasM.map(e => e.nome).join('; ')].filter(x => String(x || '').trim()).join('; '); n += novasM.length; }
    const novasO = emp.filter(e => !tem(u.empresasOferta, e.nome));
    if (novasO.length) {
        const linhas = novasO.map(e => `${e.nome} (possível interessada: depositante de ${e.docs.slice(0, 2).join(', ')}) [COMPLETAR contato]`);
        u.empresasOferta = [String(u.empresasOferta || '').trim(), ...linhas].filter(Boolean).join('\n'); n += novasO.length;
    }
    return n;
}

/** Junta o retorno colado ao pedido: contagens, documentos e nota. Aceita o JSON padronizado ou texto livre. */
function aplicarRetorno(p, texto) {
    const r = lerRetornoJSON(texto) || lerRetornoBusca(texto);
    const b = p.busca;
    b.retorno = (b.retorno ? b.retorno + '\n\n' : '') + texto;
    let nr = 0, nd = 0, nrep = 0;
    for (const x of r.registro) if (!b.registroColado.some(y => y.base === x.base && y.consulta === x.consulta)) { b.registroColado.push(x); nr++; }
    for (const x of r.resultados) {
        const ja = x.num ? b.resultados.find(y => y.num && mesmoDocumento(y.num, x.num)) : null;
        if (ja) { juntarDocumento(ja, Object.assign({ carac: {} }, x)); nrep++; continue; }
        const cat = x.categoria || 'A';   // X/Y só quando o retorno disser; o aluno ajusta
        b.resultados.push(Object.assign({ id: uid(), num: '', titulo: '', base: '', link: '', relevancia: 3, lido: 'resumo', nota: '', carac: {}, categoria: cat, tipoDoc: 'Patente ou MU', publicacao: '', depositante: '' }, x, { categoria: cat }));
        nd++;
    }
    if (r.nota && !b.notaRetorno) b.notaRetorno = r.nota;
    if (r.conferencia) b.conferencia = r.conferencia;   // a conferência mais recente substitui a anterior (é só leitura do pedido)
    if (r.analise) for (const k of Object.keys(r.analise)) { const v = r.analise[k]; if (Array.isArray(v)) b.analise[k] = [...new Set([...(b.analise[k] || []), ...v])]; else if (v && !b.analise[k]) b.analise[k] = v; }
    empresasNosFormularios(p);     // depositantes que são empresas → possíveis interessadas nos formulários da UFPel
    if (r.achou !== null && !p.universidade.buscaResultado) p.universidade.buscaResultado = r.achou ? 'Sim' : 'Não';
    // no caderno de fontes entra uma versão legível (o JSON cru não ajuda a pesquisar trechos)
    const legivel = r.json ? [r.nota, ...r.resultados.map(d => `${d.num} — ${d.titulo}. ${d.nota}`), ...(r.analise.diferenciais || []).map(x => 'Diferencial: ' + x), ...(r.analise.ameacas || []).map(x => 'Ameaça: ' + x)].filter(Boolean).join('\n') : texto;
    if (!p.fontes.some(f => f.nome === 'Retorno da busca de anterioridade')) p.fontes.push({ id: uid(), nome: 'Retorno da busca de anterioridade', tipo: r.json ? 'json' : 'texto', texto: legivel, data: hojeISO(), ativa: true });
    return { nr, nd, nrep, nota: !!r.nota, json: !!r.json };
}
