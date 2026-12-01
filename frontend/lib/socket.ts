import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL;

export function createLogSocket() : Socket{
    return io(SOCKET_URL, {
        autoConnect: false,
    });
}