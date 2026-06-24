import { Server } from "socket.io"
import { lerCsv } from './read.js'

export const io = new Server({
    cors: {
        origin: 'http://localhost:5173',
        methods: ['GET', 'POST']
    }
});

let controller = null

io.on('connection', (socket) => {
    const onData = (dados) => { socket.emit('data', dados) }

    socket.on('reset', async () => {
        controller?.abort()

        controller = new AbortController()

        lerCsv(onData, controller.signal)
    })

    socket.on('disconnect', () => {
        console.log('DISCONNECT ::')
        controller?.abort()
    });
});

io.listen(5174, () => {
    console.log('start server')
});