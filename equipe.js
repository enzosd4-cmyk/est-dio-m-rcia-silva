/* =====================================================================
   Painel da equipe + horários confirmados (Firebase)
   - Clientes: o pedido fica guardado como "pendente".
   - Equipe (login com usuário e senha): confirma ou recusa. Horário
     confirmado fica indisponível no calendário, para todo mundo.
   Funciona em qualquer navegador, sem conta Claude.
   Só liga quando FIREBASE_CONFIG (firebase-config.js) estiver preenchido.
   Coleções do Firestore:
     pedidos      -> pedidos das clientes (só a equipe lê)
     confirmados  -> horários confirmados (todos leem; só a equipe escreve)
   ===================================================================== */
(function(){
  var FB_VERSAO = "10.12.2";
  var db = null, auth = null;
  var configurado = (typeof FIREBASE_CONFIG !== "undefined" && FIREBASE_CONFIG);
  var pronto = false, falhou = false;
  var usuarioAuth = null, pedidos = [], desligarPedidos = null;
  var filtroStatus = "pendente", filtroAgenda = "todas";
  var mesLucro = new Date(); mesLucro = new Date(mesLucro.getFullYear(), mesLucro.getMonth(), 1);
  var mensagem = "", ocupado = false, erroLogin = "", entrando = false;
  var aviso_ok = "", mostrarForm = false, formBox = null;

  var ROTULO = { pendente: "Pendente", confirmado: "Confirmado", recusado: "Recusado", cancelado: "Cancelado" };
  var DURACOES = [[30,"30 min"],[60,"1 hora"],[90,"1h30"],[120,"2 horas"],[180,"3 horas"],[240,"4 horas"]];

  /* Quem pode aparecer em "Quem está entrando?".
     agendas: "todas" = vê e confirma todas | ["fran"] = só a agenda indicada (ids de PROFISSIONAIS) */
  var EQUIPE = [
    { id: "enzo",   nome: "Enzo",   agendas: "todas" },
    { id: "marcia", nome: "Márcia", agendas: "todas" },
    { id: "fran",   nome: "Fran",   agendas: "todas" }
  ];
  var quemSou = null;
  try{ quemSou = sessionStorage.getItem("ms_equipe_nome"); }catch(e){}

  function el(tag, cls, txt){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(txt != null) e.textContent = txt;
    return e;
  }
  function parseData(ymd){ var p = ymd.split("-"); return new Date(+p[0], +p[1]-1, +p[2]); }
  function minutosDe(hhmm){ return parseInt(hhmm.slice(0,2),10)*60 + parseInt(hhmm.slice(3),10); }
  function hhmmDe(min){ return pad(Math.floor(min/60)) + ":" + pad(min%60); }
  /* Valor do pedido: usa o número salvo; em pedidos antigos, lê o texto "R$ 1.234,00" */
  function valorDe(p){
    if(typeof p.total === "number") return p.total;
    var m = String(p.totalTxt || "").match(/R\$\s*([\d.]+),(\d{2})/);
    return m ? parseFloat(m[1].replace(/\./g, "") + "." + m[2]) : 0;
  }
  function pessoaAtual(){
    for(var i=0;i<EQUIPE.length;i++) if(EQUIPE[i].id === quemSou) return EQUIPE[i];
    return null;
  }
  function carregar(src){
    return new Promise(function(ok, erro){
      var s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = erro;
      document.head.appendChild(s);
    });
  }

  /* ---------- Cliente: registrar pedido ---------- */
  window.registrarPedido = function(p){
    if(!db) return;
    db.collection("pedidos").doc(p.id).set(p).catch(function(){});
  };

  /* ---------- Horários confirmados (todos veem) ---------- */
  function ouvirConfirmados(){
    db.collection("confirmados").onSnapshot(function(snap){
      var o = {};
      snap.docs.forEach(function(d){
        var x = d.data();
        if(x && x.chave) o[x.chave] = x;
      });
      OCUPADOS = o;
      if(typeof aoMudarOcupados === "function") aoMudarOcupados();
    }, function(){});
  }

  /* ---------- Pedidos (só equipe logada) ---------- */
  function ouvirPedidos(){
    if(desligarPedidos) return;
    desligarPedidos = db.collection("pedidos").onSnapshot(function(snap){
      pedidos = snap.docs.map(function(d){ return d.data(); });
      renderizar();
    }, function(){
      mensagem = "Não foi possível carregar os pedidos. Confira as regras do Firestore (LEIA-ME-FIREBASE.md).";
      renderizar();
    });
  }
  function pararPedidos(){
    if(desligarPedidos){ try{ desligarPedidos(); }catch(e){} desligarPedidos = null; }
    pedidos = [];
  }

  /* ---------- Ações ---------- */
  function chavesDoPedido(p, minutos){
    var passo = (typeof INTERVALO_MIN !== "undefined") ? INTERVALO_MIN : 30;
    var n = Math.max(1, Math.ceil(minutos / passo));
    var ini = minutosDe(p.hora), dia = parseData(p.data), out = [];
    for(var i=0;i<n;i++){
      var h = hhmmDe(ini + i*passo);
      out.push({ chave: chaveSlot(p.profId, dia, h), hora: h });
    }
    return out;
  }
  async function confirmar(p, minutos){
    if(ocupado) return;
    var lista = chavesDoPedido(p, minutos);
    for(var i=0;i<lista.length;i++){
      var ex = OCUPADOS[lista[i].chave];
      if(ex && ex.pedidoId !== p.id){
        mensagem = "Não foi possível confirmar: o horário " + lista[i].hora + " já está ocupado nesta agenda.";
        renderizar(); return;
      }
    }
    ocupado = true; mensagem = ""; renderizar();
    try{
      var lote = db.batch();
      lista.forEach(function(x){
        lote.set(db.collection("confirmados").doc(x.chave), {
          chave: x.chave, profId: p.profId, unidadeId: p.unidadeId,
          data: p.data, hora: x.hora, pedidoId: p.id
        });
      });
      lote.update(db.collection("pedidos").doc(p.id), {
        status: "confirmado", minutos: minutos,
        chaves: lista.map(function(x){ return x.chave; }),
        confirmadoPor: pessoaAtual() ? pessoaAtual().nome : "equipe", confirmadoEm: Date.now()
      });
      await lote.commit();
    }catch(e){ mensagem = "Não foi possível salvar agora. Tente de novo."; }
    ocupado = false; renderizar();
  }
  async function cancelar(p, novoStatus){
    if(ocupado) return;
    ocupado = true; mensagem = ""; renderizar();
    try{
      var lote = db.batch();
      (p.chaves || []).forEach(function(c){ lote.delete(db.collection("confirmados").doc(c)); });
      lote.update(db.collection("pedidos").doc(p.id), { status: novoStatus, chaves: [] });
      await lote.commit();
    }catch(e){ mensagem = "Não foi possível salvar agora. Tente de novo."; }
    ocupado = false; renderizar();
  }

  /* ---------- Login ---------- */
  function entrar(usuario, senha){
    usuario = usuario.trim();
    if(!usuario || !senha){ erroLogin = "Digite o usuário e a senha."; renderizar(); return; }
    var email = usuario.indexOf("@") > -1 ? usuario : usuario.toLowerCase() + LOGIN_DOMINIO;
    entrando = true; erroLogin = ""; renderizar();
    auth.signInWithEmailAndPassword(email, senha).then(function(){
      entrando = false;
    }).catch(function(e){
      entrando = false;
      var c = (e && e.code) || "";
      erroLogin = c === "auth/too-many-requests" ? "Muitas tentativas. Aguarde alguns minutos e tente de novo."
                : c === "auth/network-request-failed" ? "Sem conexão com a internet."
                : "Usuário ou senha incorretos.";
      renderizar();
    });
  }
  function sair(){
    quemSou = null;
    try{ sessionStorage.removeItem("ms_equipe_nome"); }catch(e){}
    if(auth) auth.signOut();
  }
  function escolherPessoa(id){
    quemSou = id;
    try{ sessionStorage.setItem("ms_equipe_nome", id); }catch(e){}
    renderizar();
  }

  /* ---------- Tela ---------- */
  function aviso(raiz, txt){ raiz.appendChild(el("div", "p-aviso", txt)); }

  function telaLogin(raiz){
    var box = el("div", "card p-login");
    box.appendChild(el("h3", null, "Entrar na área da equipe"));
    var c1 = el("div", "campo"); c1.appendChild(el("label", null, "Usuário"));
    var u = el("input"); u.autocomplete = "username"; u.autocapitalize = "none"; u.spellcheck = false; c1.appendChild(u);
    var c2 = el("div", "campo"); c2.appendChild(el("label", null, "Senha"));
    var sn = el("input"); sn.type = "password"; sn.autocomplete = "current-password"; c2.appendChild(sn);
    box.appendChild(c1); box.appendChild(c2);
    if(erroLogin) box.appendChild(el("div", "p-erro", erroLogin));
    var bt = el("button", "pbtn pbtn-ok", entrando ? "Entrando…" : "Entrar"); bt.type = "button"; bt.disabled = entrando;
    bt.onclick = function(){ entrar(u.value, sn.value); };
    sn.onkeydown = u.onkeydown = function(e){ if(e.key === "Enter") entrar(u.value, sn.value); };
    box.appendChild(bt);
    raiz.appendChild(box);
  }

  function telaQuem(raiz){
    var box = el("div", "card");
    box.appendChild(el("h3", null, "Quem está entrando?"));
    var g = el("div", "unidades");
    EQUIPE.forEach(function(x){
      var b = el("button", "unid"); b.type = "button";
      b.appendChild(el("b", null, x.nome));
      b.appendChild(el("span", null, x.agendas === "todas" ? "Vê todas as agendas" : "Agenda da " + x.nome));
      b.onclick = function(){ escolherPessoa(x.id); };
      g.appendChild(b);
    });
    box.appendChild(g); raiz.appendChild(box);
  }

  function cartao(p){
    var c = el("div", "pcard");
    var topo = el("div", "ptopo");
    topo.appendChild(el("b", null, dataTexto(parseData(p.data)) + " · " + p.hora));
    topo.appendChild(el("span", "badge b-" + p.status, ROTULO[p.status] || p.status));
    c.appendChild(topo);
    c.appendChild(el("div", "pl", "Cliente: " + p.nome + (p.telefone ? " · " + p.telefone : "")));
    if(p.origem === "manual") topo.appendChild(el("span", "badge b-manual", "Manual"));
    c.appendChild(el("div", "pl", p.unidadeNome + " · Agenda da " + p.profNome));
    c.appendChild(el("div", "pl", (p.servicos || []).join(", ")));
    c.appendChild(el("div", "pl", "Total estimado: " + p.totalTxt));

    if(p.status === "pendente"){
      var acoes = el("div", "pacoes");
      var rot = el("label", "pl", "Duração do atendimento: ");
      var sel = el("select");
      DURACOES.forEach(function(d){
        var o = el("option", null, d[1]); o.value = d[0]; if(d[0] === 60) o.selected = true; sel.appendChild(o);
      });
      rot.appendChild(sel); acoes.appendChild(rot);
      var ok = el("button", "pbtn pbtn-ok", "Confirmar horário"); ok.type = "button"; ok.disabled = ocupado;
      ok.onclick = function(){ confirmar(p, parseInt(sel.value,10)); };
      var no = el("button", "pbtn pbtn-no", "Recusar"); no.type = "button"; no.disabled = ocupado;
      no.onclick = function(){ cancelar(p, "recusado"); };
      acoes.appendChild(ok); acoes.appendChild(no);
      c.appendChild(acoes);
    }else if(p.status === "confirmado"){
      c.appendChild(el("div", "pl mut", "Horário bloqueado por " + (p.minutos || 30) + " min" + (p.confirmadoPor ? " · confirmado por " + p.confirmadoPor : "")));
      var acoes2 = el("div", "pacoes");
      var cn = el("button", "pbtn pbtn-no", "Cancelar e liberar horário"); cn.type = "button"; cn.disabled = ocupado;
      cn.onclick = function(){ cancelar(p, "cancelado"); };
      acoes2.appendChild(cn); c.appendChild(acoes2);
    }
    return c;
  }

  /* Lucro estimado do mês: soma dos serviços dos pedidos confirmados com data no mês escolhido */
  function dinheiro(v){
    try{ return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " "); }
    catch(e){ return reais(v); }
  }
  function cartaoLucro(agenda){
    var ano = mesLucro.getFullYear(), mes = mesLucro.getMonth();
    var doMes = pedidos.filter(function(p){
      if(agenda && p.profId !== agenda) return false;
      var d = parseData(p.data);
      return d.getFullYear() === ano && d.getMonth() === mes;
    });
    var conf = doMes.filter(function(p){ return p.status === "confirmado"; });
    var pend = doMes.filter(function(p){ return p.status === "pendente"; });
    var soma = function(l){ return l.reduce(function(t,p){ return t + valorDe(p); }, 0); };

    var c = el("div", "card p-lucro");
    var cab = el("div", "cal-head");
    var ant = el("button", "nav", "‹"); ant.type = "button"; ant.setAttribute("aria-label", "Mês anterior");
    ant.onclick = function(){ mesLucro = new Date(ano, mes-1, 1); renderizar(); };
    var prox = el("button", "nav", "›"); prox.type = "button"; prox.setAttribute("aria-label", "Próximo mês");
    prox.onclick = function(){ mesLucro = new Date(ano, mes+1, 1); renderizar(); };
    cab.appendChild(ant);
    cab.appendChild(el("h3", null, "Lucro estimado · " + MESES[mes] + " " + ano));
    cab.appendChild(prox);
    c.appendChild(cab);
    c.appendChild(el("div", "p-lucro-valor", dinheiro(soma(conf))));
    c.appendChild(el("div", "pl mut", conf.length + (conf.length === 1 ? " atendimento confirmado" : " atendimentos confirmados")));
    if(pend.length) c.appendChild(el("div", "pl", "A confirmar (pendentes): " + dinheiro(soma(pend)) + " em " + pend.length + (pend.length === 1 ? " pedido" : " pedidos")));
    if(!agenda){
      PROFISSIONAIS.forEach(function(pr){
        var l = conf.filter(function(p){ return p.profId === pr.id; });
        c.appendChild(el("div", "pl", "Agenda da " + pr.nome + ": " + dinheiro(soma(l)) + " (" + l.length + ")"));
      });
    }
    c.appendChild(el("div", "pl mut p-lucro-nota", "Soma dos serviços confirmados no mês, pelos preços da tabela (\"a partir de\"). Não desconta custos nem comissões."));
    return c;
  }

  /* ---------- Agendamento manual (feito pela equipe) ---------- */
  function lerValor(txt){
    var t = String(txt || "").replace(/[^\d,.-]/g, "");
    if(t.indexOf(",") > -1) t = t.replace(/\./g, "").replace(",", ".");
    var n = parseFloat(t);
    return isNaN(n) ? 0 : n;
  }
  function construirForm(){
    var f = el("div", "card p-form");
    f.appendChild(el("h3", null, "Novo agendamento manual"));
    var st = { servicos: [], valorEditado: false };

    function campo(rotulo, input){
      var c = el("div", "campo"); c.appendChild(el("label", null, rotulo)); c.appendChild(input); f.appendChild(c); return input;
    }
    var nome = campo("Nome da cliente", el("input")); nome.placeholder = "Ex.: Maria Silva";
    var tel = campo("WhatsApp da cliente (opcional)", el("input")); tel.placeholder = "(11) 90000-0000"; tel.inputMode = "tel";

    var selU = el("select"); UNIDADES.forEach(function(u, i){ var o = el("option", null, u.nome); o.value = i; selU.appendChild(o); });
    campo("Salão", selU);
    var selP = el("select"); PROFISSIONAIS.forEach(function(p, i){ var o = el("option", null, "Agenda da " + p.nome); o.value = i; selP.appendChild(o); });
    campo("Agenda", selP);

    var data = el("input"); data.type = "date";
    campo("Data", data);
    var selH = el("select"); campo("Horário", selH);
    function montarHoras(){
      var u = UNIDADES[parseInt(selU.value,10)], atual = selH.value;
      selH.textContent = "";
      var passo = (typeof INTERVALO_MIN !== "undefined") ? INTERVALO_MIN : 30;
      for(var m = inicioDe(u)*60; m < fimDe(u)*60; m += passo){
        var o = el("option", null, hhmmDe(m)); o.value = hhmmDe(m); selH.appendChild(o);
      }
      if(atual) selH.value = atual;
    }
    montarHoras(); selU.onchange = montarHoras;

    var selD = el("select");
    DURACOES.forEach(function(d){ var o = el("option", null, d[1]); o.value = d[0]; if(d[0] === 60) o.selected = true; selD.appendChild(o); });
    campo("Duração (bloqueia a agenda)", selD);

    // serviços
    var valor = el("input"); valor.inputMode = "decimal"; valor.placeholder = "0,00";
    function recalcular(){
      var t = textoTotal(st.servicos);
      if(!st.valorEditado) valor.value = t.total ? String(t.total).replace(".", ",") : "";
      resumoSrv.textContent = st.servicos.length ? st.servicos.length + " serviço(s) · tabela: " + t.txt : "Nenhum serviço selecionado.";
    }
    var sv = el("div", "campo"); sv.appendChild(el("label", null, "Serviços"));
    var resumoSrv = el("div", "pl mut", "Nenhum serviço selecionado.");
    CATEGORIAS.forEach(function(cat){
      var itens = cat.itens.filter(function(s){ return !emBreve(s); });
      if(!itens.length) return;
      sv.appendChild(el("div", "p-cat", cat.nome));
      var g = el("div", "p-srv");
      itens.forEach(function(s){
        var l = el("label", "p-chk");
        var cb = el("input"); cb.type = "checkbox";
        cb.onchange = function(){
          var i = st.servicos.indexOf(s);
          if(cb.checked && i < 0) st.servicos.push(s);
          if(!cb.checked && i > -1) st.servicos.splice(i, 1);
          recalcular();
        };
        l.appendChild(cb); l.appendChild(el("span", null, s.nome + " · " + precoTexto(s)));
        g.appendChild(l);
      });
      sv.appendChild(g);
    });
    sv.appendChild(resumoSrv); f.appendChild(sv);

    campo("Valor cobrado (R$) — entra no lucro estimado", valor);
    valor.oninput = function(){ st.valorEditado = true; };

    var erro = el("div", "p-erro"); erro.hidden = true; f.appendChild(erro);
    var acoes = el("div", "pacoes");
    var salvar = el("button", "pbtn pbtn-ok", "Salvar agendamento"); salvar.type = "button";
    var cancelarB = el("button", "pbtn pbtn-no", "Fechar"); cancelarB.type = "button";
    acoes.appendChild(salvar); acoes.appendChild(cancelarB); f.appendChild(acoes);

    function falha(t){ erro.textContent = t; erro.hidden = false; }
    cancelarB.onclick = function(){ mostrarForm = false; renderizar(); };
    salvar.onclick = async function(){
      erro.hidden = true;
      if(ocupado) return;
      var nomeC = nome.value.trim();
      if(!nomeC) return falha("Digite o nome da cliente.");
      if(!data.value) return falha("Escolha a data.");
      if(!st.servicos.length) return falha("Marque pelo menos um serviço.");
      var u = UNIDADES[parseInt(selU.value,10)], pr = PROFISSIONAIS[parseInt(selP.value,10)];
      var minutos = parseInt(selD.value,10);
      var total = lerValor(valor.value);
      var p = {
        id: "m" + Date.now() + Math.random().toString(36).slice(2,7),
        nome: nomeC, telefone: tel.value.trim(),
        unidadeId: u.id, unidadeNome: u.nome, profId: pr.id, profNome: pr.nome,
        data: data.value, hora: selH.value,
        servicos: st.servicos.map(function(s){ return s.nome + " (" + precoTexto(s) + ")"; }),
        total: total, totalTxt: reais(total),
        status: "confirmado", origem: "manual", minutos: minutos,
        confirmadoPor: pessoaAtual() ? pessoaAtual().nome : "equipe", confirmadoEm: Date.now(), criadoEm: Date.now()
      };
      var lista = chavesDoPedido(p, minutos);
      for(var i=0;i<lista.length;i++){
        if(OCUPADOS[lista[i].chave]) return falha("O horário " + lista[i].hora + " já está ocupado na agenda da " + pr.nome + ".");
      }
      p.chaves = lista.map(function(x){ return x.chave; });
      ocupado = true; salvar.disabled = true;
      try{
        var lote = db.batch();
        lista.forEach(function(x){
          lote.set(db.collection("confirmados").doc(x.chave), { chave: x.chave, profId: p.profId, unidadeId: p.unidadeId, data: p.data, hora: x.hora, pedidoId: p.id });
        });
        lote.set(db.collection("pedidos").doc(p.id), p);
        await lote.commit();
        aviso_ok = "Agendamento de " + nomeC + " salvo: " + dataTexto(parseData(p.data)) + " às " + p.hora + ".";
        mostrarForm = false; formBox = null; filtroStatus = "confirmado";
      }catch(e){ falha("Não foi possível salvar agora. Tente de novo."); }
      ocupado = false; salvar.disabled = false; renderizar();
    };
    return f;
  }

  function renderizar(){
    var raiz = document.getElementById("painel-conteudo");
    if(!raiz || location.hash !== "#equipe") return;
    raiz.textContent = "";

    if(!configurado){
      aviso(raiz, "O painel da equipe ainda não foi ligado. Falta preencher o arquivo firebase-config.js (veja o LEIA-ME-FIREBASE.md).");
      return;
    }
    if(falhou){ aviso(raiz, "Não foi possível conectar ao Firebase. Confira a internet e a configuração."); return; }
    if(!pronto){ aviso(raiz, "Conectando… aguarde alguns segundos."); return; }
    if(!usuarioAuth){ telaLogin(raiz); return; }
    if(!pessoaAtual()){ telaQuem(raiz); return; }

    var sairBox = el("p", "p-sair");
    var bs = el("button", "link-btn", "Sair"); bs.type = "button"; bs.onclick = sair;
    sairBox.appendChild(bs); raiz.appendChild(sairBox);

    var pessoa = pessoaAtual();
    raiz.appendChild(el("p", "mut", "Olá, " + pessoa.nome + "!" + (pessoa.agendas === "todas" ? " Você vê as agendas de todas." : "")));
    if(mensagem) raiz.appendChild(el("div", "p-erro", mensagem));

    var agenda = null;      // null = todas
    if(pessoa.agendas === "todas"){
      var fa = el("div", "chips");
      [["todas","Todas as agendas"]].concat(PROFISSIONAIS.map(function(pr){ return [pr.id, "Agenda da " + pr.nome]; })).forEach(function(x){
        var b = el("button", "chip" + (filtroAgenda === x[0] ? " on" : ""), x[1]); b.type = "button";
        b.onclick = function(){ filtroAgenda = x[0]; renderizar(); };
        fa.appendChild(b);
      });
      raiz.appendChild(fa);
      agenda = filtroAgenda === "todas" ? null : filtroAgenda;
    }else{
      agenda = pessoa.agendas[0];
      var nomeAg = ""; PROFISSIONAIS.forEach(function(pr){ if(pr.id === agenda) nomeAg = pr.nome; });
      raiz.appendChild(el("p", null, "Sua agenda: " + nomeAg));
    }

    raiz.appendChild(cartaoLucro(agenda));

    if(aviso_ok) raiz.appendChild(el("div", "p-ok", aviso_ok));
    if(mostrarForm){
      if(!formBox) formBox = construirForm();
      raiz.appendChild(formBox);
    }else{
      var nb = el("button", "pbtn pbtn-ok p-novo", "+ Novo agendamento manual"); nb.type = "button";
      nb.onclick = function(){ aviso_ok = ""; mostrarForm = true; renderizar(); };
      raiz.appendChild(nb);
    }

    var fs = el("div", "chips p-filtros");
    [["pendente","Pendentes"],["confirmado","Confirmados"],["recusado","Recusados"],["cancelado","Cancelados"]].forEach(function(x){
      var n = pedidos.filter(function(p){ return p.status === x[0] && (!agenda || p.profId === agenda); }).length;
      var b = el("button", "chip" + (filtroStatus === x[0] ? " on" : ""), x[1] + " (" + n + ")"); b.type = "button";
      b.onclick = function(){ filtroStatus = x[0]; renderizar(); };
      fs.appendChild(b);
    });
    raiz.appendChild(fs);

    var lista = pedidos.filter(function(p){ return p.status === filtroStatus && (!agenda || p.profId === agenda); });
    lista.sort(function(a,b){ return (a.data + a.hora) < (b.data + b.hora) ? -1 : 1; });
    if(!lista.length) raiz.appendChild(el("p", "mut", "Nenhum pedido nesta lista."));
    lista.forEach(function(p){ raiz.appendChild(cartao(p)); });
  }

  /* ---------- Início ---------- */
  function aplicarHash(){
    var on = location.hash === "#equipe";
    document.body.classList.toggle("modo-equipe", on);
    if(on){ window.scrollTo(0, 0); renderizar(); }
  }
  window.addEventListener("hashchange", aplicarHash);

  async function iniciar(){
    aplicarHash();
    if(!configurado) return;
    try{
      if(!window.firebase){
        var base = "https://www.gstatic.com/firebasejs/" + FB_VERSAO + "/firebase-";
        await carregar(base + "app-compat.js");
        await carregar(base + "auth-compat.js");
        await carregar(base + "firestore-compat.js");
      }
      firebase.initializeApp(FIREBASE_CONFIG);
      db = firebase.firestore();
      auth = firebase.auth();
      ouvirConfirmados();
      auth.onAuthStateChanged(function(u){
        usuarioAuth = u || null;
        if(u) ouvirPedidos(); else { pararPedidos(); quemSou = null; try{ sessionStorage.removeItem("ms_equipe_nome"); }catch(e){} }
        pronto = true; renderizar();
      });
    }catch(e){ falhou = true; renderizar(); }
  }
  iniciar();
})();
