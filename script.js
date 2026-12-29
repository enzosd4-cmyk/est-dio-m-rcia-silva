/* ===== CONFIGURAÇÕES — edite aqui ===== */
var WHATSAPP = "5511959137469";          // 55 + DDD 11 + número
var NOME_SALAO = "Estúdio Márcia Silva";
var HORA_INICIO = 8;                     // 8:00
var HORA_FIM = 20;                       // 20:00 (último horário começa 19:00)
var INTERVALO_MIN = 30;                  // 60 = de hora em hora | 30 = de meia em meia hora
var DIAS_FECHADOS = [0];                 // 0 = domingo, 6 = sábado. Ex.: [0] fecha aos domingos; [] abre todos os dias

// Salões de atendimento. Deixe "endereco" vazio ("") para não mostrar endereço.
// "inicio" e "fim" = horário de atendimento do salão (se omitidos, valem HORA_INICIO e HORA_FIM acima).
var UNIDADES = [
  { id: "brasilandia", nome: "Salão da Brasilândia", endereco: "Rua Rômulo Naldi, 170c — CEP 02873-250" },
  { id: "limao",       nome: "Salão do Limão",       endereco: "Rua Carolina Soares, 376 — Vila Diva", inicio: 8, fim: 18 }
];

// Agendas (profissionais). Cada uma tem o seu calendário.
// Opcional: "diasFechados" (0 = domingo ... 6 = sábado), "inicio" e "fim" (horas). Se omitidos, valem os do salão.
var PROFISSIONAIS = [
  { id: "marcia", nome: "Márcia", diasFechados: [0] },
  { id: "fran",   nome: "Fran",   diasFechados: [0] }
];

// Tabela de preços. "min: true" = "a partir de"
var CATEGORIAS = [
  { nome: "Cabelo e Manicure", itens: [
    { nome: "Escova",                    preco: 35,  min: true },
    { nome: "Corte",                     preco: 40 },
    { nome: "Pé",                        preco: 40 },
    { nome: "Pé e Mão (Casadinho)",      preco: 65 },
    { nome: "Esmaltação em Gel",         preco: 100 },
    { nome: "Botox Capilar",             preco: 120, min: true },
    { nome: "Selagem",                   preco: 130, min: true },
    { nome: "Progressiva",               preco: 150, min: true },
    { nome: "Hidratação",                preco: 45 },
    { nome: "Nutrição",                  preco: 45 },
    { nome: "Reconstrução Capilar",      preco: 70,  min: true },
    { nome: "Cauterização",              preco: 70,  min: true },
    { nome: "Coloração",                 preco: 70,  min: true },
    { nome: "Luzes e Mechas",            preco: 300, min: true }
  ]},
  { nome: "Sobrancelhas e Cílios", itens: [
    { nome: "Design",                          preco: 30 },
    { nome: "Design com Henna",                preco: 45 },
    { nome: "Micropigmentação Fio a Fio",      preco: 250 },
    { nome: "Extensão de Cílios",              preco: 100, min: true }
  ]},
  { nome: "Massagem", itens: [
    { nome: "Massagem com Drenagem", preco: 150 },
    { nome: "Massagem Relaxante",    preco: 130 }
  ]},
  { nome: "Depilação a Laser", itens: [
    { nome: "Depilação a Laser", preco: 0, consultar: true, dias: ["2026-12-13"] }   // dia especial: só nas datas de "dias" (valor a combinar)
  ]},
  { nome: "Depilação", itens: [
    { nome: "Depilação Buço",   preco: 30 },
    { nome: "Depilação Axilas", preco: 50 }
  ]}
];
// Serviço com "dias" só pode ser agendado nessas datas (AAAA-MM-DD), mesmo que o salão normalmente esteja fechado.
// Depois que a última data passa, ele volta a aparecer como "Em breve". "consultar: true" = valor a combinar.
// true = mostra "a partir de" em todos os preços. Troque para false para usar só os marcados com min: true acima.
var TODOS_A_PARTIR = true;
if(TODOS_A_PARTIR){ CATEGORIAS.forEach(function(c){ c.itens.forEach(function(i){ i.min = true; }); }); }
/* ======================================= */

