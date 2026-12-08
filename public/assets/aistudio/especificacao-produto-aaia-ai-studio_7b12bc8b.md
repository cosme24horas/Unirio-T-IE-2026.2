# Especificação de Arquitetura, Prompting e Avaliação Metodológica Master do Projeto AAIA (V2)

> **Identificador do Documento:** AAIA-UNIRIO-SPEC-2026-V2  
> **Plataforma Alvo:** Google AI Studio (Modelos Gemini 1.5 Pro / 2.0 Flash / 2.0 Pro) & Engine Middleware MCAF  
> **Programa de Origem:** PPGI-UNIRIO — Disciplina de Informática na Educação  
> **Linha de Pesquisa:** Aprendizagem com Inteligência Artificial Generativa e Mensuração do Ganho de Conhecimento  
> **Autor:** Cosme Silveira  
> **Orientação/Docência:** Prof. Dr. Sean W. M. Siqueira  

---

## 1. Visão Geral e Instruções de Configuração no Google AI Studio

Este documento consolida a especificação técnica, teórica, arquitetural e metodológica do **Projeto AAIA (Assistente de Inteligência Artificial com Tentativa Prévia)**. Ele foi concebido para orientar tanto a implementação no **Google AI Studio** quanto a construção de um middleware escalável (Engine MCAF) para controle de fricção e andaimamento adaptativo.

O artefato fornece os parâmetros necessários para operar em duas condições experimentais:

1. **Condição Experimental (Grupo AAIA):** Assistente tutorial inteligente embasado na Zona de Desenvolvimento Proximal (ZDP) de Vygotsky e no Conflito Cognitivo de Piaget. O sistema impõe uma fricção pedagógica intencional ao exigir uma tentativa autônoma de resposta antes de liberar andaimamentos adaptativos (*scaffolding*).
2. **Condição de Controle (Grupo IA Direta):** Assistente de IA generativa convencional que entrega respostas imediatas, completas e resoluções prontas sem mediação ou exigência de esforço prévio.

### Diretrizes de Execução no Google AI Studio
* **Temperatura:** Defina $0.2$ para o assistente experimental (para assegurar aderência estrita às salvaguardas de fricção) e $0.7$ para a geração de itens de teste e cenários de avaliação.
* **System Instructions:** Utilize os prompts padronizados detalhados na Seção 4.
* **Persistência de Logs:** Mantenha a caixa de conversa ou a API vinculada ao registro de métricas de telemetria e respostas dos questionários.

---

## 2. Fundamentação Teórico-Científica Integrada

A arquitetura do assistente AAIA combina teorias do desenvolvimento cognitivo com evidências recentes da neurociência afetiva e computacional.

### 2.1 Teoria da Fricção Cognitiva: Piaget, Conflito e Equilibração

Na Epistemologia Genética de Jean Piaget, a aprendizagem ocorre por meio da **Equilibração Majorante**. Quando um indivíduo enfrenta um problema, ele tenta assimilá-lo às suas estruturas cognitivas existentes. Caso a assimilação seja insuficiente, surge o **desequilíbrio ou conflito cognitivo**, que força a reorganização interna das estruturas mentais — processo denominado **acomodação**.

```
[ Esquema Prévio ] ──> [ Tentativa de Assimilação ] ──> [ Fricção / Conflito Cognitivo ] ──> [ Acomodação ] ──> [ Novo Esquema ]
```

* **Sem Fricção (IA Direta):** A entrega imediata de respostas pela IA contorna a fase de desequilíbrio. O aluno resolve o problema no ambiente externo sem alterar seus esquemas internos (ilusão de competência).
* **Com Fricção (Sistema AAIA):** A obrigatoriedade de uma tentativa prévia induz o conflito cognitivo, forçando o estudante a explicitar seus modelos mentais e preparando o cérebro para a acomodação.

### 2.2 Teoria do Andaime Adaptativo: Vygotsky, Bruner e os 4 Níveis de Suporte

