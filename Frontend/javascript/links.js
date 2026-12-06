const el = id => document.getElementById(id);
let codigo = "";
let timer;

function avisar(texto, temporario = true) {
  clearTimeout(timer);
  el("aviso").textContent = texto;
  if (temporario) timer = setTimeout(() => el("aviso").textContent = "", 2200);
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
  el(id).addEventListener(evento, async e => {
    e.preventDefault();
    const botoes = document.querySelectorAll(".grade button, #registro button");
    if (Array.from(botoes).some(b => b.disabled)) return;
    botoes.forEach(b => b.disabled = true);
    try {
      await acao();
    } catch (erro) {
      avisar(erro instanceof TypeError ? "Falha de conexão com o servidor." : erro.message, false);
    } finally {
      botoes.forEach(b => b.disabled = false);
    }
  });
}

function atualizado(mensagem) {
  avisar(mensagem);
  document.dispatchEvent(new Event("links:alterados"));
}

vincular("novo", "submit", async () => {
  avisar("Gerando link…", false);
  mostrar(await requisitar("POST", "/api/links", el("url").value));
  atualizado("Link gerado.");
});
vincular("busca", "submit", async () => {
  el("registro").hidden = true;
  mostrar(await requisitar("GET", "/api/links/" + encodeURIComponent(el("chave").value.trim())));
  avisar("Link encontrado.");
});
vincular("edicao", "submit", async () => {
  mostrar(await requisitar("PUT", "/api/links/" + codigo, el("destino").value));
  atualizado("Destino atualizado.");
});
vincular("excluir", "click", async () => {
  if (!confirm("Excluir o link de código " + codigo + "?")) return;
  await requisitar("DELETE", "/api/links/" + codigo);
  codigo = "";
  el("chave").value = "";
  el("registro").hidden = true;
  atualizado("Link excluído.");
});
for (const id of ["copiarCodigo", "copiarLink"]) {
  vincular(id, "click", async () => {
    await navigator.clipboard.writeText(id === "copiarCodigo" ? codigo : el("curto").href);
    avisar(id === "copiarCodigo" ? "Código copiado." : "Link copiado.");
  });
}