var hoje = new Date(); hoje.setHours(0,0,0,0);
var mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
var sel = {unidade:null, prof:null, servicos:[], dia:null, hora:null};
var MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
var DIAS = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
var $ = function(id){return document.getElementById(id)};
var pad = function(n){return (n<10?"0":"")+n};
var reais = function(v){return "R$ " + v.toFixed(2).replace(".", ",")};
var ymdDe = function(d){return d.getFullYear() + "-" + pad(d.getMonth()+1) + "-" + pad(d.getDate())};
var ultimoDia = function(s){return s.dias[s.dias.length-1]};
var emBreve = function(s){return !!s.breve || (!!s.dias && ultimoDia(s) < ymdDe(hoje))};
var precoTexto = function(s){
  if(emBreve(s)) return "Em breve";
  if(s.consultar) return "valor a combinar";
  return (s.min ? "a partir de " : "") + reais(s.preco);
};
function textoTotal(lista){
  var total = 0, algumMin = false, pagos = 0;
  lista.forEach(function(s){ if(!s.consultar){ total += s.preco; pagos++; if(s.min) algumMin = true; } });
  return { total: total, txt: pagos ? (algumMin ? "a partir de " : "") + reais(total) : "valor a combinar" };
}
function servicoEspecial(){
  for(var i=0;i<sel.servicos.length;i++) if(sel.servicos[i].dias) return sel.servicos[i];
  return null;
}
function diaValido(d){
  var esp = servicoEspecial();
  if(esp) return esp.dias.indexOf(ymdDe(d)) > -1;
  return diasFechadosAtual().indexOf(d.getDay()) < 0;
}

/* Horários confirmados pela equipe (preenchido pelo equipe.js). Chave: agenda + dia + hora */
var OCUPADOS = {};
function chaveSlot(profId, dia, txt){
  return profId + "_" + dia.getFullYear() + pad(dia.getMonth()+1) + pad(dia.getDate()) + "_" + txt.replace(":", "");
}
function aoMudarOcupados(){
  if(sel.hora && sel.dia && sel.prof && OCUPADOS[chaveSlot(sel.prof.id, sel.dia, sel.hora)]) sel.hora = null;
  desenharHoras(); atualizar();
}

function inicioDe(u){return u && u.inicio != null ? u.inicio : HORA_INICIO}
function fimDe(u){return u && u.fim != null ? u.fim : HORA_FIM}
function diasFechadosAtual(){return sel.prof && sel.prof.diasFechados ? sel.prof.diasFechados : DIAS_FECHADOS}
function inicioAtual(){var i = inicioDe(sel.unidade); if(sel.prof && sel.prof.inicio != null) i = Math.max(i, sel.prof.inicio); return i}
function fimAtual(){var f = fimDe(sel.unidade); if(sel.prof && sel.prof.fim != null) f = Math.min(f, sel.prof.fim); return f}
var DIAS_CURTO = ["dom","seg","ter","qua","qui","sex","sáb"];
function diasAbertosTexto(fechados){
  var ab = []; for(var i=0;i<7;i++) if(fechados.indexOf(i) < 0) ab.push(DIAS_CURTO[i]);
  return ab.length===7 ? "Todos os dias" : ab.join(", ");
}
function unidadeTexto(u){return u.nome + (u.endereco ? " — " + u.endereco : "")}

function criarUnidades(){
  var box = $("unidades");
  UNIDADES.forEach(function(u){
    var b = document.createElement("button");
    b.type = "button"; b.className = "unid";
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = "<b></b><span></span><span></span>";
    b.children[0].textContent = u.nome;
    b.children[1].textContent = u.endereco || "Endereço a confirmar";
    b.children[2].textContent = "Atendimento das " + inicioDe(u) + "h às " + fimDe(u) + "h";
    b.onclick = function(){
      sel.unidade = u;
      marcar(box, b);
      revalidar();
      atualizar();
    };
    box.appendChild(b);
  });
}