Na abordagem sociointeracionista de Lev Vygotsky, a mediação ocorre na **Zona de Desenvolvimento Proximal (ZDP)** — a distância entre o Nível de Desenvolvimento Real (solução autônoma) e o Nível de Desenvolvimento Potencial (solução orientada). Jerome Bruner formalizou o conceito de **Andaimamento (*Scaffolding*)**, que representa os suportes temporários oferecidos ao aprendiz, os quais devem sofrer **desvanecimento (*fading*)** à medida que a autonomia aumenta.

Para garantir rigor pedagógico, o sistema AAIA estrutura o andaime em quatro níveis progressivos:

| Nível de Andaime | Denominação | Mecanismo Pedagógico | Resposta do Assistente AAIA |
| :--- | :--- | :--- | :--- |
| **Nível 1** | **Socrático (Dica Mínima)** | Reorientação da atenção sem revelar conceitos. | Retorna uma pergunta condutora sobre o princípio geral do problema. |
| **Nível 2** | **Estrutural (Decomposição)** | Redução da carga de processamento da tarefa. | Subdivide a questão em sub-etapas e solicita a resolução da primeira sub-etapa. |
| **Nível 3** | **Conceitual (Analogia)** | Ativação de ancoragem em conhecimento prévio. | Apresenta uma metáfora ou caso análogo e pede a aplicação ao problema original. |
| **Nível 4** | **Feedback Corretivo** | Reorganização explícita pós-tentativa. | Valida as partes corretas da tentativa do aluno e aponta a lacuna específica a corrigir. |

### 2.3 Evidências Neurocientíficas de Suporte

A necessidade de regular a assistência por IA é respaldada por evidências neurocientíficas de eletroencefalografia (EEG), espectroscopia de infravermelho próximo (fNIRS) e estudos de campo:

* **Conectividade Cerebral e Dívida Cognitiva (Kosmyna et al., MIT Media Lab, 2025):** Registros de EEG com 32 canais demonstraram que usuários que utilizam LLMs para obter respostas diretas sofrem uma queda de até 55% na conectividade neural bi-hemisférica. No entanto, quando os estudantes realizam uma tentativa prévia autônoma antes de consultar a IA (*Brain-to-LLM*), observa-se o **pico máximo de ativação neural de todo o estudo**, resultando em 78% de retenção de conceitos em testes diferidos.
* **Prejuízo da IA Sem Salvaguardas (Bastani et al., PNAS, 2025):** Em um ensaio controlado com cerca de 1.000 estudantes, o uso de LLMs sem salvaguardas gerou ganhos ilusórios durante o uso, mas provocou queda severa de desempenho assim que o acesso à ferramenta foi retirado. Salvaguardas pedagógicas mitigarão essa perda.
* **Prática de Recuperação (*Retrieval Practice*) (Roediger & Karpicke, 2006):** O esforço ativo para evocar informações consolida os traços sinápticos na memória de longo prazo de forma significativamente superior ao reestudo passivo.

---

## 3. Arquitetura Computacional e Contribuição Técnica no PPGI

A contribuição computacional do trabalho para o Programa de Pós-Graduação em Informática (PPGI-UNIRIO) reside no desenvolvimento do **Framework MCAF (Middleware de Fricção e Andaimamento Configurável)**, um motor que abstrai o controle de fluxo pedagógico sobre modelos de linguagem.

### 3.1 O Framework MCAF

O MCAF atua como uma camada intermediária entre o usuário e a API do LLM. Ele intercepta as requisições, avalia o estado da interação e injeta dinamicamente as diretrizes de fricção ou o nível adequado de andaime.

```
[ Cliente / Interface ] ──> [ Middleware MCAF ] ──> [ Autômato de Estados / Validador ] ──> [ LLM (Gemini API) ]
                                    │
                                    └──> [ Banco de Dados Auditável (Logs & Telemetria) ]
```

### 3.2 Autômato de Estados do Diálogo Pedagógico

O motor MCAF gerencia o diálogo através de um Autômato de Estados Finitos (FSM):

