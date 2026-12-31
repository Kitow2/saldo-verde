<p align="center"><img src="imagens/icone.png" width="110" alt="Ícone do Saldo Verde"></p>

<h1 align="center">Saldo Verde</h1>

<p align="center">Controle financeiro pessoal que roda só no seu computador.<br>Sem cadastro, sem mensalidade e sem enviar seus dados para a internet.</p>

![Tela principal do Saldo Verde](imagens/painel.png)

> Todos os valores que aparecem nas imagens são fictícios.

## Índice

- [O que ele faz](#o-que-ele-faz)
- [O que você precisa ter (dependências)](#o-que-você-precisa-ter-dependências)
- [Como instalar, passo a passo](#como-instalar-passo-a-passo)
- [Como usar no dia a dia](#como-usar-no-dia-a-dia)
- [Onde ficam seus dados](#onde-ficam-seus-dados)
- [Problemas comuns](#problemas-comuns)
- [Para quem programa](#para-quem-programa)

## O que ele faz

### Tela principal

Mostra os ganhos, os gastos e quanto sobrou no mês. O gráfico acompanha seu saldo dia a dia e destaca a última semana do mês, quando o salário costuma cair. Mais abaixo ficam os gastos por natureza, o que passou por cada instituição, a comparação entre os meses e a lista de lançamentos.

<details>
<summary><b>Ver a tela principal inteira</b></summary>

![Tela principal completa](imagens/painel-completo.png)

</details>

### Planilha

É onde você anota tudo: data, natureza (mercado, aluguel, salário...), tipo (ganho ou gasto), instituição e valor. Salva sozinha a cada mudança, aceita linhas copiadas do Excel e exporta um arquivo que abre no Excel.

![Planilha](imagens/planilha.png)

### Investimentos

Registra o dinheiro guardado e retirado e mostra quanto rendeu. O saldo da tela principal se ajusta junto.

![Investimentos](imagens/investimentos.png)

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

| Dependência | Para que serve | Precisa instalar? |
|---|---|---|
| **Windows 10 ou 11, 64 bits** | Sistema onde o programa abre com dois cliques | Não |
| **Microsoft Edge ou Google Chrome** | Mostra a janela do programa | Não, o Edge já vem no Windows |
| **[Node.js](https://nodejs.org/pt) 16 ou mais novo** | É o motor que faz o programa funcionar | Não. Se você não tiver, o programa baixa a versão 22.24.0 (cerca de 34 MB) na primeira vez, só para a pasta dele |
| **[Git](https://git-scm.com/downloads/win) ou [GitHub Desktop](https://desktop.github.com/)** | Copia o projeto do GitHub para o seu computador | Sim, um dos dois |

A internet só é necessária para copiar o projeto e, se for o caso, baixar o Node.js. Depois disso, funciona sem internet.

O projeto não usa nenhum pacote do npm, então **não é preciso rodar `npm install`**. A fonte [Archivo](https://fontsource.org/fonts/archivo) já vem junto.

## Como instalar, passo a passo

"Clonar" é só copiar a pasta do projeto do GitHub para o seu computador. Escolha **um** dos jeitos abaixo.

O projeto é público: qualquer pessoa pode clonar, e não é preciso ter conta no GitHub.

### Jeito 1: GitHub Desktop (mais fácil, sem digitar comandos)

1. Baixe e instale o [GitHub Desktop](https://desktop.github.com/).
2. Abra o programa. Se ele pedir para entrar com uma conta, você pode pular essa etapa.
3. Clique em **File** e depois em **Clone repository**.
4. Abra a aba **URL** e cole `https://github.com/Kitow2/saldo-verde`.
5. Em **Local path**, escolha onde a pasta vai ficar. Sugestão: `C:\saldo-verde`.
6. Clique em **Clone** e espere terminar.

### Jeito 2: Git, com comandos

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

**Quer o ícone na área de trabalho?** Entre na pasta `sistema` e dê dois cliques em **`criar-atalho`**. Use também se o atalho da pasta aparecer sem o ícone verde: o Windows só mostra o ícone sozinho quando o projeto está em `C:\saldo-verde`, e o `criar-atalho` acerta isso para qualquer pasta.

Não copie o atalho da pasta para outro lugar, porque ele só funciona ali. Para a área de trabalho, use o `criar-atalho`.

Se o atalho não abrir, use o arquivo `iniciar`, também na pasta `sistema`.

## Como usar no dia a dia

1. Abra o **Saldo Verde** e clique em **Abrir planilha**.
2. Em **Saldo inicial**, coloque quanto você já tinha **antes** do primeiro lançamento. Não inclua ali o salário que vai anotar na planilha, senão ele conta duas vezes.
3. Anote seus ganhos e gastos. O Enter passa para a próxima célula, e na data basta digitar o dia.
4. Clique em **Voltar ao painel** para ver tudo atualizado.

Uma janela preta fica minimizada enquanto o programa está ligado. Fechar essa janela desliga o programa. Se você fechar só a janela do Saldo Verde, ele se desliga sozinho depois de 10 minutos.

## Onde ficam seus dados

- Tudo fica na pasta `dados`, criada ao lado da pasta `sistema` na primeira vez que o programa abre. **Não apague essa pasta.**
- Há cópias de segurança automáticas em `dados/backup`, uma por dia de uso, das últimas 60.
- A pasta `dados` está na lista de arquivos ignorados (`.gitignore`), então **não é enviada ao GitHub**.
- O programa só responde ao próprio computador: ninguém acessa pela internet nem pela rede.
- Não há senha. Quem usar o seu computador consegue abrir.

Para levar seus dados a outro computador, copie a pasta `dados` para o mesmo lugar no computador novo.

## Problemas comuns

| O que aconteceu | O que fazer |
|---|---|
| O Windows mostrou um aviso ao abrir | O arquivo não tem assinatura digital. Se você clonou deste projeto, clique em **Mais informações** e em **Executar assim mesmo** |
| Aparece "O programa foi desligado" | Abra o Saldo Verde de novo. O que você tinha digitado é salvo em seguida |
| "Não consegui baixar o motor" | Confira a internet e tente de novo, ou instale o [Node.js](https://nodejs.org/pt) você mesmo |
| O atalho parou de funcionar | A pasta mudou de lugar. Abra `criar-atalho` de novo |
| O saldo está maior do que deveria | Veja se o salário não foi colocado também no Saldo inicial |

## Para quem programa

Feito com HTML, CSS e JavaScript puros e um servidor local em Node.js, sem etapa de compilação.

```
saldo-verde/
├── Saldo Verde.lnk       atalho que abre o programa
├── imagens/               imagens deste README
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

A fonte Archivo é distribuída sob a licença que está em `sistema/publico/archivo-LICENSE.txt`.