function marcar(box, b){
  Array.prototype.forEach.call(box.children, function(c){
    var on = c===b;
    c.classList.toggle("on", on);
    c.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

/* Depois de trocar salão ou agenda: confere se o dia e o horário escolhidos ainda são válidos */
function revalidar(){
  if(sel.dia && !diaValido(sel.dia)){ sel.dia = null; sel.hora = null; }
  if(sel.hora){
    var mh = parseInt(sel.hora.slice(0,2),10)*60 + parseInt(sel.hora.slice(3),10);
    if(mh < inicioAtual()*60 || mh >= fimAtual()*60) sel.hora = null;
  }
  desenharCalendario(); desenharHoras();
}

function criarProfissionais(){
  var box = $("profissionais");
  PROFISSIONAIS.forEach(function(p){
    var b = document.createElement("button");
    b.type = "button"; b.className = "unid";
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = "<b></b><span></span>";
    b.children[0].textContent = "Agenda da " + p.nome;
    b.children[1].textContent = "Atende: " + diasAbertosTexto(p.diasFechados || DIAS_FECHADOS);
    b.onclick = function(){
      sel.prof = p;
      marcar(box, b);
      revalidar();
      atualizar();
    };
    box.appendChild(b);
  });
}

function criarServicos(){
  var box = $("servicos");
  CATEGORIAS.forEach(function(cat){
    var h = document.createElement("h3");
    h.className = "cat"; h.textContent = cat.nome;
    box.appendChild(h);
    var lista = document.createElement("div");
    lista.className = "servicos-lista";
    cat.itens.forEach(function(s){
      var b = document.createElement("button");
      b.type = "button"; b.className = "serv";
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<span class="serv-nome"></span><span class="serv-preco"></span>';
      b.children[0].textContent = s.nome;
      b.children[1].textContent = precoTexto(s);
      s._btn = b;
      if(emBreve(s)){ b.disabled = true; b.classList.add("breve"); lista.appendChild(b); return; }
      if(s.dias) b.children[0].textContent = s.nome + " (dia " + s.dias.map(function(x){ return x.slice(8) + "/" + x.slice(5,7); }).join(", ") + ")";
      b.onclick = function(){
        var i = sel.servicos.indexOf(s);
        if(i > -1) sel.servicos.splice(i, 1);
        else{
          // dia especial não se mistura com os outros serviços
          sel.servicos = sel.servicos.filter(function(x){ return s.dias ? false : !x.dias; });
          sel.servicos.push(s);
        }
        CATEGORIAS.forEach(function(c){ c.itens.forEach(function(x){
          if(!x._btn) return;
          var on = sel.servicos.indexOf(x) > -1;
          x._btn.classList.toggle("on", on);
          x._btn.setAttribute("aria-pressed", on ? "true" : "false");
        }); });
        var esp = servicoEspecial();
        if(esp){
          // vai direto para o mês e o dia do evento
          var alvo = esp.dias.filter(function(x){ return x >= ymdDe(hoje); })[0];
          if(alvo){
            var p = alvo.split("-");
            mesAtual = new Date(+p[0], +p[1]-1, 1);
            var dt = new Date(+p[0], +p[1]-1, +p[2]);
            if(!sel.dia || ymdDe(sel.dia) !== alvo){ sel.dia = dt; sel.hora = null; }
          }
        }
        revalidar();
        atualizar();
      };
      lista.appendChild(b);
    });
    box.appendChild(lista);
  });
}

function desenharCalendario(){
  $("mes").textContent = MESES[mesAtual.getMonth()] + " " + mesAtual.getFullYear();
  $("ant").disabled = mesAtual.getFullYear()===hoje.getFullYear() && mesAtual.getMonth()===hoje.getMonth();
  var g = $("cal"); g.innerHTML = "";
  ["D","S","T","Q","Q","S","S"].forEach(function(d){
    var e = document.createElement("div"); e.className="dow"; e.textContent=d; g.appendChild(e);
  });
  var primeiro = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), 1).getDay();
  var total = new Date(mesAtual.getFullYear(), mesAtual.getMonth()+1, 0).getDate();
  for(var i=0;i<primeiro;i++) g.appendChild(document.createElement("div"));
  for(var d=1; d<=total; d++){
    var data = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), d);
    var b = document.createElement("button");
    b.type="button"; b.className="dia"; b.textContent=d;
    var passado = data < hoje;
    if(passado || !diaValido(data)) b.disabled = true;
    if(data.getTime()===hoje.getTime()) b.classList.add("hoje");
    if(sel.dia && data.getTime()===sel.dia.getTime()) b.classList.add("on");
    (function(dt){ b.onclick = function(){ sel.dia = dt; sel.hora = null; desenharCalendario(); desenharHoras(); atualizar(); }; })(data);
    g.appendChild(b);
  }
}