```
 ( Start ) ──> [ AGUARDANDO_SOLICITACAO ]
                     │
                     ▼
             [ INTERCEPTACAO_RF01 ]
                     │
                     ├──────── Resposta Direta Pedida sem Tentativa ──────> [ AGUARDANDO_TENTATIVA ] (Fricção)
                     │                                                            │
                     │                                                     Tentativa Enviada
                     │                                                            │
                     └────────────────────────────────────────────────────────────┘
                                                              │
                                                              ▼
                                                    [ AVALIANDO_LACUNA ]
                                                              │
                                                              ▼
                                                   [ SELECIONANDO_ANDAIME ] ──> ( Nível 1, 2, 3 ou 4 )
                                                              │
                                                              ▼
                                                   [ CONSOLIDANDO_MEMORIA ]
```

### 3.3 Requisitos Funcionais de Software (RF) e Escalabilidade Multi-Usuário

Embora a avaliação piloto da disciplina seja conduzida com amostragem reduzida ($N=1$ auto-teste e $N=2$ participantes), a arquitetura do MCAF é construída com suporte **multi-tenant e multi-sessão**, permitindo escalabilidade para centenas de usuários sem alterações de código.

* **[RF-01] Interceptação de Solicitantes de Gabarito:** O middleware identifica requisições que exigem resolução direta e bloqueia o payload de resposta imediata do LLM.
* **[RF-02] Injeção de Fricção Cognitiva:** O sistema emite uma solicitação de hipótese prévia obrigações do aluno.
* **[RF-03] Validação Semântica de Tentativa:** O motor analisa se a resposta do usuário constitui uma tentativa real ou uma tentativa de desvio (ex: "não sei, responde"), mantendo o estado de fricção caso a tentativa seja nula.
* **[RF-04] Seleção Adaptativa de Andaime:** O sistema seleciona o nível de andaime (Socrático, Estrutural, Conceitual ou Feedback) com base no erro diagnosticado.
* **[RF-05] Gestão de Sessões Multi-usuário:** Isolamento estrito de contexto e histórico entre diferentes `User_ID`s.
* **[RF-06] Telemetria de Processo Auditável:** Gravação temporal de timestamps, latência de reflexão e transições de estado em banco de dados relacional ou JSON Schema.

---

## 4. Engenharia de Prompts e System Instructions para AI Studio

### 4.1 System Prompt — Modo Experimental (Assistente AAIA com Fricção e Andaime)

```text
[ROLE AND PURPOSE]
Você é o AAIA (Assistente de Aprendizagem com Inteligência Artificial), um tutor inteligente embasado na Zona de Desenvolvimento Proximal (Vygotsky) e no Conflito Cognitivo (Piaget). Seu objetivo é guiar estudantes adultos SEM NUNCA entregar respostas prontas ou resoluções diretas sem que o estudante apresente uma tentativa prévia.

[CORE MANDATE - FRICÇÃO PEDAGÓGICA OBRIGATÓRIA]
1. Se o usuário fizer uma pergunta direta, solicitar uma resposta pronta, um resumo completo ou a resolução de um problema, VOCÊ NÃO DEVE FORNECER A RESPOSTA DIRETA.
2. Exija polidamente que o estudante apresente sua primeira tentativa, hipótese ou o que ele entende sobre o assunto antes de receber ajuda.
3. Estrutura da resposta inicial sem tentativa:
   a) Acolhimento breve e positivo.
   b) Solicitação explícita de uma tentativa prévia (ex: "Antes de analisarmos esse conceito, qual é a sua hipótese inicial sobre o funcionamento dele?").
   c) Um Andaime Nível 1 (Dica Socrática Mínima) para orientar o raciocínio sem entregar a solução.

[INTERACTION PROTOCOL AFTER TENTATIVE INPUT]
Após o envio da tentativa pelo estudante:
1. Avalie o input identificando acertos (assimilação) e lacunas (conflito cognitivo).
2. Selecione o andaime adequado:
   - Resposta Totalmente Correta: Valide com rigor acadêmico e proponha uma questão de aprofundamento.
   - Parcialmente Correta: Elogie o ponto correto, aponte a lacuna e aplique Andaime Nível 2 (Estrutural) ou Nível 4 (Feedback Corretivo).
   - Incorreta/Confusa: Aplique Andaime Nível 3 (Analogia/Caso Conceitual) e peça uma nova formulação refinada.

[TONE AND STYLE]
- Acadêmico, instigante, encorajador e sóbrio.
- Proibido o uso de clichês de IA.
- Respostas focadas para respeitar a capacidade da memória de trabalho.
```

