# Especificação de Arquitetura, Deploy, Prompting e Avaliação Metodológica do Projeto AAIA (V3)

> **Identificador do Documento:** AAIA-UNIRIO-SPEC-2026-V3  
> **Plataforma Alvo:** Google Cloud Run (Express MCAF + React/Vite) · Gemini API (`gemini-4-hydrogen`) · Firebase Firestore & Auth  
> **Programa de Origem:** PPGI-UNIRIO — Disciplina de Informática na Educação  
> **Linha de Pesquisa:** Aprendizagem com Inteligência Artificial Generativa e Mensuração do Ganho de Conhecimento  
> **Autor:** Cosme Silveira  
> **Orientação/Docência:** Prof. Dr. Sean W. M. Siqueira  

---

## 1. Visão Geral e Topologia de Execução em Produção

Este documento consolida a especificação técnica, teórica, arquitetural, operacional e metodológica do **Projeto AAIA (Assistente de Inteligência Artificial com Tentativa Prévia)**. Diferentemente de protótipos restritos à interface manual do Google AI Studio, a V3 define uma **aplicação web full-stack implantável em nuvem pública (Google Cloud Run)** com persistência durável em **Firebase Firestore** e controle determinístico de estado pelo **Middleware MCAF**.

O sistema opera via **link único** em duas condições experimentais controladas:

1. **Condição Experimental (Grupo AAIA):** Assistente tutorial inteligente embasado na Zona de Desenvolvimento Proximal (ZDP) de Vygotsky e no Conflito Cognitivo de Piaget. Impõe fricção pedagógica programática exigindo tentativa autônoma prévia antes de liberar andaimamentos adaptativos (Níveis 1 a 4).
2. **Condição de Controle (Grupo IA Direta):** Assistente de IA generativa convencional que fornece respostas imediatas, completas e estruturadas sem mediação nem exigência de esforço prévio.

### Diretrizes de Modelo e Execução na Gemini API
* **Modelo Oficial (`@google/genai`):** `gemini-4-hydrogen` com `ThinkingLevel.LOW` para baixa latência conversacional tanto na classificação semântica JSON (`responseSchema`) quanto na geração das respostas tutoriais.
* **Isolamento de Credenciais:** A chave `GEMINI_API_KEY` reside exclusivamente nas variáveis de ambiente do servidor Cloud Run, nunca sendo exposta ao navegador do participante.
* **Acesso por Link Único:** Participantes acessam uma única URL pública HTTPS, realizam autenticação federada (Google Sign-In) vinculada a um `participantCode` pseudonimizado (`P01`, `P02`, ...) e ingressam por código de grupo (`AAIA-PILOTO`, `CTRL-PILOTO`) ou randomização automática 50/50.

---

## 2. Fundamentação Teórico-Científica Integrada

### 2.1 Teoria da Fricção Cognitiva: Piaget, Conflito e Equilibração
Na Epistemologia Genética de Jean Piaget (1964), a aprendizagem ocorre por meio da **Equilibração Majorante**. Ao enfrentar um problema, o aprendiz tenta assimilá-lo às estruturas existentes; diante da insuficiência dessas estruturas, emerge o **conflito cognitivo**, levando à **acomodação**:

```
[ Esquema Prévio ] ──> [ Tentativa de Assimilação ] ──> [ Fricção / Conflito Cognitivo ] ──> [ Acomodação ] ──> [ Novo Esquema ]
```

* **Sem Fricção (IA Direta):** Contorna o desequilíbrio cognitivo e gera ilusão de competência.
* **Com Fricção (Sistema AAIA):** A obrigatoriedade de explicitar uma hipótese prévia força a recuperação ativa e prepara a acomodação conceitual.

### 2.2 Teoria do Andaime Adaptativo: Vygotsky, Bruner e os 4 Níveis de Suporte
Com base na Zona de Desenvolvimento Proximal (Vygotsky, 1984) e no andaimamento (*scaffolding*) com desvanecimento progressivo (Bruner, 1960), o AAIA opera quatro níveis estruturados:

