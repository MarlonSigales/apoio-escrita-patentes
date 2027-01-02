/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 * TESTES: abra tests/testes.html por um servidor local (python3 -m http.server) e veja o resultado na página.
 */
'use strict';
const RES = [];
function ok(cond, nome) { RES.push([!!cond, nome]); }

(async () => {
    const p = exemploPressao();
    ok(p.natureza === 'MU' && p.reivindicacoes.length === 5, 'exemplo de pressão carrega');
    ok(verificar(p).filter(x => x.nivel === 'erro').length === 0, 'exemplo sem erros na revisão');
    ok(textoReivindicacao(p, p.reivindicacoes[1]).startsWith('SISTEMA DE MONITORAMENTO DE PRESSÃO PARA CIRCUITOS PNEUMÁTICOS de acordo com a reivindicação 1 caracterizado por'), 'reivindicação dependente no formato da equipe');
    ok(sugerirClasses(p, 4).some(s => s.codigo.startsWith('G01L')), 'classificação aproxima o sistema de pressão de G01L');
    // cadeia: só título, resumo e reivindicações → resto pré-preenchido
    const n = normalizarPedido(pedidoVazio());
    Object.assign(n, { natureza: 'MU', titulo: p.titulo, resumo: p.resumo });
    n.reivindicacoes = p.reivindicacoes.map(r => Object.assign({}, r));
    const auto = autoPreencher(n);
    ok(n.ficha.componentes.length >= 4 && n.ficha.campo && n.ficha.solucao, 'resumo e reivindicações pré-preenchem a ficha');
    ok(n.busca.termos.objeto && n.classes.marcadas.length >= 1, 'e também os termos e as classes da busca');
    ok(n.desenhos.length >= 1 && n.relatorio.campo && n.relatorio.descricao, 'e os desenhos e o relatório');
    ok(n.universidade.objetoProjeto && n.universidade.aplicacoesIndustriais, 'e os formulários da universidade');
    ok(autoPreencher(n).length === 0, 'não repreenche o que já preencheu');
    // cadeia inversa: só a ficha → resumo e reivindicações
    const fi = normalizarPedido(pedidoVazio());
    Object.assign(fi, { natureza: 'MU', titulo: p.titulo });
    Object.assign(fi.ficha, { campo: p.ficha.campo, solucao: p.ficha.solucao, componentes: p.ficha.componentes.slice(0, 4), aplicacoes: p.ficha.aplicacoes });
    autoPreencher(fi);
    ok(fi.resumo && fi.reivindicacoes.length >= 2 && fi.relatorio.campo && fi.universidade.objetoProjeto, 'a ficha pré-preenche resumo, reivindicações, relatório e universidade');
    ok(ETAPAS[1].id === 'ficha', '"Sua invenção" é a primeira aba depois do Início');
    const vz = normalizarPedido(pedidoVazio());
    ok(autoPreencher(vz).length === 0, 'pedido vazio continua vazio');
    const rj = lerRetornoJSON(RETORNO_EXEMPLO);
    ok(rj && rj.registro.length === 6 && rj.registro.some(r => r.base === 'inpi' && r.n === 1843 && r.est === 'A'), 'lê o JSON padronizado: contagens por base e estratégia');
    ok(rj.resultados.length === 2 && rj.achou === false && /manômetros/.test(rj.nota) && rj.resultados[0].carac.C1 === 'P' && rj.analise.diferenciais.length === 1, 'lê o JSON: documentos, quadro S/P/N, nota e análise');
    ok(lerRetornoJSON('Aqui está:\n```json\n' + RETORNO_EXEMPLO + '\n```\nfim') !== null, 'aceita o JSON dentro de um bloco ```json');
    ok(lerRetornoJSON('{"x":1}') === null && lerRetornoJSON('texto qualquer') === null, 'texto que não é o JSON cai na leitura de texto');
    ok(/apoio-escrita-patentes-busca/.test(gerarMD(p)) && !/relatório em PDF/.test(gerarMD(p)), 'o prompt pede o retorno em JSON, não em PDF');
    // conferência automática: o prompt leva os documentos (só leitura) e o retorno é conferido sem alterar o pedido
    const mdc = gerarMD(p);
    ok(/1\.1 DOCUMENTOS DO PEDIDO \(somente leitura/.test(mdc) && mdc.includes(textoReivindicacao(p, p.reivindicacoes[0])) && mdc.includes(p.resumo.trim().slice(0, 40)), 'o prompt leva resumo e reivindicações completas para conferir');
    ok(/3\.7 Conferência automática/.test(mdc) && /"conferencia"/.test(mdc) && /Não alterar os documentos do pedido/.test(mdc), 'o prompt pede a conferência por reivindicação e proíbe alterar os documentos');
    const sv = normalizarPedido(pedidoVazio());
    ok(!/1\.1 DOCUMENTOS DO PEDIDO/.test(gerarMD(sv)), 'sem resumo nem reivindicações, o bloco de documentos não aparece');
    ok(rj.conferencia && rj.conferencia.veredito === 'nada parecido' && rj.conferencia.reivindicacoes[0].situacao === 'parcialmente antecipada', 'lê a conferência da IA (veredito e situação por reivindicação)');
    const cf = exemploPressao();
    const antes = JSON.stringify([cf.relatorio, cf.reivindicacoes, cf.resumo, cf.desenhos]);
    aplicarRetorno(cf, JSON.stringify({ formato: 'apoio-escrita-patentes-busca', registro: [], documentos: [{ numero: 'US 1234567 B2', titulo: 'Wireless portable pressure monitor', categoria: 'X', relevancia: 5, caracteristicas: { C1: 'S', C2: 'S', C3: 'S', C4: 'S', C5: 'S' } }], conferencia: { veredito: 'muito parecido', documento_mais_proximo: 'US 1234567 B2', reivindicacoes: [{ numero: 1, situacao: 'antecipada', documentos: ['US 1234567 B2'] }] } }));
    ok(JSON.stringify([cf.relatorio, cf.reivindicacoes, cf.resumo, cf.desenhos]) === antes, 'importar a busca não altera relatório, reivindicações, resumo nem desenhos');
    ok(cf.busca.conferencia.veredito === 'muito parecido' && cf.busca.conferencia.reivindicacoes[0].situacao === 'antecipada', 'a conferência mais recente substitui a anterior');
    const lc = conferirPedido(cf);
    ok(lc.veredito === 'muito parecido' && lc.maisProximo === 'US 1234567 B2' && lc.docs[0].pct === 100, 'conferência pelo quadro: documento com tudo S fica 100% e muito parecido');
    const lv = exemploPressao(); lv.busca.resultados.forEach(r => { r.carac = { C1: 'N', C2: 'N' }; r.categoria = 'A'; });
    const lcv = conferirPedido(lv);
    ok(lcv.veredito === 'nada parecido' && lcv.caracs[0].nova && lcv.caracs[1].nova, 'características N em todos viram possíveis diferenciais');
    ok(/Conferência automática/.test(PAGINAS.buscas.conferencia(cf)) && /antecipada/.test(PAGINAS.buscas.conferencia(cf)), 'a etapa de buscas mostra a conferência');
    // trava "patente pronta": documentos carregados não mudam
    const tv = exemploPressao(); tv.trava.ativo = true;
    const tvNovas = travarPreenchidos(tv);
    ok(['relatorio', 'reivindicacoes', 'desenhos', 'resumo'].every(k => tvNovas.includes(k)) && campoTravado(tv, 'reivindicacoes.#x.texto') && campoTravado(tv, 'titulo') && !campoTravado(tv, 'ficha.campo'), 'trava: partes com conteúdo e o título ficam travados; a ficha não');
    const tvAntes = JSON.stringify([tv.titulo, tv.relatorio, tv.reivindicacoes, tv.desenhos, tv.resumo]);
    tv.titulo = 'Outro'; tv.resumo = 'mudado'; tv.reivindicacoes[0].texto = 'mudado'; tv.relatorio.campo = ''; tv.desenhos.pop();
    ok(restaurarTravados(tv) >= 5 && JSON.stringify([tv.titulo, tv.relatorio, tv.reivindicacoes, tv.desenhos, tv.resumo]) === tvAntes, 'trava: qualquer alteração é desfeita');
    tv.relatorio.exemplos = ''; tv.autoFeito = {};
    autoPreencher(tv);
    ok(JSON.stringify([tv.titulo, tv.relatorio, tv.reivindicacoes, tv.desenhos, tv.resumo]) === tvAntes, 'trava: o pré-preenchimento não mexe nos documentos travados');
    aplicarRetorno(tv, RETORNO_EXEMPLO);
    ok(JSON.stringify([tv.titulo, tv.relatorio, tv.reivindicacoes, tv.desenhos, tv.resumo]) === tvAntes && tv.busca.resultados.length > 0, 'trava: a busca continua funcionando sem alterar os documentos');
    const tp = normalizarPedido(pedidoVazio()); tp.trava.ativo = true;
    ok(travarPreenchidos(tp).length === 0 && caminhosTravados(tp).length === 0, 'trava ligada antes de importar não trava partes vazias');
    tp.resumo = 'Resumo importado.'; ok(travarPreenchidos(tp).join() === 'resumo' && campoTravado(tp, 'resumo'), 'parte que recebe conteúdo passa a ser travada');
    const tj = normalizarPedido(JSON.parse(JSON.stringify(tv))); tj.resumo = 'x'; restaurarTravados(tj);
    ok(tj.trava.ativo && tj.resumo === tv.resumo, 'a trava vai junto no JSON do pedido');
    destravar(tv); tv.resumo = 'livre'; ok(restaurarTravados(tv) === 0 && tv.resumo === 'livre', 'destravar libera a edição');
    const ret = lerRetornoBusca('INPI - (http://www.inpi.gov.br/)\nManômetro digital / 16\nSensor de pressão / 1843\n\nUSPTO\nPressure sensor / 1538402\n\n- PI 9203934-0 A — Dispositivo de medição de pressão\nforam encontradas anterioridades? [ x ] Não');
    ok(ret.registro.length === 3 && ret.registro.some(r => r.base === 'uspto' && r.n === 1538402) && ret.resultados.length === 1 && ret.achou === false, 'continua lendo retorno antigo em texto (PDF copiado)');
    const tab = lerRetornoBusca('| Base | Sequência exata | Resultados | Triados |\n|---|---|---|---|\n| Espacenet | ctxt = "pressure sensor" | 34 | 25 |\n\n| Registro | Nome | Resumo | Nível de proximidade |\n|---|---|---|---|\n| BR 10 2016 023064 B1 | Dosador | x | Alta |');
    ok(tab.registro[0].base === 'espacenet' && tab.registro[0].n === 34 && tab.resultados[0].relevancia === 4, 'lê tabelas em Markdown do retorno');
    const rp = normalizarPedido(pedidoVazio()); rp.titulo = 'Máquina dosadora de sementes';
    ok(textoReivindicacao(rp, { dep: null, preambulo: '', expressao: '', texto: 'ter um rotor' }) === 'MÁQUINA DOSADORA DE SEMENTES caracterizada por ter um rotor.', 'palavra-chave concorda com o título (caracterizada)');
    ok(textoReivindicacao(rp, { dep: 1, preambulo: 'Máquina', expressao: '', texto: 'ter motor.' }) === 'MÁQUINA de acordo com a reivindicação 1 caracterizada por ter motor.', 'preâmbulo com parte do título + de acordo com');
    ok(partesDoTitulo(rp).join('|') === 'MÁQUINA|MÁQUINA DOSADORA|MÁQUINA DOSADORA DE SEMENTES', 'sugere partes do título');
    const lida = lerPedidoExistente('REIVINDICAÇÕES\n1. MÁQUINA X caracterizada por ter A.\n2. MÁQUINA de acordo com a reivindicação 1, caracterizada pelo fato de ter B.').reivindicacoes;
    ok(lida[0].preambulo === '' && lida[1].preambulo === 'MÁQUINA' && lida[1].dep === 1 && lida[1].expressao === 'caracterizada pelo fato de', 'lê preâmbulo, dependência e palavra-chave de um .docx');
    ok(gerarBuscas(p).some(b => b.base === 'espacenet') && gerarBuscas(p).some(b => b.base === 'inpi'), 'gera buscas para Espacenet e INPI');
    const md = gerarMD(p);
    ok(/manualmente/.test(md), 'prompt .md manda pedir CAPTCHA manualmente');
    const vazio = normalizarPedido(pedidoVazio());
    const feito = aplicarMD(vazio, md);
    ok(vazio.titulo === p.titulo && vazio.classes.marcadas.includes('G01L 9/00') && feito.length > 5, 'o .md preenche um pedido vazio');
    ok(lerPedidoExistente('REIVINDICAÇÕES\n1. SISTEMA X caracterizado por ter A.\n2. SISTEMA X de acordo com a reivindicação 1 caracterizado por ter B.').reivindicacoes.length === 2, 'lê reivindicações de um .docx');
    ok(componentesDoTexto('uma bateria (01) e um sensor de pressão (05)').length === 2, 'acha componentes numerados no texto');
    ok(palavras('um dois três') === 3, 'conta palavras');
    ok(somarMeses('2026-08-17', 12) === '2027-08-17', 'período de graça de 12 meses');
    const exp = await exportarPedidoJSON(p);
    const volta = await importarPedidoJSON(exp);
    ok(JSON.parse(exp).formato === 'apoio-escrita-patentes-pedido' && volta.titulo === p.titulo && volta.reivindicacoes.length === p.reivindicacoes.length && volta.busca.registroColado.length === p.busca.registroColado.length && volta.universidade.inventores.length === p.universidade.inventores.length, 'exporta e reimporta o pedido em JSON sem perder nada');
    ok(nomePeloTitulo(p, 'json') === 'Sistema de monitoramento de pressão para circuitos pneumáticos.json', 'o arquivo leva o título da patente');
    let recusou = false; try { await importarPedidoJSON(RETORNO_EXEMPLO); } catch (e) { recusou = /busca/.test(e.message); }
    ok(recusou, 'avisa quando abrem o JSON da busca no lugar do pedido');
    ok((await importarPedidoJSON(JSON.stringify(p))).titulo === p.titulo, 'abre também o pedido.json antigo (sem envelope)');
    // inventores: ficha <-> aba
    const iv = normalizarPedido(pedidoVazio()); iv.contexto.inventores = 'Ana Souza\nBruno Lima';
    sincronizarInventores(iv, 'ficha');
    ok(iv.universidade.inventores.map(i => i.nome).join('|') === 'Ana Souza|Bruno Lima' && iv.universidade.inventores[0].notificante, 'nomes da ficha viram inventores');
    iv.universidade.inventores[1].cpf = '111'; iv.contexto.inventores = 'Ana Souza\nCarla Dias';
    sincronizarInventores(iv, 'ficha');
    ok(iv.universidade.inventores.map(i => i.nome).join('|') === 'Ana Souza|Carla Dias|Bruno Lima' && /Bruno Lima/.test(iv.contexto.inventores), 'atualizações da ficha entram e quem tem dados não some');
    iv.universidade.inventores[0].nome = 'Ana Souza Pereira'; sincronizarInventores(iv, 'tabela');
    ok(iv.contexto.inventores.split('\n')[0] === 'Ana Souza Pereira', 'nome alterado na aba volta para a ficha');
    const ej = exportarInventoresJSON(iv), outro = normalizarPedido(pedidoVazio());
    outro.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Carla Dias', email: 'c@x.br' })];
    const ri = importarInventoresJSON(outro, ej);
    ok(JSON.parse(ej).formato === 'apoio-escrita-patentes-inventores' && ri.novos === 2 && ri.atualizados === 0 && outro.universidade.inventores.length === 3 && outro.universidade.inventores.find(i => i.nome === 'Bruno Lima').cpf === '111' && /Bruno Lima/.test(outro.contexto.inventores), 'exporta e importa inventores em outro pedido sem duplicar');
    // figuras
    const fg = normalizarPedido(pedidoVazio()); fg.titulo = 'X'; fg.ficha.componentes = [{ id: 'c1', num: '01', nome: 'Bateria', funcao: '' }];
    fg.desenhos = [normalizarFigura({ id: 'f1', legenda: 'ilustra o sistema', img: '', elementos: [{ id: 'a', t: 'seta', num: '01', x1: 10, y1: 10, x2: 50, y2: 50 }, { id: 'b', t: 'seta', num: '01', x1: 90, y1: 10, x2: 60, y2: 50 }, { id: 'c', t: 'seta', num: '02', x1: 30, y1: 80, x2: 60, y2: 90 }] })];
    ok(numerosDaFigura(fg.desenhos[0]).join() === '01,02' && proximoNumero(fg, fg.desenhos[0]) === '03', 'setas: números repetidos contam uma vez e o próximo é progressivo');
    ok(RASCUNHOS.desenhos(fg) === 'A FIGURA 1 ilustra o sistema, na qual se observam bateria (01) e [DESCREVER] (02).', 'as setas escrevem a breve descrição dos desenhos');
    ok(verificar(fg).some(x => x.onde === 'desenhos' && /\(02\) está sem descrição/.test(x.msg)), 'avisa seta sem descrição');
    const tx = normalizarPedido(pedidoVazio()); tx.desenhos = [normalizarFigura({ id: 'f', elementos: [{ id: 't', t: 'texto', pt: 'sensor de pressão', en: '', es: '' }] })];
    traduzirTextosFigura(tx, tx.desenhos[0]);
    ok(tx.desenhos[0].elementos[0].en === 'pressure sensor' && tx.desenhos[0].elementos[0].es === 'sensor de presión', 'textos da figura traduzidos pelo dicionário');
    tx.idiomaDesenhos = 'en'; ok(textoNoIdioma(tx, tx.desenhos[0].elementos[0]) === 'pressure sensor', 'troca o idioma dos textos da figura');
    const png = await figuraPNG(fg, fg.desenhos[0]);
    ok(png && png.type === 'image/png' && png.size > 500, 'figura desenhada vira PNG para o .docx');
    // melhorar o relatório com IA
    const pr = promptMelhorarRelatorio(p);
    ok(/art\. 24/.test(pr) && /mais geral possível/.test(pr) && /apoio-escrita-patentes-relatorio/.test(pr) && pr.includes(textoReivindicacao(p, p.reivindicacoes[0])), 'prompt do relatório leva regras, reivindicações e formato JSON');
    const pm = exemploPressao();
    const resp = 'Segue:\n```json\n' + JSON.stringify({ formato: 'apoio-escrita-patentes-relatorio', versao: 1, relatorio: { campo: 'A presente invenção refere-se a um sistema de monitoramento.', descricao: '1. Primeiro parágrafo.\n\n2. Segundo parágrafo.' }, pendencias: ['faixa de pressão'], reivindicacoes_sem_suporte: [], termos_genericos: [{ antes: 'ESP32', depois: 'unidade de processamento' }], observacoes: [] }) + '\n```';
    const am = aplicarMelhoriaRelatorio(pm, resp);
    ok(pm.relatorio.campo.startsWith('A presente invenção') && pm.relatorio.descricao === 'Primeiro parágrafo.\n\nSegundo parágrafo.' && pm.relatorio.exemplos === exemploPressao().relatorio.exemplos && am.termos[0] === 'ESP32 → unidade de processamento' && pm.relatorioAnterior.campo, 'resposta da IA atualiza as seções e guarda a anterior');
    let rec2 = false; try { aplicarMelhoriaRelatorio(pm, 'texto sem json'); } catch (e) { rec2 = true; } ok(rec2, 'resposta sem o JSON é recusada');
    const cv = promptConverterBusca(p);
    ok(/Não refaça a busca/.test(cv) && /"formato": "apoio-escrita-patentes-busca"/.test(cv) && /\*\*C1:\*\*/.test(cv), 'pedido para converter PDF de busca em JSON');
    ok(mesmoDocumento('BR 10 2016 023064-0 B1', 'BR102016023064A2') && mesmoDocumento('BR202022000099U2 / Y1', 'BR202022000099Y1') && mesmoDocumento('AR045253 / AR040943', 'AR040943') && mesmoDocumento('PI0103912-1', 'BR0103912A') && mesmoDocumento('BR 10 2024 016346 0', 'BR102024016346') && !mesmoDocumento('BR102016023064B1', 'BR102016023065B1'), 'mesmo número de documento em formatos diferentes');
    { const q = normalizarPedido(pedidoVazio());
      aplicarRetorno(q, JSON.stringify({ formato: 'apoio-escrita-patentes-busca', versao: 1, documentos: [{ numero: 'US11582898B2', base: 'google', titulo: 'Meters' }, { numero: 'US 11,582,898 B2', base: 'espacenet', link: 'https://worldwide.espacenet.com/x' }] }));
      const a = aplicarRetorno(q, JSON.stringify({ formato: 'apoio-escrita-patentes-busca', versao: 1, documentos: [{ numero: 'US11582898', base: 'patentscope' }] }));
      ok(q.busca.resultados.length === 1 && a.nrep === 1 && /Google Patents/.test(q.busca.resultados[0].base) && /Espacenet/.test(q.busca.resultados[0].base) && /PATENTSCOPE/i.test(q.busca.resultados[0].base), 'mesmo documento em bases diferentes vira uma entrada só: ' + q.busca.resultados[0].base);
      q.busca.resultados.push({ num: 'US11582898B2', carac: {} }); ok(normalizarPedido(q).busca.resultados.length === 1, 'repetidos já salvos são juntados ao abrir'); }
    { const q = normalizarPedido(pedidoVazio()); q.universidade.empresasOferta = 'Empresa X (contato: fulano)';
      aplicarRetorno(q, JSON.stringify({ formato: 'apoio-escrita-patentes-busca', versao: 1, documentos: [{ numero: 'BR102020016318A2', depositante: 'Marchesan Implementos e Máquinas Agrícolas', relevancia: 3 }, { numero: 'BR102012012157B1', depositante: 'Universidade Federal de Pelotas', relevancia: 5 }, { numero: 'BR102016023064B1', depositante: 'José Roberto do Amaral Assy', relevancia: 5 }, { numero: 'US20150208573A1', depositante: 'Kinze Manufacturing', relevancia: 2 }] }));
      const o = q.universidade.empresasOferta, m = q.universidade.empresasMercado;
      ok(/Empresa X/.test(o) && /Marchesan.*BR102020016318A2/.test(o) && /Kinze/.test(o) && !/Universidade|Assy/.test(o) && /Marchesan/.test(m), 'empresas da busca vão para os formulários 2.4 e 2.5 como possíveis interessadas');
      aplicarRetorno(q, JSON.stringify({ formato: 'apoio-escrita-patentes-busca', versao: 1, documentos: [{ numero: 'X1', depositante: 'Kinze Manufacturing' }] }));
      ok((q.universidade.empresasOferta.match(/Kinze/g) || []).length === 1, 'empresa não se repete no formulário'); }
    { const q = normalizarPedido(pedidoVazio()), d = { id: 'f', w: 1000, h: 600, elementos: [] };
      const ruins = Object.keys(SIMBOLOS).filter(k => { const s = SIMBOLOS[k]; for (const rot of [0, 90]) { const svg = svgSimbolo(q, d, { t: 'sim', forma: k, x: 10, y: 10, w: s.w, h: s.h, rot, pt: s.txt }); if (!svg || /NaN|undefined/.test(svg)) return true; } return false; });
      ok(!ruins.length && Object.keys(SIMBOLOS).length >= 60, Object.keys(SIMBOLOS).length + ' símbolos desenham sem erro' + (ruins.length ? ': ' + ruins : ''));
      const lig = ESTILOS_LIGACAO.every(([es]) => COTOVELOS.every(([c]) => { const s = svgLigacao(d, { x1: 0, y1: 0, x2: 300, y2: 200, estilo: es, cotovelo: c, fim: 'seta', ini: 'ponto' }); return s && !/NaN|undefined/.test(s); }));
      ok(lig, 'ligações em todos os estilos e cotovelos'); }
    { const d = { id: 'g', w: 1000, h: 600, elementos: [{ id: 'r', t: 'sim', forma: 'el-resistor', x: 100, y: 100, w: 120, h: 40, rot: 0 }, { id: 'c', t: 'sim', forma: 'el-capacitor', x: 400, y: 100, w: 100, h: 60, rot: 0 }] };
      const lg = { id: 'l', t: 'ligacao', x1: 0, y1: 0, x2: 0, y2: 0, estilo: 'cheia', fim: 'nenhuma', ini: 'nenhuma', cotovelo: 'reto', con1: { el: 'r', k: 1 }, con2: { el: 'c', k: 0 } };
      d.elementos.push(lg); atualizarLigacoes(d);
      const a = [lg.x1, lg.y1, lg.x2, lg.y2].join();
      d.elementos[1].x += 200; d.elementos[1].y += 50; atualizarLigacoes(d);
      const b = [lg.x2, lg.y2].join();
      d.elementos[0].rot = 90; [d.elementos[0].w, d.elementos[0].h] = [40, 120]; d.elementos[0].x = 140; d.elementos[0].y = 60; atualizarLigacoes(d);
      const c = [lg.x1, lg.y1].join();
      d.elementos.splice(1, 1); atualizarLigacoes(d);
      ok(a === '220,120,400,130' && b === '600,180' && c === '160,180' && !lg.con2 && lg.x2 === 600, `ligação acompanha o símbolo (move, gira e solta ao apagar): ${a} | ${b} | ${c}`); }
    { const x = parXml(T('1.\tSistema de monitoramento, caracterizado por compreender um sensor (01); e caracterizada pelo fato de que gira.'));
      ok((x.match(/<w:b\/>/g) || []).length === 2 && /<w:b\/>[^]*?caracterizado por<\/w:t>/.test(x) && /<w:b\/>[^]*?caracterizada pelo fato de que<\/w:t>/.test(x) && !/<w:b\/>[^<]*<w:sz[^>]*>[^]*?compreender/.test(x.split('caracterizado por')[1].split('caracterizada')[0]), '"caracterizado por" em negrito no .docx'); }
    // ideia com as palavras do inventor → prompt → JSON da IA com o pedido inteiro (js/ideia.js)
    { const q = normalizarPedido(pedidoVazio());
      q.ideia.texto = 'Um aparelho portátil que mede a pressão dos circuitos pneumáticos e manda sem fio para o celular.';
      q.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Fulano Teste', cpf: '123.456.789-00', email: 'fulano@teste.com' })];
      const pr = promptIdeia(q);
      ok(pr.includes(q.ideia.texto) && pr.includes(FORMATO_IDEIA) && pr.includes('rodada 1') && pr.includes('segredos_mantidos') && pr.includes('art. 24'), 'prompt da ideia leva o texto, a rodada, o modelo do JSON e a regra de suficiência');
      ok(!/123\.456|fulano@|Fulano Teste/.test(pr), 'prompt da ideia sem dados pessoais dos inventores');
      const resp = { formato: FORMATO_IDEIA, versao: 1, rodada: 1, pedido: {
          natureza: 'MU', natureza_justificativa: 'forma e disposição', titulo: 'Dispositivo portátil de monitoramento de pressão', area: 'máquinas agrícolas',
          ficha: { campo: 'Monitorar a pressão de circuitos pneumáticos de máquinas agrícolas', problema: 'Manômetros fixos exigem um em cada máquina', solucao: 'Dispositivo portátil com sensor e transmissão sem fio' },
          componentes: [{ num: '1', nome: 'Corpo', funcao: 'aloja' }, { num: '02', nome: 'Sensor de pressão', funcao: 'mede' }, { num: '03', nome: 'Unidade de processamento', funcao: 'processa e transmite' }],
          reivindicacoes: [{ dep: null, texto: 'DISPOSITIVO PORTÁTIL, caracterizado por compreender um corpo (01) e um sensor de pressão (02).' }, { dep: 1, texto: 'pela unidade de processamento (03) transmitir sem fio' }, { dep: 5, texto: 'pelo corpo (01) ser de polímero' }],
          resumo: 'Dispositivo portátil de monitoramento de pressão para circuitos pneumáticos de máquinas agrícolas, compreendendo um corpo (01), um sensor de pressão (02) e uma unidade de processamento (03) que transmite a leitura sem fio. FIGURA 1.',
          figura_resumo: '1', relatorio: { campo: '[0001] A presente invenção se refere a dispositivos de medição de pressão.', descricao: 'Em uma concretização…' },
          desenhos: [{ legenda: 'A FIGURA 1 ilustra uma vista em perspectiva do dispositivo', numeros: ['01'] }, { legenda: 'ilustra o diagrama de blocos' }],
          classes: ['G01L 19/08', 'g01l19/00', 'H99Z 1/00'], termos_busca: { objeto: 'manômetro; medidor de pressão', problema: 'mobilidade' },
          traducoes: { 'manômetro': 'pressure gauge; manómetro' }, depositantes_busca: 'WIKA',
          universidade: { contexto: 'Máquinas agrícolas usam circuitos pneumáticos', consiste: 'novo produto', areaPredominante: 'ELETRÔNICA', areasAbrangidas: ['Eng. Agrícola', 'inexistente'] } },
        estrategia: 'núcleo: portátil + sem fio', segredos_mantidos: ['valor de calibração do sensor'], mudancas: ['primeira versão'],
        proximas_melhorias: [{ prioridade: 2, onde: 'desenhos', o_que: 'desenhar a FIGURA 2' }, { prioridade: 1, onde: 'reivindicações', o_que: 'reivindicação de método' }],
        perguntas: ['Qual a faixa de pressão?'], riscos: [] };
      q.ficha.problema = 'texto do inventor';
      const feito = aplicarRespostaIdeia(q, 'Aqui está:\n```json\n' + JSON.stringify(resp) + '\n```', 'completar');
      ok(q.natureza === 'MU' && q.titulo.startsWith('Dispositivo') && q.ficha.campo && q.ficha.problema === 'texto do inventor', 'aplicar a ideia (só o vazio) preenche e não apaga o que o inventor escreveu');
      ok(q.ficha.componentes.length === 3 && q.ficha.componentes[0].num === '01', 'componentes com número de 2 dígitos');
      ok(q.reivindicacoes.length === 3 && q.reivindicacoes[0].texto === 'compreender um corpo (01) e um sensor de pressão (02)' && q.reivindicacoes[1].dep === 1 && q.reivindicacoes[2].dep === null, 'reivindicações sem preâmbulo repetido e com dependência válida');
      ok(q.relatorio.campo === 'A presente invenção se refere a dispositivos de medição de pressão.', 'relatório sem a numeração de parágrafo da IA');
      ok(q.desenhos.length === 2 && q.desenhos[0].legenda === 'ilustra uma vista em perspectiva do dispositivo', 'figuras criadas com legenda');
      ok(q.classes.marcadas.includes('G01L 19/08') && /H99Z 1\/00/.test(q.classes.manuais), 'classes do catálogo marcadas e as outras em "outras classes"');
      ok(q.busca.termos.objeto.includes('manômetro') && q.busca.traducoes['manometro'] && q.busca.depositantes === 'WIKA', 'termos, traduções e depositantes da busca');
      ok(q.universidade.contexto && q.universidade.consiste === 'NOVO PRODUTO' && q.universidade.areaPredominante === 'ELETRÔNICA' && q.universidade.areasAbrangidas.join() === 'Eng. Agrícola', 'formulários da universidade');
      ok(q.universidade.inventores[0].cpf === '123.456.789-00', 'inventores intocados');
      const r1 = q.ideia.rodadas[0];
      ok(q.ideia.rodadas.length === 1 && r1.melhorias[0].prioridade === 1 && r1.segredos.length === 1 && r1.perguntas.length === 1 && feito.length > 10, 'rodada registrada com melhorias ordenadas, perguntas e know-how');
      ok(placar(q).missoes.inicio[1].ok, 'missão da 1ª rodada cumprida');
      q.ideia.respostas = 'A faixa é de 0 a 10 bar.';
      const pr2 = promptIdeia(q);
      ok(pr2.includes('rodada 2') && pr2.includes('0 a 10 bar') && pr2.includes('valor de calibração do sensor') && pr2.includes('reivindicação de método') && pr2.includes('Dispositivo portátil'), 'rodada 2 leva o pedido melhorado, as respostas, as melhorias e o know-how a manter fora');
      resp.pedido.ficha.problema = 'problema reescrito pela IA'; resp.pedido.reivindicacoes = [{ dep: null, texto: 'compreender um corpo (01)' }];
      aplicarRespostaIdeia(q, JSON.stringify(resp), 'melhorar');
      ok(q.ficha.problema === 'problema reescrito pela IA' && q.reivindicacoes.length === 1 && q.ideia.rodadas.length === 2 && q.ideia.respostas === '', 'modo melhorar substitui e abre a rodada 2');
      let erro = ''; try { aplicarRespostaIdeia(q, '{"formato":"apoio-escrita-patentes-busca"}'); } catch (e) { erro = e.message; }
      ok(/não achei o JSON/.test(erro), 'JSON de outro formato é recusado');
      ok(normalizarPedido({ titulo: 'x' }).ideia.rodadas.length === 0, 'pedido antigo ganha o campo da ideia'); }
    // importar .docx já feito: cada documento volta para o seu lugar (ida e volta com os documentos do próprio app)
    { const ex = exemploPressao();
      for (const [k, d] of ex.desenhos.entries()) { const cv = document.createElement('canvas'); cv.width = 400; cv.height = 250; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 250); c.fillStyle = '#000'; c.fillRect(40 + k * 50, 40, 120, 80); d.img = await Imagens.guardar(await new Promise(r => cv.toBlob(r, 'image/png'))); }
      ex.universidade.memorando.numero = '12'; ex.universidade.memorando.data = '2026-11-10';
      ex.universidade.contexto = 'Contexto de teste do formulário.'; ex.universidade.areasAbrangidas = ['Eng. Agrícola', 'Eng. Elétrica']; ex.universidade.areaPredominante = 'ELETRÔNICA';
      ex.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Inventora Teste Um', cpf: '000.000.000-00', email: 'um@teste.com', endereco: 'Rua A, 1', cidade: 'Pelotas', uf: 'RS', percentual: '60', notificante: true, qualificacao: 'Aluno Mestrando' }), Object.assign(inventorVazio(), { nome: 'Inventor Teste Dois', percentual: '30' })];
      ex.universidade.colaboradores = [Object.assign(inventorVazio(), { nome: 'Colaborador Teste', inventor: false, percentual: '10' })];
      ex.contexto.divulgacoes = [{ id: 'd1', data: '2026-03-02', meio: 'Congresso X' }]; ex.revisao.semDivulgacao = false;
      const vazio = () => normalizarPedido(pedidoVazio());
      const ler = async (doc, id) => lerDocumentoDocx(await gerarDocumento(ex, doc), id);
      let q = vazio(); await aplicarDocumentoDocx(q, await ler('relatorio', 'relatorio'), 'completar');
      ok(q.relatorio.campo && q.relatorio.descricao === ex.relatorio.descricao && q.relatorio.exemplos === ex.relatorio.exemplos && q.titulo.toLowerCase() === tituloPedido(ex).toLowerCase(), 'importar relatório: seções nos lugares certos');
      q = vazio(); await aplicarDocumentoDocx(q, await ler('reivindicacoes', 'reivindicacoes'), 'completar');
      const rx = ex.reivindicacoes.filter(r => r.texto.trim());
      ok(q.reivindicacoes.length === rx.length && q.reivindicacoes.every((r, i) => r.texto === semFinal(rx[i].texto) && (r.dep || null) === (rx[i].dep || null)), 'importar reivindicações: texto e dependência');
      q = vazio(); await aplicarDocumentoDocx(q, await ler('resumo', 'resumo'), 'completar');
      ok(q.resumo === ex.resumo, 'importar resumo');
      q = vazio(); q.relatorio.desenhos = ex.relatorio.desenhos; await aplicarDocumentoDocx(q, await ler('desenhos', 'desenhos'), 'completar'); completarFichaImportada(q);
      ok(q.desenhos.length === ex.desenhos.length && q.desenhos.every(d => d.img && d.legenda && Array.isArray(d.elementos)), 'importar desenhos: figuras editáveis com imagem e legenda (' + q.desenhos.map(d => !!d.img).join() + ')');
      // pedido inteiro num arquivo só, em outra ordem, com o título "RELATÓRIO DESCRITIVO"
      const des = await imagensDesenhos(ex);
      const unico = await montarDocx({ titulo: 'Pedido', imagens: des.imgs, blocos: [T('RESUMO', { b: true }), T(tituloPedido(ex)), ...paragrafos(ex.resumo).map(x => T(x)), T('RELATÓRIO DESCRITIVO', { b: true }), ...blocosRelatorio(ex), T('REIVINDICAÇÕES', { b: true }), ...rx.map((r, i) => T(`${i + 1}.\t${textoReivindicacao(ex, r)}`)), ...des.blocos] });
      q = vazio(); const lu = await lerDocumentoDocx(unico, 'pedido'); const fu = await aplicarDocumentoDocx(q, lu, 'completar'); completarFichaImportada(q);
      ok(lu.ocupa.length === 4 && q.resumo === ex.resumo && q.relatorio.descricao === ex.relatorio.descricao && q.reivindicacoes.length === rx.length && q.desenhos.length === ex.desenhos.length && q.desenhos.every(d => d.img && d.legenda), 'pedido inteiro num .docx só: cada parte no seu lugar (' + fu.length + ' itens)');
      q.resumo = 'texto meu'; await aplicarDocumentoDocx(q, lu, 'completar'); ok(q.resumo === 'texto meu', 'importar (completar) não apaga');
      await aplicarDocumentoDocx(q, lu, 'substituir'); ok(q.resumo === ex.resumo, 'importar (substituir) troca');
      ok(JSON.stringify(legendasDaBreveDescricao('A FIGURA 1 ilustra a vista A. A FIGURA 2 mostra o corte; e a FIGURA 3 é o circuito.')) === JSON.stringify({ 1: 'ilustra a vista A', 2: 'mostra o corte', 3: 'ilustra o circuito' }), 'legendas tiradas da breve descrição');
      // formulários
      q = vazio(); const lm = await lerDocumentoDocx(await gerarDocumento(ex, 'memorando'), 'pedido'); await aplicarDocumentoDocx(q, lm, 'completar');
      ok(lm.id === 'memorando' && q.universidade.memorando.numero === '12' && q.universidade.memorando.data === '2026-11-10', 'importar memorando (reconhecido sozinho)');
      q = vazio(); const li = await lerDocumentoDocx(await gerarDocumento(ex, 'infotec'), 'pedido'); await aplicarDocumentoDocx(q, li, 'completar');
      const u = q.universidade;
      ok(li.id === 'infotec' && u.areaPredominante === 'ELETRÔNICA' && u.areasAbrangidas.join() === 'Eng. Agrícola,Eng. Elétrica' && u.contexto === 'Contexto de teste do formulário.' && u.consiste === ex.universidade.consiste, 'importar informação tecnológica: áreas, consiste e textos');
      ok(u.inventores.length === 2 && u.inventores[0].cpf === '000.000.000-00' && u.inventores[0].cidade === 'Pelotas' && u.inventores[0].percentual === '60' && u.inventores[0].notificante && u.inventores[0].qualificacao === 'Aluno Mestrando' && u.colaboradores.length === 1 && u.colaboradores[0].percentual === '10' && q.contexto.divulgacoes.length === 1, 'importar informação tecnológica: inventores, % e divulgação');
      q = vazio(); const lb = await lerDocumentoDocx(await gerarDocumento(ex, 'relbusca'), 'relbusca'); await aplicarDocumentoDocx(q, lb, 'completar');
      const comNum = ex.busca.resultados.filter(r => r.num);
      ok(q.busca.resultados.length === comNum.length && q.busca.resultados.every(r => comNum.some(x => mesmoDocumento(x.num, r.num))), 'importar relatório da busca: documentos (' + q.busca.resultados.length + '/' + comNum.length + ')');
      const lf = await lerDocumentoDocx(await gerarDocumento(ex, 'formbusca'), 'pedido'); const nAntes = q.busca.resultados.length; await aplicarDocumentoDocx(q, lf, 'completar');
      ok(lf.id === 'formbusca' && q.busca.resultados.length === nAntes && q.busca.registroColado.length > 0, 'importar formulário de busca sem duplicar documentos'); }
    // exportar a busca (para a Gestão de Projetos) e reler no mesmo formato
    { const ex = exemploPressao(); ex.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Pessoa Sigilo', cpf: '999.999.999-99' })];
      const o = exportarBuscaJSON(ex), txt = JSON.stringify(o);
      ok(o.formato === FORMATO_BUSCA && o.documentos.length === ex.busca.resultados.filter(r => r.num || r.titulo).length && o.registro.length >= ex.busca.registroColado.length, 'exportar busca: documentos e registro');
      ok(o.estrategia.palavras_chave.length && o.estrategia.classificacao.length && o.estrategia.caracteristicas[0].codigo === 'C1', 'exportar busca: estratégia (palavras, classes, características)');
      ok(!/Pessoa Sigilo|999\.999/.test(txt), 'exportar busca sem dados pessoais');
      const r = lerRetornoJSON(txt);
      ok(r && r.resultados.length === o.documentos.length && r.resultados.every(d => ex.busca.resultados.some(x => mesmoDocumento(x.num, d.num))), 'busca exportada é relida pelo próprio app');
      const sem = o.documentos.find(d => /Situa/.test(d.diferenca)); ok(!sem, 'diferença sem a "Situação" repetida'); }
    // registros: marca, programa de computador e topografia
    { const q = normalizarPedido(pedidoVazio());
      ok(q.modo === 'patente' && etapasDe(q) === ETAPAS, 'pedido novo ou antigo abre como patente');
      const velho = normalizarPedido({ titulo: 'Antigo', ficha: {} }); ok(velho.modo === 'patente' && velho.registro.marca.dados.classes.length === 0, 'pedido salvo antes dos registros continua abrindo');
      q.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Pessoa Sigilo', cpf: '999.999.999-99', endereco: 'Rua X' })];
      for (const tipo of ['marca', 'software', 'topografia']) {
          exemploRegistro(q, tipo); Object.assign(regAtual(q).dados, { titular: TITULAR[1], titularNome: 'Titular Sigilo', titularDoc: '111' });
          const pr = promptRegistro(q);
          ok(!/Sigilo|999\.999/.test(pr) && /Exame simulado/.test(pr) && pr.includes(FORMATO_REGISTRO), tipo + ': prompt com exame e sem dados pessoais');
          const resp = { formato: FORMATO_REGISTRO, tipo, dados: { titulo: 'Trocado', hash: 'x', titularNome: 'Intruso', dataCriacao: '2000-01-01' }, exame: [{ ponto: 'Falta prova', risco: 'alto' }], perguntas: ['P?'] };
          const t0 = regAtual(q).dados.titulo; aplicarRegistro(q, '```json\n' + JSON.stringify(resp) + '\n```', 'completar');
          ok(regAtual(q).dados.titulo === t0, tipo + ': completar não troca o que já existe');
          aplicarRegistro(q, JSON.stringify(resp), 'melhorar'); const d = regAtual(q).dados;
          ok(d.titulo === 'Trocado' && d.titularNome === 'Titular Sigilo' && d.hash !== 'x' && d.dataCriacao !== '2000-01-01', tipo + ': melhorar troca, mas não mexe em titular, hash e datas');
          ok(regAtual(q).rodadas[1].exame[0].risco === 'alto' && /Falta prova/.test(promptRegistro(q)), tipo + ': o exame volta na próxima rodada');
          for (const x of DOCS_REG[tipo]) { const z = await JSZip.loadAsync(await docRegistro(q, x.id)), xml = await z.file('word/document.xml').async('string'); ok(!new DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror') && !/undefined|\[object/.test(xml), 'docx válido: ' + tipo + ' ' + x.nome); }
          const back = await importarPedidoJSON(await exportarPedidoJSON(q)); ok(back.modo === tipo && back.registro[tipo].dados.titulo === 'Trocado', tipo + ': exportar e reabrir'); }
      let erro = ''; try { aplicarRegistro(q, JSON.stringify({ formato: FORMATO_REGISTRO, tipo: 'marca', dados: {} })); } catch (e) { erro = e.message; } ok(/Marca/.test(erro), 'recusa resposta de outro tipo de registro');
      const msgs = () => verificarRegistro(q, '2027-01-01').map(x => x.nivel + ':' + x.msg).join('|');
      const tp = regAtual(q).dados; tp.objeto = OBJETOS_TOPO[1]; ok(/erro:Placa de circuito impresso/.test(msgs()), 'topografia: placa (PCB) é recusada'); tp.objeto = OBJETOS_TOPO[2]; ok(/erro:O esquema/.test(msgs()), 'topografia: esquema ou topologia é recusado');
      tp.objeto = CHIP; tp.explorada = 'Sim'; tp.dataExploracao = '2024-12-31'; ok(/há mais de 2 anos/.test(msgs()), 'topografia: exploração há mais de 2 anos bloqueia'); tp.dataExploracao = '2025-06-01'; ok(/Deposite até 01\/06\/2027/.test(msgs()), 'topografia: calcula o prazo de 2 anos');
      tp.sigilo = 'Sim'; tp.dataDeposito = '2027-01-10'; ok(prazosRegistro(q).join().includes('01/06/2035') && prazosRegistro(q).join().includes('10/07/2027') && prazosRegistro(q).join().includes('10/06/2027'), 'topografia: proteção, sigilo e retirada');
      exemploRegistro(q, 'marca'); const m = regAtual(q).dados; m.classes[0].classe = '46'; m.apresentacao = 'Mista'; m.viena = '1.1;1.2;1.3;1.4;1.5;1.6'; ok(/"46" não existe/.test(msgs()) && /Falta a imagem/.test(msgs()) && /no máximo 5/.test(msgs()), 'marca: classe, imagem e códigos de Viena');
      const c = document.createElement('canvas'); c.width = 400; c.height = 200; const im = await imagemParaMarca(await new Promise(r => c.toBlob(r))), by = new Uint8Array(await im.blob.arrayBuffer());
      ok(im.lado === 945 && im.pequena && by[0] === 0xFF && by[13] === 1 && by[14] * 256 + by[15] === 300 && im.blob.size < 2e6, 'marca: imagem vira JPG de 945 px e 300 dpi');
      exemploRegistro(q, 'software'); const s = regAtual(q).dados; s.derivado = 'Sim, ainda sem autorização'; s.bibliotecas.push({ id: 'b', nome: 'LibX', licenca: 'GPL-3.0' }); ok(/Falta o resumo hash/.test(msgs()) && /Consiga a autorização/.test(msgs()) && /LibX usa GPL/.test(msgs()), 'software: hash, derivação e licença GPL');
      ok((await sha512(new TextEncoder().encode('abc'))).startsWith('ddaf35a193617abacc417349ae204131'), 'software: SHA-512 confere com o vetor padrão');
      const rec = (t, dt, ...b) => [0, b.length + 4, t, dt, ...b], g = new Uint8Array([...rec(0, 2, 2, 88), ...rec(6, 6, 84, 79, 80, 0), ...rec(13, 2, 0, 10), ...rec(13, 2, 0, 1), ...rec(13, 2, 0, 10), ...rec(4, 0)]).buffer, lay = lerLayout(g);
      ok(lay.formato === 'GDSII' && lay.celulas[0] === 'TOP' && lay.camadas.join() === '1,10' && lerLayout(new Uint8Array(20).buffer) === null, 'topografia: lê células e camadas do GDS e recusa outro formato'); }
    // patente: a rodada leva fontes, conferência da busca e exame simulado
    { const ex = exemploPressao(); ex.fontes = [{ id: 'f', nome: 'TCC', tipo: 'texto', data: '', ativa: true, texto: 'O sistema de monitoramento de pressão para circuitos pneumáticos foi ensaiado em bancada com sensores de pressão durante dois meses de testes.\n\nContato sobre o sistema de monitoramento de pressão: fulano@exemplo.com para circuitos pneumáticos.' }];
      ex.busca.conferencia = { veredito: 'parecido', reivindicacoes: [] }; const pr = promptIdeia(ex);
      ok(/ensaiado em bancada/.test(pr) && !/fulano@/.test(pr), 'patente: o prompt leva trechos das fontes, sem contatos'); ok(/conferencia_da_busca/.test(pr) && /Exame simulado/.test(pr), 'patente: leva a conferência da busca e pede o exame');
      aplicarRespostaIdeia(ex, JSON.stringify({ formato: FORMATO_IDEIA, pedido: { titulo: ex.titulo }, exame: [{ ponto: 'Falta suporte', base_legal: 'art. 25' }] })); ok(ex.ideia.rodadas[0].exame[0].base === 'art. 25' && /Falta suporte/.test(promptIdeia(ex)), 'patente: objeções voltam na rodada seguinte'); }
    // exemplos completos: nada obrigatório faltando, e as pessoas fictícias não vão para a patente nem trocam a equipe real
    { const q = normalizarPedido(pedidoVazio());
      for (const tipo of ['marca', 'software', 'topografia']) {
          await carregarExemploRegistro(q, tipo); const v = verificarRegistro(q).filter(x => x.nivel === 'erro').map(x => x.msg);
          ok(!v.length, tipo + ': exemplo completo sem erros ' + v.join(' '));
          const z = await JSZip.loadAsync(await zipRegistro(q)), arq = { marca: 'marca.jpg', software: 'lamina-irrigacao-exemplo.js', topografia: 'sensor-exemplo.gds' }[tipo];
          ok(z.file(arq) && (tipo === 'marca' || await sha512(await z.file(arq).async('arraybuffer')) === regAtual(q).dados.hash), tipo + ': o ZIP do exemplo leva o arquivo, com o mesmo hash'); }
      ok(regAtual(q).dados.camadas.map(c => c.num).join() === lerLayout(gdsExemplo().buffer).camadas.join(), 'topografia: camadas do exemplo iguais às do GDS');
      q.modo = 'patente'; ajustarPessoasExemplo(q); ok(!q.universidade.inventores.length, 'pessoas fictícias saem ao voltar para a patente');
      q.modo = 'software'; ajustarPessoasExemplo(q); ok(q.universidade.inventores.length === 2, 'e voltam ao reabrir o exemplo');
      q.universidade.inventores = [Object.assign(inventorVazio(), { nome: 'Equipe Real' })]; await carregarExemploRegistro(q, 'topografia'); ok(q.universidade.inventores.map(i => i.nome).join() === 'Equipe Real', 'equipe já cadastrada não é trocada pelo exemplo'); }
    // Espacenet primeiro, sem dispensar as outras bases
    { const q = exemploPressao(), md = gerarMD(q), bs = gerarBuscas(q).map(b => b.base), pos = n => md.indexOf(n, md.indexOf('## 2. BASES'));
      ok(bs[0] === 'espacenet' && ['inpi', 'google', 'patentscope', 'uspto', 'scholar'].every(b => bs.includes(b)) && bs.lastIndexOf('espacenet') < bs.indexOf('inpi'), 'buscas: Espacenet primeiro e as demais presentes');
      ok(pos('1. Espacenet') > 0 && pos('2. INPI') > pos('1. Espacenet') && /consulte \*\*todas\*\* as outras/.test(md), 'prompt: Espacenet primeiro e todas obrigatórias'); }
    // classes pela ideia e modo guiado
    { const q = normalizarPedido(pedidoVazio()); q.ideia.texto = 'É um aparelho que vai no trator e mede a pressão do ar nas mangueiras pneumáticas da semeadora, com sensor de pressão sem fio que avisa o operador quando cai.';
      marcarClassesPelaIdeia(q); ok(q.classes.marcadas.length >= 1 && q.classes.marcadas.some(c => /^(G01L|A01C|F15B)/.test(c)), 'classes marcadas só com a ideia: ' + q.classes.marcadas.join(', '));
      const um = q.classes.marcadas[0]; q.classes.marcadas = ['Z'].concat(q.classes.marcadas.filter(c => c !== um)); q.classes.auto = q.classes.auto.filter(c => c !== um); q.classes.recusadas = [um]; marcarClassesPelaIdeia(q);
      ok(!q.classes.marcadas.includes(um) && q.classes.marcadas.includes('Z'), 'classe desmarcada não volta e a marcada à mão fica');
      q.ideia.texto = 'curta'; marcarClassesPelaIdeia(q); const v = normalizarPedido(pedidoVazio()); marcarClassesPelaIdeia(v); ok(!v.classes.marcadas.length, 'sem ideia, nenhuma classe');
      aplicarRespostaIdeia(v, JSON.stringify({ formato: FORMATO_IDEIA, pedido: { titulo: 'X', classes: [{ codigo: 'h02k 7/18', titulo: 'Geradores acoplados' }, 'Y02E 10/72 — Energia eólica', 'não é código'] } }));
      ok(classesBusca(v).includes('H02K 7/18') && classesBusca(v).includes('Y02E 10/72') && classesBusca(v).length === 2 && v.classes.titulos['Y02E 10/72'] === 'Energia eólica', 'classes da IA fora do catálogo entram com título; texto inválido não');
      for (const m of Object.keys(ORDEM_GUIA)) { const g = normalizarPedido(pedidoVazio()); g.modo = m; ok(passoAtual(g) === 'tipo' && passosGuia(g).every(k => PASSOS[k]), 'guia começa pelo tipo: ' + m); } }
    // tabela completa da IPC e da CPC
    { await Classes.carregar(); ok(Classes.cod.length === 80352 && Classes.titulo('A01C 7/04').startsWith('Semeadoras para grãos isolados'), 'IPC completa carrega (' + Classes.cod.length + ')');
      const pr = (t, r) => ok(Classes.buscar([[t, 1]], 3).some(x => r.test(x.codigo)), 'acha pela ideia: ' + t);
      pr('escova de dentes com cabo dobrável para levar na viagem', /^A46B/); pr('gerador de energia com o vento para colocar em cima do prédio', /^F03D/); pr('filtro para tratar esgoto usando plantas e bactérias', /^C02F/); pr('máquina para colher oliva vibrando os galhos', /^A01D 46/); pr('mesa que sobe e desce para trabalhar em pé', /^A47B/);
      const c = await Classes.procurar('A01C 7/04'); ok(c[0].codigo === 'A01C 7/04' && c.some(x => x.cpc && x.codigo === 'A01C 7/046'), 'procura por código traz IPC e CPC');
      const r = await Classes.inexistentes(['A01C 7/04', 'A01C 7/046', 'Y02E 10/72', 'H99Z 1/00', 'A01C 7/999']); ok(r.join() === 'H99Z 1/00,A01C 7/999', 'acusa só os códigos que não existem: ' + r.join());
      const q = normalizarPedido(pedidoVazio()); q.ideia.texto = 'É um aparelho que vai no trator e mede a pressão do ar nas mangueiras pneumáticas da semeadora, com sensor de pressão sem fio que avisa o operador quando cai.'; marcarClassesPelaIdeia(q); ok(q.classes.marcadas.some(x => /^G01L/.test(x)), 'com a tabela completa, a ideia marca ' + q.classes.marcadas.join(', '));
      ok((await Classes.refinarCPC(['A01C'], ['seed', 'vacuum'])).every(x => x.cpc), 'refina na CPC pelos termos em inglês'); }
    for (const d of DOCUMENTOS) {
        const b = await gerarDocumento(p, d.id);
        const z = await JSZip.loadAsync(b);
        ok(z.file('word/document.xml') && /<w:body>/.test(await z.file('word/document.xml').async('string')), 'docx válido: ' + d.nome);
    }
    ok(DOCUMENTOS.length === 8, 'são 8 documentos');
    document.body.innerHTML = `<h1>${RES.filter(r => r[0]).length}/${RES.length} testes ok</h1><ul>${RES.map(([c, n]) => `<li style="color:${c ? 'green' : 'red'}">${c ? '✔' : '✘'} ${esc(n)}</li>`).join('')}</ul>`;
    window.RESULTADO = RES;
})();
