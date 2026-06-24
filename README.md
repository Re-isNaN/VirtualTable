# Virtual Table

## Introdução

O projeto **Virtual Table** utiliza um **web app** integrado a uma **API** para recuperar milhares de registros de um arquivo no formato **CSV** e renderizá-los em uma tabela. Porém, existem dois problemas ao utilizar a abordagem tradicional para esse processamento: 

1. Sobrecarga no servidor, gerada pela leitura, carregamento em memória e envio de todos os dados de uma só vez
2. Baixo desempenho no navegador, lentidão causada pela renderização completa da tabela no navegador.

No primeiro caso, o processamento e envio dos dados são tratados pela API. Em Node.js, tecnologia utilizada no desenvolvimento, a solução consiste no uso de streams e no envio incremental dos dados por meio de comunicação bidirecional com WebSocket.

Em uma segunda etapa, a renderização realizada pelo web app desenvolvido com ReactJS deve ser fluida e eficiente, seguindo boas práticas de UI/UX. Isso é alcançado por meio da virtualização de componentes, técnica na qual os elementos são carregados conforme a necessidade de exibição, evitando a sobrecarga desnecessária do navegador.

![Gif de demonstração](./demo.gif)

---

## 🧠 Tecnologias e Abordagem

- **JavaScript (JS) e TypeScript (TS):** linguagens utilizadas no desenvolvimento da aplicação.
- **NodeJS e ReactJS**: tecnologias empregadas na construção da API e da interface web.
- **Streams e File System (FS):**: leitura e processamento de arquivos sob demanda, com baixo consumo de memória.
- **Expressões Regulares (Regex):**: extração e tratamento dos dados contidos no arquivo CSV.
- **Web Socket:** comunicação bidirecional e contínua entre a API e o cliente em tempo real.
- **TanStack Virtual:**: virtualização da tabela para otimizar a renderização de grandes volumes de dados.

---

## 🟢 Streams e FS

### 📁 File System (FS)

O **File System (FS)** é um módulo nativo do **Node.js** é utilizado para realizar a leitura, escrita e lidar com arquivos e diretórios em geral. Enquanto o **JavaScript** foi construído em sua essência para trabalhar no contexto web de navegadores, onde o acesso ao sistema de arquivos é limitado pelas próprias regras desse ambiente por questões de segurança, o **Node.js** expandiu as capacidades da linguagem para o ambiente de backend, permitindo a interação direta com recursos do sistema operacional.

### 🎬 Streams

O **Node.js**, por utilizar a engine **V8**, possui limites de memória no **heap** para cada processo. Embora seja possível aumentar esses limites através de configurações específicas, como flags de execução, carregar grandes volumes de dados integralmente em memória pode causar alto consumo de recursos e até interrupções por estouro de memória. 

Para solucionar esse cenário, o **Node.js** disponibiliza o módulo nativo **Streams**, responsável por processar grandes volumes de dados de forma incremental. Diferentemente de uma abordagem tradicional, em que todo o conteúdo é carregado simultaneamente em memória, as streams permitem trabalhar com os dados sob demanda, dividindo o processamento em pequenas partes chamadas **chunks**. A arquitetura funciona como um funil, permitindo que um grande volume de dados seja processado em pequenas partes sequenciais, mantendo o consumo de memória controlado.

```js
    /**
     * @description 
     * pipeline de streams, túnel que os dados percorre, primeiro read stream (entrada), transform stream (formatação dos dados) e write (direcionamento/envio dos dados)
     */
    readStream
        .pipe(transformStream)
        .pipe(writableStream)
```

#### Read Stream

O arquivo **CSV** é lido por meio de uma **Read Stream**, responsável por obter os dados da fonte de forma incremental. Durante esse processo, o conteúdo é dividido em **chunks** (partes menores do arquivo), que são enviados para a próxima etapa do pipeline utilizando o método **pipe**.

Essa abordagem permite que os dados sejam processados sob demanda, evitando o carregamento completo do arquivo em memória e tornando o processamento mais eficiente.

```js
/**
* @description
* Stream de leitura, lê o arquivo em partes sob demanda, enviando cada chunk para a próxima etapa  
*/
const readStream = fs.createReadStream('./MOCK_DATA.csv', { encoding: 'utf8' })
```

#### Transform Streams

A **Transform Stream** é responsável pelo processamento dos chunks recebidos da etapa anterior. Durante essa etapa, cada linha identificada é convertida em um **objeto JavaScript** contendo os dados do registro.

