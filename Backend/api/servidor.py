import argparse
import json
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import quote

from Backend.logica.links import cadastrar, validar_url


FRONT = Path(__file__).resolve().parents[2] / "Frontend"
ARQUIVOS = {
    "/": ("html/index.html", "text/html"),
    "/css/links.css": ("css/links.css", "text/css"),
    "/javascript/links.js": ("javascript/links.js", "text/javascript"),
    "/css/buckets.css": ("css/buckets.css", "text/css"),
    "/javascript/buckets.js": ("javascript/buckets.js", "text/javascript"),
}


def criar_app(tabela):
    class API(BaseHTTPRequestHandler):
        def enviar(self, status, dados, tipo):
            self.send_response(status)
            self.send_header("Content-Type", tipo + "; charset=utf-8")
            self.send_header("Content-Length", str(len(dados)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(dados)

        def resposta(self, status, objeto):
            self.enviar(status, json.dumps(objeto).encode(), "application/json")

        def ler_url(self):
            tamanho = int(self.headers.get("Content-Length", 0))
            if not 0 < tamanho <= 16384:
                raise ValueError("Envie um corpo JSON de até 16 KiB.")
            try:
                dados = json.loads(self.rfile.read(tamanho))
            except (ValueError, RecursionError):
                raise ValueError("Envie um objeto JSON válido.") from None
            return dados.get("url") if isinstance(dados, dict) else None

        def atender(self):
            caminho = self.path.partition("?")[0]
            metodo = self.command
            if metodo == "GET" and caminho in ARQUIVOS:
                nome, tipo = ARQUIVOS[caminho]
                arquivo = FRONT / nome
                if arquivo.is_file():
                    return self.enviar(200, arquivo.read_bytes(), tipo)
            if metodo == "GET" and caminho == "/api/buckets":
                return self.resposta(200, tabela.relatorio())
            try:
                if metodo == "POST" and caminho == "/api/links":
                    codigo, url = cadastrar(tabela, self.ler_url())
                    return self.resposta(200, {"codigo": codigo, "url": url})
                rota = re.fullmatch(r"/(api/links|r)/([a-f0-9]{10})", caminho)
                if rota:
                    prefixo, codigo = rota.groups()
                    url = tabela.buscar(codigo)
                    if url is None:
                        return self.resposta(404, {"erro": "Código não encontrado."})
                    if prefixo == "r" and metodo == "GET":
                        self.send_response(302)
                        self.send_header("Location", quote(url, safe=":/?#[]@!$&'()*+,;=%-._~"))
                        self.send_header("Cache-Control", "no-store")
                        self.end_headers()
                        return
                    if prefixo == "api/links":
                        if metodo == "PUT":
                            url = validar_url(self.ler_url())
                            tabela.inserir(codigo, url)
                        elif metodo == "DELETE":
                            tabela.remover(codigo)
                            return self.resposta(200, {"removido": True})
                        elif metodo != "GET":
                            return self.resposta(405, {"erro": "Método indisponível."})
                        return self.resposta(200, {"codigo": codigo, "url": url})
            except ValueError as erro:
                return self.resposta(400, {"erro": str(erro)})
            self.resposta(404, {"erro": "Recurso não encontrado."})

        do_GET = do_POST = do_PUT = do_DELETE = atender

    return API


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--porta", type=int, default=8000)
    args = parser.parse_args()
    if args.demo:
        from Backend.api.demo import ListaDemo
        tabela = ListaDemo()
    else:
        try:
            from Backend.estruturas.hashmap import HashMap
        except ModuleNotFoundError as erro:
            if erro.name not in ("Backend.estruturas", "Backend.estruturas.hashmap"):
                raise
            parser.exit(1, "Aguardando a integração da HashMap. Para ver o formulário, use --demo.\n")
        tabela = HashMap()
    with HTTPServer(("127.0.0.1", args.porta), criar_app(tabela)) as servidor:
        print(f"Abra http://127.0.0.1:{args.porta}")
        servidor.serve_forever()
