/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * REGISTROS: marca, programa de computador e topografia de circuito integrado, no mesmo app da patente.
 * Um só esquema de campos (CAMPOS_REG) gera o formulário, o prompt da IA, a leitura da resposta, a conferência e os documentos.
 * Fontes: Manual de Marcas e Portaria INPI/PR 08/2022 (consolidada); Manual do Usuário do e-Software e Lei 9.609/98;
 * Manual do Usuário do e-Chip e Lei 11.484/2007 (arts. 26 a 39).
 * Os arquivos escolhidos (código-fonte, GDS, logotipo) são lidos neste navegador e não são enviados a lugar nenhum.
 */

'use strict';

const FORMATO_REGISTRO = 'apoio-escrita-registro-ia';
const CHAVE_DESFAZER_REG = 'pe_registro_desfazer';

const TIPOS_PI = {
    patente: { nome: 'Patente', icone: '💡', frase: 'Uma solução técnica nova: produto, processo ou a forma de um objeto.' },
    marca: { nome: 'Marca', icone: '🎯', frase: 'O nome ou o logotipo que identifica um produto ou serviço.', sistema: 'e-Marcas', papel: '', oque: 'registro de marca' },
    software: { nome: 'Programa de computador', icone: '📄', frase: 'O código-fonte de um aplicativo, sistema ou firmware.', sistema: 'e-Software', papel: 'Autor(a)', oque: 'registro de programa de computador' },
    topografia: { nome: 'Topografia de circuito integrado', icone: '🧭', frase: 'O layout das camadas de um chip (arquivo GDS ou OASIS).', sistema: 'e-Chip', papel: 'Criador(a)', oque: 'registro de topografia de circuito integrado' }
};
const LINKS_REG = {
    marca: [['https://busca.inpi.gov.br/pePI/', 'Buscar marcas no INPI (pePI)'], ['https://manualdemarcas.inpi.gov.br/', 'Manual de Marcas']],
    software: [['https://www.gov.br/inpi/pt-br/servicos/programas-de-computador/guia-basico', 'Guia Básico do INPI'], ['https://busca.inpi.gov.br/pePI/', 'Buscar programas registrados (pePI)']],
    topografia: [['https://www.gov.br/inpi/pt-br/servicos/topografias-de-circuitos-integrados/arquivos/guia-basico/ManualdoUsurioeChipportugusV1.2.1.pdf', 'Manual do e-Chip'], ['https://planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11484compilado.htm', 'Lei 11.484/2007']]
};

const TITULAR = ['A universidade', 'Outra pessoa ou empresa'];
const CHIP = 'Layout de um chip (circuito integrado)';
const OBJETOS_TOPO = [CHIP, 'Placa de circuito impresso (PCB)', 'Só o esquema ou a topologia do circuito'];
const comImagem = d => d.apresentacao !== 'Nominativa';
const outroTitular = d => d.titular === TITULAR[1];

/** ia:false = a IA não preenche; priv:true = nem vai no prompt; se = quando o campo aparece; op = grupo recolhido. */
const GRUPO_TITULAR = { t: 'Titular', op: true, campos: [
    { k: 'titular', rot: 'Quem será o titular?', tipo: 'sel', opts: TITULAR, ia: false },
    { k: 'titularNome', rot: 'Nome ou razão social', priv: true, obrig: true, se: outroTitular },
    { k: 'titularDoc', rot: 'CPF ou CNPJ', priv: true, obrig: true, se: outroTitular },
    { k: 'titularEndereco', rot: 'Endereço completo', priv: true, largo: true, se: outroTitular },
    { k: 'titularEmail', rot: 'E-mail', priv: true, se: outroTitular }] };

const CAMPOS_REG = {
    marca: [
        { t: 'A marca', campos: [
            { k: 'titulo', rot: 'Nome da marca', obrig: true, dica: 'exatamente como será usado', se: d => d.apresentacao !== 'Figurativa' },
            { k: 'apresentacao', rot: 'Como ela se apresenta', tipo: 'sel', opts: ['Nominativa', 'Mista', 'Figurativa', 'Tridimensional', 'De posição'], dica: 'nominativa = só o nome; mista = nome + logotipo' },
            { k: 'natureza', rot: 'Natureza', tipo: 'sel', opts: ['Produto ou serviço', 'Coletiva', 'Certificação'] },
            { k: 'finalidade', rot: 'O que essa marca identifica?', tipo: 'area', obrig: true, dica: 'produtos e serviços reais, hoje e nos próximos anos' }] },
        { t: 'Imagem', se: comImagem, extra: 'imagem', nota: 'Os códigos de Viena descrevem os desenhos do logotipo. A IA sugere; confira na lista do INPI.', campos: [
            { k: 'descricaoImagem', rot: 'Descrição da imagem', tipo: 'area', obrig: true, se: comImagem },
            { k: 'viena', rot: 'Códigos de Viena', obrig: true, dica: 'de 1 a 5, separados por ;', ph: 'Ex.: 5.7.3; 26.1.1', se: d => ['Mista', 'Figurativa', 'Tridimensional'].includes(d.apresentacao) }] },
        { t: 'Classes e especificação', nota: 'Cada classe de Nice vira um pedido (e uma GRU). Prefira os itens da lista pré-aprovada do INPI.', campos: [
            { k: 'classes', rot: 'Classes', tipo: 'tab', obrig: true, cols: [['classe', 'Classe', 5], ['especificacao', 'Produtos ou serviços (separados por ;)'], ['forma', 'Lista', 9, ['Pré-aprovada', 'Livre preenchimento']]] },
            { k: 'atividade', rot: 'Atividade do requerente ligada a esses itens', tipo: 'area', obrig: true, dica: 'a lei exige atividade efetiva e lícita (art. 128 da Lei 9.279/96)' }] },
        { t: 'Busca: já existe marca parecida?', nota: 'Procure no pePI o nome, as variações de escrita e de som, nas mesmas classes e nas afins. Registre aqui o que se parece.', campos: [
            { k: 'variacoes', rot: 'Termos para buscar', tipo: 'area', linhas: 2, dica: 'nome, variações fonéticas, traduções' },
            { k: 'buscaFeita', rot: 'A busca no INPI já foi feita?', tipo: 'sel', opts: ['Não', 'Sim'], ia: false },
            { k: 'colidencias', rot: 'Marcas parecidas', tipo: 'tab', cols: [['processo', 'Processo', 8], ['marca', 'Marca'], ['classe', 'Classe', 5], ['titular', 'Titular'], ['situacao', 'Situação'], ['semelhanca', 'Por que se parece ou não']] },
            { k: 'distintividade', rot: 'Análise: a marca é distintiva?', tipo: 'area', dica: 'não pode ser só o nome comum ou uma qualidade do produto (art. 124, VI)' }] },
        { t: 'Casos especiais', op: true, campos: [
            { k: 'traducao', rot: 'Tradução, se houver palavra estrangeira' },
            { k: 'origem', rot: 'De onde veio o nome', tipo: 'area', linhas: 2 },
            { k: 'uso', rot: 'Uso atual', tipo: 'sel', opts: ['Ainda não é usada', 'Já é usada'], ia: false },
            { k: 'usoDesde', rot: 'Usada desde', tipo: 'data', ia: false, se: d => d.uso === 'Já é usada' },
            { k: 'prioridade', rot: 'Prioridade de pedido no exterior', dica: 'país, data e número', ia: false },
            { k: 'adquirida', rot: 'Pedir exame de distintividade adquirida pelo uso?', tipo: 'sel', opts: ['Não', 'Sim'], ia: false },
            { k: 'regulamento', rot: 'Regulamento de utilização ou documentação técnica', tipo: 'area', obrig: true, se: d => d.natureza && d.natureza !== 'Produto ou serviço' }] },
        GRUPO_TITULAR],
    software: [
        { t: 'O programa', campos: [
            { k: 'titulo', rot: 'Título do programa', obrig: true },
            { k: 'versao', rot: 'Versão', ia: false, ph: 'Ex.: 1.0' },
            { k: 'dataCriacao', rot: 'Data de criação', tipo: 'data', obrig: true, ia: false, dica: 'quando passou a cumprir as funções para as quais foi feito' },
            { k: 'dataPublicacao', rot: 'Data de publicação, se já é público', tipo: 'data', ia: false },
            { k: 'linguagens', rot: 'Linguagens', obrig: true, dica: 'separadas por ;', ph: 'Ex.: JAVA SCRIPT; HTML; CSS' },
            { k: 'funcao', rot: 'O que ele faz e para quem', tipo: 'area', obrig: true }] },
        { t: 'Códigos do formulário', nota: 'Use os códigos das listas oficiais, abertas dentro do e-Software. A IA só sugere: confira cada um lá.', campos: [
            { k: 'campoAplicacao', rot: 'Campo de aplicação', obrig: true, ph: 'Ex.: AG-01; AD-01', dica: 'ao menos um' },
            { k: 'tipoPrograma', rot: 'Tipo de programa', obrig: true, ph: 'Ex.: AP-01', dica: 'ao menos um' }] },
        { t: 'Código-fonte e resumo hash', extra: 'hash', campos: [
            { k: 'guarda', rot: 'Onde o arquivo original fica guardado', obrig: true, ia: false, dica: 'em sigilo e com cópia de segurança', ph: 'Ex.: cofre do laboratório e disco externo' }] },
        { t: 'Código de terceiros', campos: [
            { k: 'derivado', rot: 'É derivado de outro programa?', tipo: 'sel', opts: ['Não', 'Sim, com autorização', 'Sim, ainda sem autorização'], ia: false },
            { k: 'derivadoDetalhe', rot: 'Qual programa, titular e autorização ou licença', tipo: 'area', linhas: 2, obrig: true, ia: false, se: d => /^Sim/.test(d.derivado) },
            { k: 'bibliotecas', rot: 'Bibliotecas usadas', tipo: 'tab', cols: [['nome', 'Biblioteca'], ['versao', 'Versão', 6], ['licenca', 'Licença'], ['uso', 'Para que serve']] }] },
        { t: 'Descrição técnica (fica com você, não vai ao INPI)', op: true, campos: [
            { k: 'problema', rot: 'Problema que resolve', tipo: 'area' },
            { k: 'funcionalidades', rot: 'Funcionalidades', tipo: 'area' },
            { k: 'arquitetura', rot: 'Módulos e arquitetura', tipo: 'area' },
            { k: 'requisitos', rot: 'Requisitos para rodar', tipo: 'area', linhas: 2 },
            { k: 'originalidade', rot: 'O que é criação própria da equipe', tipo: 'area' },
            { k: 'estrategia', rot: 'Há método técnico para patente, ou nome para marca?', tipo: 'area', dica: 'o registro protege o código, não o método nem o nome' }] },
        GRUPO_TITULAR],
    topografia: [
        { t: 'A topografia', campos: [
            { k: 'objeto', rot: 'O que você tem em mãos?', tipo: 'sel', opts: OBJETOS_TOPO, ia: false },
            { k: 'titulo', rot: 'Título da topografia', obrig: true },
            { k: 'funcao', rot: 'Função do circuito integrado', tipo: 'area', obrig: true },
            { k: 'descricao', rot: 'Descrição da topografia', tipo: 'area', linhas: 6, obrig: true, dica: 'características, componentes e como estão dispostos' },
            { k: 'aplicacoes', rot: 'Aplicações', tipo: 'area', linhas: 2, obrig: true }] },
        { t: 'Desenhos (GDS ou OASIS)', extra: 'gds', campos: [
            { k: 'camadas', rot: 'Camadas', tipo: 'tab', cols: [['num', 'Nº', 5], ['nome', 'Nome'], ['finalidade', 'Finalidade']] }] },
        { t: 'Originalidade', campos: [
            { k: 'originalidade', rot: 'O que há de original na disposição', tipo: 'area', obrig: true, dica: 'não pode ser comum para os especialistas na data da criação (art. 29)' },
            { k: 'blocos', rot: 'Blocos do circuito', tipo: 'tab', cols: [['bloco', 'Bloco'], ['funcao', 'Função'], ['proprio', 'Origem', 9, ['Próprio', 'Comum', 'De terceiros']]] }] },
        { t: 'Datas e sigilo', campos: [
            { k: 'explorada', rot: 'Já foi explorada comercialmente?', tipo: 'sel', opts: ['Não', 'Sim'], ia: false },
            { k: 'dataExploracao', rot: 'Início da exploração', tipo: 'data', obrig: true, ia: false, se: d => d.explorada === 'Sim' },
            { k: 'sigilo', rot: 'Pedir sigilo de 6 meses?', tipo: 'sel', opts: ['Não', 'Sim'], ia: false },
            { k: 'dataDeposito', rot: 'Data prevista do depósito', tipo: 'data', ia: false }] },
        { t: 'Dados técnicos e terceiros', op: true, campos: [
            { k: 'tecnologia', rot: 'Processo de fabricação', ph: 'Ex.: CMOS 180 nm, 6 metais' },
            { k: 'dimensoes', rot: 'Dimensões do chip', ph: 'Ex.: 1,5 mm × 1,5 mm' },
            { k: 'incorporacao', rot: 'Topografia de terceiros incorporada com autorização', tipo: 'area', linhas: 2, ia: false, dica: 'número do registro, data, titulares e título' }] },
        GRUPO_TITULAR]
};

