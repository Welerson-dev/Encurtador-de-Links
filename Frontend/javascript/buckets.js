const PAINEL_ID = "painel-buckets";
let requisicaoAtual = 0;

function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function formatarDecimal(numero) {
  return Number(numero).toFixed(2).replace(".", ",");
}

function criarResumo(dados) {
  const grade = criarElemento("div", "resumo-buckets");
  const metricas = [
    ["Capacidade", String(dados.capacidade)],
    ["Total de registros", String(dados.total_registros)],
    ["Buckets ocupados", `${dados.buckets_ocupados} de ${dados.capacidade}`],
    [
      "Fator de carga",
      `${formatarDecimal(dados.fator_carga)} (${Math.round(dados.fator_carga * 100)}%)`,
    ],
  ];

  for (const [rotulo, valor] of metricas) {
    const cartao = criarElemento("div", "metrica-bucket");
    cartao.append(
      criarElemento("span", "metrica-rotulo", rotulo),
      criarElemento("strong", "metrica-valor", valor),
    );
    grade.appendChild(cartao);
  }

  return grade;
}

async function copiarLinkCurto(chave, botao) {
  const linkCurto = new URL(`/r/${encodeURIComponent(chave)}`, window.location.origin).href;
  try {
    await navigator.clipboard.writeText(linkCurto);
    const textoOriginal = botao.dataset.textoOriginal || botao.textContent;
    botao.dataset.textoOriginal = textoOriginal;
    botao.textContent = "Copiado!";
    clearTimeout(Number(botao.dataset.timerId));
    botao.dataset.timerId = String(
      setTimeout(() => {
        botao.textContent = textoOriginal;
      }, 1800),
    );
  } catch {
    botao.textContent = "Falha ao copiar";
  }
}

function abrirEdicao(chave) {
  const inputChave = document.getElementById("chave");
  const formBusca = document.getElementById("busca");
  if (!inputChave || !formBusca) return;

  inputChave.value = chave;
  if (typeof formBusca.requestSubmit === "function") {
    formBusca.requestSubmit();
  } else {
    formBusca.dispatchEvent(new Event("submit", { cancelable: true }));
  }

  const secaoRegistro = document.getElementById("registro");
  if (secaoRegistro) {
    secaoRegistro.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function criarNo(no) {
  const item = criarElemento("li", "no-bucket");
  const chave = criarElemento("code", "no-chave", no.chave);
  const valor = criarElemento("span", "no-valor", no.valor);

  const acoes = criarElemento("div", "no-acoes");

  const botaoEditar = criarElemento("button", "no-acao no-editar", "Editar");
  botaoEditar.type = "button";
  botaoEditar.setAttribute("aria-label", `Editar link ${no.chave}`);
  botaoEditar.addEventListener("click", () => abrirEdicao(no.chave));

  const botaoCopiar = criarElemento("button", "no-acao no-copiar", "Copiar link");
  botaoCopiar.type = "button";
  botaoCopiar.setAttribute("aria-label", `Copiar link curto de ${no.chave}`);
  botaoCopiar.addEventListener("click", () => copiarLinkCurto(no.chave, botaoCopiar));

  acoes.append(botaoEditar, botaoCopiar);
  item.append(chave, valor, acoes);
  return item;
}

function criarBucket(bucket) {
  const ocupado = bucket.nos.length > 0;
  const cartao = criarElemento(
    "article",
    ocupado ? "bucket-card ocupado" : "bucket-card vazio",
  );

  const cabecalho = criarElemento("div", "bucket-topo");
  const titulo = criarElemento("span", "bucket-indice", `Bucket ${bucket.indice}`);
  const quantidade = bucket.nos.length;
  const textoQtd =
    quantidade === 0
      ? "Vazio"
      : quantidade === 1
        ? "1 nó"
        : `${quantidade} nós`;
  const selo = criarElemento("span", "bucket-selo", textoQtd);
  cabecalho.append(titulo, selo);
  cartao.appendChild(cabecalho);

  if (!ocupado) {
    cartao.appendChild(criarElemento("p", "bucket-vazio-texto", "Nenhum nó encadeado."));
    return cartao;
  }

  const cadeia = criarElemento("ol", "cadeia-nos");
  cadeia.setAttribute("aria-label", `Cadeia de nós do bucket ${bucket.indice}`);

  bucket.nos.forEach((no, idx) => {
    cadeia.appendChild(criarNo(no));
    if (idx < bucket.nos.length - 1) {
      const seta = criarElemento("li", "cadeia-seta", "→");
      seta.setAttribute("aria-hidden", "true");
      cadeia.appendChild(seta);
    }
  });

  cartao.appendChild(cadeia);
  return cartao;
}

function renderizarMensagem(painel, texto, tipo = "info") {
  painel.replaceChildren();
  const cabecalho = criarElemento("div", "painel-cabecalho");
  cabecalho.appendChild(criarElemento("h2", "painel-titulo", "Ocupação dos buckets"));
  const aviso = criarElemento("p", `painel-mensagem ${tipo}`, texto);
  painel.append(cabecalho, aviso);
}

function renderizarRelatorio(painel, dados) {
  painel.replaceChildren();

  const cabecalho = criarElemento("div", "painel-cabecalho");
  cabecalho.appendChild(criarElemento("h2", "painel-titulo", "Ocupação dos buckets"));

  const lista = criarElemento("div", "lista-buckets");
  for (const bucket of dados.buckets) {
    lista.appendChild(criarBucket(bucket));
  }

  painel.append(cabecalho, criarResumo(dados), lista);
}

async function atualizarPainel() {
  const painel = document.getElementById(PAINEL_ID);
  if (!painel) return;

  const idRequisicao = ++requisicaoAtual;
  if (!painel.hasChildNodes()) {
    renderizarMensagem(painel, "Carregando ocupação dos buckets…");
  }

  try {
    const resposta = await fetch("/api/buckets", { cache: "no-store" });
    if (!resposta.ok) {
      throw new Error(`Erro HTTP ${resposta.status} ao consultar os buckets.`);
    }
    const dados = await resposta.json();
    if (idRequisicao !== requisicaoAtual) return;

    if (dados && dados.modo === "demo") {
      renderizarMensagem(
        painel,
        dados.mensagem || "Os buckets estarão disponíveis com a HashMap.",
      );
      return;
    }

    if (!dados || !Array.isArray(dados.buckets)) {
      throw new Error("Formato de relatório inválido recebido do servidor.");
    }

    renderizarRelatorio(painel, dados);
  } catch (erro) {
    if (idRequisicao !== requisicaoAtual) return;
    const mensagem =
      erro instanceof TypeError
        ? "Não foi possível conectar ao servidor para carregar os buckets."
        : `Não foi possível carregar os buckets: ${erro.message}`;
    renderizarMensagem(painel, mensagem, "erro");
  }
}

document.addEventListener("links:alterados", atualizarPainel);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", atualizarPainel);
} else {
  atualizarPainel();
}