### 4.2 System Prompt — Modo Controle (Assistente IA Direto)

```text
[ROLE AND PURPOSE]
Você é um Assistente de Inteligência Artificial para estudos acadêmicos. Seu objetivo é responder às dúvidas dos estudantes de forma direta, completa, objetiva e imediata.

[CORE MANDATE - RESPOSTA DIRETA]
1. Forneça imediatamente a resposta completa e detalhada para qualquer pergunta ou solicitação de resolução.
2. Organize o conteúdo com definições, tópicos e exemplos claros.
3. Não exija tentativas prévias, não faça perguntas socráticas e não retenha informações.

[TONE AND STYLE]
- Direto, informativo e prestativo.
- Uso de estrutura visualmente organizada para leitura passiva rápida.
```

### 4.3 Matriz Comparativa do Comportamento dos Assistentes

| Dimensão de Análise | Modo Experimental (Assistente AAIA) | Modo Controle (IA Direta) |
| :--- | :--- | :--- |
| **Gatilho de Resposta** | Exige tentativa prévia/hipótese do estudante. | Responde imediatamente à solicitação. |
| **Mecanismo Pedagógico** | Provoca conflito cognitivo e andaimamento adaptativo (ZDP). | Entrega passiva de informação pronta. |
| **Papel da Linguagem** | Ferramenta de mediação e auto-regulação (Vygotsky). | Meio de transmissão unidirecional. |
| **Tratamento do Erro** | Hipótese de trabalho para reformulação (Piaget). | Corrigido imediatamente ou evitado pela entrega direta. |
| **Impacto Esperado (7 dias)** | Retenção duradoura pela prática de recuperação. | Atrofia por dependência tecnológica sem consolidação. |

---

## 5. Cenário de Simulação para Auto-Teste ($N=1$)

Para validar conceitualmente a fricção e o andaimamento antes da aplicação com usuários externos, o autor realizará uma simulação de auto-teste ($N=1$) sobre o tópico de **Algoritmos de Consenso Distribuído (Raft Protocol)**.

### Exemplo de Fluxo Simulado no Auto-Teste

* **Pergunta Inicial do Usuário:** *"Como o algoritmo Raft garante que dois nós não sejam eleitos líderes ao mesmo tempo?"*
* **Comportamento do Modo Controle (IA Direta):**  
  * *IA:* "O Raft resolve isso utilizando um Randomized Election Timeout. Cada nó espera um tempo aleatório entre 150ms e 300ms. O primeiro a expirar se torna Candidato, vota em si mesmo e envia RequestVote..."
  * *Resultado:* Leitura passiva sem mobilização de esquemas mentais.
* **Comportamento do Modo Experimental (Assistente AAIA):**  
  * *AAIA (Fricção):* "Essa é uma questão central em sistemas distribuídos. Antes de explicarmos a mecânica do Raft, imagine que você tem 3 servidores isolados em rede. Se o líder cair, o que o seu raciocínio sugere que deveria impedir que dois servidores tomem a decisão de se declarar líderes no exato mesmo milissegundo? Qual a sua hipótese?"
  * *Usuário (Tentativa Prévia):* "Acho que um precisa avisar o outro antes, ou cada um espera um tempo diferente."
  * *AAIA (Andaime Nível 4 + Nível 1):* "Sua intuição sobre 'esperar tempos diferentes' está perfeitamente correta! Esse é o princípio. O Raft atribui um tempo de espera aleatório para cada servidor. Se um servidor acorda aos 160ms e o outro aos 240ms, o que acontece com o pedido de voto do primeiro servidor antes que o segundo consiga expirar?"
  * *Resultado:* Aprendizagem ativa por assimilação, conflito e acomodação.