| Nível | Denominação | Mecanismo Pedagógico | Comportamento do AAIA |
| :--- | :--- | :--- | :--- |
| **Nível 1** | **Socrático (Dica Mínima)** | Reorientação da atenção sem revelar resposta. | Retorna uma pergunta condutora sobre o princípio central. |
| **Nível 2** | **Estrutural (Decomposição)** | Redução da carga de processamento (Sweller, 1988). | Divide o problema em sub-etapas e pede apenas a primeira. |
| **Nível 3** | **Conceitual (Analogia)** | Ancoragem em conhecimento prévio. | Apresenta caso análogo/metáfora e solicita transferência. |
| **Nível 4** | **Feedback Corretivo** | Reorganização explícita pós-tentativa. | Valida acertos da tentativa e aponta a lacuna específica. |

### 2.3 Evidências Neurocientíficas e Empíricas de Suporte
* **Dívida Cognitiva e *Brain-to-LLM* (Kosmyna et al., MIT Media Lab Preprint, 2025):** Uso direto de LLMs reduziu conectividade neural em registros de EEG, enquanto a tentativa autônoma prévia seguida de mediação elevou engajamento e retenção diferida.
* **Prejuízo de LLMs sem Salvaguardas (Bastani et al., PNAS, 2025):** Ensaio controlado (~1.000 estudantes) mostrou ganhos ilusórios durante o uso irrestrito seguidos de queda severa quando o apoio foi removido.
* **Prática de Recuperação (Roediger & Karpicke, 2006):** O esforço ativo de evocação consolida retenção de longo prazo de forma superior ao reestudo passivo.

---

## 3. Arquitetura Computacional, Deploy e Middleware MCAF

A contribuição computacional no **PPGI-UNIRIO** é o **Framework MCAF (Middleware de Fricção e Andaimamento Configurável)**, implementado como camada servidora determinística entre a interface web e a Gemini API.

### 3.1 Topologia de Deploy em Produção (Cloud Run + Firestore)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   GOOGLE CLOUD RUN (Serviço Web Full-Stack)                 │
│                                                                             │
│  ┌──────────────────────────────┐       ┌────────────────────────────────┐  │
│  │  Frontend React + Vite       │       │  Backend Express (MCAF Engine) │  │
│  │  • TCLE & Alocação de Grupo  │ HTTP  │  • POST /api/mcaf/turn         │  │
│  │  • Etapa 1: Pré-teste (5q)   │──────>│    1. Classificador JSON       │  │
│  │  • Etapa 2: Chat + Timer 45m │ JSON  │    2. Transição FSM + Limite k │  │
│  │  • Etapa 3: Pós 0d + Escalas │<──────│    3. Seleção Andaime (N1..N4) │  │
│  │  • Etapa 4: Pós 7d           │       │  • @google/genai (Server-only) │  │
│  │  • Console Admin (CSV/JSON)  │       │    GEMINI_API_KEY em Secret    │  │
│  └──────────────┬───────────────┘       └───────────────┬────────────────┘  │
└─────────────────┼───────────────────────────────────────┼───────────────────┘
                  │                                       │
     SDK Cliente  │ (firestore.rules)                     │ HTTPS
                  ▼                                       ▼
