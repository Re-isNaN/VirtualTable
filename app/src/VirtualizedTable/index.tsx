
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
            <table
                style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                }}
            >
                <thead>
                    <tr>
                        {['Fornecedor', 'Produto', 'Estoque', 'Valor']
                            .filter(Boolean)
                            .map((titulo, i) => (
                                <th
                                    key={`${titulo}-${i}`}
                                    style={{
                                        position: 'sticky',
                                        top: 0,
                                        background: 'rgb(231, 241, 251)',
                                        boxShadow: 'inset 0 -1px 0 #1173D4',
                                        color: '#1173D4',
                                        fontSize: '16px',
                                        fontWeight: 600,
                                        textTransform: 'none',
                                        padding: '8px',
                                        textAlign: 'left',
                                        zIndex: 1,
                                    }}
                                >
                                    {titulo}
                                </th>
                            ))}
                    </tr>
                </thead>

                <tbody>
                    {/* Linha de base para delimitação de espaço - cima */}
                    {rowVirtualizer.getVirtualItems().length > 0 && (
                        <tr>
                            <td
                                colSpan={4}
                                style={{
                                    height: rowVirtualizer.getVirtualItems()[0].start,
                                    padding: 0,
                                    border: 0,
                                }}
                            />
                        </tr>
                    )}

                    {/**  
                    * @description Linha de base para delimitação de espaço  
                    * https://tanstack.com/virtual/latest 
                    */}
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                        const item = produtos[virtualRow.index]

                        return (
                            <tr
                                key={virtualRow.key}
                                style={{
                                    height: `${virtualRow.size}px`,
                                }}
                            >
                                <td>{item.fornecedor || '-'}</td>
                                <td>{item.produto || '-'}</td>
                                <td>{item.estoque || '-'}</td>
                                <td>{priceFormatter.format(item.valor)}</td>
                            </tr>
                        )
                    })}

                    {/* Linha de base para delimitação de espaço - baixo */}
                    {rowVirtualizer.getVirtualItems().length > 0 && (
                        <tr>
                            <td
                                colSpan={4}
                                style={{
                                    height:
                                        rowVirtualizer.getTotalSize() -
                                        // @ts-expect-error Erro esperado, funciona corretamente
                                        rowVirtualizer.getVirtualItems().at(-1)!.end,
                                    padding: 0,
                                    border: 0,
                                }}
                            />
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    )
}