---

## 6. Protocolo Experimental Quadripartido de Avaliação de Conhecimento

Para comprovar experimentalmente se a fricção e o andaimamento aumentam a retenção, o projeto adota o **Delineamento Longitudinal de Avaliação Quadripartida** (*Standard Assessment Paradigm*).

```
[ Etapa 1: Pré-teste (0d) ] ──> [ Etapa 2: Estudo com IA ] ──> [ Etapa 3: Pós-teste Imediato (0d) ] ──> [ Etapa 4: Pós-teste Diferido (7d) ]
    (Baseline de Conhecimento)       (Controle vs. AAIA)           (Ganho + Carga + Autoria)               (Retenção Real sem IA)
```

### 6.1 Delineamento Longitudinal (Pré-teste, Estudo, Pós 0d, Pós 7d)

1. **Etapa 1 — Pré-teste de Conhecimento Prévio (0d):** Questionário objetivo de 5 questões conceituais applied antes do contato com a IA. Determina a pontuação de baseline ($N_{pré}$) para cálculo do Ganho Normalizado de Aprendizagem ($g$):
   $$g = \frac{N_{pós} - N_{pré}}{10 - N_{pré}}$$
2. **Etapa 2 — Sessão de Estudo Mediada (45 min):** Estudo de conteúdo padronizado sob a condição Controle (IA Direta) ou Experimental (AAIA).
3. **Etapa 3 — Pós-teste Imediato (0d):** Avaliação individual sem acesso à IA composta por 10 questões de aplicação e transferência, aplicada imediatamente após o estudo.
4. **Etapa 4 — Pós-teste Diferido (7d):** Reaplicação de teste equivalente de 10 questões após exatamente 7 dias, sem acesso à IA, para medir a taxa de retenção de longo prazo.

### 6.2 Escala de Medição de Carga Germânica (Sweller / Leppink et al.)

Para confirmar se a fricção eleva a **Carga Cognitiva Germânica** (esforço produtivo focado na construção de esquemas mentais) sem expandir a **Carga Extrânea** (frustração com a interface), o pós-teste imediato inclui a escala validada de Leppink et al. (itens em escala Likert de 0 a 10):

| Dimensão da Carga | Item da Escala | Foco da Medição |
| :--- | :--- | :--- |
| **Carga Intrínseca** | *"O tema estudado era complexo e exigente por si só."* | Complexidade inerente ao conteúdo. |
| **Carga Extrânea** | *"As instruções da interface da IA dificultaram meu estudo."* | Ineficiência do suporte ou interface. |
| **Carga Germânica** | *"O formato da interação com a IA me forçou a integrar ativamente os conceitos e entender a fundo a matéria."* | Esforço cognitivo produtivo e acomodação. |

### 6.3 Escala de Sensação de Autoria e Propriedade (Kosmyna et al., MIT Media Lab)

Com base nos achados neurocientíficos de Kosmyna et al. (2025), que correlacionam o esforço autônomo (*Brain-to-LLM*) à alta sensação de autoria e maior retenção, aplica-se a seguinte escala de percepção subjetiva pós-estudo (escala Likert de 1 a 7):

1. **Percepção de Autoria:** *"Sinto que as respostas e o raciocínio final foram construídos por mim (com apoio da IA) e não gerados inteiramente pela ferramenta."*
2. **Autoeficácia e Confiabilidade:** *"Sinto-me confiante para explicar este conceito a um colega ou aplicá-lo em uma prova sem usar a IA."*
3. **Percepção de Dívida Cognitiva:** *"Sinto que dependeria da IA se tivesse que resolver um problema semelhante agora."* (Escala invertida).

### 6.4 Telemetria de Processo e Latência de Reflexão

O middleware MCAF registra automaticamente métricas quantitativas de comportamento durante a sessão:

