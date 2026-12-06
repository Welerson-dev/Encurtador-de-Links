class No:
    """Nó de uma lista simplesmente encadeada para armazenar pares chave-valor."""

    def __init__(self, chave: str, valor: str, proximo: "No | None" = None) -> None:
        self.chave = chave
        self.valor = valor
        self.proximo = proximo


class HashMap:
    """Tabela hash com encadeamento separado e redimensionamento dinâmico."""

    CAPACIDADE_INICIAL = 8
    FATOR_CARGA_MAXIMO = 0.75

    def __init__(self) -> None:
        self._capacidade = self.CAPACIDADE_INICIAL
        self._buckets: list[No | None] = [None] * self._capacidade
        self._total_registros = 0

    def _hash_chave(self, chave: str) -> int:
        """Calcula um valor hash determinístico sem usar hash() nativo."""
        acumulador = 0
        for caractere in chave:
            acumulador = acumulador * 31 + ord(caractere)
        return acumulador

    def _calcular_indice(self, chave: str, capacidade: int | None = None) -> int:
        """Retorna o índice do bucket pelo resto da divisão pela capacidade."""
        divisor = self._capacidade if capacidade is None else capacidade
        return self._hash_chave(chave) % divisor

    def _redimensionar(self) -> None:
        """Dobra a capacidade da tabela e redistribui todos os nós existentes."""
        nova_capacidade = self._capacidade * 2
        novos_buckets: list[No | None] = [None] * nova_capacidade

        for bucket in self._buckets:
            atual = bucket
            while atual is not None:
                proximo = atual.proximo
                novo_indice = self._calcular_indice(atual.chave, nova_capacidade)
                atual.proximo = novos_buckets[novo_indice]
                novos_buckets[novo_indice] = atual
                atual = proximo

        self._capacidade = nova_capacidade
        self._buckets = novos_buckets

    def inserir(self, chave: str, valor: str) -> None:
        """Cadastra o par chave-valor ou atualiza o valor se a chave já existir."""
        indice = self._calcular_indice(chave)
        atual = self._buckets[indice]

        while atual is not None:
            if atual.chave == chave:
                atual.valor = valor
                return None
            atual = atual.proximo

        self._buckets[indice] = No(chave, valor, self._buckets[indice])
        self._total_registros += 1

        if self._total_registros / self._capacidade > self.FATOR_CARGA_MAXIMO:
            self._redimensionar()

        return None

    def buscar(self, chave: str) -> str | None:
        """Retorna a URL associada à chave ou None se ela não existir."""
        indice = self._calcular_indice(chave)
        atual = self._buckets[indice]

        while atual is not None:
            if atual.chave == chave:
                return atual.valor
            atual = atual.proximo

        return None

    def remover(self, chave: str) -> bool:
        """Remove a chave da tabela, retornando True se removida ou False se ausente."""
        indice = self._calcular_indice(chave)
        anterior: No | None = None
        atual = self._buckets[indice]

        while atual is not None:
            if atual.chave == chave:
                if anterior is None:
                    self._buckets[indice] = atual.proximo
                else:
                    anterior.proximo = atual.proximo
                self._total_registros -= 1
                return True
            anterior = atual
            atual = atual.proximo

        return False

    def relatorio(self) -> dict:
        """Retorna um resumo serializável em JSON da ocupação dos buckets."""
        buckets = []
        buckets_ocupados = 0

        for indice in range(self._capacidade):
            nos = []
            atual = self._buckets[indice]
            if atual is not None:
                buckets_ocupados += 1
            while atual is not None:
                nos.append({"chave": atual.chave, "valor": atual.valor})
                atual = atual.proximo
            buckets.append({"indice": indice, "nos": nos})

        return {
            "capacidade": self._capacidade,
            "total_registros": self._total_registros,
            "buckets_ocupados": buckets_ocupados,
            "fator_carga": self._total_registros / self._capacidade,
            "buckets": buckets,
        }