Como a divisão dos chunks não garante que cada parte contenha uma linha completa, a implementação mantém possíveis sobras de conteúdo e as combina com o próximo chunk recebido, garantindo o processamento correto dos registros.

Em uma **Transform Stream**, os dados são recebidos, modificados e disponibilizados novamente para a próxima etapa do pipeline. Dessa forma, ela funciona como uma etapa intermediária de transformação entre a leitura e o envio dos dados, na prática combina o recurso de receber chunks da **Read Stream** com o recurso de enviar chunks da **Write Stream**.

```js
/**
     * @description
     * Stream de transformação, recebe os chunks enviados pelo pipeline, formata cada linha do CSV em um JSON e envia para a próxima etapa - na prática, Read Stream (recebe os chunks) + Write Stream (envia os chunks)  
     */
    const transformStream = new Transform({
        readableObjectMode: true,

        /**
         * @description aaa
         * Processo de transformação dos dados, recebe o chunk e a função de callback (repasse)  
         */
        async transform(chunk, _, callback) {
            try {
                // ...
                callback()
            } catch (err) {
                callback(err)
            }
        },

        /**
         * @description
         * Final do fluxo, recebe o buffer restante, algum dado que precisa ser enviado antes de encerrar a stream
         */
        flush(callback) {
            // ...
            callback()
        }
    })
```

##### 🔤 Regex

**Regex (expressões regulares)** é uma linguagem de padrões utilizada para localizar, validar e extrair informações dentro de textos.

No projeto, esse recurso é utilizado para interpretar corretamente os campos do arquivo **CSV**, considerando dois cenários principais:

- Campos separados por vírgulas;
- Campos delimitados por aspas duplas (`""`), que devem ser tratados como um único valor mesmo quando possuem vírgulas internas.

Dessa forma, a expressão regular permite separar corretamente os valores em propriedades distintas do objeto gerado, evitando que vírgulas internas de textos sejam interpretadas como separadores de novos campos.

```js
/*
    Regex utilizada para extrair campos de uma linha CSV.
                     
    Funcionamento:
    1. Procura o início da linha ou uma vírgula como delimitador.
    2. Caso o valor esteja entre aspas duplas, captura todo o conteúdo
        interno como um único campo, inclusive contendo vírgulas.
    3. Caso contrário, captura todos os caracteres até a próxima vírgula.
                     
    Grupos de captura:
    - Grupo 1: conteúdo entre aspas duplas.
    - Grupo 2: conteúdo sem aspas, delimitado por vírgulas.
*/
const regex = /(?:^|,)(?:"([^"]*)"|([^,]*))/g;

let match;

/*
    A expressão regular é aplicada repetidamente sobre a linha através do método `exec()`. 
    Como a regex possui a flag global (`g`), cada chamada continua a busca a partir da posição 
    onde a anterior terminou, permitindo percorrer todos os campos da linha.
*/
while ((match = regex.exec(linha)) !== null) {
    /*
    - `match[1]` contém o valor capturado entre aspas duplas, quando existente;
    - `match[2]` contém o valor capturado sem aspas.
    */
    campos.push(match[1] ?? match[2]);
}

```


#### Write Stream

A **Write Stream** representa a etapa final do pipeline de streams, responsável pelo encaminhamento dos dados processados.

No projeto, cada chunk transformado é enviado individualmente para a função `onData`, que realiza o envio desses dados para o cliente através do **Socket.IO**.

Esse envio incremental permite que os registros sejam disponibilizados progressivamente na aplicação, sem a necessidade de aguardar o processamento completo do arquivo.

```js
/**
* @description
* Stream de escrita, recebe os chunks e repassa para a função para envio de dados, processo final do pipeline de streams  
*/
const writableStream = new Writable({
    objectMode: true,

    write(chunk, _, callback) {
        if (!signal.aborted) { onData(chunk) }
        callback();
    }
})
```

---

## 🔃 Web Socket

O **WebSocket** é um protocolo de comunicação que permite a criação de uma conexão persistente e bidirecional entre cliente e servidor. Diferentemente do modelo tradicional baseado em **HTTP**, onde a comunicação ocorre através do modelo requisição/resposta, o WebSocket mantém um canal aberto após o estabelecimento da conexão.

Com essa conexão persistente, o servidor pode enviar informações aos clientes em tempo real sem a necessidade de uma nova requisição, permitindo uma comunicação mais eficiente para cenários que exigem atualização contínua de dados.

