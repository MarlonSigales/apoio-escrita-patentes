/* © 2026 Marlon Soares Sigales (ver LICENSE). O que a versão atualizada recolhe neste aplicativo. */
(() => {
  "use strict";
  VersaoNova.iniciar({
    id: "patentes", padrao: true, chave: ".link-central", chaveAntes: true, raiz: "#app", depoisDe: ".page-titulo", tela: () => (document.body.dataset.guiado === "1" && /^#?\/?(inicio)?$/.test(location.hash) ? "guiado" : location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "inicio"),
    fixo: ["#xp-topo"],
    menu: { nav: "#sidebar-nav", links: ".sidebar-link", grupo: ".sidebar-grupo", opcionais: [/fontes/, /deposito/, /acompanhe/] },
    telas: {
      inicio: { frase: "<b>Escolha o que proteger.</b> Na dúvida, veja o exemplo.", blocos: [/^Medalhas/, /^O caminho/, /^Importar o pedido já feito/] },
      ficha: { frase: "<b>O que você inventou?</b> Responda aqui primeiro: os outros textos nascem desta tela." },
      resumo: { frase: "<b>Confira o resumo.</b> Ele já vem rascunhado." }, reivindicacoes: { frase: "<b>O que você quer proteger?</b> Confira as reivindicações rascunhadas." },
      buscas: { frase: "<b>Já existe algo parecido?</b> Gere o prompt, peça a busca e cole o retorno." }, desenhos: { frase: "<b>Mostre a invenção.</b> Um desenho com as peças numeradas já basta para começar." },
      relatorio: { frase: "<b>Descreva a invenção por inteiro.</b> O rascunho vem das telas anteriores.", blocos: [/^Melhorar o relatório/] },
      registro: { frase: "<b>Confira os dados.</b> O que tem * é obrigatório." }, "registro-fim": { frase: "<b>Veja o que falta e baixe os documentos.</b>" },
      inventores: { frase: "<b>Quem criou, e com que participação?</b> A soma precisa dar 100%." }, revisao: { frase: "<b>O que ainda falta?</b> Clique em cada item para corrigir." }, entrega: { frase: "<b>Baixe os 8 documentos.</b>" }
    }
  });
})();
