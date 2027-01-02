/**
 * © 2026 Apoio à Escrita de Patentes — Inova Agro UFPel EMBRAPII. Todos os direitos reservados; copiar, reproduzir ou alterar exige autorização do autor (ver LICENSE).
 *
 * CLASSES COMPLETAS: busca em toda a IPC (em português) e na CPC (em inglês), no próprio navegador.
 * Dados (pasta dados/, ver dados/FONTES.md): IPC 2026.01 do INPI/OMPI (CC BY 4.0) e CPC 2027.01 (EPO/USPTO). A IPC é carregada inteira;
 * a CPC, uma subclasse por vez. Cada classe herda as palavras dos níveis acima dela, porque os subgrupos só dizem o que muda.
 */

'use strict';

/** Palavras do dia a dia → palavras usadas na classificação. */
const COTIDIANO = {
    'mede': 'medicao medicoes', 'medir': 'medicao medicoes', 'medindo': 'medicao medicoes', 'medidor': 'medicao medicoes', 'medida': 'medicao medicoes',
    'avisa': 'alarme sinalizacao', 'avisar': 'alarme sinalizacao', 'aviso': 'alarme sinalizacao', 'alerta': 'alarme sinalizacao', 'alertar': 'alarme sinalizacao',
    'apita': 'alarme sinalizacao', 'semear': 'semeadura semeadoras sementes', 'semeadora': 'semeadura semeadoras sementes', 'plantadeira': 'semeadura semeadoras sementes', 'plantar': 'semeadura semeadoras sementes',
    'semente': 'semeadura semeadoras sementes', 'sementes': 'semeadura semeadoras sementes', 'cova': 'sulcos covas semeadura', 'covas': 'sulcos covas semeadura', 'sulco': 'sulcos covas semeadura',
    'sulcos': 'sulcos covas semeadura', 'muda': 'mudas transplante', 'mudas': 'mudas transplante', 'transplantar': 'mudas transplante', 'mangueira': 'tubos mangueiras',
    'mangueiras': 'tubos mangueiras', 'cano': 'tubos mangueiras', 'canos': 'tubos mangueiras', 'regar': 'irrigacao rega', 'rega': 'irrigacao rega',
    'irrigar': 'irrigacao rega', 'irrigacao': 'irrigacao rega', 'gotejamento': 'irrigacao rega', 'trator': 'tratores agricolas', 'celular': 'telefones comunicacao sem_fio',
    'smartphone': 'telefones comunicacao sem_fio', 'aplicativo': 'programas processamento dados digitais', 'app': 'programas processamento dados digitais', 'software': 'programas processamento dados digitais', 'programa': 'programas processamento dados digitais',
    'wifi': 'redes comunicacao sem_fio transmissao', 'bluetooth': 'redes comunicacao sem_fio transmissao', 'internet': 'redes comunicacao sem_fio transmissao', 'sem_fio': 'redes comunicacao sem_fio transmissao', 'vento': 'vento motores eolicos',
    'eolico': 'vento motores eolicos', 'eolica': 'vento motores eolicos', 'turbina': 'turbinas motores', 'turbinas': 'turbinas motores', 'gerador': 'geradores',
    'geradores': 'geradores', 'energia_solar': 'solar fotovoltaicos coletores calor', 'luz_do_sol': 'solar fotovoltaicos coletores calor', 'placa_solar': 'solar fotovoltaicos coletores calor', 'placas_solares': 'solar fotovoltaicos coletores calor',
    'painel_solar': 'solar fotovoltaicos coletores calor', 'paineis_solares': 'solar fotovoltaicos coletores calor', 'calor_do_sol': 'solar fotovoltaicos coletores calor', 'bateria': 'baterias acumuladores', 'baterias': 'baterias acumuladores',
    'pilha': 'baterias acumuladores', 'carregador': 'carregar baterias', 'recarregar': 'carregar baterias', 'geladeira': 'refrigeradores refrigeracao frio', 'refrigerador': 'refrigeradores refrigeracao frio',
    'freezer': 'refrigeradores refrigeracao frio', 'secar': 'secagem secar secadores', 'secador': 'secagem secar secadores', 'secagem': 'secagem secar secadores', 'secadora': 'secagem secar secadores',
    'graos': 'cereais graos', 'grao': 'cereais graos', 'arroz': 'cereais graos', 'milho': 'cereais graos', 'soja': 'cereais graos',
    'trigo': 'cereais graos', 'silo': 'silos armazenamento', 'silos': 'silos armazenamento', 'armazenar': 'silos armazenamento', 'armazem': 'silos armazenamento',
    'lixo': 'refugo residuos rejeitos', 'residuo': 'refugo residuos rejeitos', 'residuos': 'refugo residuos rejeitos', 'sucata': 'refugo residuos rejeitos', 'reciclar': 'recuperacao refugo',
    'reciclado': 'recuperacao refugo', 'reciclada': 'recuperacao refugo', 'reciclagem': 'recuperacao refugo', 'esgoto': 'esgoto aguas residuais tratamento', 'agua_suja': 'esgoto aguas residuais tratamento',
    'efluente': 'esgoto aguas residuais tratamento', 'efluentes': 'esgoto aguas residuais tratamento', 'purificar': 'tratamento agua purificacao', 'purificador': 'tratamento agua purificacao', 'potavel': 'tratamento agua purificacao',
    'dessalinizar': 'tratamento agua purificacao', 'veneno': 'pulverizacao biocidas destruicao ervas', 'agrotoxico': 'pulverizacao biocidas destruicao ervas', 'agrotoxicos': 'pulverizacao biocidas destruicao ervas', 'defensivo': 'pulverizacao biocidas destruicao ervas',
    'herbicida': 'pulverizacao biocidas destruicao ervas', 'erva_daninha': 'destruicao vegetacao indesejavel nocivos insetos', 'ervas_daninhas': 'destruicao vegetacao indesejavel nocivos insetos', 'mato': 'destruicao vegetacao indesejavel nocivos insetos', 'praga': 'destruicao vegetacao indesejavel nocivos insetos',
    'pragas': 'destruicao vegetacao indesejavel nocivos insetos', 'inseticida': 'destruicao vegetacao indesejavel nocivos insetos', 'pulverizador': 'pulverizacao pulverizar atomizacao', 'pulverizar': 'pulverizacao pulverizar atomizacao', 'pulveriza': 'pulverizacao pulverizar atomizacao',
    'borrifar': 'pulverizacao pulverizar atomizacao', 'spray': 'pulverizacao pulverizar atomizacao', 'bico': 'bocais pulverizacao', 'bicos': 'bocais pulverizacao', 'cadeira_de_rodas': 'transporte pacientes invalidos cadeiras rodas',
    'remedio': 'preparacoes medicinais terapeutica compostos', 'remedios': 'preparacoes medicinais terapeutica compostos', 'medicamento': 'preparacoes medicinais terapeutica compostos', 'medicamentos': 'preparacoes medicinais terapeutica compostos', 'farmaco': 'preparacoes medicinais terapeutica compostos',
    'diabetes': 'terapeutica compostos_quimicos atividade disturbios', 'cancer': 'terapeutica compostos_quimicos atividade disturbios', 'hipertensao': 'terapeutica compostos_quimicos atividade disturbios', 'inflamacao': 'terapeutica compostos_quimicos atividade disturbios', 'extrato_de_planta': 'preparacoes medicinais plantas contendo',
    'extrato_de_plantas': 'preparacoes medicinais plantas contendo', 'planta_medicinal': 'preparacoes medicinais plantas contendo', 'vacina': 'antigenos anticorpos preparacoes medicinais', 'respirador': 'respiracao artificial traqueais introduzir corpo', 'ventilador_pulmonar': 'respiracao artificial traqueais introduzir corpo',
    'ventilacao_mecanica': 'respiracao artificial traqueais introduzir corpo', 'seringa': 'seringas introduzir corpo cateteres', 'injecao': 'seringas introduzir corpo cateteres', 'cateter': 'seringas introduzir corpo cateteres', 'soro': 'seringas introduzir corpo cateteres',
    'protese': 'proteses implantaveis', 'proteses': 'proteses implantaveis', 'cirurgia': 'instrumentos cirurgicos cirurgia', 'cirurgico': 'instrumentos cirurgicos cirurgia', 'cirurgica': 'instrumentos cirurgicos cirurgia',
    'bisturi': 'instrumentos cirurgicos cirurgia', 'exame': 'diagnostico medicao fins', 'diagnostico': 'diagnostico medicao fins', 'batimento': 'pulso cardiaca pressao sanguinea diagnostico', 'batimentos': 'pulso cardiaca pressao sanguinea diagnostico',
    'pressao_arterial': 'pulso cardiaca pressao sanguinea diagnostico', 'cardiaco': 'pulso cardiaca pressao sanguinea diagnostico', 'curativo': 'ataduras bandagens curativos', 'bandagem': 'ataduras bandagens curativos', 'vaca': 'gado criacao animais',
    'vacas': 'gado criacao animais', 'boi': 'gado criacao animais', 'gado': 'gado criacao animais', 'bezerro': 'gado criacao animais', 'porco': 'gado criacao animais',
    'porcos': 'gado criacao animais', 'suino': 'gado criacao animais', 'suinos': 'gado criacao animais', 'ovelha': 'gado criacao animais', 'ovelhas': 'gado criacao animais',
    'cavalo': 'gado criacao animais', 'leite': 'ordenha laticinios leite', 'ordenha': 'ordenha laticinios leite', 'ordenhadeira': 'ordenha laticinios leite', 'ordenhar': 'ordenha laticinios leite',
    'queijo': 'queijo laticinios leite', 'iogurte': 'queijo laticinios leite', 'manteiga': 'queijo laticinios leite', 'galinha': 'aves criacao ovos', 'galinhas': 'aves criacao ovos',
    'frango': 'aves criacao ovos', 'frangos': 'aves criacao ovos', 'ave': 'aves criacao ovos', 'aves': 'aves criacao ovos', 'ovo': 'aves criacao ovos',
    'ovos': 'aves criacao ovos', 'peixe': 'piscicultura peixes aquaticos', 'peixes': 'piscicultura peixes aquaticos', 'tanque_de_peixe': 'piscicultura peixes aquaticos', 'piscicultura': 'piscicultura peixes aquaticos',
    'camarao': 'piscicultura peixes aquaticos', 'racao': 'alimentos animais forragens produtos_alimenticios', 'racoes': 'alimentos animais forragens produtos_alimenticios', 'abelha': 'apicultura colmeias', 'abelhas': 'apicultura colmeias',
    'colmeia': 'apicultura colmeias', 'colmeias': 'apicultura colmeias', 'mel': 'apicultura colmeias', 'inseto': 'insetos', 'insetos': 'insetos',
    'cachorro': 'animais domesticos coleiras', 'gato': 'animais domesticos coleiras', 'pet': 'animais domesticos coleiras', 'coleira': 'animais domesticos coleiras', 'cerca': 'cercas',
    'cercas': 'cercas', 'camera': 'cameras imagens', 'cameras': 'cameras imagens', 'foto': 'imagem imagens reconhecimento analise', 'fotos': 'imagem imagens reconhecimento analise',
    'imagem': 'imagem imagens reconhecimento analise', 'imagens': 'imagem imagens reconhecimento analise', 'inteligencia_artificial': 'redes neurais aprendizagem reconhecimento', 'rede_neural': 'redes neurais aprendizagem reconhecimento', 'redes_neurais': 'redes neurais aprendizagem reconhecimento',
    'aprendizado_de_maquina': 'redes neurais aprendizagem reconhecimento', 'drone': 'aeronaves tripuladas', 'drones': 'aeronaves tripuladas', 'vant': 'aeronaves tripuladas', 'carro': 'veiculos',
    'carros': 'veiculos', 'automovel': 'veiculos', 'caminhao': 'veiculos', 'carro_eletrico': 'veiculos eletricos propulsao baterias', 'carros_eletricos': 'veiculos eletricos propulsao baterias',
    'veiculo_eletrico': 'veiculos eletricos propulsao baterias', 'moto': 'bicicletas ciclos motocicletas', 'motocicleta': 'bicicletas ciclos motocicletas', 'bicicleta': 'bicicletas ciclos motocicletas', 'bicicletas': 'bicicletas ciclos motocicletas',
    'bike': 'bicicletas ciclos motocicletas', 'pneu': 'pneus', 'pneus': 'pneus', 'freio': 'freios', 'freios': 'freios',
    'barco': 'navios embarcacoes', 'navio': 'navios embarcacoes', 'lancha': 'navios embarcacoes', 'porta': 'portas janelas', 'portas': 'portas janelas',
    'janela': 'portas janelas', 'janelas': 'portas janelas', 'tranca': 'fechaduras cadeados chaves', 'trancar': 'fechaduras cadeados chaves', 'fechadura': 'fechaduras cadeados chaves',
    'fechaduras': 'fechaduras cadeados chaves', 'cadeado': 'fechaduras cadeados chaves', 'destrancar': 'fechaduras cadeados chaves', 'chave_eletronica': 'registro entrada saida fechaduras', 'controle_de_acesso': 'registro entrada saida fechaduras',
    'balanca': 'pesagem balancas', 'pesar': 'pesagem balancas', 'peso': 'pesagem balancas', 'pesagem': 'pesagem balancas', 'cortar': 'corte cortar',
    'corte': 'corte cortar', 'cortador': 'corte cortar', 'faca': 'facas tesouras corte', 'tesoura': 'facas tesouras corte', 'furar': 'furacao perfuracao brocas',
    'furadeira': 'furacao perfuracao brocas', 'broca': 'furacao perfuracao brocas', 'soldar': 'soldagem solda', 'solda': 'soldagem solda', 'soldagem': 'soldagem solda',
    'impressora_3d': 'fabricacao aditiva', 'impressao_3d': 'fabricacao aditiva', 'manufatura_aditiva': 'fabricacao aditiva', 'concreto': 'concreto argamassas cimento moldagem', 'cimento': 'concreto argamassas cimento moldagem',
    'argamassa': 'concreto argamassas cimento moldagem', 'casa': 'edificios construcao paredes', 'casas': 'edificios construcao paredes', 'predio': 'edificios construcao paredes', 'predios': 'edificios construcao paredes',
    'parede': 'edificios construcao paredes', 'paredes': 'edificios construcao paredes', 'telhado': 'edificios construcao paredes', 'construcao': 'edificios construcao paredes', 'tijolo': 'tijolos blocos construcao',
    'bloco': 'tijolos blocos construcao', 'blocos': 'tijolos blocos construcao', 'telha': 'tijolos blocos construcao', 'colher': 'colheita colhedoras segadoras', 'colheita': 'colheita colhedoras segadoras',
    'colheitadeira': 'colheita colhedoras segadoras', 'colhedora': 'colheita colhedoras segadoras', 'debulhar': 'trilhar debulhar', 'trilhar': 'trilhar debulhar', 'peneira': 'peneiracao peneiras separacao solidos classificacao',
    'peneirar': 'peneiracao peneiras separacao solidos classificacao', 'peneiras': 'peneiracao peneiras separacao solidos classificacao', 'separar': 'separacao', 'separador': 'separacao', 'triturar': 'trituracao moagem moinhos',
    'moer': 'trituracao moagem moinhos', 'moinho': 'trituracao moagem moinhos', 'misturar': 'mistura misturadores', 'misturador': 'mistura misturadores', 'forno': 'fornos',
    'fornos': 'fornos', 'fogao': 'cozinha utensilios fogoes cozer', 'cozinhar': 'cozinha utensilios fogoes cozer', 'cozinha': 'cozinha utensilios fogoes cozer', 'panela': 'cozinha utensilios fogoes cozer',
    'cafe': 'cafe maquinas bebidas', 'cafeteira': 'cafe maquinas bebidas', 'suco': 'bebidas', 'bebida': 'bebidas', 'bebidas': 'bebidas',
    'cerveja': 'bebidas', 'vinho': 'bebidas', 'pao': 'panificacao massa farinha', 'bolo': 'panificacao massa farinha', 'biscoito': 'panificacao massa farinha',
    'chocolate': 'cacau chocolate confeitos sorvetes', 'doce': 'cacau chocolate confeitos sorvetes', 'sorvete': 'cacau chocolate confeitos sorvetes', 'roupa': 'vestuario roupas', 'roupas': 'vestuario roupas',
    'camisa': 'vestuario roupas', 'calca': 'vestuario roupas', 'sapato': 'calcados solas', 'sapatos': 'calcados solas', 'tenis': 'calcados solas',
    'calcado': 'calcados solas', 'palmilha': 'calcados solas', 'sola': 'calcados solas', 'chapeu': 'chapeus capacetes', 'capacete': 'chapeus capacetes',
    'mochila': 'bolsas malas bagagem', 'bolsa': 'bolsas malas bagagem', 'mala': 'bolsas malas bagagem', 'malas': 'bolsas malas bagagem', 'guarda-chuva': 'guarda-chuvas',
    'guarda-chuvas': 'guarda-chuvas', 'brinquedo': 'brinquedos', 'brinquedos': 'brinquedos', 'boneca': 'brinquedos', 'jogo': 'jogos',
    'jogos': 'jogos', 'videogame': 'jogos', 'academia': 'exercicios fisicos ginastica treinamento', 'exercicio': 'exercicios fisicos ginastica treinamento', 'musculacao': 'exercicios fisicos ginastica treinamento',
    'cadeira': 'cadeiras assentos sofas', 'sofa': 'cadeiras assentos sofas', 'poltrona': 'cadeiras assentos sofas', 'mesa': 'mesas armarios moveis', 'armario': 'mesas armarios moveis',
    'gaveta': 'mesas armarios moveis', 'cama': 'camas colchoes leitos', 'colchao': 'camas colchoes leitos', 'berco': 'camas colchoes leitos', 'vassoura': 'limpeza aspiradores',
    'aspirador': 'limpeza aspiradores', 'limpeza': 'limpeza aspiradores', 'lavar': 'lavagem lavadoras', 'lavadora': 'lavagem lavadoras', 'escova': 'escovas cerdas',
    'escovas': 'escovas cerdas', 'escova_de_dentes': 'escovas cerdas', 'dente': 'dentes odontologia', 'dentes': 'dentes odontologia', 'dentista': 'dentes odontologia',
    'dentario': 'dentes odontologia', 'cabelo': 'cabelo cabeleireiro', 'secador_de_cabelo': 'cabelo cabeleireiro', 'pentear': 'cabelo cabeleireiro', 'maquiagem': 'cosmeticos preparacoes toalete',
    'batom': 'cosmeticos preparacoes toalete', 'perfume': 'cosmeticos preparacoes toalete', 'shampoo': 'cosmeticos preparacoes toalete', 'creme': 'cosmeticos preparacoes toalete', 'cosmetico': 'cosmeticos preparacoes toalete',
    'sabao': 'detergentes sabao', 'detergente': 'detergentes sabao', 'oculos': 'oculos lentes', 'lente': 'oculos lentes', 'lentes': 'oculos lentes',
    'lampada': 'iluminacao luminosas lampadas', 'led': 'iluminacao luminosas lampadas', 'iluminacao': 'iluminacao luminosas lampadas', 'luminaria': 'iluminacao luminosas lampadas', 'ar_condicionado': 'condicionamento ar ventiladores',
    'ventilador': 'condicionamento ar ventiladores', 'climatizacao': 'condicionamento ar ventiladores', 'chuveiro': 'torneiras chuveiros instalacoes sanitarias', 'torneira': 'torneiras chuveiros instalacoes sanitarias', 'pia': 'torneiras chuveiros instalacoes sanitarias',
    'vaso_sanitario': 'torneiras chuveiros instalacoes sanitarias', 'valvula': 'valvulas', 'valvulas': 'valvulas', 'bomba': 'bombas', 'bombear': 'bombas',
    'elevador': 'elevadores guindastes', 'guindaste': 'elevadores guindastes', 'guincho': 'elevadores guindastes', 'esteira': 'transportadores correias', 'correia': 'transportadores correias',
    'transportadora': 'transportadores correias', 'transportador': 'transportadores correias', 'garrafa': 'embalagem recipientes garrafas', 'embalagem': 'embalagem recipientes garrafas', 'embalar': 'embalagem recipientes garrafas',
    'pote': 'embalagem recipientes garrafas', 'caixa': 'embalagem recipientes garrafas', 'tampa': 'embalagem recipientes garrafas', 'cola': 'adesivos colas', 'adesivo': 'adesivos colas',
    'colar': 'adesivos colas', 'tinta': 'tintas revestimento', 'pintar': 'tintas revestimento', 'verniz': 'tintas revestimento', 'plastico': 'polimeros plasticos macromoleculares',
    'plasticos': 'polimeros plasticos macromoleculares', 'polimero': 'polimeros plasticos macromoleculares', 'bioplastico': 'polimeros plasticos macromoleculares', 'borracha': 'borracha', 'madeira': 'madeira placas fibras aglomerados',
    'chapa_de_madeira': 'madeira placas fibras aglomerados', 'chapas_de_madeira': 'madeira placas fibras aglomerados', 'compensado': 'madeira placas fibras aglomerados', 'papel': 'papel', 'papelao': 'papel',
    'tecido': 'tecidos texteis', 'tecidos': 'tecidos texteis', 'fio': 'tecidos texteis', 'fios_de_tecido': 'tecidos texteis', 'vidro': 'vidro',
    'metal': 'ligas metais', 'aco': 'ligas metais', 'ferro': 'ligas metais', 'aluminio': 'ligas metais', 'adubo': 'fertilizantes adubos',
    'adubar': 'fertilizantes adubos', 'fertilizante': 'fertilizantes adubos', 'fertilizantes': 'fertilizantes adubos', 'compostagem': 'fertilizantes adubos', 'solo': 'solo',
    'terra': 'solo', 'umidade': 'umidade teor', 'impedancia': 'impedancia condutividade investigacao materiais meios eletricos', 'condutividade': 'impedancia condutividade investigacao materiais meios eletricos', 'temperatura': 'temperatura medicao',
    'termometro': 'temperatura medicao', 'vazao': 'vazao fluxo', 'fluxo': 'vazao fluxo', 'pressao': 'pressao', 'vibracao': 'vibracoes',
    'vibracoes': 'vibracoes', 'motor': 'motores maquinas', 'motores': 'motores maquinas', 'motor_eletrico': 'maquinas dinamoeletricas motores', 'motores_eletricos': 'maquinas dinamoeletricas motores',
    'transistor': 'amplificadores transistores semicondutores', 'transistores': 'amplificadores transistores semicondutores', 'amplificador': 'amplificadores transistores semicondutores', 'amplificadores': 'amplificadores transistores semicondutores', 'chip': 'semicondutores integrados',
    'circuito_integrado': 'semicondutores integrados', 'antena': 'antenas', 'antenas': 'antenas', 'radar': 'navegacao radio posicao determinacao', 'sonar': 'navegacao radio posicao determinacao',
    'gps': 'navegacao radio posicao determinacao', 'localizacao': 'navegacao radio posicao determinacao', 'robo': 'manipuladores robos', 'robos': 'manipuladores robos', 'braco_robotico': 'manipuladores robos',
    'microfone': 'microfones alto-falantes acustica', 'alto-falante': 'microfones alto-falantes acustica', 'som': 'microfones alto-falantes acustica', 'instrumento_musical': 'instrumentos musicais corda', 'violao': 'instrumentos musicais corda',
    'guitarra': 'instrumentos musicais corda', 'piano': 'instrumentos musicais corda', 'arma': 'armas', 'revolver': 'armas', 'municao': 'armas',
    'fogo': 'incendios combate', 'incendio': 'incendios combate', 'extintor': 'incendios combate', 'senha': 'seguranca protecao criptograficos', 'criptografia': 'seguranca protecao criptograficos',
    'seguranca_digital': 'seguranca protecao criptograficos', 'pagamento': 'pagamento comercio comerciais', 'banco': 'pagamento comercio comerciais', 'loja': 'pagamento comercio comerciais', 'venda': 'pagamento comercio comerciais',
    'ensinar': 'ensino educacionais demonstracao', 'ensino': 'ensino educacionais demonstracao', 'sala_de_aula': 'ensino educacionais demonstracao', 'braille': 'ensino educacionais demonstracao', 'bafometro': 'alcool etanol',
    'alcool': 'alcool etanol', 'etanol': 'alcool etanol', 'biogas': 'combustiveis gas fermentacao', 'biodigestor': 'combustiveis gas fermentacao', 'biodiesel': 'combustiveis gas fermentacao',
    'combustivel': 'combustiveis gas fermentacao', 'bacteria': 'microrganismos enzimas', 'bacterias': 'microrganismos enzimas', 'enzima': 'microrganismos enzimas', 'fungo': 'microrganismos enzimas',
    'microrganismo': 'microrganismos enzimas', 'dna': 'genetica acidos nucleicos mutacao', 'gene': 'genetica acidos nucleicos mutacao', 'transgenico': 'genetica acidos nucleicos mutacao', 'genetica': 'genetica acidos nucleicos mutacao',
    'poda': 'poda jardinagem ceifadeiras', 'podar': 'poda jardinagem ceifadeiras', 'jardim': 'poda jardinagem ceifadeiras', 'grama': 'poda jardinagem ceifadeiras', 'cortador_de_grama': 'poda jardinagem ceifadeiras',
    'estufa': 'estufas cultivo hidroponico horticultura', 'hidroponia': 'estufas cultivo hidroponico horticultura', 'horta': 'estufas cultivo hidroponico horticultura', 'fruta': 'frutas legumes descascar', 'frutas': 'frutas legumes descascar',
    'legume': 'frutas legumes descascar', 'legumes': 'frutas legumes descascar', 'descascar': 'frutas legumes descascar'
};
/** Genéricas demais para decidir uma classe (além das palavras vazias comuns). */
const FRACAS = new Set('aparelho aparelhos equipamento servico sozinho sozinha viagem colocar cima tem levar cabo consumo controle especialmente adaptado maquina maquinas sistema sistemas dispositivo dispositivos produto produtos processo processos metodo metodos meio meios novo nova hoje jeito coisa coisas gente pessoa pessoas vai vao fica ficar faz fazer feito usar usando serve melhor facil rapido barato custo problema ideia diferente diferencial quer precisa preciso dentro fora cima baixo sempre nunca quando assim entao porque qualquer algum alguma alguns muitas muitos nosso nossa dele dela deles tambem operador agricultor produtor usuario hora tempo dia ver saber parar parte partes lugar mao pequeno pequena grande simples tipo especial especiais geral particular caracterizado caracterizada compreende compreender compreendendo presente'.split(' '));

