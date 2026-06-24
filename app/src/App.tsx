import { useCallback, useEffect, useMemo, useState } from 'react'
import { socket } from './api'
import { IProdutos } from './types'
import './app.css'
import { VirtualizedTable } from './VirtualizedTable'
import { SimpleTable } from './SimpleTable'
import { ArrowRightLeft, Play, RotateCcw } from 'lucide-react'

function App() {
  const [table, setTable] = useState<'Virtual' | 'Simple'>('Virtual')

  const [produtos, setProdutos] = useState<IProdutos[]>([])

  const reset = useCallback(() => {
    setProdutos([])
    socket.emit('reset')
  }, [])

  const [search, setSearch] = useState('')
  const handleSearch = (val: string) => setSearch(val)

  const produtosFiltrados: IProdutos[] = useMemo(() => {
    return produtos.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      ),
    ) || []
  }, [search, produtos])


  useEffect(() => {
    socket.on("connect", () => {
      console.log("conectado");
    });

    socket.on("data", (data) => {
      setProdutos(prev => ([...prev, data]))
    });
  }, [socket])

  return (
    <div className='container'>
      <div className='container-title'>
        <h1 className='title'>{table} Table</h1>
        <button
          className='icon-btn info'
          onClick={() => {
            setTable(prev => prev === 'Simple' ? 'Virtual' : 'Simple')
          }}
        >
          <ArrowRightLeft />
        </button>
      </div>


      <div className='container-title'>
        <button
          className='icon-btn success'
          onClick={() => reset()}
        >
          {produtos.length > 0 ?
            <RotateCcw /> :
            <Play />
          }
        </button>

        <input
          className='search'
          type="text"
          placeholder='Busca rápida...'
          value={search}
          onChange={(ev) => { handleSearch(ev.target.value) }}
        />
      </div>

      {table === 'Virtual' ?
        <VirtualizedTable produtos={produtosFiltrados} /> :
        <SimpleTable produtos={produtosFiltrados} />
      }

      <div style={{ color: '#000', fontWeight: 600 }}>Registros: {produtosFiltrados.length}</div>
    </div>
  )
}

export default App
