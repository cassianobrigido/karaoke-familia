// Falas do Reinaldo. Edite à vontade! {nome} vira o nome de quem joga (some quando a pessoa joga sem nome).
QUIZ.falas = {
  // tela de início
  boasVindas: [
    'Muito bem, família! Vamos descobrir quem realmente sabe das coisas por aqui!',
    'Preparem-se, porque hoje não tem Google que salve!',
    'Boa noite, auditório! Eu sou o Reinaldo e hoje ninguém sai daqui sem passar vergonha!',
    'Chegou a hora de provar que aquele ar de sabichão tem fundamento!',
  ],
  quemJoga: ['Quem é o corajoso da vez?', 'Quem vem para a cadeira quente?', 'Pode vir! Eu não mordo. Só faço pergunta.'],
  temas: ['Escolha seu tema. Depois não vale reclamar!', 'Qual é a sua especialidade?', 'Vai no que você sabe ou encara a SURPRESA?'],
  // apresentação das perguntas
  comeco: ['Valendo! Primeira pergunta, só para aquecer!', 'Começou! Essa é para não assustar ninguém.', 'Vamos lá, {nome}! Essa até eu sei!'],
  pergunta: ['Presta atenção nessa!', 'Lá vem mais uma!', 'Pensa com calma, {nome}!', 'Essa eu quero ver!', 'Silêncio no auditório!', 'Sem olhar para o lado, hein?', 'Sem soprar, família!'],
  alto: ['Agora a brincadeira ficou séria!', 'Chegamos longe! Será que alguém consegue chegar ao topo?', 'Daqui para cima, o ar é mais raro!', 'Estou até arrumando os óculos para essa!', 'Já pode ligar para a família inteira vir ver!'],
  final: ['Última pergunta! É agora que descobrimos quem manda nessa família!', 'O desafio final! Respira fundo, {nome}!'],
  // enquanto revela a resposta
  suspense: ['Será?', 'Tem certeza?', 'Olha lá, hein...', 'Vamos ver...', 'Meu coração não aguenta!'],
  acerto: [
    'Boa! Essa foi de primeira!',
    'Olha só! Temos um especialista na família!',
    'Mandou muito bem! Vamos dificultar um pouquinho!',
    'Certa resposta! Eu também sabia, claro.',
    'É isso aí, {nome}! Que cabeça!',
    'Acertou! E eu achando que era só pose!',
    'Que beleza! Até arrepiou minha barriga!',
    'Certíssimo! Alguém andou estudando escondido!',
    'Na mosca! O auditório vai à loucura!',
    'Acertou! Vai com calma que assim acaba meu programa!',
  ],
  acertoAlto: ['Que isso, {nome}?! Você engoliu uma enciclopédia?', 'Impressionante! Já estou ficando com medo!', 'Acertou essa?! Eu precisei ler a ficha duas vezes!', 'Gênio! E é da nossa família!'],
  erro: [
    'Ih, rapaz... essa passou longe!',
    'Não foi dessa vez! Mas valeu pela tentativa!',
    'Essa era complicada, vou dar um desconto!',
    'Ai, minha nossa! Nem o ventilador concordou!',
    'Errou com tanta confiança que eu quase acreditei!',
    'Foi quase! Quer dizer, não foi, mas eu sou educado.',
    'Passou perto... de outra pergunta!',
    'Calma, {nome}! Ninguém viu. Só a família toda.',
  ],
  // competição: {nome} é quem joga agora, quem rouba ou quem venceu
  disputaComeco: ['Que comece a briga! No bom sentido. {nome}, é com você!', 'Hoje alguém sai daqui sem sobremesa! {nome} abre os trabalhos!', 'Família unida até a primeira pergunta! Valendo, {nome}!'],
  vez: ['Sua vez, {nome}!', '{nome}, chegou a sua hora de brilhar!', 'Passa o controle para {nome}!', 'Quero ver agora, {nome}!', '{nome}, sem pedir ajuda, hein?', 'Olhos na tela, {nome}!'],
  rodada: ['Nova rodada! {nome} começa!', 'Subiu o nível! É com você, {nome}!', 'Vamos dificultar um pouquinho! Vai, {nome}!'],
  rodadaFinal: ['Rodada final! Ainda dá para virar! Vai, {nome}!', 'É tudo ou nada, família! {nome} começa!'],
  roubo: ['Errou! Olha a chance de roubar, {nome}!', 'Ih, passou longe! {nome}, quer esses pontos?', 'Essa sobrou! Aproveita, {nome}!', 'Vacilou, perdeu! É com você, {nome}!'],
  roubou: ['Pega ladrão! {nome} levou os pontos!', 'Que roubo bonito, {nome}!', '{nome} não perdoa nem a família!', 'Roubou na cara dura! Boa, {nome}!'],
  ninguem: ['Ninguém? Nem com ajuda? Ai, minha nossa!', 'Os dois erraram! Isso é que é família unida!', 'Nem um, nem outro! Vou fingir que não vi.', 'Roubou uma pergunta e não soube usar!'],
  desempate: ['Empatou! Agora é no detalhe. Vai, {nome}!', 'Desempate! Sem tremer, {nome}!'],
  vencedor: ['{nome} manda nessa família! Pelo menos até a revanche!', 'Vitória de {nome}! O controle da TV é seu por uma semana!', '{nome} passou o carro! Alguém pede revanche?'],
  apertado: ['Foi por pouco! Mas {nome} levou essa! Revanche já!', 'Que sufoco! {nome} ganhou no apagar das luzes!'],
  empate: ['Deu empate! {nome} dividem o trono. Vai ter que ter revanche!', 'Ninguém quis perder! {nome} vencem juntos!'],
  // encerramento, pela quantidade de acertos
  fim: {
    nada: ['{nome}, a cadeira nem esquentou! Volta aqui que essa não valeu!', 'Foi tão rápido que eu nem terminei meu café. Pede revanche!'],
    pouco: ['Começou bem e escorregou na casca de banana. Bora de novo?', 'Deu para o gasto! Mas a família merece uma revanche.', 'Já é mais do que eu acertei no ensaio!'],
    medio: ['Mandou bem, {nome}! Metade do caminho não é para qualquer um. Quem encara?', 'Respeitável! Já pode dar palpite no almoço de domingo.', 'Bonito! Agora chama alguém da família para tentar passar.'],
    muito: ['Que campanha, {nome}! Faltou só um tiquinho para o topo!', 'Impressionante! Já pode sentar na cabeceira da mesa!', 'Quase lá! Se eu fosse você, pedia revanche agora mesmo!'],
    campeao: ['É CAMPEÃO! {nome} zerou o Quiz e agora manda nessa família!', 'Dez de dez! Pode pegar meu microfone, {nome}: o programa é seu!'],
  },
};
