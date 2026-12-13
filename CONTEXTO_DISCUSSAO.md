# Contexto do Projeto — Jogos Cearenses

Use este documento como ponto de partida para discutir decisões editoriais, curadoria comunitária e governança do projeto com outra IA.

---

## 1. Visão geral do projeto

- **Nome:** Jogos Cearenses
- **Site:** `https://jogoscearenses.com.br`
- **Contato:** `contato@jogoscearenses.com.br`
- **Proposta:** Diretório independente, gratuito e de dados abertos para catalogar, preservar e dar visibilidade aos **jogos digitais feitos no Ceará** — comerciais, indies, gratuitos, demos, protótipos funcionais, projetos acadêmicos/TCCs, jogos de Game Jam e projetos contemplados por editais culturais.
- **Arquitetura:** Site 100% estático (HTML/CSS/JS puro + `data/jogos.json` + histórico de versões em `data/historico/`), hospedado no GitHub Pages com DNS/e-mail via Cloudflare e um painel local em Python (`scripts/admin.py`) usado apenas pelo mantenedor para curadoria e publicação.
- **Estado atual do acervo:**
  - **114 jogos catalogados** e **105+ desenvolvedores/estúdios** (de Fortaleza e do interior do Ceará);
  - Tabela principal com filtros (Status, Contexto/Edital, Plataforma, Loja, Cidade), pop-ups de detalhes (incluindo link automático do Gamalytic para jogos na Steam), compartilhamento por link direto (`?jogo=<id>`) e citação ABNT;
  - **Timeline interativa** (`timeline.html`) com os jogos ordenados cronologicamente por data de publicação;
  - **Estatísticas abertas** (`estatisticas.html`) com gráficos de produção por ano, contextos/editais, lojas, plataformas, cidades, status, Top 10 desenvolvedores, Top 10 gêneros, engines e uso de IA generativa;
  - **Download aberto em JSON** com histórico de versões anteriores publicadas.

---

## 2. Definição editorial de "Jogo Cearense"

Com base nos editais públicos recentes de fomento a games no Ceará — como **Lei Paulo Gustavo (Secult CE e Secultfor — Modalidade G: Produção de Games)** e **PNAB / Programa Hub de Jogos do Ceará** —, o critério adotado hoje no site considera **jogo cearense** qualquer jogo digital (comercial, indie, gratuito, demo, protótipo funcional, TCC ou de Game Jam) que atenda a pelo menos um destes critérios:

1. **Estúdio ou coletivo sediado no Ceará** (capital ou interior);
2. **Criador(a) ou direção cearense** — desenvolvido por pessoa(s) nascida(s) ou residente(s) no Ceará durante a produção;
3. **Nascido em iniciativa do Ceará** — produzido em instituições de ensino, Game Jams ou editais culturais do estado.

**Regras atuais de abrangência:**
- **Temática livre:** não precisa tratar de cultura cearense ou nordestina para entrar;
- **Coproduções:** entram quando há participação central de estúdio ou desenvolvedor(es) cearenses nos créditos.

**Pontos de fronteira abertos para debate:**
- Como lidar com **coproduções mistas** (ex.: equipe de 5 pessoas onde apenas 1 ou 2 são do Ceará)? Qual o limite mínimo justo?
- Como lidar com **jogos de pessoas cearenses que moram fora do estado**, ou **pessoas de outros estados que desenvolveram o jogo morando no Ceará**?
- Jogos **apenas ambientados no Ceará**, mas feitos fora por não cearenses, devem ficar de fora ou ter uma seção/tag separada?
- Jogos **cancelados ou perdidos** (sem link jogável atual) devem constar como registro histórico?

---

## 3. Tema central em debate: Identificar quem envia informações?