const ETAPAS_REG = {};
for (const tipo of ['marca', 'software', 'topografia']) {
    const t = TIPOS_PI[tipo];
    ETAPAS_REG[tipo] = [
        { id: 'inicio', grupo: 'Comece aqui', titulo: 'Conte a ideia', icone: '🏠' },
        { id: 'registro', grupo: t.nome, titulo: 'Dados do pedido', icone: t.icone },
        ...(t.papel ? [{ id: 'inventores', grupo: t.nome, titulo: tipo === 'software' ? 'Autores' : 'Criadores', icone: '👥' }] : []),
        { id: 'registro-fim', grupo: 'Fim', titulo: 'Conferir e baixar', icone: '🏆' }
    ];
}

// ------------------------------------------------------------ modelo
const ehRegistro = p => !!(p && CAMPOS_REG[p.modo]);
const etapasDe = p => (ehRegistro(p) ? ETAPAS_REG[p.modo] : ETAPAS);
const regAtual = p => p.registro[p.modo];
const gruposReg = (tipo, d) => CAMPOS_REG[tipo].filter(g => !g.se || g.se(d));
const camposReg = (tipo, d) => gruposReg(tipo, d).flatMap(g => g.campos.filter(c => !c.se || c.se(d)));
const todosCamposReg = tipo => CAMPOS_REG[tipo].flatMap(g => g.campos);
const vazioReg = v => (Array.isArray(v) ? !v.some(l => Object.entries(l).some(([k, x]) => k !== 'id' && String(x || '').trim())) : !String(v || '').trim());

function registroVazio(tipo) {
    const dados = {};
    for (const c of todosCamposReg(tipo)) dados[c.k] = c.tipo === 'tab' ? [] : c.tipo === 'sel' ? c.opts[0] : '';
    if (tipo === 'marca') Object.assign(dados, { imagem: '', imagemInfo: '' });
    if (tipo === 'software') Object.assign(dados, { algoritmo: 'SHA-512', hash: '', arquivo: '', tamanho: 0, hashEm: '' });
    if (tipo === 'topografia') Object.assign(dados, { arquivo: '', tamanho: 0, formatoArq: '', celulas: '', hash: '' });
    return { dados, ideia: '', respostas: '', rodadas: [], conferido: {}, baixou: false };
}
function registrosVazios() { return { marca: registroVazio('marca'), software: registroVazio('software'), topografia: registroVazio('topografia') }; }