No projeto, essa tecnologia foi utilizada através do **Socket.IO**, com o objetivo principal de manter uma conexão persistente para transmitir os dados processados pela pipeline de **Streams** de forma incremental.

#### ⚠️ Observação

Embora a comunicação bidirecional seja uma das principais características do WebSocket, esse recurso não é o foco principal desta implementação. O projeto utiliza a tecnologia principalmente pela sua capacidade de manter uma conexão aberta e realizar o envio progressivo dos dados conforme eles são processados.

Outras soluções poderiam adaptar o protocolo **HTTP** para manter conexões persistentes, porém o uso do **WebSocket** se encaixa naturalmente nesse cenário por ser desenvolvido especificamente para comunicação contínua entre cliente e servidor.

Saiba mais: https://github.com/Re-isNaN/TransmissaoQRCode#web-socket

---

## 🖥️ React Tanstack Virtualizer

A **virtualização** é uma técnica de otimização amplamente utilizada no desenvolvimento **front-end**, inclusive em aplicações nativas, como a implementação de listas virtualizadas através do **FlatList** no React Native.

Esse conceito consiste em renderizar apenas os elementos necessários para a área atualmente visível da interface, mantendo uma quantidade reduzida de componentes no **DOM**. Em uma lista tradicional, mesmo utilizando um container com rolagem, todos os elementos são criados e mantidos na árvore de renderização do navegador, independentemente de estarem visíveis ou não.

Esse comportamento pode gerar impactos de desempenho em operações como **buscas**, **filtros** e atualizações de estado, principalmente quando a lista possui uma grande quantidade de elementos ou componentes complexos.

No projeto, a eficiência da virtualização foi demonstrada através da comparação entre uma tabela convencional e uma tabela utilizando **TanStack Virtual**. O principal fator de impacto analisado foi a quantidade de registros renderizados, aproximadamente **10.000 itens**.

Apesar de o cenário utilizado considerar uma grande quantidade de linhas, a virtualização também apresenta ganhos significativos em casos onde os elementos possuem maior complexidade, como imagens, subcomponentes ou componentes com alto custo de renderização.

```js
import '../app.css'

import { useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { priceFormatter } from '../utils/formatters'
import { IProdutos } from '../types'

// altura da linha
const height = 60

// número de linhas visíveis
const overscan = 10

export function VirtualizedTable({ produtos }: { produtos: IProdutos[] }) {
    const parentRef = useRef(null)

    /**
     * Hook de virtualização
     */
    const rowVirtualizer = useVirtualizer({
        // número de linhas
        count: produtos.length,

        // ref do elemento
        getScrollElement: () => parentRef.current,

        // altura da linha estimada
        estimateSize: () => height,

        // linhas visíveis
        overscan,
    })


    return (
        <div
            ref={parentRef}
            className="table-container"
        >
            <table {/*...*/}>
                <thead>
                    <tr>
                        {['Fornecedor', 'Produto', 'Estoque', 'Valor']
                            .filter(Boolean)
                            .map((titulo, i) => (
                                <th key={`${titulo}-${i}`} {/*...*/}>
                                    {titulo}
                                </th>
                            ))}
                    </tr>
                </thead>

                <tbody>
                    {/* Linha de base para delimitação de espaço - cima */}
                    {/*...*/}

                    {/**  
                    * @description Linha de base para delimitação de espaço  
                    * https://tanstack.com/virtual/latest 
                    */}
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                        const item = produtos[virtualRow.index]

                        return (
                            <tr key={virtualRow.key} {/*...*/}>
                                <td>{item.fornecedor || '-'}</td>
                                <td>{item.produto || '-'}</td>
                                <td>{item.estoque || '-'}</td>
                                <td>{priceFormatter.format(item.valor)}</td>
                            </tr>
                        )
                    })}

                    {/* Linha de base para delimitação de espaço - baixo */}
                    {/*...*/}
                </tbody>
            </table>
        </div>
    )
}
```

---

## 🔗 Links Úteis / Useful Links
- [REGEX](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
- [Streams - Erick Wendel](https://www.youtube.com/watch?v=BdePYKgrMh0&list=PLqFwRPueWb5efKytz2W8SnR5hG8LQcEpo)
- [Streams - Documentation](https://nodejs.org/api/stream.html)
- [Web Socket](https://socket.io/)
- [Tanstack Virtual](https://tanstack.com/virtual/latest)
  