Atualmente, o site possui dois fluxos públicos de colaboração:
1. **`[enviar jogo / contato]`:** mini formulário para sugerir um novo jogo (título, desenvolvedor, cidade, publicação, status, contexto/edital, plataformas, engine, IA, capa, links e descrição).
2. **`[sugerir correção]`:** formulário pré-preenchido dentro do pop-up de cada jogo para editar qualquer campo, acompanhado de um campo obrigatório de **"Comentário / Prova da correção"** (ex.: link da Steam, edital, rede social do dev).

Ambos os formulários enviam os dados diretamente para o e-mail do mantenedor (`contato@jogoscearenses.com.br`), sem exigir login nem publicar nada automaticamente.

### O dilema
Faz sentido pedir para identificar o usuário que envia um jogo ou uma correção? E de que forma?

### Opções possíveis
- **Opção A — Totalmente anônimo (como está hoje):**
  - *Prós:* atrito mínimo, zero coleta de dados pessoais (menos preocupação com LGPD), incentiva envios rápidos.
  - *Contras:* o curador não consegue responder para tirar dúvidas, não sabe se quem enviou é o próprio desenvolvedor do jogo (o que daria maior confiabilidade) e aumenta a chance de spam ou edições sem contexto.
- **Opção B — Campo opcional de identificação (`Nome ou @contato — opcional, não será publicado`):**
  - *Prós:* mantém envio anônimo para quem prefere privacidade, mas permite que devs e pesquisadores se identifiquem para agilizar a validação ou receber retorno por e-mail.
  - *Contras:* exige cuidado básico de LGPD (deixar claro que o contato é usado apenas para curadoria e não é exibido publicamente).
- **Opção C — Identificação obrigatória (ex.: nome + e-mail ou rede social):**
  - *Prós:* reduz ruído e aumenta responsabilização/rastreabilidade.
  - *Contras:* aumenta bastante o abandono do formulário, especialmente em contribuições rápidas (como corrigir uma engine ou data).
- **Opção D — Créditos / Reconhecimento comunitário:**
  - Permitir que quem colabora bastante (ou quem desejar) apareça numa lista de colaboradores/pesquisadores no `[sobre]` — apenas mediante consentimento explícito.

---

## 4. Uso acadêmico, citação e governança de dados abertos

- O projeto já inclui no modal `[sobre]` uma **citação pronta em formato ABNT** com botão `[copiar citação]` para facilitar o uso por estudantes, jornalistas e pesquisadores.
- Os dados em `data/jogos.json` já têm **histórico de versões** salvo em `data/historico/` e schema estruturado (`Dataset` Schema.org) para indexação.
- **Pontos para pensar:**
  - Qual licença aberta declarar formalmente para os dados (`CC0 1.0`, `CC BY 4.0`, etc.)?
  - Como lidar se um desenvolvedor pedir a **remoção** de um jogo seu do catálogo (especialmente jogos de faculdade antigos, protótipos de Game Jam ou jogos retirados de circulação)?
  - Vale guardar internamente (fora do JSON público) um registro da fonte/prova de cada alteração para auditoria histórica?

---

## 5. Perguntas para começar a conversa com a outra IA

Você pode colar este arquivo e perguntar algo como:

1. *"Considerando que o projeto é um catálogo estático mantido por curadoria manual (sem login), qual o melhor equilíbrio entre atrito e confiabilidade para identificar quem envia jogos ou correções?"*
2. *"Se eu colocar um campo opcional de identificação (nome/@/e-mail), quais cuidados simples devo tomar em termos de LGPD e transparência no formulário?"*
3. *"Como você refinaria os critérios editoriais do que é um 'jogo cearense' para resolver casos de fronteira (coproduções, devs que saíram do Ceará, protótipos e jogos cancelados)?"*
4. *"Se um desenvolvedor pedir para remover um jogo seu que já está listado, qual política editorial justa devo adotar e deixar escrita no `[sobre]`?"*
5. *"Quais melhorias de governança ou metadados tornariam esse acervo ainda mais valioso para pesquisadores, jornalistas e editais públicos?"*