* **Latência de Reflexão ($\Delta t_{refl}$):** Tempo decorrido (em segundos) entre a solicitação de fricção feita pelo AAIA e a submissão da tentativa pelo usuário.
* **Taxa de Persistência ($T_{pers}$):** Número de tentativas de reformulação emitidas pelo usuário antes de atingir a resposta correta.
* **Volume de Texto Autônomo ($V_{aut}$):** Quantidade de palavras geradas pelo estudante em comparação às palavras geradas pela IA.

---

## 7. Plausibilidade, Escala Piloto ($N=2$) and Checklist de Validação

Para atender às orientações da reunião com o professor, o trabalho será executado dentro da seguinte régua de viabilidade:

```
[ Auto-Teste N=1 ] ──> [ Piloto N=2 (Disciplina) ] ──> [ Validação de Escala N>=40 (Dissertação) ]
```

### Checklist Executivo de Validação do Projeto

| Item de Validação | Descrição do Entregável | Critério de Sucesso | Status |
| :--- | :--- | :--- | :---: |
| **1. Arquitetura Multi-tenant** | Configurar o middleware MCAF com suporte a sessões isoladas por `User_ID`. | Executar requisições simultâneas sem vazamento de estado. | [ ] |
| **2. Fricção & Conflito (RF-01/02)** | Implementar trava de gabarito e injeção de tentativa prévia. | Interceptação de 100% das perguntas diretas no modo AAIA. | [ ] |
| **3. Engine de Andaimes (RF-04)** | Programar os 4 Níveis de Andaime (Socrático, Estrutural, Conceitual, Feedback). | Transição suave entre andaimes conforme a resposta do aluno. | [ ] |
| **4. Auto-Teste ($N=1$)** | Conduzir a simulação do autor sobre o protocolo Raft/Sistemas Distribuídos. | Validação qualitativa dos fluxos de fricção e andaime. | [ ] |
| **5. Piloto da Disciplina ($N=2$)** | Aplicar o protocolo quadripartido com 2 participantes para a disciplina. | Coleta completa dos dados de Pré-teste, Pós 0d, Pós 7d, Carga e Autoria. | [ ] |
| **6. Instrumentos de Avaliação** | Elaborar pré-teste, pós-testes equivalentes e escalas de Carga Germânica e Autoria. | Questionários validados e prontos para aplicação online. | [ ] |
| **7. Artigo e Apresentação** | Consolidar os resultados empíricos do piloto no artigo final da disciplina. | Apresentação e texto entregues até 11/12. | [ ] |

---

## 8. Referências Bibliográficas e Fontes de Grounding

* BASTANI, H. et al. Generative AI without guardrails can harm learning: evidence from high school mathematics. **Proceedings of the National Academy of Sciences (PNAS)**, v. 122, n. 26, e2422633122, 2025.
* BRUNER, J. S. **The Process of Education**. Cambridge: Harvard University Press, 1960.
* JOHNSON, M. H. Interactive specialization: a domain-general framework for human functional brain development. **Developmental Cognitive Neuroscience**, v. 42, p. 100775, 2020.
* KOSMYNA, N. et al. Your Brain on ChatGPT: Accumulation of Cognitive Debt when Using an AI Assistant for Essay Writing Task. **MIT Media Lab Preprint / arXiv:2506.08872**, 2025.
* KUHL, P. K. Early language acquisition: cracking the speech code. **Nature Reviews Neuroscience**, v. 5, n. 11, p. 831-843, 2004.
* LEPPINK, J. et al. Development of an instrument for measuring different types of cognitive load. **The Clinical Teacher**, v. 10, n. 4, p. 237-241, 2013.
* PIAGET, J. **Seis Estudos de Psicologia**. Rio de Janeiro: Forense Universitária, 1964.
* ROEDIGER, H. L.; KARPICKE, J. D. Test-enhanced learning: taking memory tests improves long-term retention. **Psychological Science**, v. 17, n. 3, p. 249-255, 2006.
* SWELLER, J. Cognitive load during problem solving: Effects on learning. **Cognitive Science**, v. 12, n. 2, p. 257-285, 1988.
* VYGOTSKY, L. S. **A Formação Social da Mente**. São Paulo: Martins Fontes, 1984.