function desenharHoras(){
  var box = $("horas"); box.innerHTML = "";
  if(!sel.dia){ box.innerHTML = '<div class="vazio">Selecione um dia no calendário.</div>'; return; }
  var agora = new Date();
  var ehHoje = sel.dia.getTime()===hoje.getTime();
  for(var m = inicioAtual()*60; m < fimAtual()*60; m += INTERVALO_MIN){
    var txt = pad(Math.floor(m/60)) + ":" + pad(m%60);
    var b = document.createElement("button");
    b.type="button"; b.className="chip hora"; b.textContent=txt;
    if(ehHoje && m <= agora.getHours()*60 + agora.getMinutes()) b.disabled = true;
    if(sel.prof && OCUPADOS[chaveSlot(sel.prof.id, sel.dia, txt)]){ b.disabled = true; b.title = "Horário indisponível"; }
    if(sel.hora===txt) b.classList.add("on");
    (function(t){ b.onclick = function(){ sel.hora = t; desenharHoras(); atualizar(); }; })(txt);
    box.appendChild(b);
  }
}

function dataTexto(d){
  return DIAS[d.getDay()] + ", " + pad(d.getDate()) + "/" + pad(d.getMonth()+1) + "/" + d.getFullYear();
}

function atualizar(){
  var nome = $("nome").value.trim();
  var pronto = sel.unidade && sel.prof && sel.servicos.length > 0 && sel.dia && sel.hora;
  var zap = $("zap");
  var uTxt = sel.unidade ? unidadeTexto(sel.unidade) : "";

  var totalTxt = textoTotal(sel.servicos).txt;

  if(!pronto){
    var falta = [];
    if(!sel.unidade) falta.push("o salão");
    if(!sel.prof) falta.push("a agenda");
    if(!sel.servicos.length) falta.push("os serviços");
    if(!sel.dia) falta.push("o dia");
    if(!sel.hora) falta.push("o horário");
    $("resumo").textContent = falta.length === 5
      ? "Selecione salão, agenda, serviços, dia e horário para ver o resumo."
      : (sel.servicos.length ? "Selecionado: " + sel.servicos.length + " serviço(s) — " + totalTxt + ". " : "") + "Falta escolher " + falta.join(", ") + ".";
    zap.setAttribute("aria-disabled","true"); $("zapIr").href = "#"; return;
  }

  var linhasHtml = sel.servicos.map(function(s){
    return "• " + s.nome + " — " + precoTexto(s);
  }).join("<br>");
  $("resumo").innerHTML = "<b>" + uTxt + "</b><br>Agenda da " + sel.prof.nome + "<br>" + linhasHtml +
    "<br><b>Total estimado: " + totalTxt + "</b><br>" +
    dataTexto(sel.dia) + " às <b>" + sel.hora + "</b>";

  var linhasMsg = sel.servicos.map(function(s){
    return "- " + s.nome + " (" + precoTexto(s) + ")";
  }).join("\n");
  var msg = "Olá, " + NOME_SALAO + "! Gostaria de agendar um horário.\n\n" +
    (nome ? "Nome: " + nome + "\n" : "") +
    "Salão: " + uTxt + "\n" +
    "Agenda: " + sel.prof.nome + "\n" +
    "Serviços:\n" + linhasMsg + "\n" +
    "Total estimado: " + totalTxt + "\n\n" +
    "Data: " + dataTexto(sel.dia) + "\n" +
    "Horário: " + sel.hora + "\n\nPode confirmar para mim? Obrigada!";
  $("zapIr").href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  $("modalResumo").innerHTML = ($("resumo").innerHTML);
  zap.removeAttribute("aria-disabled");
}

