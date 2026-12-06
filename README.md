# Atalho — Encurtador de links

Aplicação local para cadastrar uma URL, gerar um código curto e editar o destino sem alterar o link distribuído. A API e o frontend usam apenas a biblioteca padrão do Python e recursos do navegador.

## Executar

1. Instale Python 3.10 ou superior e abra um terminal na pasta que contém este README.
2. Enquanto a implementação da HashMap estiver na branch do outro integrante, execute `python -m Backend.api.servidor --demo`. No Windows, também é possível usar `py` no lugar de `python`.
3. Abra [Atalho no navegador](http://127.0.0.1:8000). Se a porta estiver ocupada, acrescente `--porta 8080` ao comando e use essa porta no navegador.
4. Após integrar a HashMap, inicie com `python -m Backend.api.servidor`. O modo padrão importa `HashMap` de `Backend.estruturas.hashmap`. Use Ctrl+C para encerrar. Os registros ficam em memória durante a execução.

O modo de demonstração usa uma lista de pares e permite usar o fluxo de links. A visualização das cadeias depende da entrega da estrutura e do painel pelo outro integrante. Os links gerados com o endereço local funcionam no computador que está executando o servidor.

## Manual do usuário

1. Em **Criar link curto**, insira `https://example.org/curso` e clique em **Gerar link**. Uma confirmação temporária aparece e o link fica disponível em **Link selecionado**. **Limpar campo** esvazia o formulário de criação.
2. Use **Copiar código** para guardar a chave de busca ou **Copiar link** para guardar o endereço completo. Clique no endereço para abrir o destino em outra aba.
3. Cole o código em **Encontrar link** e clique em **Buscar**. Se o registro existir, a tela mostra o endereço atual.
4. Em **Editar URL de destino**, escreva `https://example.org/aula` e clique em **Salvar alteração**. Abra novamente o mesmo link curto para acessar o novo destino.
5. Use **Excluir registro** e confirme. Uma nova busca pelo código exibirá uma mensagem de registro ausente.
6. Com o painel integrado, observe os buckets após cadastrar ou excluir. Cada posição corresponde a um índice e a sequência de nós mostra as chaves que compartilham aquele índice.

## Organização e implementação

| Caminho | Responsabilidade |
| --- | --- |
| Frontend/html/index.html | Formulários e ponto de montagem do painel |
| Frontend/css/links.css | Layout responsivo e estilos dos controles |
| Frontend/javascript/links.js | Chamadas à API, cópia e mensagens |
| Backend/api/servidor.py | Servidor HTTP local, arquivos estáticos e rotas |
| Backend/api/demo.py | Armazenamento opcional para demonstração isolada |
| Backend/logica/links.py | Validação e geração de código com SHA-256 |
| Backend/estruturas/hashmap.py | HashMap com encadeamento separado, prevista na integração |
| Frontend/javascript/buckets.js e Frontend/css/buckets.css | Painel previsto na integração |

O serviço usa dez dígitos hexadecimais de SHA-256 para gerar uma chave. Se o candidato já apontar para outra URL, o serviço tenta novamente com um contador diferente. O índice do bucket é calculado separadamente pela HashMap. O servidor local processa uma requisição por vez.

## Contrato da API

| Método e caminho | Resultado |
| --- | --- |
| POST /api/links | Recebe um objeto JSON com o campo url e retorna codigo e url |
| GET /api/links/{codigo} | Retorna codigo e url |
| PUT /api/links/{codigo} | Recebe url e atualiza o destino |
| DELETE /api/links/{codigo} | Remove o registro e retorna removido igual a true |
| GET /r/{codigo} | Redireciona com HTTP 302 |
| GET /api/buckets | Retorna diretamente o resultado de relatorio() |

O frontend dispara o evento `links:alterados` em `document` após gravar ou remover um registro. O painel pode escutar esse evento para atualizar a ocupação.

## Requisitos funcionais

1. **RF01** Receber uma URL HTTP ou HTTPS e gerar um link curto.
2. **RF02** Permitir copiar separadamente o código e o link e limpar o campo de criação.
3. **RF03** Buscar um registro pelo código e abrir o destino pelo link curto.
4. **RF04** Alterar o destino mantendo o código e excluir um registro mediante confirmação.
5. **RF05** Exibir confirmações e erros de entrada, conexão e busca.
6. **RF06** Após a integração, mostrar todos os buckets, suas cadeias e o relatório de ocupação.

## Requisitos não funcionais

1. **RNF01** Executar localmente com Python, HTML, CSS e JavaScript, sem dependências externas.
2. **RNF02** Usar HashMap própria com listas encadeadas no modo integrado. Espera-se busca média O(1) e pior caso O(n). A demonstração com lista tem busca O(n).
3. **RNF03** Usar requisições assíncronas, sinalizar o clique e impedir envios simultâneos pelos botões. Mostrar a confirmação assim que a operação terminar.
4. **RNF04** Adaptar o formulário a telas estreitas e anunciar mensagens por uma região de status acessível.
5. **RNF05** Rejeitar URLs inválidas e tratar códigos ausentes com mensagem descritiva.
