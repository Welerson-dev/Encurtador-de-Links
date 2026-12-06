class ListaDemo:
    """Permite demonstrar o fluxo de links antes da integração da HashMap."""

    def __init__(self):
        self.pares = []

    def buscar(self, chave):
        return next((v for k, v in self.pares if k == chave), None)

    def inserir(self, chave, valor):
        self.remover(chave)
        self.pares.append((chave, valor))

    def remover(self, chave):
        for i, (k, _) in enumerate(self.pares):
            if k == chave:
                self.pares.pop(i)
                return True
        return False

    def relatorio(self):
        return {"modo": "demo", "mensagem": "Os buckets estarão disponíveis com a HashMap."}