/* Dados do pedido, guardados para a equipe confirmar (quando o banco de dados está disponível) */
var ultimoPedidoSalvo = "";
function dadosDoPedido(){
  if(!(sel.unidade && sel.prof && sel.servicos.length && sel.dia && sel.hora)) return null;
  var tt = textoTotal(sel.servicos);
  var ymd = ymdDe(sel.dia);
  return {
    id: "p" + Date.now() + Math.random().toString(36).slice(2,7),
    nome: $("nome").value.trim() || "(sem nome)",
    unidadeId: sel.unidade.id, unidadeNome: sel.unidade.nome,
    profId: sel.prof.id, profNome: sel.prof.nome,
    data: ymd, hora: sel.hora,
    servicos: sel.servicos.map(function(s){ return s.nome + " (" + precoTexto(s) + ")"; }),
    total: tt.total,
    totalTxt: tt.txt,
    status: "pendente", criadoEm: Date.now()
  };
}
function registrarPedidoSePossivel(){
  try{
    var d = dadosDoPedido();
    if(!d || typeof window.registrarPedido !== "function") return;
    var chave = [d.nome, d.unidadeId, d.profId, d.data, d.hora, d.servicos.join("|")].join("#");
    if(chave === ultimoPedidoSalvo) return;
    ultimoPedidoSalvo = chave;
    window.registrarPedido(d);
  }catch(e){}
}

/* Aviso antes de abrir o WhatsApp */
function abrirModal(){
  if($("zap").getAttribute("aria-disabled")==="true") return;
  $("modal").hidden = false;
  $("zapIr").focus();
}
function fecharModal(){
  $("modal").hidden = true;
  $("zap").focus();
}
$("zap").onclick = abrirModal;
$("modalVoltar").onclick = fecharModal;
$("modalFundo").onclick = fecharModal;
$("zapIr").addEventListener("click", function(){ registrarPedidoSePossivel(); setTimeout(fecharModal, 300); });
document.addEventListener("keydown", function(e){ if(e.key==="Escape" && !$("modal").hidden) fecharModal(); });

$("ant").onclick = function(){ mesAtual = new Date(mesAtual.getFullYear(), mesAtual.getMonth()-1, 1); desenharCalendario(); };
$("prox").onclick = function(){ mesAtual = new Date(mesAtual.getFullYear(), mesAtual.getMonth()+1, 1); desenharCalendario(); };
$("nome").addEventListener("input", atualizar);

function criarTabela(){
  var box = $("tabela");
  if(!box) return;
  CATEGORIAS.forEach(function(cat){
    var c = document.createElement("div"); c.className = "tab-cat";
    var h = document.createElement("h3"); h.textContent = cat.nome; c.appendChild(h);
    cat.itens.forEach(function(s){
      var l = document.createElement("div"); l.className = "tab-linha";
      var n = document.createElement("span"); n.textContent = s.nome;
      var p = document.createElement("span"); p.className = "tab-preco";
      if(emBreve(s)) p.textContent = "Em breve"; else if(s.consultar) p.innerHTML = "<small>dia " + s.dias.map(function(x){ return x.slice(8) + "/" + x.slice(5,7); }).join(", ") + " · valor a combinar</small>"; else p.innerHTML = (s.min ? "<small>a partir de</small> " : "") + reais(s.preco);
      l.appendChild(n); l.appendChild(p); c.appendChild(l);
    });
    box.appendChild(c);
  });
}

/* Permite instalar o site como app no celular (só funciona quando o site está hospedado em https) */
try{
  if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
    window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  }
}catch(e){}

/* Depois que o dia especial da laser passa, o site volta a mostrar "Em breve" */
function ajustarLaser(){
  var s = null;
  CATEGORIAS.forEach(function(c){ c.itens.forEach(function(i){ if(i.dias) s = i; }); });
  if(!s || !emBreve(s)) return;
  var b = $("laserBadge"), t = $("laserTexto"), l = $("laserLink"), bn = $("bannerLaser");
  if(b) b.textContent = "Em breve";
  if(t) t.textContent = "Pele lisa por muito mais tempo. Novidade chegando ao estúdio. Fique de olho no nosso Instagram!";
  if(l) l.hidden = true;
  if(bn) bn.hidden = true;
}

criarTabela(); criarUnidades(); criarProfissionais(); criarServicos(); desenharCalendario(); desenharHoras(); atualizar(); ajustarLaser();