/** Completa um pedido salvo por uma versão anterior e arruma as tabelas. */
function normalizarRegistros(p) {
    if (!TIPOS_PI[p.modo]) p.modo = 'patente';
    for (const tipo of Object.keys(CAMPOS_REG)) {
        const r = p.registro[tipo];
        for (const c of todosCamposReg(tipo)) {
            if (c.tipo === 'tab') r.dados[c.k] = (Array.isArray(r.dados[c.k]) ? r.dados[c.k] : []).filter(l => l && typeof l === 'object').map(l => Object.assign({}, l, { id: l.id || uid() }));
            else if (c.tipo === 'sel' && !c.opts.includes(r.dados[c.k])) r.dados[c.k] = c.opts[0];
        }
        if (!Array.isArray(r.rodadas)) r.rodadas = [];
    }
    return p;
}
function nomeDoPedido(p) {
    if (!ehRegistro(p)) return p.titulo || '';
    const d = regAtual(p).dados;
    return d.titulo || (p.modo === 'marca' && d.apresentacao === 'Figurativa' ? 'Marca figurativa' : '');
}
function temConteudoRegistro(p) { return Object.keys(CAMPOS_REG).some(t => { const r = p.registro[t]; return r.ideia || r.rodadas.length || r.dados.titulo || r.dados.hash; }); }
function titularReg(p) {
    const d = regAtual(p).dados, u = p.universidade;
    return outroTitular(d) ? { nome: d.titularNome, doc: d.titularDoc, endereco: d.titularEndereco, email: d.titularEmail }
        : { nome: u.nome, doc: u.cnpj, endereco: `${u.endereco}, ${u.cidade} - ${u.uf}, CEP ${u.cep}`, email: u.email };
}
const codigosDe = t => String(t || '').split(/[;,\n]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
const RX_COD_SOFT = /^[A-Z]{2}-?\d{2}$/;
const RX_VIENA = /^\d{1,2}\.\d{1,2}(\.\d{1,2})?$/;

// ------------------------------------------------------------ conferência
/** [{ nivel: 'erro' | 'aviso', onde, msg }] com as regras de cada registro. */
function verificarRegistro(p, hoje = hojeISO()) {
    const tipo = p.modo, d = regAtual(p).dados, v = [];
    const add = (nivel, msg, onde = 'registro') => v.push({ nivel, onde, msg });
    for (const c of camposReg(tipo, d)) if (c.obrig && vazioReg(d[c.k])) add('erro', `Falta: ${c.rot}.`);
    const textos = JSON.stringify(d);
    if (/\[COMPLETAR/i.test(textos)) add('erro', 'Ainda há trechos [COMPLETAR] nos campos.');

    if (tipo === 'marca') {
        if (comImagem(d) && !d.imagem) add('erro', 'Falta a imagem da marca.');
        const vi = codigosDe(d.viena);
        if (vi.length > 5) add('erro', 'Use no máximo 5 códigos de Viena.');
        for (const c of vi) if (!RX_VIENA.test(c)) add('aviso', `O código de Viena "${c}" está fora do formato (ex.: 26.1.1).`);
        const linhas = d.classes.filter(l => l.classe || l.especificacao), nums = linhas.map(l => Number(l.classe));
        for (const l of linhas) {
            const n = Number(l.classe);
            if (!Number.isInteger(n) || n < 1 || n > 45) add('erro', `A classe "${l.classe || 'vazia'}" não existe: a Classificação de Nice vai de 1 a 45.`);
            else if (!String(l.especificacao || '').trim()) add('erro', `A classe ${n} está sem produtos ou serviços.`);
            if (/\b(em geral|todos os produtos|etc)\b/i.test(l.especificacao || '')) add('aviso', `Classe ${l.classe}: troque termos vagos ("em geral", "etc.") por itens específicos.`);
        }
        if (new Set(nums).size < nums.length) add('aviso', 'Há classe repetida: junte os itens na mesma linha.');
        if (linhas.length > 1) add('aviso', `São ${linhas.length} classes: hoje isso significa ${linhas.length} pedidos e ${linhas.length} GRUs.`);
        if (d.buscaFeita !== 'Sim') add('aviso', 'Faça a busca de marcas parecidas no INPI antes de depositar.');
        if (d.adquirida === 'Sim' && d.uso !== 'Já é usada') add('erro', 'A distintividade adquirida depende de uso: informe desde quando a marca é usada.');
        else if (d.adquirida === 'Sim' && d.usoDesde && somarMeses(d.usoDesde, 36) > hoje) add('aviso', 'A distintividade adquirida pede uso contínuo por ao menos três anos.');
    }
    if (tipo === 'software') {
        if (!d.hash) add('erro', 'Falta o resumo hash do código-fonte.');
        else if (!/^[0-9a-f]+$/i.test(d.hash) || (d.algoritmo === 'SHA-512' && d.hash.length !== 128)) add('erro', 'O hash não tem o formato do SHA-512 (128 caracteres de 0 a 9 e A a F).');
        for (const [k, nome] of [['campoAplicacao', 'campo de aplicação'], ['tipoPrograma', 'tipo de programa']]) for (const c of codigosDe(d[k])) if (!RX_COD_SOFT.test(c)) add('aviso', `"${c}" não parece um código de ${nome} (ex.: AP-01).`);
        for (const [k, nome] of [['dataCriacao', 'criação'], ['dataPublicacao', 'publicação']]) if (d[k] && d[k] > hoje) add('erro', `A data de ${nome} está no futuro.`);
        if (d.dataCriacao && d.dataPublicacao && d.dataPublicacao < d.dataCriacao) add('aviso', 'A publicação está antes da criação: confira as datas.');
        if (d.derivado === 'Sim, ainda sem autorização') add('erro', 'Consiga a autorização do titular do programa original antes de registrar a derivação.');
        for (const b of d.bibliotecas.filter(x => x.nome)) {
            if (!String(b.licenca || '').trim()) add('aviso', `Informe a licença da biblioteca ${b.nome}.`);
            else if (/\bA?GPL/i.test(b.licenca) && !/LGPL/i.test(b.licenca)) add('aviso', `${b.nome} usa ${b.licenca}: ao distribuir, essa licença pode obrigar a abrir o código. Veja com o NIT.`);
        }
    }
    if (tipo === 'topografia') {
        if (d.objeto === OBJETOS_TOPO[1]) add('erro', 'Placa de circuito impresso não entra neste registro: a Lei 11.484 protege só o layout de circuitos integrados. Para a placa, avalie desenho industrial (aparência) ou patente (solução técnica).');
        if (d.objeto === OBJETOS_TOPO[2]) add('erro', 'O esquema ou a topologia do circuito não entra neste registro: conceitos, sistemas e técnicas ficam de fora (art. 29). Se o circuito resolve um problema técnico de forma nova, avalie a patente.');
        if (!d.arquivo) add('erro', 'Falta o arquivo dos desenhos: o e-Chip só aceita GDS (.gds) ou OASIS (.oas).');
        const base = d.dataDeposito || hoje;
        if (d.explorada === 'Sim' && d.dataExploracao) {
            if (d.dataExploracao > hoje) add('erro', 'O início da exploração está no futuro.');
            else if (somarMeses(d.dataExploracao, 24) < base) add('erro', `A exploração começou há mais de 2 anos do depósito: o pedido seria arquivado (o limite era ${dataBR(somarMeses(d.dataExploracao, 24))}).`);
            else add('aviso', `Deposite até ${dataBR(somarMeses(d.dataExploracao, 24))}: são 2 anos do início da exploração.`);
        }
        if (d.blocos.some(b => b.proprio === 'De terceiros') && !d.incorporacao.trim()) add('aviso', 'Há bloco de terceiros: descreva a incorporação autorizada.');
    }
    if (TIPOS_PI[tipo].papel) {
        const us = p.universidade.inventores.filter(i => i.nome), quem = tipo === 'software' ? 'autor' : 'criador';
        if (!us.length) add('erro', `Cadastre ao menos um ${quem}.`, 'inventores');
        for (const i of us) if (!i.cpf || !i.endereco) add('aviso', `${i.nome}: o formulário pede CPF e endereço.`, 'inventores');
    }
    return v;
}
const verificarAtual = p => (ehRegistro(p) ? verificarRegistro(p) : verificar(p));

/** Datas que valem para o pedido, calculadas do que foi preenchido. */
function prazosRegistro(p) {
    const d = regAtual(p).dados;
    if (p.modo === 'marca') return ['O registro vale 10 anos da concessão e pode ser renovado por períodos iguais.', 'Depois de 5 anos da concessão, a marca sem uso pode caducar a pedido de terceiros.'];
    if (p.modo === 'software') return ['A proteção vale 50 anos, contados de 1º de janeiro do ano seguinte à publicação ou, sem ela, à criação.', 'Cada versão com mudança relevante pode ter o próprio registro.'];
    const dep = d.dataDeposito, ini = [dep, d.explorada === 'Sim' ? d.dataExploracao : ''].filter(Boolean).sort()[0], out = [];
    out.push(dep ? `Proteção de 10 anos: até ${dataBR(somarMeses(ini, 120))} (conta do depósito ou da primeira exploração, o que vier antes).` : 'A proteção vale 10 anos do depósito ou da primeira exploração, o que vier antes.');
    if (d.sigilo === 'Sim') out.push(dep ? `Sigilo até ${dataBR(somarMeses(dep, 6))}. Para retirar o pedido, peça até ${dataBR(somarMeses(dep, 5))}.` : 'O sigilo dura 6 meses; a retirada do pedido só pode ser pedida nos 5 primeiros.');
    return out;
}

// ------------------------------------------------------------ jogo
function missoesRegistro(p) {
    const r = regAtual(p), d = r.dados, obr = camposReg(p.modo, d).filter(c => c.obrig), v = verificarRegistro(p), ok = obr.filter(c => !vazioReg(d[c.k])).length;
    const m = {
        inicio: [{ t: 'Contar a ideia (20 palavras ou mais)', xp: 20, ok: palavras(r.ideia) >= 20 }, { t: 'Trazer a resposta da IA', xp: 20, ok: r.rodadas.length > 0 }],
        registro: [{ t: 'Metade dos campos obrigatórios', xp: 30, ok: ok * 2 >= obr.length }, { t: 'Todos os campos obrigatórios', xp: 40, ok: ok === obr.length }]
    };
    if (p.modo === 'marca') m.registro.push({ t: 'Busca de marcas parecidas', xp: 30, ok: d.buscaFeita === 'Sim' });
    if (p.modo === 'software') m.registro.push({ t: 'Gerar o hash do código-fonte', xp: 30, ok: !!d.hash });
    if (p.modo === 'topografia') m.registro.push({ t: 'Ler o arquivo GDS ou OASIS', xp: 30, ok: !!d.arquivo });
    if (TIPOS_PI[p.modo].papel) m.inventores = [{ t: 'Cadastrar quem criou', xp: 20, ok: p.universidade.inventores.some(i => i.nome) }];
    m['registro-fim'] = [{ t: 'Zerar os erros', xp: 30, ok: !v.some(x => x.nivel === 'erro') }, { t: 'Baixar os documentos', xp: 30, ok: !!r.baixou }];
    return m;
}
const NIVEIS_REG = [[0, 'Começando', '🌱'], [60, 'Em andamento', '🔧'], [130, 'Quase pronto', '📝'], [200, 'Pronto para depositar', '🏆']];

// ------------------------------------------------------------ IA: prompt por rodadas e leitura da resposta
const REGRAS_IA = {
    marca: `- Avalie a registrabilidade pelo art. 124 da Lei 9.279/96, inciso por inciso quando houver risco: termo genérico ou descritivo (VI), expressão usada só como propaganda (VII), sigla ou nome de órgão público (IV), nome empresarial de terceiro (V), nome civil (XV), obra protegida (XVII) e marca de terceiro parecida para produto ou serviço igual ou afim (XIX).
- Sugira as classes de Nice (1 a 45) que cobrem o uso real. Uma linha por classe. Use a redação da lista pré-aprovada do INPI; se não tiver certeza de que o item está na lista, marque "Livre preenchimento".
- Os itens precisam caber na atividade efetiva e lícita do requerente (art. 128, § 1º).
- Se houver imagem, descreva-a e sugira de 1 a 5 códigos da Classificação de Viena.
- Liste em "variacoes" o que buscar: o nome, variações de escrita e de som, radicais e traduções.
- Se você tiver navegador, busque essas variações no pePI do INPI (https://busca.inpi.gov.br/pePI/) nas mesmas classes e nas afins e preencha "colidencias". Se aparecer CAPTCHA, verificação ou login, PARE e peça ao usuário que resolva. Sem navegador, devolva "colidencias" vazio e avise em "riscos".`,
    software: `- O registro protege a expressão do código-fonte (Lei 9.609/98). Não protege ideia, método nem o nome do programa: se houver método técnico com chance de patente, ou nome que mereça marca, diga em "estrategia".
- Se a parte patenteável ainda é inédita, avise em "riscos" para depositar a patente antes de divulgar.
- "campoAplicacao" e "tipoPrograma" usam códigos de listas do INPI (formato AA-00). Sugira somente códigos que você conhece; na dúvida, escreva [COMPLETAR: conferir na lista do e-Software].
- Escreva as linguagens como no formulário, em maiúsculas e separadas por ";".
- Liste em "bibliotecas" o que é de terceiros, com a licença. Aponte em "riscos" licença que obrigue a abrir o código (GPL, AGPL) e código de terceiros sem licença.
- Se você tiver acesso ao repositório ou aos arquivos, tire deles as linguagens, os módulos e as bibliotecas. Nunca reproduza o código-fonte na resposta.`,
    topografia: `- O registro (Lei 11.484/2007) protege a disposição tridimensional das camadas de um circuito integrado. Não protege conceito, processo, sistema, técnica, esquema elétrico, firmware nem placa de circuito impresso. Se o material for um desses, diga isso em "riscos" e indique a proteção adequada.
- A descrição vai ao INPI em PDF, separada dos desenhos: explique características, componentes, aplicações e a função.
- Em "originalidade", mostre o que a disposição tem que não era comum para os especialistas na época (art. 29). Se usar blocos comuns, explique por que o conjunto é original.
- Separe em "blocos" o que é próprio, comum ou de terceiros.
- As camadas lidas do arquivo já vêm numeradas: só complete nome e finalidade quando o processo de fabricação permitir saber; senão, [COMPLETAR].`
};
const PERGUNTA_REG = {
    marca: 'Que nome ou logotipo você quer proteger, o que ele identifica, quem usa e de onde veio o nome?',
    software: 'O que o programa faz, para quem, em que linguagens foi escrito, quando ficou pronto e o que nele é de terceiros?',
    topografia: 'O que o chip faz, como as camadas e os blocos estão dispostos, em que processo foi feito e o que há de original no layout?'
};

/** Dados que podem ir para a IA (sem titular, CPF, endereço ou nomes de pessoas). */
function estadoRegistroIA(p) {
    const d = regAtual(p).dados, o = {};
    for (const c of camposReg(p.modo, d)) if (!c.priv && c.k !== 'titular' && c.k !== 'guarda') o[c.k] = c.tipo === 'tab' ? d[c.k].map(({ id, ...l }) => l) : d[c.k];
    if (p.modo === 'topografia' && d.arquivo) Object.assign(o, { formato_do_arquivo: d.formatoArq, celulas: d.celulas });
    if (p.modo === 'marca') o.tem_imagem = !!d.imagem;
    return o;
}
function modeloRegistroIA(tipo) {
    const o = {};
    for (const c of todosCamposReg(tipo)) if (!c.priv && c.ia !== false) o[c.k] = c.tipo === 'tab' ? [Object.fromEntries(c.cols.map(([k, , , op]) => [k, op ? op.join(' | ') : '']))] : c.tipo === 'sel' ? c.opts.join(' | ') : '';
    return o;
}
function promptRegistro(p) {
    const tipo = p.modo, t = TIPOS_PI[tipo], r = regAtual(p), n = r.rodadas.length + 1, ult = r.rodadas[r.rodadas.length - 1];
    const lst = xs => (xs || []).length ? xs.map(x => '- ' + x).join('\n') : '- (nenhuma)';
    const rot = todosCamposReg(tipo).filter(c => !c.priv && c.ia !== false).map(c => `- ${c.k}: ${c.rot}${c.dica ? ` (${c.dica})` : ''}${c.obrig ? ' [obrigatório]' : ''}`).join('\n');
    return `Você é especialista em propriedade intelectual no Brasil e prepara um pedido de ${t.oque} no INPI (sistema ${t.sistema}). Esta é a **rodada ${n}**: você recebe o pedido como está, melhora, examina e devolve tudo preenchido.

## O que a pessoa contou
Pergunta: "${PERGUNTA_REG[tipo]}"
"""
${r.ideia.trim() || '(vazio)'}
"""
${ult ? `
## Rodada anterior
Perguntas que você fez:
${lst(ult.perguntas)}
Pontos do exame:
${lst(ult.exame.map(e => `[${e.risco || 'risco'}] ${e.ponto}`))}

Respostas da pessoa:
${r.respostas.trim() || '(não respondeu; mantenha as perguntas que continuam importantes)'}
` : ''}
## O pedido como está (sem dados pessoais)
\`\`\`json
${JSON.stringify(estadoRegistroIA(p), null, 1)}
\`\`\`
${(() => { const v = verificarRegistro(p).filter(x => x.onde === 'registro'); return v.length ? '\nAvisos do app:\n' + lst(v.map(x => x.msg)) + '\n' : ''; })()}
## Campos a preencher
${rot}

## Regras
${REGRAS_IA[tipo]}
- Não invente números de processo, datas, códigos, licenças, medidas ou resultados. O que faltar: escreva [COMPLETAR: o que falta] e pergunte em "perguntas".
- Não inclua nomes, CPF, CNPJ, e-mails ou endereços de pessoas.
- Mantenha o que já está bom. Escreva em português claro e técnico, sem propaganda.

## Exame simulado
Depois de preencher, releia como um examinador rigoroso do INPI: aponte cada motivo de exigência, indeferimento ou nulidade, com a base legal e a correção. Corrija no próprio texto o que der e deixe em "exame" só o que depende da pessoa.

## Resposta
Responda **somente** com um bloco \`\`\`json neste formato:
\`\`\`json
${JSON.stringify({ formato: FORMATO_REGISTRO, tipo, rodada: n, dados: modeloRegistroIA(tipo), exame: [{ ponto: '', base_legal: '', risco: 'alto | médio | baixo', correcao: '' }], perguntas: ['até 6, objetivas'], riscos: [''], mudancas: [''] }, null, 2)}
\`\`\``;
}

function lerRespostaRegistro(texto) {
    const t = String(texto || ''), b = t.match(/```(?:json)?\s*([\s\S]*?)```/i), f = b ? b[1] : t, i = f.indexOf('{'), j = f.lastIndexOf('}');
    if (i < 0 || j <= i) return null;
    try { const o = JSON.parse(f.slice(i, j + 1)); return o && o.formato === FORMATO_REGISTRO && o.dados && typeof o.dados === 'object' ? o : null; } catch (e) { return null; }
}
/** modo 'completar' só preenche o vazio; 'melhorar' troca o que a IA devolveu. Hash, datas, titular e pessoas nunca mudam. */
function aplicarRegistro(p, texto, modo = 'completar') {
    const o = lerRespostaRegistro(texto);
    if (!o) throw new Error(`não achei o JSON da resposta (formato "${FORMATO_REGISTRO}"). Peça à IA para responder só com o bloco json.`);
    if (o.tipo !== p.modo) throw new Error(`a resposta é de "${(TIPOS_PI[o.tipo] || {}).nome || o.tipo}", e o pedido aberto é de "${TIPOS_PI[p.modo].nome}".`);
    const r = regAtual(p), d = r.dados, feito = [], s = x => (x === null || x === undefined || typeof x === 'object' ? '' : String(x).trim());
    for (const c of todosCamposReg(p.modo)) {
        if (c.ia === false || c.priv || !(c.k in o.dados)) continue;
        const v = o.dados[c.k];
        if (c.tipo === 'tab') {
            const ls = (Array.isArray(v) ? v : []).filter(l => l && typeof l === 'object').map(l => { const n = { id: uid() }; for (const [k, , , op] of c.cols) { const x = s(l[k]); n[k] = op ? (op.find(z => semAcento(z) === semAcento(x)) || op[0]) : x; } return n; })
                .filter(l => c.cols.some(([k, , , op]) => !op && l[k]));
            if (ls.length && (modo === 'melhorar' || vazioReg(d[c.k]))) { d[c.k] = ls; feito.push(c.rot.toLowerCase()); }
        } else if (c.tipo === 'sel') {
            const x = c.opts.find(z => semAcento(z) === semAcento(s(v)));
            if (x && x !== d[c.k] && (modo === 'melhorar' || d[c.k] === c.opts[0])) { d[c.k] = x; feito.push(c.rot.toLowerCase()); }
        } else {
            const x = Array.isArray(v) ? v.map(s).filter(Boolean).join('; ') : s(v);
            if (x && x !== d[c.k] && (modo === 'melhorar' || vazioReg(d[c.k]))) { d[c.k] = x; feito.push(c.rot.toLowerCase()); }
        }
    }
    const l = v => (Array.isArray(v) ? v : v ? [v] : []).map(s).filter(Boolean);
    r.rodadas = r.rodadas.concat({ n: r.rodadas.length ? r.rodadas[r.rodadas.length - 1].n + 1 : 1, data: new Date().toISOString(), aplicados: feito.length, perguntas: l(o.perguntas), riscos: l(o.riscos), mudancas: l(o.mudancas), exame: lerExame(o.exame) }).slice(-12);
    r.respostas = '';
    return feito;
}
/** Lista do exame simulado (serve também para a patente). */
function lerExame(v) {
    const s = x => (x === null || x === undefined || typeof x === 'object' ? '' : String(x).trim());
    return (Array.isArray(v) ? v : []).map(e => (typeof e === 'string' ? { ponto: e, base: '', risco: '', correcao: '' } : { ponto: s(e && e.ponto), base: s(e && e.base_legal), risco: s(e && e.risco), correcao: s(e && e.correcao) })).filter(e => e.ponto);
}
function htmlExame(ex) {
    if (!ex || !ex.length) return '';
    return `<p class="nota"><b>Exame simulado (o que um examinador poderia questionar):</b></p><ul class="alertas">${ex.map(e => `<li class="${/alto/i.test(e.risco) ? 'erro' : 'aviso'}">${e.risco ? `<b>Risco ${esc(e.risco.toLowerCase())}:</b> ` : ''}${esc(e.ponto)}${e.base ? ` <small>(${esc(e.base)})</small>` : ''}${e.correcao ? `<br>${esc(e.correcao)}` : ''}</li>`).join('')}</ul>`;
}

// ------------------------------------------------------------ arquivos (tudo neste navegador)
async function sha512(buf) {
    if (!window.crypto || !crypto.subtle) throw new Error('este navegador só calcula o hash em página segura (https).');
    return [...new Uint8Array(await crypto.subtle.digest('SHA-512', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
}
const tamanhoLegivel = n => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

/** Lê células e camadas de um GDSII; em OASIS só confere a assinatura. */
function lerLayout(buf) {
    const b = new Uint8Array(buf), dv = new DataView(buf);
    if (String.fromCharCode(...b.slice(0, 13)) === '%SEMI-OASIS\r\n') return { formato: 'OASIS', celulas: [], camadas: [] };
    if (b.length < 6 || dv.getUint16(0) !== 6 || b[2] !== 0x00 || b[3] !== 0x02) return null;
    const celulas = [], camadas = new Set();
    for (let i = 0; i + 4 <= b.length;) {
        const n = dv.getUint16(i), tipo = b[i + 2];
        if (n < 4 || i + n > b.length) break;
        if (tipo === 0x06) celulas.push(String.fromCharCode(...b.slice(i + 4, i + n)).replace(/\0+$/, ''));
        else if (tipo === 0x0D && n >= 6) camadas.add(dv.getInt16(i + 4));
        else if (tipo === 0x04) break;
        i += n;
    }
    return { formato: 'GDSII', celulas, camadas: [...camadas].sort((x, y) => x - y) };
}

/** Logotipo no padrão do e-Marcas: JPG RGB, quadrado, fundo branco, 945 px ou mais, 300 dpi e até 2 MB. */
async function imagemParaMarca(arq) {
    const url = URL.createObjectURL(arq);
    try {
        const im = await new Promise((ok, erro) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => erro(new Error('não consegui abrir a imagem')); x.src = url; });
        const w = im.naturalWidth || 945, h = im.naturalHeight || 945, lado = Math.min(2400, Math.max(945, w, h)), k = Math.min(lado / w, lado / h);
        const c = document.createElement('canvas'); c.width = c.height = lado;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, lado, lado);
        g.drawImage(im, (lado - w * k) / 2, (lado - h * k) / 2, w * k, h * k);
        let blob; for (const q of [0.95, 0.85, 0.7, 0.5]) { blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); if (blob.size <= 2e6) break; }
        const by = new Uint8Array(await blob.arrayBuffer());
        if (by[6] === 0x4A && by[7] === 0x46) { by[13] = 1; by[14] = 1; by[15] = 0x2C; by[16] = 1; by[17] = 0x2C; }   // JFIF: 300 × 300 pontos por polegada
        return { blob: new Blob([by], { type: 'image/jpeg' }), lado, pequena: !/svg/.test(arq.type) && Math.max(w, h) < 945 };
    } finally { URL.revokeObjectURL(url); }
}

// ------------------------------------------------------------ telas
function seletorTipo(p) {
    return `<div class="card escolha-tipo"><h2>O que você quer proteger?</h2><div class="comecar-opcoes">${Object.entries(TIPOS_PI).map(([k, t]) => `<button type="button" class="opcao ${p.modo === k ? 'ativo' : ''}" data-acao="modo" data-v="${k}" aria-pressed="${p.modo === k}"><b>${t.icone} ${t.nome}</b><span>${t.frase}</span></button>`).join('')}</div></div>`;
}
function htmlCampoReg(tipo, c, d) {
    const cam = `registro.${tipo}.dados.${c.k}`, rot = esc(c.rot) + (c.obrig ? ' *' : '');
    if (c.tipo === 'tab') {
        const ls = d[c.k];
        return `<div class="largo"><div class="card-topo"><span class="rotulo">${rot}</span><button type="button" class="btn btn-secondary btn-sm" data-acao="reg-linha" data-k="${c.k}">＋ Linha</button></div>${ls.length ? `<div class="tabela-rolagem"><table class="tabela reg-tab"><thead><tr>${c.cols.map(x => `<th>${esc(x[1])}</th>`).join('')}<th></th></tr></thead><tbody>${ls.map(l => `<tr>${c.cols.map(([k, nome, larg, op]) => { const cc = `${cam}.#${l.id}.${k}`, at = `data-c="${cc}" aria-label="${escAttr(nome)}"${larg ? ` style="width:${larg}rem"` : ''}`; return `<td data-rot="${escAttr(nome)}">${op ? `<select ${at}>${op.map(z => `<option${l[k] === z ? ' selected' : ''}>${esc(z)}</option>`).join('')}</select>` : larg ? `<input type="text" ${at} value="${escAttr(l[k])}">` : `<textarea rows="2" ${at}>${esc(l[k])}</textarea>`}</td>`; }).join('')}<td class="col-acao"><button type="button" class="btn-icone" data-acao="remover" data-lista="${cam}" data-id="${l.id}" aria-label="Remover">✕</button></td></tr>`).join('')}</tbody></table></div>` : ''}</div>`;
    }
    return campo(cam, rot, { tipo: { area: 'textarea', sel: 'select', data: 'date' }[c.tipo] || 'text', opts: c.opts, dica: c.dica && esc(c.dica), ph: c.ph, linhas: c.linhas || 3, largo: c.tipo === 'area' || c.largo });
}
const EXTRAS_REG = {
    imagem: d => `<div class="botoes"><button type="button" class="btn btn-primary" data-acao="reg-imagem">${d.imagem ? 'Trocar imagem' : 'Escolher logotipo'}</button></div>
        ${d.imagem ? `<img data-img="${escAttr(d.imagem)}" alt="Imagem da marca" class="reg-logo"><p class="nota">${esc(d.imagemInfo)}</p>` : '<p class="nota">O app converte para o padrão do e-Marcas: JPG, fundo branco, 945 px ou mais, 300 dpi e até 2 MB.</p>'}`,
    hash: d => `<p class="nota">Escolha o arquivo ou a pasta do código. O app calcula o SHA-512 aqui mesmo, sem enviar nada. Com mais de um arquivo, ele gera um ZIP: guarde exatamente esse ZIP, porque qualquer mudança altera o hash.</p>
        <div class="botoes"><button type="button" class="btn btn-primary" data-acao="reg-hash">Escolher arquivos</button><button type="button" class="btn btn-secondary" data-acao="reg-hash" data-pasta="1">Escolher pasta</button>${d.hash ? '<button type="button" class="btn btn-secondary" data-acao="reg-hash-conferir">Conferir o arquivo guardado</button>' : ''}</div>
        ${d.hash ? `<p class="reg-hash"><code>${esc(d.hash)}</code></p><p class="nota">${esc(d.algoritmo)} de <b>${esc(d.arquivo)}</b> (${tamanhoLegivel(d.tamanho)}), gerado em ${dataBR(d.hashEm)}. <button type="button" class="btn-link" data-acao="copiar" data-texto="${escAttr(d.hash)}">Copiar hash</button></p>` : ''}`,
    gds: d => `<p class="nota">O e-Chip só aceita .gds ou .oas. O app lê o arquivo aqui, sem enviar nada, e preenche as camadas do GDS.</p>
        <div class="botoes"><button type="button" class="btn btn-primary" data-acao="reg-gds">${d.arquivo ? 'Trocar arquivo' : 'Escolher arquivo do layout'}</button></div>
        ${d.arquivo ? `<p class="nota"><b>${esc(d.arquivo)}</b> · ${esc(d.formatoArq)} · ${tamanhoLegivel(d.tamanho)}${d.celulas ? ` · células: ${esc(d.celulas)}` : ''}</p>` : ''}`
};

PAGINAS.registro = {
    render(p) {
        const tipo = p.modo, d = regAtual(p).dados;
        return `${cabecalho('registro', `Os campos com * são obrigatórios. Só confira o que a IA preencheu e complete o resto.`)}
        ${gruposReg(tipo, d).map(g => {
            const corpo = `${g.nota ? `<p class="nota">${esc(g.nota)}</p>` : ''}${g.extra ? EXTRAS_REG[g.extra](d) : ''}<div class="grade-campos">${g.campos.filter(c => !c.se || c.se(d)).map(c => htmlCampoReg(tipo, c, d)).join('')}</div>`;
            return g.op ? `<details class="card" data-reg-grupo="${escAttr(g.t)}" ${(App.regAbertos || {})[g.t] ? 'open' : ''}><summary><b>${esc(g.t)}</b></summary>${corpo}</details>` : `<div class="card"><h2>${esc(g.t)}</h2>${corpo}</div>`;
        }).join('')}`;
    }
};

function inicioRegistro(p) {
    const tipo = p.modo, t = TIPOS_PI[tipo], r = regAtual(p), ult = r.rodadas[r.rodadas.length - 1], n = ult ? ult.n + 1 : 1, c = `registro.${tipo}`;
    const lst = (tit, xs, cls) => (xs.length ? `<p class="nota"><b>${tit}</b></p><ul class="alertas">${xs.map(x => `<li class="${cls}">${esc(x)}</li>`).join('')}</ul>` : '');
    return `<div class="page-titulo"><h1>${t.nome}</h1><p>Conte a ideia, leve o prompt a uma IA e cole a resposta. Depois confira os dados e baixe os documentos.</p></div>
    ${seletorTipo(p)}
    <div class="card cartao-ia" id="ideia"><h2>1. Conte com as suas palavras</h2>
        ${campo(c + '.ideia', esc(PERGUNTA_REG[tipo]), { tipo: 'textarea', largo: true, linhas: 6, contar: true })}
        ${ult ? `<div class="melhoria ideia-rodada"><h3>Rodada ${ult.n} <small>${ult.aplicados} campo(s) preenchido(s)</small></h3>${htmlExame(ult.exame)}${lst('Riscos:', ult.riscos, 'aviso')}${lst('Perguntas da IA:', ult.perguntas, 'aviso')}</div>${campo(c + '.respostas', 'Suas respostas', { tipo: 'textarea', largo: true, linhas: 4 })}` : ''}
        <h2>2. Leve o prompt a uma IA</h2>
        <div class="botoes"><button type="button" class="btn btn-primary" data-acao="reg-prompt">📋 Copiar prompt (rodada ${n})</button></div>
        <p class="nota">Serve para Claude, ChatGPT, Gemini e outras.${tipo === 'marca' ? ' Anexe o logotipo na conversa. Uma IA com navegador também faz a busca no INPI.' : ''}${tipo === 'software' ? ' O código-fonte não vai no prompt.' : ''} Dados do titular e das pessoas não vão no prompt.</p>
        <h2>3. Cole a resposta</h2>
        <textarea id="resposta-registro" rows="5" aria-label="Resposta da IA" placeholder='{ "formato": "${FORMATO_REGISTRO}", … }'></textarea>
        <div class="botoes"><button type="button" class="btn btn-primary" data-acao="reg-aplicar" data-modo="${ult ? 'melhorar' : 'completar'}">${ult ? 'Aplicar as melhorias' : 'Preencher o pedido'}</button>${ult ? '<button type="button" class="btn btn-secondary" data-acao="reg-aplicar" data-modo="completar">Só preencher o vazio</button>' : ''}${DesfazerReg.tem() ? '<button type="button" class="btn-link" data-acao="reg-desfazer">Desfazer a última aplicação</button>' : ''}</div></div>
    <div class="card"><div class="botoes"><button type="button" class="btn btn-secondary" data-acao="exemplo">Ver um exemplo fictício</button><button type="button" class="btn btn-secondary" data-acao="abrir">📂 Continuar um pedido</button><a class="btn btn-secondary" href="#/registro">Preencher sem IA</a></div></div>`;
}

const PASSOS_REG = {
    marca: ['Faça o cadastro no e-INPI e pague a GRU de cada classe.', 'Abra o e-Marcas e copie os dados da ficha.', 'Anexe o JPG da marca, se houver.', 'Acompanhe a RPI toda semana: exigências e oposições têm prazo.'],
    software: ['Faça o cadastro no e-INPI e pague a GRU do pedido (código 730).', 'Baixe a Declaração de Veracidade no sistema do INPI e assine com e-CPF ou e-CNPJ. Este app não gera essa declaração.', 'Abra o e-Software, copie os dados da ficha e cole o hash com o algoritmo SHA-512.', 'Guarde o arquivo original sem alterar nada.'],
    topografia: ['Faça o cadastro no e-INPI e pague a GRU do pedido (código 670).', 'Baixe a Declaração de Veracidade no sistema do INPI e assine com certificado ICP-Brasil. Este app não gera essa declaração.', 'Salve a descrição em PDF.', 'Abra o e-Chip, copie os dados da ficha e anexe a descrição e o arquivo .gds ou .oas.']
};
PAGINAS['registro-fim'] = {
    render(p) {
        const v = verificarRegistro(p), erros = v.filter(x => x.nivel === 'erro').length, t = TIPOS_PI[p.modo];
        return `${cabecalho('registro-fim', `Confira o que falta, baixe os documentos e faça o pedido no ${t.sistema}.`)}
        <div class="card"><h2>${erros ? `Faltam ${erros} ponto(s)` : 'Nada obrigatório faltando'}</h2>${v.length ? `<ul class="alertas">${v.map(x => `<li class="${x.nivel}">${esc(x.msg)} <a href="#/${x.onde}">corrigir</a></li>`).join('')}</ul>` : ''}</div>
        <div class="card"><h2>Documentos</h2><div class="botoes"><button type="button" class="btn btn-primary grande" data-acao="baixar-tudo">⬇ Baixar tudo (ZIP)</button></div>
        <div class="lista-docs">${DOCS_REG[p.modo].map(x => `<div class="doc"><span class="doc-nome">${esc(x.nome)}</span><button type="button" class="btn btn-secondary btn-sm" data-acao="reg-doc" data-doc="${x.id}">⬇ .docx</button></div>`).join('')}</div></div>
        <div class="card"><h2>Como depositar</h2><ol class="passos">${PASSOS_REG[p.modo].map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="nota">${LINKS_REG[p.modo].map(([u, n]) => LINK(u, n)).join(' · ')}</p></div>
        <div class="card"><h2>Prazos</h2><ul>${prazosRegistro(p).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <details class="card"><summary><b>Memorando da universidade</b></summary><p class="nota">Modelo de encaminhamento ao NIT. Confirme com o NIT se há formulário próprio para este tipo de registro.</p><div class="grade-campos">${campo('universidade.memorando.numero', 'Nº do memorando')}${campo('universidade.memorando.data', 'Data', { tipo: 'date' })}</div></details>
        <p class="nota">Os valores das GRUs mudam: consulte a tabela atual do INPI. Esta ferramenta não substitui o NIT nem um agente de PI.</p>`;
    }
};

// a página inicial ganha a escolha do tipo; a de inventores troca os nomes nos registros
{
    const inicioPatente = PAGINAS.inicio.render, pessoas = PAGINAS.inventores.render;
    PAGINAS.inicio.render = p => {
        if (ehRegistro(p)) return inicioRegistro(p);
        const h = inicioPatente(p), i = h.indexOf('<div class="card card-comecar">');
        return h.slice(0, i) + seletorTipo(p) + h.slice(i);
    };
    PAGINAS.inventores.render = p => {
        const h = pessoas(p);
        if (!ehRegistro(p)) return h;
        const papel = TIPOS_PI[p.modo].papel || 'Autor(a)', plural = p.modo === 'software' ? 'autores' : 'criadores';
        return h.replace(/(<div class="page-titulo">[\s\S]*?<p>)[\s\S]*?(<\/p>)/, `$1Cadastre quem criou de fato. O titular pode ser outro: em regra, é a instituição quando a criação nasceu do vínculo de trabalho, bolsa ou estágio.$2`)
            .replace(/<p class="nota">Os nomes ficam iguais[\s\S]*?<\/p>/, '')
            .replace(/Inventor\(a\)/g, papel).replace(/\(não inventor\)/g, '(não ' + (p.modo === 'software' ? 'autor' : 'criador') + ')').replace(/(Exportar|Importar) inventores/g, '$1 ' + plural);
    };
}

// ------------------------------------------------------------ documentos
const DOCS_REG = {
    marca: [{ id: 'ficha', nome: '1. Ficha do pedido de marca' }, { id: 'analise', nome: '2. Busca e análise de registrabilidade' }, { id: 'memorando', nome: '3. Memorando' }],
    software: [{ id: 'ficha', nome: '1. Ficha do pedido de programa de computador' }, { id: 'analise', nome: '2. Descrição técnica do programa' }, { id: 'hash', nome: '3. Registro do hash e da guarda' }, { id: 'memorando', nome: '4. Memorando' }],
    topografia: [{ id: 'ficha', nome: '1. Ficha do pedido de topografia' }, { id: 'analise', nome: '2. Descrição da topografia e da função' }, { id: 'memorando', nome: '3. Memorando' }]
};
function blocosCampos(d, campos) {
    const b = [];
    for (const c of campos) {
        if (vazioReg(d[c.k]) && !c.obrig) continue;
        b.push(T(c.rot, { b: true, al: 'e', manter: true, depois: 40 }));
        if (c.tipo === 'tab') { const ls = d[c.k].filter(l => c.cols.some(([k, , , op]) => !op && String(l[k] || '').trim())); b.push(ls.length ? { t: 'tab', cab: true, tam: 9, linhas: [c.cols.map(x => x[1]), ...ls.map(l => c.cols.map(([k]) => l[k] || ''))] } : T('[COMPLETAR]')); }
        else for (const x of paragrafos(c.tipo === 'data' && d[c.k] ? dataBR(d[c.k]) : vazioSe(d[c.k], 'COMPLETAR'))) b.push(T(x));
    }
    return b;
}
async function docRegistro(p, id) {
    const tipo = p.modo, d = regAtual(p).dados, t = TIPOS_PI[tipo], u = p.universidade, tit = titularReg(p), nome = nomeDoPedido(p) || '[COMPLETAR: título]';
    const cab = x => [T(x, { al: 'c', b: true, depois: 60 }), T(nome, { al: 'c', b: true, depois: 240 })];
    const sub = x => T(x, { b: true, al: 'e', manter: true, depois: 80 });
    const todos = camposReg(tipo, d), soK = ks => todos.filter(c => ks.includes(c.k));
    if (id === 'memorando') {
        const m = u.memorando, not = u.inventores.find(i => i.notificante) || (t.papel ? u.inventores[0] : null);
        return montarDocx({ titulo: 'Memorando', paginacao: false, blocos: [T(u.nome, { al: 'c', b: true, depois: 0 }), T(u.unidade, { al: 'c', depois: 240 }),
            T(`Memorando nº ${vazioSe(m.numero, 'nº')}/${m.ano}/${u.siglaUnidade}`, { al: 'e', b: true }), T(`Ao(À) ${u.destinatario}`, { al: 'e' }), T(`Assunto: Solicitação de ${t.oque}`, { al: 'e', depois: 360 }),
            T('Prezado(a),', { al: 'e', depois: 240 }), T(`Solicito a abertura de processo para o ${t.oque} "${nome}" no Instituto Nacional da Propriedade Industrial (INPI), tendo como titular ${vazioSe(tit.nome, 'titular')}.`, { primeira: 1134 }),
            T(`Seguem anexos: ${DOCS_REG[tipo].filter(x => x.id !== 'memorando').map(x => x.nome.replace(/^\d\.\s*/, '')).join('; ')}.`, { primeira: 1134, depois: 480 }), T('Atenciosamente,', { al: 'e', depois: 720 }),
            T(vazioSe(not && not.nome, 'Nome do(a) servidor(a)'), { al: 'c', depois: 0 }), T('[Cargo]', { al: 'c' }), T(`${u.cidade}, ${m.data ? dataBR(m.data) : '___/___/______'}.`, { al: 'd' })] });
    }
    if (id === 'ficha') {
        const fora = { marca: ['variacoes', 'buscaFeita', 'colidencias', 'distintividade', 'origem'], software: ['guarda', 'bibliotecas', 'problema', 'funcionalidades', 'arquitetura', 'requisitos', 'originalidade', 'estrategia'], topografia: ['objeto', 'descricao', 'camadas', 'originalidade', 'blocos', 'aplicacoes', 'tecnologia', 'dimensoes'] }[tipo];
        const b = [...cab(`DADOS PARA O ${t.sistema.toUpperCase()}`), sub('Titular'), { t: 'tab', tam: 10, larg: [2600, 6600], linhas: [['Nome', vazioSe(tit.nome, 'COMPLETAR')], ['CPF/CNPJ', vazioSe(tit.doc, 'COMPLETAR')], ['Endereço', vazioSe(tit.endereco, 'COMPLETAR')], ['E-mail', vazioSe(tit.email, 'COMPLETAR')]] }];
        if (t.papel) { b.push(sub(tipo === 'software' ? 'Autores' : 'Criadores')); const us = u.inventores.filter(i => i.nome); b.push(us.length ? { t: 'tab', cab: true, tam: 9, linhas: [['Nome', 'CPF', 'Endereço', 'E-mail', 'Qualificação'], ...us.map(i => [i.nome, i.cpf, [i.endereco, i.cidade, i.uf, i.cep].filter(Boolean).join(', '), i.email, i.qualificacao])] } : T('[COMPLETAR]')); }
        b.push(...blocosCampos(d, todos.filter(c => !fora.includes(c.k) && !/^titular/.test(c.k))));
        if (tipo === 'software') b.push(sub('Resumo digital hash'), T(`Algoritmo: ${d.algoritmo}`, { al: 'e' }), T(vazioSe(d.hash, 'COMPLETAR'), { al: 'e', tam: 10 }));
        if (tipo === 'topografia') b.push(sub('Arquivo dos desenhos'), T(d.arquivo ? `${d.arquivo} (${d.formatoArq}, ${tamanhoLegivel(d.tamanho)})` : '[COMPLETAR]', { al: 'e' }));
        const imagens = [];
        if (tipo === 'marca' && comImagem(d)) {
            const bl = d.imagem && await Imagens.ler(d.imagem);
            b.push(sub('Imagem'));
            if (bl) { imagens.push({ rid: 'rIdImg1', bytes: new Uint8Array(await bl.arrayBuffer()), ext: 'jpeg' }); b.push({ t: 'img', rid: 'rIdImg1', cx: 8 * 360000, cy: 8 * 360000 }); } else b.push(T('[COMPLETAR: imagem]'));
        }
        return montarDocx({ titulo: 'Ficha', margens: [2, 2, 2, 2], blocos: b, imagens });
    }
    if (id === 'hash') return montarDocx({ titulo: 'Registro do hash', blocos: [...cab('REGISTRO DO HASH E DA GUARDA DO CÓDIGO-FONTE'),
        { t: 'tab', tam: 10, larg: [2600, 6600], linhas: [['Programa', `${nome}${d.versao ? ', versão ' + d.versao : ''}`], ['Arquivo', vazioSe(d.arquivo, 'COMPLETAR')], ['Tamanho', d.tamanho ? `${d.tamanho} bytes` : '[COMPLETAR]'], ['Gerado em', dataBR(d.hashEm)], ['Algoritmo', d.algoritmo], ['Hash', vazioSe(d.hash, 'COMPLETAR')], ['Local de guarda', vazioSe(d.guarda, 'COMPLETAR')]] },
        T('O titular guarda o arquivo acima sem nenhuma alteração e em sigilo. Abrir e salvar de novo, recompactar ou renomear arquivos internos muda o hash e impede a comprovação.'),
        T('Para conferir: no Windows, certutil -hashfile "arquivo" SHA512; no Linux, sha512sum "arquivo".')] });
    // descrição / análise
    const blocos = { marca: [...cab('BUSCA E ANÁLISE DE REGISTRABILIDADE'), ...blocosCampos(d, soK(['finalidade', 'classes', 'origem', 'variacoes', 'buscaFeita', 'colidencias', 'distintividade']))],
        software: [...cab('DESCRIÇÃO TÉCNICA DO PROGRAMA DE COMPUTADOR'), ...blocosCampos(d, soK(['funcao', 'problema', 'funcionalidades', 'arquitetura', 'linguagens', 'requisitos', 'originalidade', 'bibliotecas', 'estrategia']))],
        topografia: [...cab('DESCRIÇÃO DA TOPOGRAFIA E DE SUA FUNÇÃO'), ...blocosCampos(d, soK(['funcao', 'descricao', 'blocos', 'camadas', 'originalidade', 'aplicacoes', 'tecnologia', 'dimensoes', 'incorporacao']))] }[tipo];
    return montarDocx({ titulo: 'Descrição', blocos });
}
async function zipRegistro(p) {
    const z = new JSZip(), d = regAtual(p).dados;
    for (const x of DOCS_REG[p.modo]) z.file(nomeArquivoDoc(p, x), await docRegistro(p, x.id));
    if (p.modo === 'marca' && d.imagem) { const b = await Imagens.ler(d.imagem); if (b) z.file('marca.jpg', b); }
    const ex = regAtual(p).exemplo && ARQ_EXEMPLO[p.modo];
    if (ex && d.arquivo === ex.nome) z.file(ex.nome, ex.bytes());
    z.file(nomePeloTitulo(p, 'json'), await exportarPedidoJSON(p));
    z.file('LEIA-ME.txt', `${regAtual(p).exemplo ? 'EXEMPLO FICTÍCIO: não deposite.\n' : ''}${TIPOS_PI[p.modo].nome}: ${nomeDoPedido(p)}\nGerado em ${dataBR(hojeISO())}.\n\nComo depositar:\n${PASSOS_REG[p.modo].map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nO JSON reabre o pedido neste app. Os arquivos têm dados pessoais: não publique.\n`);
    return z.generateAsync({ type: 'blob' });
}

// ------------------------------------------------------------ exemplos fictícios
function exemploRegistro(p, tipo) {
    const r = registroVazio(tipo), d = r.dados, l = o => Object.assign({ id: uid() }, o);
    if (tipo === 'marca') { r.ideia = 'Exemplo fictício: quero proteger o nome Regavelo, que inventamos para um aplicativo que ajuda o pequeno produtor a decidir quando irrigar. Quem usa são agricultores e técnicos de extensão.';
        Object.assign(d, { titulo: 'Regavelo', apresentacao: 'Mista', descricaoImagem: 'Gota azul com duas linhas onduladas brancas no interior, sobre a palavra Regavelo em letras escuras.', viena: '1.15.15; 27.5.1', buscaFeita: 'Sim', colidencias: [l({ processo: '000000000', marca: 'Regavale (fictícia)', classe: '11', titular: 'Empresa Fictícia Ltda.', situacao: 'Registro em vigor (fictício)', semelhanca: 'Começo igual, mas identifica bombas de irrigação, e não aplicativo. Risco baixo a médio.' })], finalidade: 'Aplicativo que indica quando e quanto irrigar e o serviço de suporte a esse aplicativo.', traducao: 'Não se aplica', atividade: 'Desenvolvimento de software e extensão rural em irrigação.', origem: 'Palavra inventada a partir de "rega".', variacoes: 'Regavelo; Regaveloo; Regavel; Rega Velo; Regabelo', distintividade: 'Termo de fantasia: lembra "rega", mas não descreve o produto.', classes: [l({ classe: '9', especificacao: 'Aplicativos para celular, baixáveis', forma: 'Livre preenchimento' }), l({ classe: '42', especificacao: 'Desenvolvimento de software', forma: 'Livre preenchimento' })] }); }
    if (tipo === 'software') { r.ideia = 'Exemplo fictício: programa que roda no navegador e calcula a lâmina de irrigação a partir de sensores de umidade. Feito por professores e bolsistas para agricultores familiares, em JavaScript.';
        Object.assign(d, { titulo: 'Calculadora de Lâmina de Irrigação (exemplo)', versao: '1.0', dataCriacao: '2026-08-10', linguagens: 'JAVA SCRIPT; HTML; CSS', funcao: 'Calcula a lâmina de irrigação a partir da umidade do solo e mostra a recomendação do dia ao agricultor.', campoAplicacao: 'AG-01', tipoPrograma: 'AP-01', funcionalidades: 'Leitura de sensores; cálculo da lâmina; histórico; exportação em CSV.', arquitetura: 'Módulo de leitura, módulo de cálculo e interface.', problema: 'O pequeno produtor irriga sem medir e gasta água e energia a mais.', requisitos: 'Navegador atual; funciona sem internet.', originalidade: 'O código do cálculo e da interface é da equipe; só os gráficos vêm de biblioteca.', estrategia: 'O cálculo usa método conhecido, sem indício de patente. O nome pode virar marca.', guarda: 'Cofre do laboratório e cópia em disco externo (exemplo)', bibliotecas: [l({ nome: 'Biblioteca de gráficos (exemplo)', versao: '4', licenca: 'MIT', uso: 'Gráficos do histórico' })] }); }
    if (tipo === 'topografia') { r.ideia = 'Exemplo fictício: layout de um chip que amplifica e digitaliza o sinal de um sensor de umidade do solo, com o amplificador simétrico e cercado por um anel de guarda.';
        Object.assign(d, { titulo: 'Topografia de interface para sensor de umidade (exemplo)', funcao: 'Amplificar e digitalizar o sinal de um sensor de umidade do solo.', descricao: 'A topografia reúne amplificador, conversor analógico-digital e referência de tensão. O amplificador fica no centro, com transistores em arranjo de centroide comum, e um anel de guarda o separa da parte digital.', aplicacoes: 'Sensores agrícolas de baixo consumo.', originalidade: 'Disposição do par diferencial e do anel de guarda compartilhado com a referência de tensão.', tecnologia: 'CMOS 180 nm (exemplo)', dimensoes: '14 µm × 6 µm (célula de exemplo)', blocos: [l({ bloco: 'Amplificador', funcao: 'Amplifica o sinal do sensor', proprio: 'Próprio' }), l({ bloco: 'Conversor A/D', funcao: 'Digitaliza o sinal', proprio: 'Próprio' })], camadas: [l({ num: '1', nome: 'Difusão', finalidade: 'Regiões ativas' }), l({ num: '10', nome: 'Metal 1', finalidade: 'Interconexões locais' })] }); }
    p.modo = tipo; p.registro[tipo] = r;
    return p;
}

// arquivos e pessoas dos exemplos: tudo fictício, gerado aqui
const CODIGO_EXEMPLO = `// Exemplo fictício: lâmina de irrigação, em milímetros
// umidades em % de volume; profundidade das raízes em cm
function laminaIrrigacao(capacidadeCampo, umidadeAtual, profundidade, eficiencia) {
  const deficit = Math.max(0, capacidadeCampo - umidadeAtual) / 100;
  return (deficit * profundidade * 10) / eficiencia;
}
console.log(laminaIrrigacao(30, 22, 40, 0.8).toFixed(1) + ' mm'); // 40.0 mm
`;
/** GDSII mínimo e válido: uma célula com retângulos nas camadas 1 (difusão) e 10 (metal 1). */
function gdsExemplo() {
    const b = [], i16 = n => [(n >> 8) & 255, n & 255], i32 = n => [(n >> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
    const rec = (tipo, dt, dados = []) => b.push(...i16(dados.length + 4), tipo, dt, ...dados);
    const nome = s => { const x = [...s].map(c => c.charCodeAt(0)); return x.length % 2 ? [...x, 0] : x; };
    const data = [2026, 9, 1, 0, 0, 0, 2026, 9, 1, 0, 0, 0].flatMap(i16);
    rec(0x00, 2, i16(600)); rec(0x01, 2, data); rec(0x02, 6, nome('EXEMPLO'));
    rec(0x03, 5, [0x3E, 0x41, 0x89, 0x37, 0x4B, 0xC6, 0xA7, 0xF0, 0x39, 0x44, 0xB8, 0x2F, 0xA0, 0x9B, 0x5A, 0x54]);   // 0,001 µm por unidade; 1 nm
    rec(0x05, 2, data); rec(0x06, 6, nome('SENSOR_EXEMPLO'));
    for (const [camada, x1, y1, x2, y2] of [[1, 0, 0, 4000, 2000], [1, 6000, 0, 10000, 2000], [10, 500, 500, 9500, 1500], [10, -2000, -2000, 12000, -1000], [10, -2000, 3000, 12000, 4000]]) {
        rec(0x08, 0); rec(0x0D, 2, i16(camada)); rec(0x0E, 2, i16(0));
        rec(0x10, 3, [x1, y1, x2, y1, x2, y2, x1, y2, x1, y1].flatMap(i32)); rec(0x11, 0);
    }
    rec(0x07, 0); rec(0x04, 0);
    return new Uint8Array(b);
}
const ARQ_EXEMPLO = {
    software: { nome: 'lamina-irrigacao-exemplo.js', bytes: () => new TextEncoder().encode(CODIGO_EXEMPLO) },
    topografia: { nome: 'sensor-exemplo.gds', bytes: gdsExemplo }
};
async function logoExemplo() {
    const c = document.createElement('canvas'); c.width = c.height = 1000;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1000);
    g.fillStyle = '#1f7a8c'; g.beginPath(); g.moveTo(500, 130); g.bezierCurveTo(600, 300, 690, 390, 690, 500); g.arc(500, 500, 190, 0, Math.PI); g.bezierCurveTo(310, 390, 400, 300, 500, 130); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 26; g.lineCap = 'round';
    for (const y of [480, 560]) { g.beginPath(); g.moveTo(390, y); g.bezierCurveTo(445, y - 50, 555, y + 50, 610, y); g.stroke(); }
    g.fillStyle = '#17404a'; g.font = '700 150px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Regavelo', 500, 870);
    return new Promise(ok => c.toBlob(ok, 'image/png'));
}
const PESSOAS_EXEMPLO = ['Docente Fictícia (exemplo)', 'Bolsista Fictício (exemplo)'];
/** Pessoas fictícias só existem enquanto o registro aberto é um exemplo; nunca se misturam com uma equipe já cadastrada. */
function ajustarPessoasExemplo(p) {
    const u = p.universidade, tem = u.inventores.some(i => PESSOAS_EXEMPLO.includes(i.nome));
    u.inventores = u.inventores.filter(i => !PESSOAS_EXEMPLO.includes(i.nome));
    if (tem) p.contexto.inventores = String(p.contexto.inventores || '').split('\n').filter(n => !PESSOAS_EXEMPLO.includes(n.trim())).join('\n');
    if (!ehRegistro(p) || !TIPOS_PI[p.modo].papel || !regAtual(p).exemplo || u.inventores.some(i => i.nome)) return;
    u.inventores = PESSOAS_EXEMPLO.map((nome, k) => Object.assign(inventorVazio(), { nome, cpf: '000.000.000-00', celular: '(00) 00000-0000', email: `exemplo${k + 1}@example.com`, endereco: 'Rua Fictícia, ' + (k + 1) + '00', cep: '00000-000', cidade: 'Pelotas', uf: 'RS', qualificacao: k ? 'Aluno Graduação' : 'Professor de Ensino Superior', notificante: !k, percentual: k ? '40' : '60' }));
}
/** Exemplo completo: textos, pessoas e o arquivo de cada registro. */
async function carregarExemploRegistro(p, tipo) {
    exemploRegistro(p, tipo);
    const r = p.registro[tipo], d = r.dados, arq = ARQ_EXEMPLO[tipo];
    r.exemplo = true;
    if (tipo === 'marca') {
        const im = await imagemParaMarca(await logoExemplo());
        d.imagem = await Imagens.guardar(im.blob); d.imagemInfo = `JPG de ${im.lado} × ${im.lado} px, 300 dpi, ${tamanhoLegivel(im.blob.size)}.`;
    } else {
        const by = arq.bytes();
        Object.assign(d, { arquivo: arq.nome, tamanho: by.length, hash: await sha512(by.buffer) });
        if (tipo === 'software') d.hashEm = hojeISO();
        else { const x = lerLayout(by.buffer); Object.assign(d, { formatoArq: x.formato, celulas: x.celulas.join(', ') }); }
    }
    ajustarPessoasExemplo(p);
    return p;
}

// ------------------------------------------------------------ ações
const DesfazerReg = {
    guardar(p) { try { localStorage.setItem(CHAVE_DESFAZER_REG, JSON.stringify({ modo: p.modo, r: regAtual(p) })); } catch (e) { /* sem espaço: segue sem desfazer */ } },
    ler() { try { return JSON.parse(localStorage.getItem(CHAVE_DESFAZER_REG) || 'null'); } catch (e) { return null; } },
    tem() { const x = this.ler(); return !!x && x.modo === App.p.modo; },
    limpar() { try { localStorage.removeItem(CHAVE_DESFAZER_REG); } catch (e) { /* ok */ } }
};
function escolherPasta() {
    return new Promise(ok => { const el = document.createElement('input'); el.type = 'file'; el.webkitdirectory = true; el.multiple = true; el.onchange = () => ok([...el.files]); el.click(); });
}
const ACOES_REG = {
    'modo'(el) { App.p.modo = el.dataset.v; ajustarPessoasExemplo(App.p); App.placar = null; mudou(); },
    'reg-linha'(el) {
        const c = todosCamposReg(App.p.modo).find(x => x.k === el.dataset.k), l = { id: uid() };
        for (const [k, , , op] of c.cols) l[k] = op ? op[0] : '';
        regAtual(App.p).dados[c.k].push(l); mudou();
    },
    'reg-prompt'() {
        if (palavras(regAtual(App.p).ideia) < 10 && !regAtual(App.p).rodadas.length) return avisar('Conte a ideia antes (10 palavras ou mais).', 'erro');
        copiarTexto(promptRegistro(App.p));
    },
    'reg-aplicar'(el) {
        const t = ($('#resposta-registro') || {}).value || '';
        if (!t.trim()) return avisar('Cole a resposta da IA antes.', 'erro');
        const copia = JSON.parse(JSON.stringify(regAtual(App.p)));
        try {
            const antes = { modo: App.p.modo, registro: { [App.p.modo]: copia } };
            const feito = aplicarRegistro(App.p, t, el.dataset.modo);
            DesfazerReg.guardar(antes); App.placar = null;
            avisar(feito.length ? `Preenchido: ${feito.slice(0, 6).join(', ')}${feito.length > 6 ? '…' : ''}` : 'Nada novo para preencher.', 'ok', 7000); mudou();
        } catch (e) { regAtual(App.p).dados = copia.dados; avisar('Não consegui ler: ' + e.message, 'erro', 8000); }
    },
    'reg-desfazer'() { const x = DesfazerReg.ler(); if (!x || !confirm('Voltar para antes da última aplicação da IA?')) return; App.p.registro[x.modo] = x.r; DesfazerReg.limpar(); App.placar = null; mudou(); },
    'reg-doc': async el => {
        const x = DOCS_REG[App.p.modo].find(y => y.id === el.dataset.doc);
        try { baixarArquivo(await docRegistro(App.p, x.id), nomeArquivoDoc(App.p, x)); } catch (e) { avisar('Erro ao gerar: ' + e.message, 'erro', 6000); }
    },
    'reg-imagem': async () => {
        const [a] = await escolherArquivo('image/*,.svg'); if (!a) return;
        try {
            const r = await imagemParaMarca(a), d = regAtual(App.p).dados;
            d.imagem = await Imagens.guardar(r.blob);
            d.imagemInfo = `JPG de ${r.lado} × ${r.lado} px, 300 dpi, ${tamanhoLegivel(r.blob.size)}.`;
            if (r.pequena) { d.imagemInfo += ' O original é pequeno e foi ampliado: use um arquivo maior ou SVG, se tiver.'; avisar('A imagem original é pequena e foi ampliada.', 'aviso', 6000); }
            mudou();
        } catch (e) { avisar('Erro na imagem: ' + e.message, 'erro', 6000); }
    },
    'reg-hash': async el => {
        const pasta = !!el.dataset.pasta;
        let arqs = pasta ? await escolherPasta() : await escolherArquivo('', true);
        if (pasta) arqs = arqs.filter(a => !/(^|\/)(\.git|node_modules)\//.test(a.webkitRelativePath));
        if (!arqs.length) return;
        try {
            const d = regAtual(App.p).dados;
            let blob = arqs[0], nome = arqs[0].name;
            if (arqs.length > 1 || pasta) {
                avisar('Compactando…');
                const z = new JSZip(), vistos = new Set();
                for (const a of arqs) { let n = a.webkitRelativePath || a.name; while (vistos.has(n)) n = '_' + n; vistos.add(n); z.file(n, await a.arrayBuffer()); }
                blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                nome = nomeSeguro(d.titulo || 'codigo-fonte') + '-codigo-fonte-' + hojeISO() + '.zip';
            }
            const h = await sha512(await blob.arrayBuffer());
            if (blob !== arqs[0]) baixarArquivo(blob, nome);
            Object.assign(d, { algoritmo: 'SHA-512', hash: h, arquivo: nome, tamanho: blob.size, hashEm: hojeISO() });
            avisar(blob !== arqs[0] ? `Hash pronto. Guarde o ZIP baixado (${nome}) sem alterar.` : 'Hash pronto. Guarde esse arquivo sem alterar.', 'ok', 8000); mudou();
        } catch (e) { avisar('Não consegui gerar o hash: ' + e.message, 'erro', 7000); }
    },
    'reg-hash-conferir': async () => {
        const [a] = await escolherArquivo(''); if (!a) return;
        try { const igual = (await sha512(await a.arrayBuffer())) === regAtual(App.p).dados.hash.toLowerCase(); avisar(igual ? 'Confere: é o arquivo do hash registrado.' : 'Não confere: este arquivo é diferente do que gerou o hash.', igual ? 'ok' : 'erro', 8000); }
        catch (e) { avisar('Não consegui conferir: ' + e.message, 'erro', 7000); }
    },
    'reg-gds': async () => {
        const [a] = await escolherArquivo('.gds,.gds2,.gdsii,.oas'); if (!a) return;
        try {
            const buf = await a.arrayBuffer(), x = lerLayout(buf), d = regAtual(App.p).dados;
            if (!x) return avisar('Este arquivo não é GDSII nem OASIS. O e-Chip não aceita outros formatos.', 'erro', 7000);
            Object.assign(d, { arquivo: a.name, tamanho: a.size, formatoArq: x.formato, celulas: x.celulas.slice(0, 12).join(', ') + (x.celulas.length > 12 ? ` e mais ${x.celulas.length - 12}` : ''), hash: window.crypto && crypto.subtle ? await sha512(buf) : '' });
            for (const n of x.camadas) if (!d.camadas.some(c => Number(c.num) === n)) d.camadas.push({ id: uid(), num: String(n), nome: '', finalidade: '' });
            avisar(`${x.formato} lido${x.camadas.length ? `: ${x.camadas.length} camada(s)` : ''}.`, 'ok', 5000); mudou();
        } catch (e) { avisar('Não consegui ler: ' + e.message, 'erro', 7000); }
    }
};
document.addEventListener('toggle', e => { const g = e.target.dataset && e.target.dataset.regGrupo; if (g) (App.regAbertos = App.regAbertos || {})[g] = e.target.open; }, true);
