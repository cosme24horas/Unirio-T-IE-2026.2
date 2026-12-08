export interface QuizQuestion {
  id: string;
  concept: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
}

export interface StudySection {
  id: string;
  title: string;
  summary: string;
  keyPoints: string[];
}

export const RAFT_TOPIC_ID = 'raft-consensus-v1';
export const RAFT_TOPIC_TITLE = 'Algoritmos de Consenso Distribuído: Protocolo Raft';
export const STUDY_DURATION_MS = 45 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const RAFT_REFERENCE_MATERIAL: StudySection[] = [
  {
    id: 'roles',
    title: '01. Papéis dos Nós e Termos (Terms)',
    summary:
      'Em um cluster Raft, cada servidor encontra-se em um de três estados: Leader, Follower ou Candidate. O tempo lógico é dividido em termos numerados sequencialmente.',
    keyPoints: [
      'Apenas um Leader ativo processa requisições de clientes em um dado termo.',
      'Followers são passivos: respondem a RPCs de Leaders e Candidates sem iniciar solicitações.',
      'Se um nó recebe um RPC com número de termo maior, atualiza seu termo e reverte para Follower.',
    ],
  },
  {
    id: 'election',
    title: '02. Eleição de Líder e Randomized Election Timeout',
    summary:
      'A detecção de falha do líder ocorre via heartbeats periódicos. Quando um Follower não recebe comunicação dentro do seu Election Timeout, inicia uma eleição.',
    keyPoints: [
      'Cada nó sorteia um Election Timeout aleatório (tipicamente entre 150ms e 300ms) para evitar empates simultâneos (split votes).',
      'Ao expirar, incrementa o termo atual, muda para Candidate, vota em si mesmo e envia RequestVote RPCs.',
      'Um Candidate vence ao obter votos da maioria absoluta (quórum: floor(N/2) + 1) do cluster.',
    ],
  },
  {
    id: 'replication',
    title: '03. Replicação de Log e Commit Index',
    summary:
      'Toda alteração de estado é registrada como entrada no log replicado antes de ser aplicada à máquina de estados local.',
    keyPoints: [
      'O Leader envia AppendEntries RPC contendo a nova entrada e metadados de índice/termo da entrada anterior (Log Matching).',
      'Uma entrada é considerada committed assim que o Leader confirma replicação na maioria dos nós.',
      'Após o commit, o Leader aplica a entrada à sua máquina de estados e notifica os Followers nos próximos heartbeats.',
    ],
  },
  {
    id: 'safety',
    title: '04. Segurança de Eleição e Consistência em Partições',
    summary:
      'O Raft garante que nenhum líder eleito deixe de conter todas as entradas já confirmadas (committed) em termos anteriores.',
    keyPoints: [
      'Durante RequestVote, um nó nega voto se o log do Candidate estiver menos atualizado (menor termo final ou menor índice no mesmo termo).',
      'Em partições de rede (split-brain), apenas a partição com maioria consegue eleger líder ou confirmar novas entradas.',
      'A partição minoritária não atinge quórum e permanece impedida de commitar leituras/escritas inconsistentes.',
    ],
  },
];

