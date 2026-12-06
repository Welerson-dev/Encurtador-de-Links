from hashlib import sha256
from urllib.parse import urlsplit


def validar_url(valor):
    mensagem = "Informe uma URL completa que comece com http:// ou https://."
    if not isinstance(valor, str):
        raise ValueError(mensagem)

    url = valor.strip()
    for caractere in url:
        if caractere.isspace() or ord(caractere) < 32 or ord(caractere) == 127:
            raise ValueError(mensagem)
    if "\\" in url:
        raise ValueError(mensagem)

    try:
        partes = urlsplit(url)
        # A leitura da porta valida seu formato e intervalo.
        _ = partes.port
    except ValueError:
        raise ValueError(mensagem) from None

    if partes.scheme not in ("http", "https") or not partes.hostname:
        raise ValueError(mensagem)
    return url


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
