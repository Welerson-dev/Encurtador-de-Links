from hashlib import sha256
from urllib.parse import urlsplit


def validar_url(valor):
    if isinstance(valor, str):
        valor = valor.strip()
        try:
            partes = urlsplit(valor)
            _ = partes.port
            if (partes.scheme in ("http", "https") and partes.hostname
                    and not any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in valor)
                    and chr(92) not in valor):
                return valor
        except ValueError:
            pass
    raise ValueError("Informe uma URL completa que comece com http:// ou https://.")


def cadastrar(tabela, valor):
    url = validar_url(valor)
    tentativa = 0
    while True:
        entrada = f"{tentativa}:{url}".encode()
        codigo = sha256(entrada).hexdigest()[:10]
        existente = tabela.buscar(codigo)
        if existente is None:
            tabela.inserir(codigo, url)
            return codigo, url
        if existente == url:
            return codigo, url
        tentativa += 1
