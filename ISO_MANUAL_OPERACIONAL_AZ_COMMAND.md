# 📘 Procedimento Operacional Padrão (POP) & Manual de Operação — AZ-COMMAND

**Padrão Documental:** Alinhado à estrutura de informação documentada da **ISO 9001:2026**  
**Aplicação:** `AZ-COMMAND` — Gestão Comercial B2B (Autopeças) • PWA Offline-First & Mobile-First

| Campo de Controle | Valor |
| :--- | :--- |
| **Código do Documento** | `POP-AZC-001` |
| **Revisão** | `1.0` |
| **Data de Emissão** | `21/12/2026` |
| **Versão do Sistema** | `AZ-COMMAND v1.0.0` (contrato combo `az-ecosystem-v1`) |
| **URL Oficial (HTTPS)** | https://wallacextreme.github.io/az-command/ |
| **Repositório Oficial** | https://github.com/wallacextreme/az-command |
| **Classificação** | Uso interno — Operação Comercial, Balcão, Caixa e Gestão |
| **Periodicidade de Revisão** | A cada nova versão relevante do sistema ou a cada 12 meses |

### Controle de Revisões

| Revisão | Data | Descrição da Alteração | Responsável |
| :--- | :--- | :--- | :--- |
| `1.0` | `21/12/2026` | Emissão inicial cobrindo todas as telas, rotina diária etapa por etapa, protocolo de passagem de bastão, integração `az-ecosystem-v1`, backup e troubleshooting. | A definir pela loja |

### Quadro de Aprovação (preenchimento pela liderança)

| Papel | Nome | Assinatura / Data |
| :--- | :--- | :--- |
| **Elaborado por** | ____________________________ | ____ / ____ / ______ |
| **Revisado por** | ____________________________ | ____ / ____ / ______ |
| **Aprovado por** | ____________________________ | ____ / ____ / ______ |

---

## Sumário