const Classes = {
    pronto: false, _p: null, cod: [], niv: [], tit: [], pai: [], tk: [], df: new Map(), pos: new Map(), subs: null, _cpc: {},
    base: (typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '').replace(/js\/classes\.js.*$/, 'dados/'),
    async _zip(nome) { const r = await fetch(this.base + nome); if (!r.ok) throw new Error(nome + ': ' + r.status); const z = await JSZip.loadAsync(await r.arrayBuffer()); return Object.values(z.files)[0].async('string'); },
    palavras(t) { return tokens(t).map(radical).filter(r => r.length > 2); },
    /** Lê "código<TAB>nível<TAB>título" e liga cada linha ao nível acima. */
    async montar(texto) {
        let k0 = 0; const pilha = [], N = { s: 0, c: 1, u: 2, m: 3 };
        for (const l of texto.split('\n')) {
            if (!l || l[0] === '#') continue;
            if (++k0 % 4000 === 0) await new Promise(r => setTimeout(r, 0));   // em partes: a tela continua respondendo
            const [c, k, t] = l.split('\t'), n = N[k] ?? 3 + Number(k), i = this.cod.length;
            pilha.length = n; let pai = -1; for (let j = n - 1; j >= 0 && pai < 0; j--) if (pilha[j] !== undefined) pai = pilha[j];
            pilha[n] = i;
            this.cod.push(c); this.niv.push(n); this.tit.push(t); this.pai.push(pai); this.pos.set(c, i);
            const ws = [...new Set(this.palavras(t))]; this.tk.push(ws);
            for (const w of ws) this.df.set(w, (this.df.get(w) || 0) + 1);
        }
        this.pronto = true;
    },
    carregar() { return this._p || (this._p = this._zip('ipc-pt.zip').then(t => this.montar(t)).then(() => true).catch(e => { this._p = null; throw e; })); },
    titulo(c) { const i = this.pos.get(c); return i === undefined ? '' : this.tit[i]; },
    /** Títulos do nível mais alto (grupo principal) até a classe. */
    caminho(c) { const out = []; for (let i = this.pos.get(c); i !== undefined && i >= 0 && this.niv[i] >= 3; i = this.pai[i]) out.unshift(this.tit[i]); return out; },
    /** Palavras da consulta com peso: [[texto, peso]] → Map(radical → peso). O começo do texto costuma dizer o que é a invenção e pesa mais. */
    consulta(partes) {
        const q = new Map(); q.orig = new Map();
        let de = ''; const add = (w, v) => { const r = radical(w); if (r.length < 3) return; q.set(r, Math.max(q.get(r) || 0, v)); if (!q.orig.has(r)) q.orig.set(r, de); };
        for (const [t, peso] of partes) {
            const ws = tokens(t || ''), junto = ' ' + ws.join(' ') + ' ';
            for (const [k, v] of Object.entries(COTIDIANO)) if (k.includes('_') && junto.includes(' ' + k.replace(/_/g, ' ') + ' ')) { de = k.replace(/_/g, ' '); v.replace(/_/g, ' ').split(' ').forEach(x => add(x, peso * 1.5)); }
            let pos = 0;
            for (const w of ws) { if (FRACAS.has(w)) continue; const p = peso * (pos < 2 ? 1.9 : pos < 5 ? 1.35 : 1); pos++; de = w; add(w, p); if (COTIDIANO[w]) COTIDIANO[w].replace(/_/g, ' ').split(' ').forEach(x => add(x, p * 0.9)); }
        }
        return q;
    },
    /** Índice por subclasse: quantas vezes cada palavra aparece nos títulos dela (títulos de cima contam mais). */
    indexarSubs() {
        const S = this.subs = new Map(); this.dfSub = new Map();
        for (let i = 0; i < this.cod.length; i++) {
            const n = this.niv[i]; if (n < 2) continue;
            const c = this.cod[i].slice(0, 4); let s = S.get(c); if (!s) S.set(c, s = { tf: new Map(), tam: 0 });
            const v = n === 2 ? 12 : n === 3 ? 2.5 : 1;
            for (const w of this.tk[i]) { s.tf.set(w, (s.tf.get(w) || 0) + v); s.tam += v; }
        }
        for (const e of (typeof IPC_CATALOGO !== 'undefined' ? IPC_CATALOGO : [])) { const s = S.get(e[0].slice(0, 4)); if (s) for (const w of new Set(this.palavras(e[2].replace(/_/g, ' ')))) { s.tf.set(w, (s.tf.get(w) || 0) + 4); s.tam += 4; } }
        let tot = 0; for (const s of S.values()) { tot += s.tam; for (const w of s.tf.keys()) this.dfSub.set(w, (this.dfSub.get(w) || 0) + 1); }
        this.tamMedio = tot / S.size;
    },
    /** Nota de cada subclasse (BM25 sobre o conjunto dos títulos). */
    notasSubs(q) {
        const out = new Map(), N = this.subs.size;
        for (const [c, s] of this.subs) {
            let t = 0, k = 0;
            for (const [w, p] of q) { const f = s.tf.get(w); if (!f) continue; const d = this.dfSub.get(w), idf = Math.log(1 + (N - d + 0.5) / (d + 0.5)); t += p * idf * f * 2.6 / (f + 1.6 * (0.45 + 0.55 * s.tam / this.tamMedio)); k++; }
            if (t) out.set(c, t * (1 + 0.06 * (k - 1)));
        }
        return out;
    },
    /** Melhores classes: primeiro as subclasses que mais se parecem com o texto; dentro delas, os grupos que casam melhor. */
    buscar(partes, max = 10, reforco = new Map()) {   // reforco: subclasse ou grupo → acréscimo (0,4 = +40%)
        const q = this.consulta(partes); if (!this.pronto || !q.size) return [];
        if (!this.subs) this.indexarSubs();
        const ns = [...this.notasSubs(q)].map(([c, v]) => [c, v * (1 + (reforco.get(c) || 0))]).sort((a, b) => b[1] - a[1]).slice(0, 12); if (!ns.length) return [];
        const topo = ns[0][1], N = this.cod.length, cand = [];
        for (const [sub, nsub] of ns) {
            const ini = this.pos.get(sub), ach = new Map(); let melhor = [];
            for (let i = ini + 1; i < N && this.cod[i].startsWith(sub); i++) {
                const pai = this.pai[i], m = new Map(); if (ach.has(pai)) for (const [w, v] of ach.get(pai)) m.set(w, v * 0.8);
                let prop = 0; for (const w of this.tk[i]) { const p = q.get(w); if (p) { prop++; m.set(w, Math.max(m.get(w) || 0, p * Math.log(1 + N / this.df.get(w)))); } }
                if (!m.size) continue; ach.set(i, m);
                let s = 0; for (const v of m.values()) s += v;
                s *= (1 + 0.25 * (m.size - 1)) * (prop ? 1 / (1 + 0.03 * Math.max(0, this.tk[i].length - 4)) : 0.55) * (1 + (reforco.get(this.cod[i]) || 0));
                melhor.push([s, i, [...m.keys()]]);
            }
            melhor.sort((a, b) => b[0] - a[0]);
            const g = {}, sel = []; for (const x of melhor) { const k = this.cod[x[1]].split('/')[0]; if ((g[k] || 0) >= 2) continue; g[k] = (g[k] || 0) + 1; sel.push(x); if (sel.length === 3) break; }
            if (!sel.length) cand.push({ codigo: sub, titulo: this.titulo(sub), pts: nsub * 0.8, motivos: [] });
            sel.forEach(([s, i, w], k) => cand.push({ codigo: this.cod[i], titulo: this.caminho(this.cod[i]).slice(-2).join(' › '), pts: nsub * (1 - 0.16 * k) * (0.75 + 0.25 * s / sel[0][0]), motivos: [...new Set(w.map(x => q.orig.get(x)))].slice(0, 6) }));
        }
        cand.sort((a, b) => b.pts - a.pts);
        return cand.slice(0, max).map(r => Object.assign(r, { nota: Math.max(5, Math.round(100 * r.pts / cand[0].pts)) }));
    },
    /** CPC de uma subclasse: [{ c, n, t }] em inglês (null se a subclasse não existe). */
    cpc(sub) {
        return this._cpc[sub] || (this._cpc[sub] = this._zip('cpc/' + sub + '.zip').then(t => t.split('\n').filter(Boolean).map(l => { const [c, n, x] = l.split('\t'); return { c, n: Number(n), t: x }; })).catch(e => { if (!/: 404$/.test(e.message)) delete this._cpc[sub]; return null; }));
    },
    /** Procura por código ou palavras em toda a IPC e, com código ou subclasse, também na CPC. */
    async procurar(texto, max = 20) {
        await this.carregar();
        const m = String(texto).toUpperCase().trim().match(/^([A-HY]\d\d[A-Z])\s*(\d{1,4}(?:\/\d*)?)?$/);
        if (!m) return this.buscar([[texto, 1]], max);
        const ini = m[1] + (m[2] ? ' ' + m[2] : ''), vis = new Set(), out = [];
        for (let i = this.pos.get(m[1]) ?? this.cod.length; i < this.cod.length && this.cod[i].startsWith(m[1]); i++) if (this.cod[i].startsWith(ini) && this.niv[i] >= (m[2] ? 3 : 2)) { if (!m[2] && this.niv[i] > 3) continue; vis.add(this.cod[i]); out.push({ codigo: this.cod[i], titulo: this.tit[i] }); }
        const cima = [];
        for (const x of (await this.cpc(m[1])) || []) { cima.length = x.n; cima[x.n] = this.titulo(x.c) || x.t.replace(/[{}]/g, ''); if (!vis.has(x.c) && x.c.startsWith(ini) && (m[2] || x.n === 0)) out.push({ codigo: x.c, titulo: cima.filter(Boolean).slice(-2).join(' › '), cpc: true }); }
        out.sort((a, b) => a.codigo.localeCompare(b.codigo, 'en', { numeric: true }));
        return out.slice(0, 80);
    },
    /** Subgrupos só da CPC, dentro das subclasses dadas, que casam com os termos em inglês. */
    async refinarCPC(subs, termosEn, max = 6) {
        const q = new Set(termosEn.flatMap(t => semAcento(t).split(/[^a-z0-9]+/)).filter(w => w.length > 2 && !STOP.has(w)).map(radical)), out = [];
        if (!q.size) return [];
        for (const s of subs) {
            const pilha = [], cimaT = [];
            for (const x of (await this.cpc(s)) || []) {
                cimaT.length = x.n; cimaT[x.n] = this.titulo(x.c) || x.t.replace(/[{}]/g, '');
                const ach = new Set((semAcento(x.t).match(/[a-z0-9]+/g) || []).map(radical).filter(w => q.has(w)));
                pilha.length = x.n; const cima = new Set(pilha.flatMap(v => (v ? [...v] : []))); pilha[x.n] = ach;
                if (this.pos.has(x.c) || !ach.size) continue;
                const todos = new Set([...ach, ...cima]); out.push({ codigo: x.c, titulo: cimaT.filter(Boolean).slice(-2).join(' › '), cpc: true, pts: ach.size * 2 + todos.size });
            }
        }
        return out.sort((a, b) => b.pts - a.pts).slice(0, max);
    },
    /** Códigos que não existem na IPC nem na CPC. Sem internet não acusa ninguém. */
    async inexistentes(cods) {
        try { await this.carregar(); } catch (e) { return []; }
        const out = [];
        for (const c of cods) { if (this.pos.has(c)) continue; const l = await this.cpc(c.slice(0, 4)); if (l === null ? !!this._cpc[c.slice(0, 4)] : !(c.length === 4 || l.some(x => x.c === c))) out.push(c); }
        return out;
    }
};
