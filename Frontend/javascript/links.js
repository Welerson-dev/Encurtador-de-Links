function el(id) {
  return document.getElementById(id);
}
let codigo = "";
let timer;

function limparAviso() {
  el("aviso").textContent = "";
}

function avisar(texto, temporario = true) {
  clearTimeout(timer);
  el("aviso").textContent = texto;
  if (temporario) timer = setTimeout(limparAviso, 2200);
}

async function requisitar(metodo, caminho, url) {
  const resposta = await fetch(caminho, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: url === undefined ? undefined : JSON.stringify({ url }),
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Falha na requisição.");
  return dados;
}

function mostrar(dados) {
  codigo = dados.codigo;
  el("chave").value = codigo;
  el("curto").href = "/r/" + codigo;
  el("curto").textContent = el("curto").href;
  el("destino").value = dados.url;
  el("registro").hidden = false;
}

function vincular(id, evento, acao) {
  el(id).addEventListener(evento, async function executar(e) {
    e.preventDefault();
    const botoes = document.querySelectorAll(".grade button, #registro button");
    if (document.querySelector(".grade button:disabled, #registro button:disabled")) return;
    for (const botao of botoes) botao.disabled = true;
    try {
      await acao();
    } catch (erro) {
      avisar(erro instanceof TypeError ? "Falha de conexão com o servidor." : erro.message, false);
    } finally {
      for (const botao of botoes) botao.disabled = false;
    }
  });
}

function atualizado(mensagem) {
  avisar(mensagem);
  document.dispatchEvent(new Event("links:alterados"));
}

async function gerarLink() {
  avisar("Gerando link…", false);
  mostrar(await requisitar("POST", "/api/links", el("url").value));
  atualizado("Link gerado.");
}

async function buscarLink() {
  el("registro").hidden = true;
  mostrar(await requisitar("GET", "/api/links/" + encodeURIComponent(el("chave").value.trim())));
  avisar("Link encontrado.");
}

async function salvarDestino() {
  mostrar(await requisitar("PUT", "/api/links/" + codigo, el("destino").value));
  atualizado("Destino atualizado.");
}

async function excluirLink() {
  if (!confirm("Excluir o link de código " + codigo + "?")) return;
  await requisitar("DELETE", "/api/links/" + codigo);
  codigo = "";
  el("chave").value = "";
  el("registro").hidden = true;
  atualizado("Link excluído.");
}

async function copiarCodigo() {
  await navigator.clipboard.writeText(codigo);
  avisar("Código copiado.");
}

async function copiarLink() {
  await navigator.clipboard.writeText(el("curto").href);
  avisar("Link copiado.");
}

vincular("novo", "submit", gerarLink);
vincular("busca", "submit", buscarLink);
vincular("edicao", "submit", salvarDestino);
vincular("excluir", "click", excluirLink);
vincular("copiarCodigo", "click", copiarCodigo);
vincular("copiarLink", "click", copiarLink);
