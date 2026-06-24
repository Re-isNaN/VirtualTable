import fs from 'node:fs'
import { Transform, Writable } from 'node:stream'
import { EventEmitter } from 'events'
import { setTimeout } from 'node:timers/promises'

/**
 * @param {() => void} onData 
 * @param {AbortSignal} signal 
 * @returns {{ destroy: () => void }}
 */
export async function lerCsv(onData, signal) {
    let buffer = ''

    /**
     * @description
     * Stream de leitura, lê o arquivo em partes sob demanda, enviando cada chunk para a próxima etapa  
     */
    const readStream = fs.createReadStream('./MOCK_DATA.csv', { encoding: 'utf8' })

    /**
     * @description
     * Listener para o evento de abort signal, caso seja abortado, destroi/encerra a stream de leitura
     */
    signal.addEventListener('abort', () => { readStream.destroy() })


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
                // Caso seja abortado, encerra o processamento
                if (signal.aborted) { return callback() }

                // acumula o chunk em um buffer na forma de string
                buffer += chunk.toString()

                // separa o buffer acumulado por linha
                const linhas = buffer.split('\n')

                // o buffer recebe apenas o resquício (aquilo que não formou uma linha inteira)
                buffer = linhas.pop()

                // pequeno delay para iniciar o processamento, abortado caso necessário
                await setTimeout(300, null, { signal })

                // itera sobre cada linha (deve ser transformada em um json)
                for (const linha of linhas) {
                    // Caso seja abortado, encerra o processamento
                    if (signal.aborted) { return callback() }

                    // representa os campos (separados por vírgulas)
                    const campos = [];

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

                    /*
                        Ao final da iteração, o array possui a estrutura correspondente às colunas do arquivo CSV:
                        [
                        "1",
                        "Fornecedor",
                        "Produto",
                        "100",
                        "49.90"
                        ]
                     */
                    const [id, fornecedor, produto, estoque, valor] = campos

                    const json = {
                        id: Number(id),
                        fornecedor: fornecedor.replace(/^"|"$/g, ''),
                        produto: produto.replace(/^"|"$/g, ''),
                        estoque: Number(estoque),
                        valor: Number(valor)
                    }

                    this.push(json)
                }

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
            if (buffer) {
                const campos = [];
                const regex = /(?:^|,)(?:"([^"]*)"|([^,]*))/g;

                let match;

                while ((match = regex.exec(buffer)) !== null) {
                    campos.push(match[1] ?? match[2]);
                }

                const [id, fornecedor, produto, estoque, valor] = campos;

                this.push({
                    id: Number(id),
                    fornecedor,
                    produto,
                    estoque: Number(estoque),
                    valor: Number(valor)
                });
            }
            callback()
        }
    })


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

    /**
     * @description 
     * pipeline de streams, túnel que os dados percorre, primeiro read stream (entrada), transform stream (formatação dos dados) e write (direcionamento/envio dos dados)
     */
    readStream
        .pipe(transformStream)
        .pipe(writableStream)

    return {
        destroy() {
            readStream.destroy()
            transformStream.destroy()
            writableStream.destroy()
        }
    }
}