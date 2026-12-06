# Estrutura de Dados: HashMap com Encadeamento Separado

Este documento descreve a implementação da tabela hash (`HashMap`) e do nó encadeado (`No`) em `Backend/estruturas/hashmap.py`, além do contrato do relatório de ocupação consumido pela API e pelo painel visual.

## Visão Geral

A estrutura é composta por duas classes:

- **`No`**: representa um elemento de lista simplesmente encadeada com os atributos `chave` (`str`), `valor` (`str`) e `proximo` (`No | None`).
- **`HashMap`**: mantém uma lista de buckets (`_buckets`) com capacidade inicial igual a `8`, onde cada posição armazena `None` (bucket vazio) ou a referência para o primeiro `No` da cadeia daquele bucket.

O armazenamento e o cálculo do índice não utilizam `dict`, `set` ou `hash()` nativo do Python. Dicionários são usados apenas na montagem da resposta serializável em JSON do método `relatorio()`.

---

## Cálculo do Índice

Para transformar uma chave `str` em um índice válido do vetor de buckets, a tabela utiliza uma função hash polinomial determinística combinada com o operador módulo (`%`):

1. **Função hash (`_hash_chave`)**:
   Percorre cada caractere da chave acumulando o valor inteiro com base `31`:
   ```text
   acumulador = 0
   para cada caractere em chave:
       acumulador = acumulador * 31 + ord(caractere)
   ```
2. **Mapeamento para o bucket (`_calcular_indice`)**:
   ```text
   indice = acumulador % capacidade
   ```

Como `acumulador` é sempre um inteiro não negativo (os códigos `ord(caractere)` são positivos) e o algoritmo é determinístico, a mesma chave sempre produz o mesmo índice para uma mesma capacidade.

---

## Encadeamento Separado e Inserção

Colisões ocorrem quando duas chaves distintas produzem o mesmo índice (`hash(k1) % capacidade == hash(k2) % capacidade`). A `HashMap` resolve colisões por **encadeamento separado** (*separate chaining*): cada bucket aponta para o início de uma lista simplesmente encadeada.

No método `inserir(chave, valor)`:

1. Calcula-se o `indice` da `chave`.
2. Percorre-se a cadeia a partir de `_buckets[indice]`.
3. Se um nó com `atual.chave == chave` for encontrado, seu atributo `valor` é atualizado no local, sem duplicar o nó e sem incrementar `_total_registros`.
4. Se a chave não existir na cadeia, um novo `No(chave, valor, _buckets[indice])` é inserido no início da lista encadeada e `_total_registros` é incrementado em `1`.
5. Se após a inserção o fator de carga ultrapassar `0,75`, a tabela é redimensionada.

---

## Remoção

O método `remover(chave)` localiza o bucket pelo índice e percorre a lista encadeada mantendo dois ponteiros: `anterior` e `atual`.

- **Caso 1 — Chave no primeiro nó (`anterior is None`)**: o ponteiro do bucket passa a apontar diretamente para `atual.proximo`.
- **Caso 2 — Chave no meio ou fim da cadeia**: `anterior.proximo` passa a apontar para `atual.proximo`, removendo `atual` da lista.
- Em ambos os casos, `_total_registros` é decrementado em `1` e o método retorna `True`.
- Se o fim da cadeia for atingido sem encontrar a chave, retorna `False`.

---

## Redimensionamento (Rehashing)

A tabela inicia com `CAPACIDADE_INICIAL = 8` e monitora o fator de carga (`_total_registros / _capacidade`) contra `FATOR_CARGA_MAXIMO = 0.75`.

- Com capacidade `8`, até `6` registros mantêm o fator de carga em `6 / 8 = 0.75` (não redimensiona).
- Ao inserir o `7º` registro distinto, o fator de carga sobe para `7 / 8 = 0.875 > 0.75`, disparando `_redimensionar()`.

Durante o redimensionamento:

1. A capacidade é dobrada (`nova_capacidade = _capacidade * 2`).
2. Um novo vetor `novos_buckets` de tamanho `nova_capacidade` é criado com `None`.
3. Todos os nós da tabela antiga são percorridos e reinseridos em `novos_buckets` recalculando o índice com `nova_capacidade` (`_hash_chave(chave) % nova_capacidade`), pois a mudança do divisor altera a distribuição dos índices.

---

## Complexidades

Seja `n` o número de registros armazenados e `m` a capacidade atual da tabela (com fator de carga `α = n / m ≤ 0,75`):

| Operação | Caso Médio | Pior Caso | Observações |
| --- | --- | --- | --- |
| `buscar(chave)` | **O(1)** | **O(n)** | Caso médio com distribuição uniforme e `α ≤ 0,75`; pior caso se todas as `n` chaves colidirem no mesmo bucket. |
| `inserir(chave, valor)` | **O(1)** amortizado | **O(n)** | No pior caso, percorre cadeia de tamanho `n` ou executa redimensionamento com redistribuição dos `n` nós. |
| `remover(chave)` | **O(1)** | **O(n)** | Depende do comprimento da cadeia encadeada no bucket da chave. |
| `relatorio()` | **O(m + n)** | **O(m + n)** | Percorre todos os `m` buckets e todos os `n` nós encadeados. |

---

## Requisitos do Relatório (`relatorio()`)

O método `relatorio()` retorna um dicionário Python serializável em JSON com a seguinte estrutura:

- `capacidade` (`int`): quantidade atual de buckets da tabela.
- `total_registros` (`int`): quantidade total de pares chave-valor armazenados.
- `buckets_ocupados` (`int`): quantidade de buckets que possuem pelo menos um nó (`nos` não vazio).
- `fator_carga` (`float`): razão exata `total_registros / capacidade`.
- `buckets` (`list[dict]`): lista com todos os buckets em ordem crescente de `indice` (`0` até `capacidade - 1`). Cada item contém:
  - `indice` (`int`): posição do bucket.
  - `nos` (`list[dict]`): lista de objetos `{"chave": ..., "valor": ...}` obtidos percorrendo a cadeia a partir do primeiro nó, preservando a ordem exata da lista encadeada.

---

## Exemplo Real de Colisão (Para Apresentação)

Com a capacidade inicial `8` e a função polinomial de base `31`, considere os dois códigos hexadecimais de 10 caracteres abaixo:

- Chave 1: `"a3f01c2d40"`
- Chave 2: `"a3f01c2d48"`

Calculando `_hash_chave(chave)` e o índice módulo `8`:

1. **Para `"a3f01c2d40"`**:
   - `_hash_chave("a3f01c2d40") = 2610991175154876`
   - `2610991175154876 % 8 = 4` → **Bucket 4**

2. **Para `"a3f01c2d48"`**:
   - `_hash_chave("a3f01c2d48") = 2610991175154884`
   - `2610991175154884 % 8 = 4` → **Bucket 4**

Os dois valores diferem apenas no último caractere (`ord('0') = 48` e `ord('8') = 56`, cuja diferença é `8`, múltiplo da capacidade `8`), fazendo com que ambos caiam exatamente no **índice 4**.

Ao executar em sequência:

```python
mapa = HashMap()
mapa.inserir("a3f01c2d40", "https://example.com/a")
mapa.inserir("a3f01c2d48", "https://example.com/b")
```

O bucket `4` passa a conter a cadeia `"a3f01c2d48" -> "a3f01c2d40"`, com `total_registros = 2`, `buckets_ocupados = 1` e `fator_carga = 0.25`.
