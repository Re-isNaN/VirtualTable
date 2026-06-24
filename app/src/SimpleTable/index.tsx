import '../app.css'
import { IProdutos } from '../types'
import { priceFormatter } from '../utils/formatters'

export function SimpleTable({ produtos }: { produtos: IProdutos[] }) {
    return (
        <div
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
                    {produtos.map((item) => {
                        return (
                            <tr
                                key={item.id}
                                style={{ height: `60px`, }}
                            >
                                <td>{item.fornecedor || '-'}</td>
                                <td>{item.produto || '-'}</td>
                                <td>{item.estoque || '-'}</td>
                                <td>{priceFormatter.format(item.valor)}</td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}