1. [Objetivo, Escopo e Papéis na Operação](#1-objetivo-escopo-e-papéis-na-operação)
2. [Acesso, Instalação (Celular/Desktop) e Funcionamento Offline](#2-acesso-instalação-celulardesktop-e-funcionamento-offline)
3. [Mapa Geral do Sistema e Fluxo Comercial](#3-mapa-geral-do-sistema-e-fluxo-comercial)
4. [Procedimento Operacional Etapa por Etapa (Rotina Diária Completa)](#4-procedimento-operacional-etapa-por-etapa-rotina-diária-completa)
5. [Protocolo Oficial de Passagem de Bastão (Quando Alguém Para no Meio)](#5-protocolo-oficial-de-passagem-de-bastão-quando-alguém-para-no-meio)
6. [Referência Completa de Telas, Botões, Campos e Filtros](#6-referência-completa-de-telas-botões-campos-e-filtros)
7. [Integração Combo (AZ-COMMAND ↔ AZ-PLAYBOOK — `az-ecosystem-v1`)](#7-integração-combo-az-command--az-playbook--az-ecosystem-v1)
8. [Gestão de Metas, Backup JSON, Exportação CSV e Dados Demo](#8-gestão-de-metas-backup-json-exportação-csv-e-dados-demo)
9. [Tratamento de Não Conformidades e Solução de Problemas (Troubleshooting)](#9-tratamento-de-não-conformidades-e-solução-de-problemas-troubleshooting)
10. [Glossário Operacional e Aviso de Alinhamento ISO 9001:2026](#10-glossário-operacional-e-aviso-de-alinhamento-iso-90012026)

---

## 1. Objetivo, Escopo e Papéis na Operação

### 1.1. Objetivo
Padronizar o uso diário do **AZ-COMMAND** para que **qualquer colaborador** — mesmo sem treinamento prévio ou assumindo no meio do expediente — saiba exatamente:
- Onde clicar;
- O que registrar em cada etapa da venda B2B para oficinas;
- Como identificar rapidamente o que já foi feito e o que está pendente;
- Como proteger os dados com backup local e manter a operação funcionando mesmo sem internet.

### 1.2. O que o sistema controla (e o que não substitui)

| Controla no AZ-COMMAND | Não substitui (usar sistema próprio da loja) |
| :--- | :--- |
| Carteira de oficinas / clientes PJ (Curva A/B/C e status RAC) | Emissão de NF-e, NFC-e, boletos ou escrita fiscal |
| Vendas realizadas, venda agregada (*cross-sell*) e campanhas | Controle contábil oficial ou SPED |
| Orçamentos, conversão, motivos de perda e SLA de WhatsApp | Controle de estoque físico item a item / WMS |
| Rotina diária 10/10 de ligações estratégicas e follow-ups | Folha de pagamento / ponto eletrônico |
| Entregas, SLA de motoboys e índice de peça certa na 1ª vez | Rastreamento GPS em tempo real |
| Alinhamento diário (Meio/Fim do Dia) e Planos de Ação RAC | Sincronização automática em nuvem entre celulares diferentes *(a troca entre aparelhos é feita via arquivo JSON de Backup ou ponte `az-ecosystem-v1`)* |
| Supervisão rápida de caixa comercial (abertura, entradas, sangrias e divergência) | Conciliação bancária automática |

### 1.3. Papéis na Operação

| Papel | Responsabilidade Principal no AZ-COMMAND |
| :--- | :--- |
| **Vendedor / Balconista** | Executar a Rotina 10/10, lançar orçamentos com tempo de resposta do WhatsApp, fechar vendas (marcando *cross-sell*), registrar ligações e encerrar orçamentos abertos. |
| **Expedição / Despacho** | Registrar saídas/entregas de motoboys (`+ → Entrega`), informar tempo real vs. meta SLA e sinalizar se a peça foi certa na 1ª tentativa (com motivo de troca se não for). |
| **Conferente de Caixa** | Executar o fechamento diário na tela **Caixa**, puxar vendas do dia, lançar abertura/sangrias/saldo contado e justificar qualquer divergência. |
| **Líder / Gerente Comercial** | Cadastrar metas (`LOJA`, `VENDEDOR`, `CAMPANHA`), conduzir o **Alinhamento** de Meio e Fim do Dia, acompanhar quedas no **Alerta RAC**, cobrar Planos RAC e garantir o **Backup JSON** diário. |

---

## 2. Acesso, Instalação (Celular/Desktop) e Funcionamento Offline

### 2.1. Endereço Oficial (HTTPS)
Acesse: **https://wallacextreme.github.io/az-command/**

> [!IMPORTANT]
> Para que o modo **100% offline** e o botão **Instalar aplicativo** funcionem no celular, abra sempre pela URL **HTTPS** oficial acima (não use aba anônima).

### 2.2. Como Instalar como Aplicativo (PWA)

| Dispositivo | Passo a passo |
| :--- | :--- |
| **Android (Chrome ou Edge)** | 1. Abra `https://wallacextreme.github.io/az-command/`.<br>2. Toque no menu **⋮** (canto superior direito).<br>3. Toque em **Instalar aplicativo** (ou **Adicionar à tela inicial**).<br>4. Confirme. O ícone **AZ-COMMAND** aparecerá junto aos seus apps. |
| **iPhone / iPad — iOS (Safari)** | 1. Abra a URL no **Safari**.<br>2. Toque no ícone **Compartilhar** (quadrado com seta para cima).<br>3. Role para baixo e toque em **Adicionar à Tela de Início**.<br>4. Toque em **Adicionar**. |
| **Desktop (Chrome ou Edge)** | 1. Abra a URL oficial.<br>2. Clique no ícone **Instalar AZ-COMMAND** na barra de endereços (canto direito).<br>3. Confirme para fixar o atalho na Área de Trabalho/Menu Iniciar. |

### 2.3. Execução Local Opcional no Windows (sem GitHub Pages)
Se desejar rodar o preview local a partir da pasta do projeto:
1. Abra `C:\Users\Usu\Documents\Workspace 2026\az-command`.
2. Dê duplo clique em `INICIAR_AZ_COMMAND.bat`.
3. O navegador abrirá `http://localhost:4173`. Mantenha a janela preta aberta enquanto usar o preview local.

### 2.4. Como Funciona o Modo Offline-First e Onde Ficam os Dados
- **Banco local:** todos os registros são gravados imediatamente no navegador do próprio aparelho via **IndexedDB** (`AzCommandDB`, com 8 tabelas: `clients`, `sales`, `quotes`, `calls`, `deliveries`, `goals`, `dailyHuddles`, `cashControl`).
- **Preferências locais:** filtros globais, tema escuro/claro, controle de limpeza de base e URL do `AZ-PLAYBOOK` ficam no `localStorage`.
- **Sem internet:** após o primeiro carregamento completo, o *Service Worker* (`sw.js`) mantém todas as telas e estilos em cache. O indicador no topo/rodapé muda automaticamente entre **Online** e **Offline**, e você pode continuar cadastrando, filtrando e consultando tudo normalmente.

> [!WARNING]
> **ATENÇÃO — REGRA DE OURO DOS DADOS**
> 1. **NUNCA opere em aba anônima / privada**: ao fechar a janela, o navegador apaga os dados.
> 2. **NUNCA limpe "dados de site / cookies / cache"** do navegador sem antes exportar um **Backup JSON** em **Ajustes**.
> 3. **Cada aparelho tem seu próprio banco local**: ao trocar de celular ou computador, exporte o Backup JSON no aparelho antigo e importe no novo.

---

## 3. Mapa Geral do Sistema e Fluxo Comercial

### 3.1. Ciclo Diário Padrão

```mermaid
flowchart TD
    A["1. Abertura: Revisar Metas, Alinhamento e Caixa anterior"] --> B["2. Rotina 10/10: Ligar para as 10 oficinas prioritarias"]
    B --> C["3. Orcamento (+ > Orc.): Registrar valor e SLA WhatsApp"]
    C --> D{"Fechou pedido?"}
    D -- "Sim" --> E["4. Venda (+ > Venda): Vincular orcamento e marcar Cross-Sell"]
    D -- "Nao" --> F["Encerrar como PERDIDO com motivo obrigatorio"]
    E --> G["5. Entrega (+ > Entrega): Motoboy, SLA e Peca Certa 1a vez"]
    G --> H["6. Alinhamento Meio do Dia (12h): Salvar e Copiar Resumo"]
    H --> I["7. Carteira e Raio-X: Tratar quedas no Alerta RAC"]
    I --> J["8. Fim do Dia: Fechar orcamentos, Alinhamento Fim do Dia, Caixa e Backup JSON"]
```

### 3.2. Navegação (Mobile vs. Desktop)

| Destino | No Celular (Barra Inferior) | No Desktop (Sidebar Esquerda) | Para que serve |
| :--- | :--- | :--- | :--- |
| **Painel** | `Painel` | `Dashboard` | KPIs, metas, *Comps*, gráficos, Top Oficinas e Alerta RAC |
| **Oficinas** | `Oficinas` | `Oficinas & RAC` | Carteira PJ, cadastro/edição, botão Exportar p/ AZ-PLAYBOOK e acesso ao **Raio-X** |
| **Operação** | `Operação` | `Operação` | Listagens filtráveis e CSV de `Vendas`, `Orçamentos`, `Rotina 10/10` e `Entregas` |
| **Alinhamento** | Ícone de equipe no **topo direito** (ou botão `Alinhamento` no Painel) | `Alinhamento` | Resumo automático do dia, botão **Copiar Resumo** e histórico por turno |
| **Caixa** | `Caixa` | `Caixa Comercial` | Conferência diária de entradas, sangrias e divergência |
| **Ajustes** | `Ajustes` | `Metas & Backup` | Metas, Backup JSON, Integração `az-ecosystem-v1`, Demo/Limpeza e guia PWA |
| **Botão `+` (FAB)** | Canto inferior direito (em qualquer tela) | Canto inferior direito / botão `Ação Rápida` na sidebar | Lançamento rápido em 10 segundos: **Venda**, **Orç.**, **10/10** e **Entrega** |

### 3.3. Legenda Visual de Cores, Curvas e Status

| Elemento | Significado Operacional |
| :--- | :--- |
| **Verde** | Meta batida, dentro do SLA, pedido com *cross-sell*, peça certa na 1ª vez, delta positivo (*Comp*) ou status `ATIVO`. |
| **Laranja** | Ação principal, destaque do AZ-COMMAND, progresso em andamento ou oficina Curva `A`. |
| **Âmbar / Amarelo** | Atenção moderada, orçamento `ABERTO`, próximo do limite do SLA ou status `EM_QUEDA`. |
| **Vermelho** | Alerta crítico: abaixo da meta, fora do SLA (WhatsApp ou entrega atrasada), peça errada, perda de orçamento, divergência de caixa, queda *Comp* ou status `RAC_INATIVO`. |
| **Curva `A` / `B` / `C`** | Prioridade de faturamento da oficina (`A` estratégica, `B` intermediária, `C` base). |
| **`ATIVO`** | Oficina comprando dentro da rotina normal. |
| **`EM_QUEDA`** | Oficina com queda de compras — exige atenção comercial e plano de ação. |
| **`RAC_INATIVO`** | Oficina parada/inativa — **prioridade máxima** na recuperação RAC e na Rotina 10/10. |
| **`PROSPECT`** | Oficina nova em prospecção — foco no primeiro pedido. |

---

## 4. Procedimento Operacional Etapa por Etapa (Rotina Diária Completa)

> [!TIP]
> **Primeira abertura:** o sistema carrega automaticamente uma **base de demonstração** realista (16 oficinas, vendas de 95 dias + ano anterior, 7/10 ligações de hoje). Antes de começar a operação real da sua loja, vá em **Ajustes → Limpar Todos os Dados**, cadastre suas metas e oficinas (ou importe um backup JSON).

### Etapa 1 — Abertura e Preparação (Início do Expediente)
1. Abra o **AZ-COMMAND** e confira o status **Online** ou **Offline** no topo/sidebar.
2. No primeiro dia do mês (ou ao iniciar), vá em **Ajustes → Cadastrar / Atualizar Meta** e confirme a meta mensal de `LOJA`, `VENDEDOR` e `CAMPANHA`, além de `Ligações/dia` (padrão `10`), `SLA WA (m)` (padrão `5`) e `SLA Ent. (m)` (padrão `45`).
3. Abra **Alinhamento → Histórico** e leia o último registro (`FIM_DIA` do dia anterior) para saber quais oficinas ficaram prioritárias e quais gargalos devem ser atacados hoje.
4. Abra **Caixa → Histórico** e confirme o saldo de fechamento do dia anterior antes de abrir o caixa de hoje.

### Etapa 2 — Execução da Rotina 10/10 (Prospecção e Giro Diário)
1. Acesse **Operação → Rotina 10/10** (ou toque no botão **`10/10 (X/10)`** no Painel).
2. Observe a **Lista Sugerida — Rotina 10/10 de Hoje**: o sistema ordena automaticamente as 10 oficinas mais urgentes (priorizando `RAC_INATIVO`, `EM_QUEDA`, `PROSPECT`, Curva `A` e maior tempo sem compra).
3. Toque em **Ligar** na primeira oficina pendente (as já acionadas hoje aparecem em verde com `✓ Feita`).
4. No modal **Ação Rápida → 10/10** (ou tocando em `+ → 10/10`):
   - Confira ou troque a **Oficina** pelos chips rápidos no topo;
   - Escolha o **Tipo**: `Rotina 10/10`, `RAC Recuperação`, `Pós-Venda` ou `Prospecção`;
   - Escolha o **Resultado**: `Orçamento gerado`, `Venda fechada`, `Sem demanda hoje`, `Não atendeu` ou `Reagendado`;
   - Preencha **Próximo Contato** (se precisar retornar) e **Notas** curtas e objetivas;
   - Toque em **Registrar Ligação**.
5. Repita até atingir **`10 / 10`** no card **Rotina 10/10 do Dia** no Painel.

### Etapa 3 — Orçamentos e Controle de SLA WhatsApp
1. Sempre que uma oficina pedir cotação, toque no botão flutuante **`+`** → aba **Orç.**.
2. Preencha:
   - **Oficina / Cliente PJ** (obrigatório);
   - **Valor Estimado (R$)** (obrigatório);
   - **Resp. WhatsApp (min)**: quantos minutos levou para responder no WhatsApp. *(Se passar da meta de SLA configurada, aparece automaticamente um alerta vermelho.)*;
   - **Vendedor** e **Canal** (`WhatsApp`, `Telefone`, `Balcão` ou `Externo`);
   - **Status**: `Aberto` (aguardando retorno), `Fechado` ou `Perdido`.
3. Se selecionar **`Perdido`**, o campo **Motivo da Perda** aparece e deve ser classificado (`Preço`, `Sem estoque`, `Prazo de entrega`, `Sem retorno` ou `Outro`).
4. Adicione em **Observações** as peças cotadas ou condição combinada e toque em **Registrar Orçamento**.
5. **Acompanhamento durante o dia:** em **Operação → Orçamentos**, use os botões **`Fechar`** ou **`Perder`** diretamente nos cards `Aberto`. *(Ao clicar em **Perder**, digite `1` = Preço, `2` = Sem estoque, `3` = Prazo, `4` = Sem retorno ou `5` = Outro.)*

### Etapa 4 — Registro de Vendas e Venda Agregada (Cross-Sell)
1. Ao confirmar um pedido, toque em **`+`** → aba **Venda**.
2. Preencha:
   - **Oficina / Cliente PJ** (obrigatório);
   - **Valor Total (R$)** e **Qtd. Itens** (obrigatórios);
   - **Vendedor**, **Canal**, **Pagamento** (`PIX`, `Faturado`, `Cartão` ou `Dinheiro`) e **Campanha** (se houver).
3. **Destaque — Venda Agregada (*Cross-Sell*):** se o cliente levou um item extra oferecido na venda (ex.: aditivo, filtro, disco junto da pastilha), marque o toggle **"Teve venda agregada (cross-sell)?"** e informe o **Valor da venda agregada (R$)**.
4. Se a venda veio de um orçamento aberto, selecione-o em **Vincular orçamento aberto (opcional)** — ao salvar, esse orçamento é **automaticamente marcado como `FECHADO`**.
5. Toque em **Registrar Venda**.

### Etapa 5 — Entregas, Motoboys e "Peça Certa na 1ª Vez"
1. Ao concluir o despacho/entrega de um pedido, toque em **`+`** → aba **Entrega**.
2. Preencha:
   - **Oficina** e **Motoboy** (obrigatórios);
   - **Pedido (opcional)**: vincule à venda correspondente (importante para que filtros de motoboy/atraso no Painel cruzem corretamente com as vendas);
   - **Meta SLA (min)** (padrão `45`) e **Tempo Real (min)**.
3. Confira o selo automático na tela:
   - Verde: `NO PRAZO — X min de folga`;
   - Vermelho: `ATRASADA — X min acima do SLA`.
4. **Conferência de qualidade:** mantenha marcado **"Peça certa na 1ª tentativa?"** se não houve erro/troca. Se houve erro ou devolução, **desmarque** e preencha obrigatoriamente o **Motivo da troca/devolução** (ex.: referência incorreta, ano/modelo divergente).
5. Toque em **Registrar Entrega**.

### Etapa 6 — Alinhamento de Meio do Dia (Recomendado ~12h)
1. Abra **Alinhamento** (sidebar no desktop ou ícone de equipe no topo do celular).
2. Revise os 4 cards automáticos do dia: **Faturado Hoje**, **Falta para Meta**, **Orç. Abertos** e **Atrasos / 10/10**.
3. No formulário **Registrar Alinhamento & Plano RAC**:
   - Selecione o turno **`Meio do Dia`**;
   - Revise as **Oficinas prioritárias** (o sistema já pré-preenche as pendentes mais urgentes);
   - Registre em **Travamentos / Gargalos** qualquer falta de estoque, atraso de motoboy ou objeção de preço;
   - Escreva em **Plano de Ação** o que precisa acontecer até o fim da tarde;
   - Toque em **Salvar Alinhamento**.
4. Toque em **Copiar Resumo** e cole no grupo de WhatsApp da equipe/gerência.

### Etapa 7 — Gestão de Carteira, Raio-X e Recuperação RAC
1. No **Painel**, verifique o gráfico **Alerta RAC — Maiores Quedas**.
2. Clique em qualquer barra ou nome de oficina para abrir o **Raio-X** completo da conta.
3. Na tela **Raio-X**, analise:
   - Resumo financeiro (`Hoje`, `Semana (7d)`, `Mês Atual`, `Mês Anterior`, `Ticket Médio`, `Meta Mensal` e variação *Comps* `%` e `R$`);
   - Gráfico **Evolução de Compras da Oficina** (alterne entre **Diário** e **Mensal**);
   - Termômetro operacional (`Venda Agregada`, `SLA WhatsApp`, `Orçamentos` e `Entregas` com contagem de atrasos e peça errada).
4. Se precisar registrar contato imediato, use os botões de **1 toque** (`Orç. Gerado`, `Venda Fechada`, `Sem Demanda`, `Não Atendeu`) ou o botão `+ Detalhada`.
5. No bloco **Plano de Ação RAC**, descreva a ação de recuperação, defina a **Data de Cobrança**, ajuste o **Status da Conta** se necessário e clique em **Salvar Plano RAC**.

### Etapa 8 — Fechamento do Expediente, Caixa Comercial e Backup Obrigatório
1. **Orçamentos:** em **Operação → Orçamentos**, feche ou marque como perdidos todos os orçamentos já respondidos hoje (deixe `Aberto` apenas o que realmente ficou para o próximo dia).
2. **Alinhamento Fim do Dia:** em **Alinhamento**, registre o turno **`Fim do Dia`**, salve e clique em **Copiar Resumo**.
3. **Caixa Comercial:**
   - Acesse **Caixa** e confirme a **Data** de hoje;
   - Clique em **Puxar Vendas do Dia** — o sistema soma automaticamente as vendas por meio de pagamento (`Dinheiro`, `PIX`, `Cartão`, `Faturado PJ`);
   - Informe **Abertura (R$)** e **Sangrias (R$)**;
   - Confira o **Saldo Dinheiro Esperado** (`Abertura + Dinheiro - Sangrias`);
   - Conte o dinheiro físico na gaveta e digite em **Saldo Contado no Fechamento (R$)**;
   - Se **Divergência** for diferente de `R$ 0,00` (aparecerá em vermelho), explique o motivo em **Observações da Conferência**;
   - Clique em **Salvar Fechamento de Caixa**.
4. **Backup Obrigatório (diário):**
   - Acesse **Ajustes → Backup & Portabilidade (JSON)**;
   - Clique em **Exportar Backup JSON** (`az-command-backup-YYYY-MM-DD.json`);
   - Guarde o arquivo fora do navegador (ex.: Google Drive, pasta segura da loja ou WhatsApp privado do gestor).

---

## 5. Protocolo Oficial de Passagem de Bastão (Quando Alguém Para no Meio)

Esta seção garante **continuidade imediata** quando um vendedor/operador precisa sair, trocar de turno ou entregar a operação para outra pessoa no meio do dia.

### 5.1. Checklist de SAÍDA (Quem está parando — leva 2 minutos)
- [ ] **1. Lançar o que está na cabeça/WhatsApp:** registrar qualquer venda, orçamento, ligação ou entrega pendente usando o botão `+`.
- [ ] **2. Atualizar orçamentos decididos:** marcar em **Operação → Orçamentos** os que já fecharam ou foram perdidos.
- [ ] **3. Salvar Alinhamento de Passagem:** abrir **Alinhamento**, selecionar o turno (`Meio do Dia` ou `Fim do Dia`), escrever em **Plano de Ação** exatamente **onde parou e qual cliente responder primeiro**, e salvar.
- [ ] **4. Copiar Resumo:** clicar em **Copiar Resumo** e enviar para o substituto / grupo da loja.
- [ ] **5. Exportar Backup JSON (obrigatório se trocar de celular/PC):** ir em **Ajustes → Exportar Backup JSON** e enviar o arquivo `az-command-backup-YYYY-MM-DD.json` para quem vai assumir.

### 5.2. Checklist de RETOMADA (Quem está assumindo — leva 3 minutos)
- [ ] **1. Se for em outro aparelho:** abrir **Ajustes → Importar Backup JSON** e selecionar o último arquivo enviado pelo operador anterior *(isso restaura 100% do estado atual do banco)*.
- [ ] **2. Fazer o Diagnóstico Instantâneo** seguindo exatamente a tabela abaixo:

| Ordem | Onde Abrir | O que Verificar | Como Saber Onde Retomar |
| :---: | :--- | :--- | :--- |
| **1º** | **Alinhamento → Histórico** | Registro mais recente de hoje | Leia **Prioridades**, **Gargalos** e **Plano de Ação** deixados por quem saiu. |
| **2º** | **Operação → Rotina 10/10** | Lista Sugerida de Hoje | Oficinas em verde com `✓ Feita` já foram ligadas hoje. **Comece pela primeira que tem o botão `Ligar`.** |
| **3º** | **Operação → Orçamentos** | Itens com badge amarelo **`Aberto`** | Todos esses orçamentos ainda aguardam retorno do cliente ou fechamento. |
| **4º** | **Operação → Entregas** | Filtro `Entregas Atrasadas = Somente Atrasadas` + selo `Peça Errada` | Priorize contato com oficinas que sofreram atraso ou troca hoje. |
| **5º** | **Painel** | Cards **Faturamento vs Meta** + **Alerta RAC** | Veja quanto falta para a meta do dia e quais oficinas exigem atenção imediata. |
| **6º** | **Caixa → Histórico** | Data de hoje na lista | Se hoje **não** aparecer no histórico, o fechamento do caixa ainda precisa ser feito no fim do turno. |

### 5.3. Modelo Copiável de Mensagem de Passagem de Turno (WhatsApp)

```text
*PASSAGEM DE TURNO — AZ-COMMAND*
Data/Hora: __/__/____ às __:__
Quem sai: [Nome] | Quem assume: [Nome]

• Parei em: [Ex.: Rotina 10/10 em 6/10 — próxima: Pit Stop Avenida]
• Orçamentos abertos urgentes: [Nome da oficina / valor]
• Entregas com atraso ou troca: [Nenhuma / Oficina + motivo]
• Caixa do dia: [Aberto / Já conferido]
• Backup JSON anexado? [SIM — nome do arquivo / Mesmo aparelho]

(Cole abaixo o texto gerado pelo botão "Copiar Resumo" do Alinhamento)
```

---

## 6. Referência Completa de Telas, Botões, Campos e Filtros

### 6.1. Barra de Filtros Globais Combináveis (Painel e Operação)
No celular, os filtros ficam recolhidos em uma barra compacta com botão **Filtros** (abre painel inferior). No desktop, ficam expandidos no topo. Todos os filtros são **persistidos automaticamente** e podem ser combinados ao mesmo tempo:

| Filtro | Opções / Comportamento |
| :--- | :--- |
| **Período** | `Hoje`, `Ontem`, `Últimos 7 dias`, `Mês Atual`, `Mês Anterior`, `Trimestre`, `Ano`, `Personalizado` (`Data Início` e `Data Fim`). |
| **Comparação (*Comps*)** | `vs Per. Anterior`, `vs Ano Anterior` ou `Sem Comp`. Exibe deltas `%` e `R$` (ou `p.p.` / `min`). |
| **Oficina / Cliente PJ** | Busca rápida com autocomplete por nome ou bairro/corredor. |
| **Curva / Tier** | `Todas`, `Curva A`, `Curva B`, `Curva C`. |
| **Status da Oficina** | `Todos`, `Ativo`, `Em Queda`, `RAC Inativo`, `Prospect`. |
| **Vendedor** | Lista dinâmica baseada nas vendas, orçamentos e metas cadastradas. |
| **Canal** | `Todos`, `WhatsApp`, `Telefone`, `Balcão`, `Externo`. |
| **Campanha** | Lista dinâmica baseada nas vendas e metas de campanha. |
| **Motoboy** | Filtra entregas (e vendas vinculadas por `saleId`). |
| **Venda Agregada** | `Todos`, `Somente Sim`, `Somente Não`. |
| **Entregas Atrasadas** | `Todas`, `Somente Atrasadas`, `Somente no Prazo`. |
| **WhatsApp SLA** | `Todos`, `Fora do SLA`, `Dentro do SLA` (compara contra a meta `SLA WA` da loja). |
| **Limpar filtros** | Restaura os padrões (`Mês Atual` e `vs Per. Anterior`). |

### 6.2. Resumo das 7 Telas do Sistema

| Tela | Principais Ações Disponíveis |
| :--- | :--- |
| **Painel (`Dashboard`)** | 6 KPIs com barra de progresso e *Comps* (Faturamento vs Meta, Conversão, Venda Agregada, Rotina 10/10, SLA WhatsApp, SLA Entregas); gráficos interativos (Faturamento vs Meta vs Comp, Top Oficinas clicável, Alerta RAC clicável, Motivos de Perda, Mix por Canal, Desempenho por Vendedor); atalhos `Alinhamento` e `10/10`. |
| **Oficinas (`Oficinas & RAC`)** | Busca por nome/contato/bairro, filtros por Curva e Status, `+ Nova Oficina`, `Exportar p/ AZ-PLAYBOOK`, e em cada card: `Raio-X`, ícone de telefone (`+ → 10/10`) e ícone de engrenagem (editar oficina). |
| **Raio-X da Oficina** | Link clicável de WhatsApp (`wa.me`), botões `Nova Venda`, `Orçamento` e `Editar`; resumo financeiro + *Comps*; gráfico **Diário / Mensal**; **Plano de Ação RAC** editável com data de cobrança e status; termômetro operacional; ligações em **1 toque**; histórico de entregas e orçamentos com botões `Fechar` / `Perder`. |
| **Operação** | Botão `Exportar CSV` (respeita os filtros ativos) + 4 sub-abas: `Vendas`, `Orçamentos`, `Rotina 10/10` (lista prioritária + histórico) e `Entregas` (ranking de SLA por motoboy + histórico). |
| **Alinhamento** | Cards automáticos do dia, texto pronto para WhatsApp, botão `Copiar Resumo`, formulário de turno (`Meio do Dia` / `Fim do Dia`) e histórico. |
| **Caixa Comercial** | Botão `Puxar Vendas do Dia`, campos de abertura/entradas/sangrias/contagem, cálculo instantâneo de **Saldo Dinheiro Esperado** e **Divergência**, observações e histórico. |
| **Ajustes (`Metas & Backup`)** | Status Online/Offline + total de registros, **Integração Combo `AZ-PLAYBOOK`**, **Backup JSON (Exportar/Importar)**, **Dados Demo / Limpar Tudo**, cadastro/edição de **Metas** (`LOJA`, `VENDEDOR`, `CAMPANHA`) e guia de instalação PWA. |

### 6.3. Modal de Ação Rápida (Botão Flutuante `+`)

| Aba | Campos Obrigatórios (`*`) | Regras Especiais |
| :--- | :--- | :--- |
| **Venda** | Oficina, Valor Total (`R$`), Qtd. Itens | Toggle **Teve venda agregada (cross-sell)?** libera o campo de valor agregado; vincular um orçamento aberto muda-o automaticamente para `FECHADO`. |
| **Orç.** | Oficina, Valor Estimado (`R$`) | Alerta vermelho automático se `Resp. WhatsApp (min)` passar da meta SLA; status `Perdido` exibe o seletor **Motivo da Perda**. |
| **10/10** | Oficina | Chips no topo mostram as **Top 10 Oficinas Prioritárias Hoje** (verde `✓` = já ligada). |
| **Entrega** | Oficina, Motoboy, Meta SLA, Tempo Real | Selo automático `NO PRAZO` / `ATRASADA`; desmarcar **Peça certa na 1ª tentativa?** libera o campo **Motivo da troca/devolução**. |

---

## 7. Integração Combo (`AZ-COMMAND` ↔ `AZ-PLAYBOOK` — `az-ecosystem-v1`)

O `AZ-COMMAND` suporta troca offline segura de dados em mão dupla com o app complementar `AZ-PLAYBOOK` usando o contrato **`az-ecosystem-v1`**.

1. **Configurar atalho rápido:**
   - Vá em **Ajustes → Integração Combo — AZ-PLAYBOOK**.
   - Cole a URL (`https://...` ou `http://...`) em **URL do AZ-PLAYBOOK** e clique em **Salvar URL**. *(Protocolos inseguros como `javascript:` são bloqueados automaticamente.)*
   - O botão **Abrir AZ-PLAYBOOK** passa a aparecer na sidebar desktop e no cabeçalho mobile (abre em nova aba).
2. **Exportar Carteira (`AZ-COMMAND` → `AZ-PLAYBOOK`):**
   - Clique em **Exportar Carteira p/ AZ-PLAYBOOK (JSON)** em **Ajustes** ou em **Exportar p/ AZ-PLAYBOOK** na tela de **Oficinas**.
   - É gerado o arquivo `az-command-to-playbook-YYYY-MM-DD.json` contendo `payload.clients` (com faturamento mês atual, mês anterior e `compDeltaPct`) e `payload.todayTargets` (meta diária, faturado hoje e ligações feitas hoje).
3. **Importar Retorno (`AZ-PLAYBOOK` → `AZ-COMMAND`):**
   - Clique em **Importar Retorno do AZ-PLAYBOOK (JSON)** em **Ajustes** e selecione o arquivo gerado pelo `AZ-PLAYBOOK`.
   - **Proteção contra erro:** o sistema valida estritamente versão (`az-ecosystem-v1`), origem (`AZ-PLAYBOOK`), datas e valores **antes** de gravar qualquer coisa. Se o arquivo estiver inválido ou corrompido, aborta com mensagem clara sem alterar o banco.
   - **Transação atômica e deduplicação:** quando válido, grava `calls`, `quotes`, `sales`, `racPlans` e `huddles` em uma única transação no IndexedDB, ignorando duplicatas caso o mesmo arquivo seja reimportado.

---

## 8. Gestão de Metas, Backup JSON, Exportação CSV e Dados Demo

### 8.1. Como Cadastrar ou Atualizar Metas
Em **Ajustes → Cadastrar / Atualizar Meta**:
1. Escolha **Período (`YYYY-MM`)**, **Escopo** (`LOJA`, `VENDEDOR` ou `CAMPANHA`) e **Nome do Alvo** *(para `VENDEDOR`, use exatamente o mesmo nome selecionado nas vendas/orçamentos)*.
2. Preencha `Meta R$`, `Conv. %`, `Agreg. %`, `Ligações/dia`, `SLA WA (m)` e `SLA Ent. (m)`.
3. Clique em **Salvar Meta** *(se já existir meta com mesmo período, escopo e alvo, ela é atualizada automaticamente)*.

### 8.2. Backup JSON Completo vs. CSV Filtrado

| Recurso | Onde Fica | O que Gera | Quando Usar |
| :--- | :--- | :--- | :--- |
| **Exportar Backup JSON** | `Ajustes` | `az-command-backup-YYYY-MM-DD.json` (todas as 8 tabelas) | Diariamente no fechamento, antes de limpar navegador ou ao trocar de aparelho. |
| **Importar Backup JSON** | `Ajustes` | Restaura as 8 tabelas dentro de transação | Ao assumir em outro dispositivo ou recuperar após perda de cache. *(Substitui os dados atuais do aparelho.)* |
| **Exportar CSV** | `Operação` | `az-command-vendas.csv`, `-orcamentos.csv`, `-ligacoes.csv` ou `-entregas.csv` (separador `;`, UTF-8 BOM para Excel pt-BR) | Relatórios filtrados para planilha, reunião ou auditoria. |

### 8.3. Dados Demo e Limpeza Total
- **Carregar Dados Demo:** substitui os dados atuais pela base fictícia de demonstração (exige confirmação). Ideal para treinar um novo colaborador sem misturar com vendas reais.
- **Limpar Todos os Dados:** apaga permanentemente todas as 8 tabelas locais (exige confirmação). **Exporte um Backup JSON antes** se houver dados reais.

---

## 9. Tratamento de Não Conformidades e Solução de Problemas (Troubleshooting)

| Sintoma / Problema | Causa Provável | Como Resolver |
| :--- | :--- | :--- |
| **Dados sumiram ao reabrir o PWA** | Uso em aba anônima, troca de navegador/aparelho ou limpeza de cache/cookies | Evite aba anônima. Vá em **Ajustes → Importar Backup JSON** e restaure o último arquivo salvo. |
| **Botão "Instalar aplicativo" não aparece no celular** | Acesso por `http://` em IP local em vez de HTTPS, ou navegador incompatível | Acesse sempre `https://wallacextreme.github.io/az-command/` no Chrome/Edge (Android) ou Safari (iOS). |
| **Erro ao importar Backup JSON** | Arquivo corrompido, editado manualmente ou não pertence ao `AZ-COMMAND` v1 | O sistema bloqueia a importação para proteger seus dados. Selecione o arquivo `.json` original gerado em **Exportar Backup JSON**. |
| **Erro ao importar arquivo `az-ecosystem-v1`** | Arquivo da própria origem `AZ-COMMAND`, versão diferente de `az-ecosystem-v1`, campo inválido ou valor negativo | Confira se é o arquivo de **retorno** exportado pelo `AZ-PLAYBOOK`. Nada foi gravado no banco; corrija/reexporte na origem. |
| **Importação do `AZ-PLAYBOOK` ignorou registros ("sem oficina")** | `clientId` ou `clientName` não bate com nenhuma oficina cadastrada no `AZ-COMMAND` | Cadastre a oficina ou alinhe o nome exato em **Oficinas**, depois reimporte o JSON (itens já importados serão deduplicados). |
| **Divergência diferente de `R$ 0,00` no Caixa** | Falta de lançamento de venda em dinheiro, sangria não lançada ou diferença de troco | Reconte a gaveta, revise vendas em `DINHEIRO` em **Operação → Vendas** e registre justificativa em **Observações da Conferência**. |
| **Orçamento sumiu da lista de `Abertos`** | Foi vinculado a uma venda em `+ → Venda` ou encerrado como `Fechado`/`Perdido` | Verifique em **Operação → Orçamentos** (ajuste o filtro de período se necessário). |
| **Filtro de Motoboy / Atraso não mostra o valor da venda no Painel** | Entrega foi registrada sem vincular o campo **Pedido (opcional)** | Ao lançar novas entregas em `+ → Entrega`, sempre vincule o pedido correspondente. |
| **Versão antiga continua aparecendo após atualização online** | Cache do Service Worker ainda ativo na aba aberta | Feche todas as abas/app do `AZ-COMMAND` e abra novamente conectado à internet (o PWA atualiza automaticamente via `autoUpdate`). |
| **Erro "ao abrir banco local (IndexedDB)"** | Modo privado restritivo ou política do navegador bloqueando armazenamento | Saia do modo privado e verifique as permissões de armazenamento do site. |

---

## 10. Glossário Operacional e Aviso de Alinhamento ISO 9001:2026

### 10.1. Glossário Rápido

| Termo | Significado Simples |
| :--- | :--- |
| ***Comps* (Comparativos)** | Comparação do resultado atual contra o período anterior equivalente ou o mesmo período do ano anterior (ex.: `+12,5%` ou `-R$ 1.200,00`). |
| **Cross-Sell (Venda Agregada)** | Venda de item complementar no mesmo pedido (ex.: óleo + filtro, pastilha + sensor). |
| **Curva `A / B / C`** | Classificação de importância financeira da oficina (`A` = maior impacto no faturamento). |
| **IndexedDB** | Banco de dados local do navegador onde o `AZ-COMMAND` salva os dados offline. |
| **PWA** | *Progressive Web App*: site instalável como aplicativo no celular ou desktop, com cache offline. |
| **RAC** | Recuperação / Acompanhamento de Clientes em queda ou inativos para retomar compras. |
| **Rotina 10/10** | Meta diária padrão de 10 ligações estratégicas para oficinas prioritárias. |
| **SLA** | Tempo máximo combinado para atendimento: padrão **5 min** no WhatsApp e **45 min** para entregas de motoboy. |

### 10.2. Aviso Importante sobre Alinhamento ISO 9001:2026

> [!NOTE]
> Este documento (`POP-AZC-001`) organiza o procedimento operacional, o fluxo de passagem de bastão, o controle de registros e o tratamento de não conformidades do **AZ-COMMAND** seguindo as boas práticas de informação documentada da **ISO 9001:2026**.  
> **Nota de conformidade:** esta documentação técnica serve como **base prática para padronização e futura auditoria**, mas **não representa, por si só, uma certificação ISO 9001**. A certificação formal depende de processos organizacionais ativos (política da qualidade, treinamento da equipe, auditoria interna, análise crítica pela direção) avaliados por um organismo certificador acreditado e independente. A loja deve preencher o Quadro de Aprovação e manter o histórico de revisões atualizado.
