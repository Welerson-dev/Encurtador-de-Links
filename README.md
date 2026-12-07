# Atalho — Encurtador de links

O Atalho associa um código curto a uma URL e permite alterar seu destino mantendo o endereço curto. Os registros ficam em uma HashMap implementada em Python. Na mesma tela, o painel de ocupação mostra em qual bucket cada registro está e como os nós se encadeiam quando há colisão.

## Execução local

O projeto requer Python 3.10 ou superior e um navegador com JavaScript habilitado. O servidor usa apenas a biblioteca padrão do Python e serve tanto a API quanto a interface.

1. Baixe ou clone o repositório e abra o terminal na pasta que contém este README.
2. Inicie o servidor com `python -m Backend.api.servidor`. No Windows, você também pode usar `py -m Backend.api.servidor`.
3. Acesse [http://127.0.0.1:8000](http://127.0.0.1:8000) no navegador. Para usar outra porta, execute, por exemplo, `python -m Backend.api.servidor --porta 8080` e abra o endereço exibido no terminal.
4. Pressione **Ctrl+C** para encerrar. Os links funcionam no computador que executa o servidor e os registros são descartados quando o processo termina.

## Manual do usuário

1. Em **Criar link curto**, informe uma URL completa, como `https://example.org/curso`, e clique em **Gerar link**. O endereço aparece em **Link selecionado**. **Limpar campo** apaga o texto do formulário de criação.
2. Clique no endereço curto para abrir o destino em outra aba. Use **Copiar código** para guardar a chave de busca ou **Copiar link** para guardar o endereço completo.
3. Em **Encontrar link**, cole o código e clique em **Buscar**. Em **Editar URL de destino**, troque o valor por `https://example.org/aula` e clique em **Salvar alteração**. Abra novamente o link curto para acessar o novo destino.
4. Em **Ocupação dos buckets**, consulte a capacidade, o total de registros, a quantidade de buckets ocupados e o fator de carga. Duas chaves no mesmo cartão indicam uma colisão. As setas mostram a ordem da cadeia. Em cada nó, **Editar** seleciona o registro e **Copiar link** copia seu endereço curto.
5. Para remover o link selecionado, clique em **Excluir registro** e confirme. O painel atualiza a cadeia, e uma nova busca pelo código informa que o registro não foi encontrado.

## Como funciona a HashMap

O cadastro gera um código de dez caracteres hexadecimais a partir de SHA-256. Se o candidato já estiver associado a outra URL, o serviço tenta outro código. A HashMap usa esse código como chave e guarda a URL como valor.

Para localizar o bucket, a estrutura percorre a chave e calcula `acumulador = acumulador * 31 + ord(caractere)`, começando em zero. O índice é o resto da divisão desse acumulador pela capacidade. Cada bucket aponta para o primeiro nó de uma lista simplesmente encadeada. A busca percorre essa cadeia, e a remoção ajusta a referência para o nó seguinte.

A tabela tem oito buckets fixos. O fator de carga indica a média de registros por bucket. Com dezesseis registros, por exemplo, o fator de carga é 2. [Detalhes da estrutura e exemplo de colisão](docs/estrutura-hashmap.md)

## Organização do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `Backend/api/servidor.py` | Servidor HTTP, rotas da API e entrega dos arquivos do frontend |
| `Backend/logica/links.py` | Validação de URLs e geração dos códigos curtos |
| `Backend/estruturas/hashmap.py` | Nós, buckets, inserção, busca, remoção e relatório |
| `Frontend/html/index.html` | Formulários de cadastro, busca e edição e área do painel |
| `Frontend/css/` | Estilos dos formulários e do painel de buckets |
| `Frontend/javascript/links.js` | Ações dos formulários, cópia e mensagens |
| `Frontend/javascript/buckets.js` | Consulta do relatório e exibição das cadeias |

## API HTTP

| Método | Caminho | Entrada ou resultado |
| --- | --- | --- |
| POST | `/api/links` | Recebe `{"url":"https://example.org/curso"}` e retorna os campos `codigo` e `url`. |
| GET | `/api/links/{codigo}` | Consulta o código e a URL associada. |
| PUT | `/api/links/{codigo}` | Recebe o campo `url`, atualiza o destino e retorna o registro. |
| DELETE | `/api/links/{codigo}` | Remove o registro e retorna `{"removido":true}`. |
| GET | `/r/{codigo}` | Redireciona o navegador ao destino com HTTP 302. |
| GET | `/api/buckets` | Retorna capacidade, total de registros, buckets ocupados, fator de carga e a lista ordenada de buckets com seus nós. |

Uma URL inválida recebe HTTP 400. A busca por um código ausente recebe HTTP 404. Em ambos os casos, a API devolve a descrição no campo `erro`.

## Requisitos funcionais

1. **RF01** Cadastrar uma URL HTTP ou HTTPS e gerar um link curto.
2. **RF02** Copiar o código ou o endereço curto e limpar o campo de cadastro.
3. **RF03** Localizar um registro pelo código e redirecionar o navegador ao destino.
4. **RF04** Editar a URL mantendo o código e excluir o registro mediante confirmação.
5. **RF05** Informar o resultado das operações e exibir mensagens de erro.
6. **RF06** Exibir a ocupação dos buckets e a ordem dos nós após cada alteração.

## Requisitos não funcionais

1. **RNF01 — Portabilidade.** O backend usa a biblioteca padrão do Python e o frontend usa HTML, CSS e JavaScript.
2. **RNF02 — Desempenho.** Para códigos de comprimento fixo, a busca custa em média O(1 + n/8) com distribuição uniforme. O custo é aproximadamente constante enquanto as cadeias são curtas e chega a O(n) no pior caso. O relatório completo custa O(b + n), sendo b o número de buckets e n o número de registros.
3. **RNF03 — Interação.** Os formulários enviam requisições assíncronas, sinalizam o clique e bloqueiam envios duplicados enquanto aguardam a resposta.
4. **RNF04 — Usabilidade.** O layout se adapta a telas estreitas e apresenta mensagens em uma região de status acessível.
5. **RNF05 — Validação.** O servidor valida as URLs recebidas e comunica erros de entrada e registros ausentes.

## Licença e finalidade acadêmica

Este projeto foi desenvolvido para fins acadêmicos na disciplina de Estrutura de Dados da Universidade de Rio Verde (UniRV).