export const PRE_TEST_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pre-1',
    concept: 'Objetivo do Consenso',
    prompt: 'Qual problema central um algoritmo de consenso distribuído como o Raft resolve em um cluster de servidores?',
    options: [
      'Compressão de pacotes TCP para reduzir uso de banda.',
      'Manter um log de operações replicado e consistente mesmo diante de falhas de nós.',
      'Balancear requisições HTTP apenas entre servidores sem estado.',
      'Criptografar chaves simétricas entre clientes finais.',
    ],
    correctIndex: 1,
  },
  {
    id: 'pre-2',
    concept: 'Papéis no Raft',
    prompt: 'Em operação normal (sem falhas ou eleições em andamento), quais estados de servidor coexistem em um cluster Raft saudável?',
    options: [
      'Apenas um Leader e os demais nós como Followers.',
      'Múltiplos Leaders ativos escrevendo em paralelo no mesmo termo.',
      'Todos os nós permanecem em estado Candidate continuamente.',
      'Apenas Followers sincronizando via broadcast sem líder.',
    ],
    correctIndex: 0,
  },
  {
    id: 'pre-3',
    concept: 'Detecção de Falha do Líder',
    prompt: 'Como um Follower percebe que o Leader atual provavelmente falhou ou ficou inacessível na rede?',
    options: [
      'Quando o sistema operacional reinicia o processo local.',
      'Quando o Election Timeout expira sem receber heartbeats (AppendEntries) do Leader.',
      'Quando um cliente envia duas requisições idênticas.',
      'Quando o uso de CPU do cluster ultrapassa 80%.',
    ],
    correctIndex: 1,
  },
  {
    id: 'pre-4',
    concept: 'Quórum de Maioria',
    prompt: 'Em um cluster Raft com 5 servidores, quantos nós precisam concordar (incluindo o próprio proponente) para formar quórum de maioria?',
    options: ['2 nós', '3 nós', '4 nós', '5 nós'],
    correctIndex: 1,
  },
  {
    id: 'pre-5',
    concept: 'Termos Lógicos',
    prompt: 'Qual é a função principal do número de "termo" (term) anexado às mensagens RPC do Raft?',
    options: [
      'Medir a latência física em milissegundos entre datacenters.',
      'Atuar como relógio lógico para detectar líderes obsoletos e ordenar eleições.',
      'Limitar o tamanho máximo em bytes de cada entrada do log.',
      'Definir a senha de autenticação entre nós.',
    ],
    correctIndex: 1,
  },
];

