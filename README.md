<p align="center"><img src="imagens/icone.png" width="110" alt="Ícone do Saldo Verde"></p>

<h1 align="center">Saldo Verde: controle financeiro pessoal grátis para Windows</h1>

<p align="center">Anote gastos e ganhos, acompanhe contas fixas e investimentos e calcule seu salário líquido.<br>Funciona sem internet, sem cadastro e sem mensalidade. Seus dados ficam só no seu computador.</p>

<p align="center"><a href="https://github.com/Kitow2/saldo-verde/releases/latest"><b>Baixar o instalador para Windows</b></a></p>

![Saldo Verde, programa de controle financeiro pessoal: saldo do mês, ganhos, gastos e gráfico do saldo dia a dia](imagens/painel.png)

> Todos os valores que aparecem nas imagens são fictícios.

## Índice

- [Novidades da v0.2.0](#novidades-da-v020)
- [O que ele faz](#o-que-ele-faz)
- [O que você precisa ter (dependências)](#o-que-você-precisa-ter-dependências)
- [Como instalar, passo a passo](#como-instalar-passo-a-passo)
- [Como usar no dia a dia](#como-usar-no-dia-a-dia)
- [Onde ficam seus dados](#onde-ficam-seus-dados)
- [Perguntas frequentes](#perguntas-frequentes)
- [Problemas comuns](#problemas-comuns)
- [Para quem programa](#para-quem-programa)
- [Licença](#licença)
- [English](#english)

## Novidades da v0.2.0

| Novidade | O que mudou |
|---|---|
| **Salário** | Do bruto ao líquido, com INSS, imposto de renda e vale-transporte calculados, além de outros ganhos e descontos |
| **Imposto de renda** | Lembrete da declaração de março a maio e aviso quando o mês passa de R$ 5 mil |
| **Contas fixas** | Contas mensais e parcelamentos, com lembrete antes de vencer e desconto por pagar antes |
| **Perfis** | Cada pessoa com as próprias contas, no mesmo programa |
| **Saldo total** | Botão para trocar entre o saldo do mês e a soma de todos os meses |
| **Alerta vermelho** | A tela fica vermelha quando o saldo está negativo |
| **Descrições** | Um detalhe em cada gasto, que aparece ao passar o mouse |
| **Instalador** | Um arquivo só, com tudo incluído, para Windows 10 e 11 |

A lista completa está na [página da versão v0.2.0](https://github.com/Kitow2/saldo-verde/releases/tag/v0.2.0).

<details>
<summary><b>Ver a imagem das atualizações</b></summary>

<p align="center"><img src="imagens/atualizacoes-v0.2.png" width="360" alt="Atualizações da v0.2: salário, contas fixas, imposto de renda, perfis, saldo total, alerta vermelho e descrições"></p>

</details>

## O que ele faz

### Tela principal

Mostra os ganhos, os gastos e quanto sobrou no mês. O gráfico acompanha seu saldo dia a dia e destaca a última semana do mês, quando o salário costuma cair. Mais abaixo ficam os gastos por natureza, o que passou por cada instituição, a comparação entre os meses e a lista de lançamentos.

<details>
<summary><b>Ver a tela principal inteira</b></summary>

![Tela principal completa](imagens/painel-completo.png)

</details>

### Planilha

É onde você anota tudo: data, natureza (mercado, aluguel, salário...), tipo (ganho ou gasto), instituição e valor. Salva sozinha a cada mudança, aceita linhas copiadas do Excel e exporta um arquivo que abre no Excel.

![Planilha de controle de gastos e ganhos, com data, natureza, instituição e valor](imagens/planilha.png)

### Salário

Informe o salário bruto e veja o líquido, com INSS, imposto de renda e vale-transporte calculados pelas regras de 2026. Também dá para cadastrar plano de saúde, horas extras e outros ganhos ou descontos, fixos ou diferentes a cada mês.

![Cálculo do salário líquido com descontos de INSS, imposto de renda e plano de saúde](imagens/salario.png)

O cálculo é uma estimativa: não inclui férias, 13º nem rescisão e não substitui o holerite da empresa nem um contador.

### Contas fixas

Cadastre as contas que se repetem e os parcelamentos. A tela principal avisa quando uma conta está perto de vencer.

![Contas fixas e parcelamentos, com lembrete de vencimento](imagens/contas-fixas.png)

### Perfis

No canto superior direito, troque de pessoa. Cada perfil tem os próprios lançamentos, contas e investimentos. Os perfis não têm senha.

### Investimentos

Registra o dinheiro guardado e retirado e mostra quanto rendeu. O saldo da tela principal se ajusta junto.

![Controle de investimentos, com valor guardado e rendimento](imagens/investimentos.png)

### Posso comprar?

Digite o valor de um produto e veja se a compra é segura.

| Verde: pode comprar | Amarelo: risco médio | Vermelho: risco alto |
|---|---|---|
| ![Pode comprar](imagens/comprar-verde.png) | ![Risco médio](imagens/comprar-amarelo.png) | ![Risco alto](imagens/comprar-vermelho.png) |

O resultado é sempre o pior entre estas conferências:

| O que é conferido | Verde | Amarelo | Vermelho |
|---|---|---|---|
| Quanto a compra pesa no saldo | até 10% | 10% a 30% | mais de 30% |
| Dinheiro até o próximo salário | cobre os gastos com 20% de folga | cobre sem folga | não cobre |
| Se parcelar: empréstimos e parcelas sobre a renda | até 20% | 20% a 30% | mais de 30% |

São regras gerais de organização financeira, para ajudar a pensar. Não substituem um consultor financeiro.

## O que você precisa ter (dependências)

**Pelo instalador, nada além do Windows 10 ou 11.** O resto já vem dentro dele.

| Dependência | Para que serve | Pelo instalador | Clonando o projeto |
|---|---|---|---|
| **Windows 10 ou 11** | Sistema onde o programa abre | 32 bits, 64 bits ou ARM | 64 bits |
| **Microsoft Edge ou Google Chrome** | Mostra a janela do programa | O Edge já vem no Windows | O Edge já vem no Windows |
| **[Node.js](https://nodejs.org/pt) 16 ou mais novo** | É o motor que faz o programa funcionar | Já incluído (versão 22.24.0) | Se faltar, é baixado na primeira vez (cerca de 34 MB) |
| **[Git](https://git-scm.com/downloads/win) ou [GitHub Desktop](https://desktop.github.com/)** | Copia o projeto do GitHub | Não precisa | Instale um dos dois |

Depois de instalado, funciona sem internet.

O projeto não usa nenhum pacote do npm, então **não é preciso rodar `npm install`**. A fonte [Archivo](https://fontsource.org/fonts/archivo) já vem junto.

## Como instalar, passo a passo

### Jeito 1: instalador (recomendado)

1. Abra a [página da última versão](https://github.com/Kitow2/saldo-verde/releases/latest).
2. Em **Assets**, baixe o arquivo que termina em **`.exe`**.
3. Abra o arquivo e siga as telas. Não precisa de senha de administrador.
4. Abra o **Saldo Verde** pelo menu Iniciar ou pela área de trabalho.

O Windows pode mostrar **"O Windows protegeu o computador"**, porque o instalador não tem assinatura digital. Se você baixou desta página, clique em **Mais informações** e em **Executar assim mesmo**.

Para atualizar no futuro, baixe o instalador novo e instale por cima. Seus dados continuam lá.

<details>
<summary><b>Outros jeitos: clonar o projeto</b></summary>

"Clonar" é só copiar a pasta do projeto do GitHub para o seu computador. O projeto é público: não é preciso ter conta no GitHub.

### Jeito 2: GitHub Desktop, sem digitar comandos

1. Baixe e instale o [GitHub Desktop](https://desktop.github.com/).
2. Abra o programa. Se ele pedir para entrar com uma conta, você pode pular essa etapa.
3. Clique em **File** e depois em **Clone repository**.
4. Abra a aba **URL** e cole `https://github.com/Kitow2/saldo-verde`.
5. Em **Local path**, escolha onde a pasta vai ficar. Sugestão: `C:\saldo-verde`.
6. Clique em **Clone** e espere terminar.

### Jeito 3: Git, com comandos

1. Baixe e instale o [Git](https://git-scm.com/downloads/win). Pode aceitar todas as opções que já vêm marcadas.
2. Abra no Explorador de Arquivos a pasta onde quer guardar o programa.
3. Clique na barra de endereço, no alto da janela, digite `cmd` e aperte Enter. Vai abrir uma janela preta.
4. Copie o comando abaixo, cole na janela preta e aperte Enter:

   ```
   git clone https://github.com/Kitow2/saldo-verde.git
   ```

### Depois de clonar: abrir pela primeira vez

Entre na pasta `saldo-verde` e dê dois cliques no atalho **Saldo Verde**.

Se você não tiver o Node.js, o programa vai baixá-lo nesse momento. Isso acontece uma vez só e pode levar alguns minutos.

**O atalho está sem o ícone verde?** É normal logo depois de clonar. O programa acerta o ícone sozinho na primeira vez que você abre. Se ele não mudar na hora, aperte F5 na pasta.

**Quer o ícone na área de trabalho?** Entre na pasta `sistema` e dê dois cliques em **`criar-atalho`**.

Se o atalho não abrir, use o arquivo `iniciar`, também na pasta `sistema`.

</details>

## Como usar no dia a dia

1. Abra o **Saldo Verde** e clique em **Abrir planilha**.
2. Em **Saldo inicial**, coloque quanto você já tinha **antes** do primeiro lançamento. Não inclua ali o salário que vai anotar na planilha, senão ele conta duas vezes.
3. Anote seus ganhos e gastos. O Enter passa para a próxima célula, e na data basta digitar o dia.
4. Clique em **Voltar ao painel** para ver tudo atualizado.

Uma janela preta fica minimizada enquanto o programa está ligado. Fechar essa janela desliga o programa. Se você fechar só a janela do Saldo Verde, ele se desliga sozinho depois de 10 minutos.

## Onde ficam seus dados

- Tudo fica na pasta `dados`. Pelo instalador, abra **Saldo Verde - meus dados** no menu Iniciar. Se você clonou, ela fica ao lado da pasta `sistema`. **Não apague essa pasta.**
- Desinstalar o programa não apaga seus dados.
- Há cópias de segurança automáticas em `dados/backup`, uma por dia de uso, das últimas 60.
- A pasta `dados` está na lista de arquivos ignorados (`.gitignore`), então **não é enviada ao GitHub**.
- O programa só responde ao próprio computador: ninguém acessa pela internet nem pela rede.
- Não há senha. Quem usar o seu computador consegue abrir.

Para levar seus dados a outro computador, feche o programa nos dois e copie o conteúdo da pasta `dados` para a pasta `dados` do computador novo.

## Perguntas frequentes

**O Saldo Verde é grátis?**
Sim. Não tem mensalidade, propaganda nem versão paga.

**Funciona sem internet?**
Sim. Depois de instalado, o programa funciona offline.

**Ele se conecta ao meu banco?**
Não. Você anota os lançamentos na planilha ou cola linhas copiadas do Excel. O programa nunca pede senha de banco.

**Serve no lugar de uma planilha de gastos no Excel?**
Sim, para o controle do dia a dia. Ele tem uma planilha própria, faz as contas e os gráficos sozinho e exporta um arquivo que abre no Excel.

**Calcula o salário líquido com INSS e imposto de renda?**
Sim, para carteira assinada, aprendiz, estágio e aposentado, com as tabelas de 2026. É uma estimativa.

**Ele faz a minha declaração do IRPF?**
Não. Ele lembra você do período de declarar. A declaração é feita nos canais da Receita Federal.

**Dá para usar com a família?**
Sim. Crie um perfil para cada pessoa. Os perfis não têm senha.

**Funciona no celular, no Mac ou no Linux?**
O instalador é só para Windows 10 e 11.

## Problemas comuns

| O que aconteceu | O que fazer |
|---|---|
| O Windows mostrou um aviso ao abrir | O arquivo não tem assinatura digital. Se você baixou deste projeto, clique em **Mais informações** e em **Executar assim mesmo** |
| Aparece "O programa foi desligado" | Abra o Saldo Verde de novo. O que você tinha digitado é salvo em seguida |
| "Não consegui baixar o motor" | Confira a internet e tente de novo, ou instale o [Node.js](https://nodejs.org/pt) você mesmo |
| "O programa foi atualizado" | Feche a janela preta minimizada, feche o Saldo Verde e abra de novo |
| O atalho parou de funcionar ou perdeu o ícone | A pasta clonada mudou de lugar. Abra `criar-atalho`, na pasta `sistema` |
| O saldo está maior do que deveria | Veja se o salário não foi colocado também no Saldo inicial |

## Para quem programa

Feito com HTML, CSS e JavaScript puros e um servidor local em Node.js, sem etapa de compilação.

```
saldo-verde/
├── Saldo Verde.lnk       atalho que abre o programa
├── imagens/               imagens deste README
├── instalador/            instalador do Windows, teste dele e comando do pacote
├── notas/                 texto de cada versão
├── LICENSE                licença MIT
├── package.json           versão e pacote do GitHub Packages
└── sistema/
    ├── iniciar.bat        abre o programa e baixa o Node.js, se faltar
    ├── criar-atalho.bat   cria o atalho com ícone
    ├── saldo-verde.ico
    ├── servidor.js        servidor local, gravação dos dados e backups
    └── publico/
        ├── index.html
        ├── estilo.css
        ├── app.js            troca de telas e avisos
        ├── loja.js           dados em memória e envio ao servidor
        ├── contas.js         saldo, carteira e regras de risco
        ├── painel.js         tela principal e gráficos
        ├── planilha.js
        ├── investimentos.js
        ├── fixas.js          contas fixas e parcelamentos
        ├── salario.js        tela do salário
        ├── holerite.js       tabelas e cálculo de INSS, IR e vale-transporte
        ├── perfil.js         troca de pessoa
        ├── compra.js         tela "Posso comprar?"
        ├── util.js           datas, valores e mensagens
        └── archivo.woff2     fonte
```

Também dá para rodar com `node sistema/servidor.js` e abrir `http://127.0.0.1:4827`. Opções por variável de ambiente:

| Variável | O que faz |
|---|---|
| `PORTA` | Muda a porta (padrão: 4827) |
| `DADOS_DIR` | Muda a pasta dos dados |
| `SEM_JANELA=1` | Não abre a janela nem desliga sozinho |

### Pacote (GitHub Packages)

O pacote `@kitow2/saldo-verde` é outra forma de instalar, para quem já usa Node.js no Windows. O GitHub pede uma chave de acesso (token com `read:packages`) mesmo em pacotes públicos.

```
npm login --scope=@kitow2 --auth-type=legacy --registry=https://npm.pkg.github.com
npm install -g @kitow2/saldo-verde
saldo-verde
```

Por esse caminho, os dados ficam em `Saldo Verde\dados`, na sua pasta de usuário.

### Lançar uma versão nova

Mude `version` no `package.json`, escreva `notas/vX.Y.Z.md` e envie para a `main`. O GitHub monta o instalador, testa em um Windows limpo e publica a versão e o pacote.

As tabelas de INSS e imposto de renda ficam em `sistema/publico/holerite.js` e precisam ser atualizadas todo ano.

## Licença

O Saldo Verde tem código aberto, sob a [licença MIT](LICENSE). Você pode usar, modificar e redistribuir, inclusive em projetos comerciais, desde que mantenha o aviso de autoria e a licença. O programa é oferecido sem garantia.

Partes de terceiros seguem as próprias licenças: a fonte Archivo (`sistema/publico/archivo-LICENSE.txt`) e o Node.js, incluído no instalador (`node-LICENSE.txt`, na pasta `sistema\motor`).

## English

**Saldo Verde** is a free, open source, offline personal finance and expense tracker for Windows 10 and 11, made for Brazil. The interface is in Portuguese.

- Track income and expenses in a built-in spreadsheet, with monthly charts and running balance.
- Manage recurring bills, installments and due date reminders.
- Track savings and investments.
- Estimate Brazilian take-home pay (INSS and income tax, 2026 tables).
- Check whether a purchase fits your balance.
- Keep separate profiles for each person.

Your data stays on your computer: no account, no cloud, no bank connection. Built with plain HTML, CSS and JavaScript on Node.js, with zero npm dependencies. [Download the installer](https://github.com/Kitow2/saldo-verde/releases/latest).