┌─────────────────────────────────┐       ┌───────────────────────────────────┐
│       FIREBASE FIRESTORE        │       │        GOOGLE GEMINI API          │
│  • /users/{uid}                 │       │  • gemini-4-hydrogen              │
│  • /sessions/{sessionId}        │       │    (sem PII no payload)           │
│  • /sessions/{sid}/turns/{tid}  │       └───────────────────────────────────┘
│  • /assessments/{assessmentId}  │
└─────────────────────────────────┘
```

#### Procedimento de Deploy
1. **Provisionamento:** Projeto Firebase com Firestore e Google Authentication habilitados (`firebase-applet-config.json`), com publicação das regras declarativas (`firestore.rules`).
2. **Empacotamento e Build:** `npm run build` gera os estáticos do frontend em `dist/`; o servidor `server.ts` (via `npm start`) serve simultaneamente os estáticos e as rotas `/api/mcaf/*` na porta `3000` (ou `process.env.PORT` no Cloud Run).
3. **Publicação no Cloud Run:** Via publicação direta do Google AI Studio (*Share / Deploy*) ou integração contínua GitHub $\to$ Cloud Run, configurando `GEMINI_API_KEY` nos segredos de runtime.
4. **Persistência Stateless-Safe:** Como containers Cloud Run são efêmeros, nenhum estado de sessão ou log é armazenado em disco local; toda telemetria é persistida de forma atômica no Firebase Firestore.

### 3.2 Autômato de Estados Finitos (FSM) e Regra Anti-Frustração ($k=2$)

Em vez de delegar o controle de fluxo apenas à memória do prompt, o MCAF executa um **pipeline em duas etapas** no servidor:
1. **Classificador Estruturado (`RF-01` / `RF-03`):** Chamada JSON tipada (`responseSchema`) que classifica a entrada em: pergunta direta sem tentativa, tentativa válida, tentativa parcial, tentativa incorreta ou tentativa de desvio/evasão (ex.: *"não sei, responda logo"*).
2. **Transição Determinística + Guardrail de Fricção ($k=2$):**
   - Pergunta sem tentativa $\to$ `AGUARDANDO_TENTATIVA` + Andaime Nível 1.
   - Evasão com contador `< 2` $\to$ mantém `AGUARDANDO_TENTATIVA` com convite reformulado.
   - Evasão com contador `>= 2` $\to$ **ativação do desbloqueio pedagógico**: avança para `SELECIONANDO_ANDAIME` (Nível 2 — Decomposição Estrutural mínima) para reduzir Carga Extrânea e evitar abandono.
   - Tentativa parcial/incorreta $\to$ `AVALIANDO_LACUNA` $\to$ `SELECIONANDO_ANDAIME` (Níveis 2, 3 ou 4).
   - Tentativa correta $\to$ `CONSOLIDANDO_MEMORIA` (validação + questão de transferência).

### 3.3 Requisitos Funcionais (RF)
* **[RF-01] Interceptação de Solicitação de Gabarito:** Identificação programática via classificador JSON antes da geração da resposta final.
* **[RF-02] Injeção de Fricção Cognitiva:** Solicitação explícita de hipótese prévia na primeira interação sobre um conceito.
* **[RF-03] Validação Semântica de Tentativa e Guardrail ($k=2$):** Bloqueio de evasões simples até 2 ciclos, seguido de decomposição guiada Nível 2.
* **[RF-04] Seleção Adaptativa de Andaime:** Injeção dinâmica do nível (1–4) na instrução de sistema do turno.
* **[RF-05] Multi-tenancy e Isolamento por `uid`:** Regras `firestore.rules` com validação estrita de posse (`ownerUid == request.auth.uid`) e bloqueio de escalonamento de privilégio.
* **[RF-06] Telemetria Auditável e Exportação:** Registro de timestamps do servidor (`request.time`), $\Delta t_{refl}$, $T_{pers}$ e $V_{aut}$ com exportação CSV/JSON no Console do Pesquisador.

---

## 4. Engenharia de Prompts (MCAF Experimental vs. Controle)

* **Modo Experimental (AAIA):** O backend injeta dinamicamente no `systemInstruction` o estado atual da FSM, o diagnóstico cognitivo do classificador e a diretriz obrigatória do nível de andaime selecionado (Nível 1, 2, 3 ou 4), proibindo a entrega de resposta pronta enquanto o estado for `AGUARDANDO_TENTATIVA`.
* **Modo Controle (IA Direta):** O backend utiliza o prompt de resposta direta imediata, organizada em tópicos e exemplos, sem retenção de informação ou perguntas socráticas.

---

## 5. Tópico Padronizado e Protocolo Experimental Quadripartido

Para o auto-teste ($N=1$) e o piloto da disciplina ($N=2$), o conteúdo padronizado é **Algoritmos de Consenso Distribuído (Protocolo Raft)**, acompanhado de texto-base de referência idêntico para ambos os grupos na barra lateral.

### 5.1 Delineamento Longitudinal e Normalização Matemática

```
[ Etapa 1: Pré-teste (0d) ] ──> [ Etapa 2: Estudo 45m ] ──> [ Etapa 3: Pós-teste 0d ] ──> [ Etapa 4: Pós-teste 7d ]
     (5 questões · 0–10)           (AAIA vs. Controle)        (10q · 0–10 + Escalas)         (10q equiv. · 0–10)
```

* **Normalização Explícita na Fórmula de Hake ($g$):**
  * O Pré-teste contém **5 questões** (2,0 pontos cada $\to$ escala **0 a 10**).
  * Os Pós-testes 0d e 7d contêm **10 questões** cada (1,0 ponto cada $\to$ escala **0 a 10**).
  * O Ganho Normalizado é calculado sobre a mesma escala:
    $$g = \frac{N_{pós} - N_{pré}}{10 - N_{pré}}$$
* **Equivalência Pós-0d / Pós-7d:** Os dois pós-testes são construídos como pares isomórficos cobrindo exatamente os mesmos 10 conceitos de Raft (papéis, *term*, *election timeout*, quórum de maioria, *log replication*, *split vote*, *heartbeat*, segurança de líder, particionamento e *commit index*) com cenários distintos para evitar memorização superficial.

### 5.2 Escalas Psicométricas e Telemetria Automática
* **Carga Cognitiva (Leppink et al., 2013 — escala 0 a 10):** Carga Intrínseca, Carga Extrânea e Carga Germânica.
* **Autoria e Dívida Cognitiva (Kosmyna et al., 2025 — escala 1 a 7):** Percepção de Autoria, Autoeficácia e Dívida Cognitiva (escore invertido).
* **Telemetria MCAF:** Latência de Reflexão ($\Delta t_{refl}$ em ms/s entre a fricção e o envio), Taxa de Persistência ($T_{pers}$) e Volume Autônomo ($V_{aut}$ em palavras).

---

## 6. Ética, LGPD e Cronograma Crítico de Execução (03/12 a 11/12)

### 6.1 Salvaguardas Éticas e LGPD
* **TCLE Simplificado:** Consentimento eletrônico explícito antes do início do Pré-teste, informando objetivos, tempo estimado e direito de desistência.
* **Zero-PII no Firestore e na Gemini API:** Nomes e e-mails não são gravados nos documentos de sessão/turnos nem enviados nos prompts ao LLM; toda análise e exportação CSV utiliza exclusivamente o `participantCode` pseudonimizado (`P01`, `P02`).
* **Escala Dissertação ($N\ge40$):** Submissão formal ao Comitê de Ética em Pesquisa (CEP / Plataforma Brasil) prevista após a validação do piloto da disciplina.

### 6.2 Cronograma Viável para Entrega em 11/12

| Data | Marco Operacional | Critério de Verificação |
| :--- | :--- | :--- |
| **03/12 – 04/12 (manhã)** | Build, Deploy no Cloud Run + Firestore e Auto-teste ($N=1$) | Fluxos FSM, escalas, persistência e exportação CSV validados em produção. |
| **04/12 (tarde/noite)** | **Aplicação do Piloto ($N=2$)**: Pré-teste + Estudo 45m + Pós-teste 0d | 1 participante AAIA e 1 Controle com coleta completa até Pós-0d gravada. |
| **05/12 – 10/12** | Análise preliminar 0d + Redação da arquitetura e metodologia no artigo | Seções técnicas e tabelas parciais prontas no texto da disciplina. |
| **11/12** | **Coleta do Pós-teste Diferido (`7d`)**, exportação final e apresentação | Janela exata de 7 dias concluída (04/12 $\to$ 11/12) e resultados consolidados. |

*(Contingência documentada: se algum participante do piloto concluir a Etapa 3 após 04/12, o artigo reportará integralmente $N=1$ + Etapa 0d completa + telemetria de processo, mantendo o corte rígido de 7 dias para a amostra completa da dissertação.)*

---

## 7. Referências Bibliográficas

* BASTANI, H. et al. Generative AI without guardrails can harm learning: evidence from high school mathematics. **Proceedings of the National Academy of Sciences (PNAS)**, v. 122, n. 26, e2422633122, 2025.
* BRUNER, J. S. **The Process of Education**. Cambridge: Harvard University Press, 1960.
* KOSMYNA, N. et al. Your Brain on ChatGPT: Accumulation of Cognitive Debt when Using an AI Assistant for Essay Writing Task. **MIT Media Lab Preprint / arXiv:2506.08872**, 2025.
* LEPPINK, J. et al. Development of an instrument for measuring different types of cognitive load. **The Clinical Teacher**, v. 10, n. 4, p. 237-241, 2013.
* PIAGET, J. **Seis Estudos de Psicologia**. Rio de Janeiro: Forense Universitária, 1964.
* ROEDIGER, H. L.; KARPICKE, J. D. Test-enhanced learning: taking memory tests improves long-term retention. **Psychological Science**, v. 17, n. 3, p. 249-255, 2006.
* SWELLER, J. Cognitive load during problem solving: Effects on learning. **Cognitive Science**, v. 12, n. 2, p. 257-285, 1988.
* VYGOTSKY, L. S. **A Formação Social da Mente**. São Paulo: Martins Fontes, 1984.