export const POST_0D_QUESTIONS: QuizQuestion[] = [
  {
    id: 'p0-1',
    concept: 'Randomized Election Timeout',
    prompt: 'Por que o Raft utiliza timeouts de eleição aleatórios (ex.: 150ms–300ms) em vez de um valor fixo igual para todos os nós?',
    options: [
      'Para reduzir o consumo de energia da CPU dos Followers.',
      'Para minimizar a probabilidade de múltiplos nós iniciarem eleições no mesmo instante e empatarem.',
      'Para garantir que o nó com menor endereço IP sempre vença.',
      'Para dispensar a necessidade de contagem de maioria.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p0-2',
    concept: 'Split Vote',
    prompt: 'Se dois Candidates empatarem em uma eleição e nenhum atingir maioria dentro do termo atual, o que o protocolo Raft determina?',
    options: [
      'O nó com maior ID assume a liderança sem nova votação.',
      'O cluster trava permanentemente até intervenção manual.',
      'Os timeouts expiram novamente, o termo é incrementado e uma nova eleição começa.',
      'Os dois Candidates atuam juntos como co-líderes.',
    ],
    correctIndex: 2,
  },
  {
    id: 'p0-3',
    concept: 'Unicidade do Voto por Termo',
    prompt: 'Em um mesmo termo, a quantos Candidates diferentes um mesmo Follower pode conceder seu voto?',
    options: [
      'No máximo um voto por termo (first-come, first-served, sujeito à atualização do log).',
      'A quantos Candidates solicitarem antes do próximo heartbeat.',
      'Apenas dois votos, caso ocorra split vote.',
      'Nenhum, pois Followers não votam.',
    ],
    correctIndex: 0,
  },
  {
    id: 'p0-4',
    concept: 'Descoberta de Termo Superior',
    prompt: 'Um antigo Leader isolado retorna à rede enviando heartbeats com Termo 4, mas o cluster já está no Termo 7. O que ocorre?',
    options: [
      'Os nós ignoram o Termo 7 e voltam para o Termo 4.',
      'Ao receber resposta com Termo 7, o antigo Leader atualiza seu termo e reverte imediatamente para Follower.',
      'O cluster entra em modo somente leitura para sempre.',
      'As entradas do Termo 7 são descartadas.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p0-5',
    concept: 'Momento do Commit',
    prompt: 'Quando o Leader considera uma nova entrada de log segura para ser marcada como committed?',
    options: [
      'Imediatamente após gravá-la em seu próprio disco local.',
      'Após enviá-la pela rede, mesmo sem aguardar confirmações.',
      'Quando a maioria dos servidores (quórum) confirma a gravação da entrada no termo atual.',
      'Somente quando 100% dos nós do cluster confirmam.',
    ],
    correctIndex: 2,
  },
  {
    id: 'p0-6',
    concept: 'Restrição de Eleição (Log Completeness)',
    prompt: 'Em que situação um nó deve negar o voto a um Candidate que solicita RequestVote com termo válido?',
    options: [
      'Quando o log do Candidate está menos atualizado que o log do próprio votante.',
      'Quando o Candidate teve maior tempo de atividade (uptime).',
      'Sempre que o votante já tiver recebido um heartbeat na última hora.',
      'Quando o cluster possui número ímpar de nós.',
    ],
    correctIndex: 0,
  },
  {
    id: 'p0-7',
    concept: 'Partição de Rede (Minoria vs Maioria)',
    prompt: 'Um cluster de 5 nós sofre partição deixando 2 nós (incluindo o antigo Leader) isolados dos outros 3. O que acontece com novas escritas enviadas ao antigo Leader?',
    options: [
      'São confirmadas normalmente nos 2 nós isolados.',
      'Não atingem maioria (3 nós), portanto nunca são committed na partição minoritária.',
      'São automaticamente redirecionadas sem comunicação de rede.',
      'Corrompem o termo dos 3 nós da outra partição.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p0-8',
    concept: 'Log Matching Property',
    prompt: 'Como o AppendEntries RPC garante consistência incremental caso um Follower tenha perdido mensagens anteriores?',
    options: [
      'Envia o banco de dados inteiro compactado em todo heartbeat.',
      'Verifica prevLogIndex e prevLogTerm; se divergirem, o Leader recua o índice até alinhar o log.',
      'Apaga o log inteiro do Follower a cada eleição.',
      'Solicita ao cliente que reenvie todo o histórico desde o início.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p0-9',
    concept: 'Aplicação à Máquina de Estados',
    prompt: 'Qual é a diferença entre uma entrada "apendada no log" e uma entrada "aplicada à máquina de estados"?',
    options: [
      'Nenhuma: ambas acontecem antes do envio do AppendEntries.',
      'A entrada é primeiro replicada no log e só é aplicada à máquina de estados após tornar-se committed.',
      'Entradas aplicadas não precisam existir no log.',
      'Somente Followers aplicam entradas; o Leader nunca aplica.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p0-10',
    concept: 'Trade-off de Tolerância a Falhas',
    prompt: 'Para tolerar até F falhas de parada (crash failures) mantendo quórum, quantos servidores no mínimo o cluster Raft precisa ter?',
    options: ['F + 1 servidores', '2F servidores', '2F + 1 servidores', '3F servidores'],
    correctIndex: 2,
  },
];

export const POST_7D_QUESTIONS: QuizQuestion[] = [
  {
    id: 'p7-1',
    concept: 'Randomized Election Timeout',
    prompt: 'Ao configurar um cluster Raft com tempos de eleição idênticos e determinísticos em todos os nós após queda do líder, qual efeito colateral surge?',
    options: [
      'Os nós sempre elegem o primeiro nó da lista alfabética.',
      'Todos os nós expiram juntos, tornam-se Candidates simultaneamente e aumentam os empates (split votes).',
      'O Leader passa a replicar logs duas vezes mais rápido.',
      'Os Followers param de incrementar o número do termo.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-2',
    concept: 'Split Vote',
    prompt: 'Durante uma eleição dividida entre 4 nós onde dois Candidates obtêm 2 votos cada, qual mecanismo permite destravar a escolha de um líder?',
    options: [
      'Novo sorteio de Election Timeout e reinício de eleição em um termo subsequente.',
      'Promoção automática do Candidate com menor latência de disco.',
      'Eleição simultânea de ambos os Candidates.',
      'Redução do quórum exigido para 2 votos.',
    ],
    correctIndex: 0,
  },
  {
    id: 'p7-3',
    concept: 'Unicidade do Voto por Termo',
    prompt: 'Por que a regra "no máximo um voto por servidor em cada termo" é indispensável para a propriedade Election Safety?',
    options: [
      'Para economizar memória RAM na fila de RPCs.',
      'Porque garante matematicamente que dois Candidates distintos não conquistem maioria absoluta no mesmo termo.',
      'Porque impede que o termo avance acima de 10.',
      'Para permitir que clientes votem diretamente no líder.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-4',
    concept: 'Descoberta de Termo Superior',
    prompt: 'Um nó em estado Candidate recebe um AppendEntries válido de outro nó com termo igual ou maior ao seu. Qual transição deve executar?',
    options: [
      'Ignorar o heartbeat e continuar coletando votos.',
      'Reconhecer o Leader legítimo, atualizar seu termo se necessário e retornar ao estado Follower.',
      'Incrementar imediatamente o termo em +2 para retomar a eleição.',
      'Descartar suas entradas committed.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-5',
    concept: 'Momento do Commit',
    prompt: 'Um Leader grava uma instrução do cliente no próprio log e consegue replicá-la em apenas 1 dos 4 Followers (total 2 de 5 nós). Essa instrução está committed?',
    options: [
      'Sim, porque já está em dois discos distintos.',
      'Não, pois 2 de 5 nós não formam quórum de maioria (exige ao menos 3).',
      'Sim, desde que o termo seja par.',
      'Sim, se o cliente solicitar leitura imediata.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-6',
    concept: 'Restrição de Eleição (Log Completeness)',
    prompt: 'Dois nós concorrem à liderança no Termo 9: Nó A tem última entrada no (termo 8, índice 12) e Nó B tem (termo 7, índice 20). Qual possui o log considerado mais atualizado pelo Raft?',
    options: [
      'Nó B, pois possui índice total maior (20 > 12).',
      'Nó A, pois o termo da última entrada (8) é superior ao de B (7).',
      'Ambos são equivalentes e vencem juntos.',
      'Nenhum, pois o Raft compara apenas o tamanho em KB do arquivo.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-7',
    concept: 'Partição de Rede (Minoria vs Maioria)',
    prompt: 'Em um cluster de 7 servidores dividido em sub-redes de 4 e 3 nós, qual sub-rede consegue eleger um novo Leader e confirmar escritas?',
    options: [
      'Ambas elegem seus próprios líderes independentes.',
      'Apenas a sub-rede com 4 nós, pois atinge o quórum mínimo de maioria (4 de 7).',
      'Apenas a sub-rede com 3 nós, por ter menor tráfego de rede.',
      'Nenhuma das duas consegue confirmar escritas.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-8',
    concept: 'Log Matching Property',
    prompt: 'Se um Follower ficou offline durante 50 transações e volta ao cluster, como o Leader sincroniza as entradas faltantes?',
    options: [
      'O Leader decrementa o nextIndex daquele Follower em AppendEntries até encontrar o último ponto comum e reenvia a partir dele.',
      'O Follower inicia uma eleição forçada para sobrescrever o Leader.',
      'O Follower solicita ao cliente que reenvie as 50 transações.',
      'O cluster descarta as 50 transações do log global.',
    ],
    correctIndex: 0,
  },
  {
    id: 'p7-9',
    concept: 'Aplicação à Máquina de Estados',
    prompt: 'Se um Leader confirmar um novo commitIndex e enviá-lo no próximo heartbeat, o que os Followers devem fazer ao detectar que commitIndex > lastApplied?',
    options: [
      'Solicitar nova eleição imediatamente.',
      'Aplicar sequencialmente à sua máquina de estados local todas as entradas até o commitIndex.',
      'Apagar as entradas antigas sem executá-las.',
      'Retornar erro para o Leader.',
    ],
    correctIndex: 1,
  },
  {
    id: 'p7-10',
    concept: 'Trade-off de Tolerância a Falhas',
    prompt: 'Uma equipe deseja que um serviço baseado em Raft continue operando e elegendo líderes mesmo se 2 datacenters caírem simultaneamente. Qual o número mínimo de nós necessários?',
    options: ['3 nós', '4 nós', '5 nós', '6 nós'],
    correctIndex: 2,
  },
];

export function scoreQuiz(questions: QuizQuestion[], answers: number[]): {
  rawScore: number;
  maxPossible: number;
  normalizedScore: number;
} {
  let correct = 0;
  questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) {
      correct += 1;
    }
  });
  const maxPossible = questions.length;
  const normalizedScore = Number(((correct / maxPossible) * 10).toFixed(2));
  return {
    rawScore: correct,
    maxPossible,
    normalizedScore,
  };
}

export function computeHakeGain(preNormalized: number, postNormalized: number): number {
  if (preNormalized >= 10) {
    return 0;
  }
  const gain = (postNormalized - preNormalized) / (10 - preNormalized);
  return Number(gain.toFixed(4));
}
