const http = require("http");
const net = require("net");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 8080);
const SSH_PORT = Number(process.env.SSH_PORT || 2022);

const server = http.createServer((req, res) => res.end("OK\n"));

server.on("upgrade", (req, socket, head) => {
    const ssh = net.connect(SSH_PORT, "127.0.0.1", () => {
        let reply = "HTTP/1.1 101 Switching Protocols\r\n" +
            "Upgrade: websocket\r\nConnection: Upgrade\r\n";
        const key = req.headers["sec-websocket-key"];
        if (key) {
            const accept = crypto.createHash("sha1")
                .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
                .digest("base64");
            reply += "Sec-WebSocket-Accept: " + accept + "\r\n";
        }
        socket.write(reply + "\r\n");
        if (head.length) ssh.write(head);
        socket.pipe(ssh);
        ssh.pipe(socket);
    });
    ssh.on("error", () => socket.destroy());
    socket.on("error", () => ssh.destroy());
    ssh.on("close", () => socket.destroy());
    socket.on("close", () => ssh.destroy());
});

server.listen(PORT, "0.0.0.0", () => console.log("Proxy sur le port " + PORT));
