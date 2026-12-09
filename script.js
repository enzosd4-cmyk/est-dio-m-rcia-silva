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
  { nome: "Salão da Brasilândia", endereco: "Rua Rômulo Naldi, 170c — CEP 02873-250" },
  { nome: "Salão do Limão",       endereco: "Rua Carolina Soares, 376 — Vila Diva", inicio: 8, fim: 18 }
];

// Tabela de preços. "min: true" = "a partir de"
var CATEGORIAS = [
  { nome: "Cabelo e Manicure", itens: [
    { nome: "Escova",                    preco: 30,  min: true },
    { nome: "Corte",                     preco: 45 },
    { nome: "Pé",                        preco: 35 },
    { nome: "Pé e Mão (Casadinho)",      preco: 55 },
    { nome: "Botox Capilar",             preco: 110, min: true },
    { nome: "Selagem",                   preco: 130, min: true },
    { nome: "Progressiva",               preco: 150, min: true },
    { nome: "Hidratação",                preco: 35 },
    { nome: "Nutrição",                  preco: 35 },
    { nome: "Reconstrução Capilar",      preco: 65,  min: true },
    { nome: "Cauterização",              preco: 65,  min: true },
    { nome: "Coloração",                 preco: 70,  min: true },
    { nome: "Luzes e Mechas",            preco: 200, min: true }
  ]},
  { nome: "Sobrancelhas e Cílios", itens: [
    { nome: "Design",                          preco: 25 },
    { nome: "Design com Henna",                preco: 40 },
    { nome: "Micropigmentação Fio a Fio",      preco: 300 },
    { nome: "Extensão de Cílios",              preco: 100, min: true }
  ]},
  { nome: "Depilação", itens: [
    { nome: "Depilação Buço",   preco: 25 },
    { nome: "Depilação Axilas", preco: 40 }
  ]}
];
// true = mostra "a partir de" em todos os preços. Troque para false para usar só os marcados com min: true acima.
var TODOS_A_PARTIR = true;
if(TODOS_A_PARTIR){ CATEGORIAS.forEach(function(c){ c.itens.forEach(function(i){ i.min = true; }); }); }
/* ======================================= */

var hoje = new Date(); hoje.setHours(0,0,0,0);
var mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
var sel = {unidade:null, servicos:[], dia:null, hora:null};
var MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
var DIAS = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
var $ = function(id){return document.getElementById(id)};
var pad = function(n){return (n<10?"0":"")+n};
var reais = function(v){return "R$ " + v.toFixed(2).replace(".", ",")};
var precoTexto = function(s){return (s.min ? "a partir de " : "") + reais(s.preco)};

function inicioDe(u){return u && u.inicio != null ? u.inicio : HORA_INICIO}
function fimDe(u){return u && u.fim != null ? u.fim : HORA_FIM}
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
      if(sel.hora){
        var mh = parseInt(sel.hora.slice(0,2),10)*60 + parseInt(sel.hora.slice(3),10);
        if(mh < inicioDe(u)*60 || mh >= fimDe(u)*60) sel.hora = null;
      }
      desenharHoras();
      Array.prototype.forEach.call(box.children, function(c){
        var on = c===b;
        c.classList.toggle("on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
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
      b.onclick = function(){
        var i = sel.servicos.indexOf(s);
        if(i > -1) sel.servicos.splice(i, 1); else sel.servicos.push(s);
        var on = sel.servicos.indexOf(s) > -1;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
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
    var fechado = DIAS_FECHADOS.indexOf(data.getDay()) > -1;
    if(passado || fechado) b.disabled = true;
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
  for(var m = inicioDe(sel.unidade)*60; m < fimDe(sel.unidade)*60; m += INTERVALO_MIN){
    var txt = pad(Math.floor(m/60)) + ":" + pad(m%60);
    var b = document.createElement("button");
    b.type="button"; b.className="chip hora"; b.textContent=txt;
    if(ehHoje && m <= agora.getHours()*60 + agora.getMinutes()) b.disabled = true;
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
  var pronto = sel.unidade && sel.servicos.length > 0 && sel.dia && sel.hora;
  var zap = $("zap");
  var uTxt = sel.unidade ? unidadeTexto(sel.unidade) : "";

  var total = 0, algumMin = false;
  sel.servicos.forEach(function(s){ total += s.preco; if(s.min) algumMin = true; });
  var totalTxt = (algumMin ? "a partir de " : "") + reais(total);

  if(!pronto){
    $("resumo").textContent = sel.servicos.length
      ? "Selecionado: " + sel.servicos.length + " serviço(s) — " + totalTxt + ". Falta escolher " + (sel.unidade ? "" : "o salão, ") + "o dia e o horário."
      : "Selecione salão, serviços, dia e horário para ver o resumo.";
    zap.setAttribute("aria-disabled","true"); $("zapIr").href = "#"; return;
  }

  var linhasHtml = sel.servicos.map(function(s){
    return "• " + s.nome + " — " + precoTexto(s);
  }).join("<br>");
  $("resumo").innerHTML = "<b>" + uTxt + "</b><br>" + linhasHtml +
    "<br><b>Total estimado: " + totalTxt + "</b><br>" +
    dataTexto(sel.dia) + " às <b>" + sel.hora + "</b>";

  var linhasMsg = sel.servicos.map(function(s){
    return "- " + s.nome + " (" + precoTexto(s) + ")";
  }).join("\n");
  var msg = "Olá, " + NOME_SALAO + "! Gostaria de agendar um horário.\n\n" +
    (nome ? "Nome: " + nome + "\n" : "") +
    "Salão: " + uTxt + "\n" +
    "Serviços:\n" + linhasMsg + "\n" +
    "Total estimado: " + totalTxt + "\n\n" +
    "Data: " + dataTexto(sel.dia) + "\n" +
    "Horário: " + sel.hora + "\n\nPode confirmar para mim? Obrigada!";
  $("zapIr").href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
  $("modalResumo").innerHTML = ($("resumo").innerHTML);
  zap.removeAttribute("aria-disabled");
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
$("zapIr").addEventListener("click", function(){ setTimeout(fecharModal, 300); });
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
      p.innerHTML = (s.min ? "<small>a partir de</small> " : "") + reais(s.preco);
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

criarTabela(); criarUnidades(); criarServicos(); desenharCalendario(); desenharHoras(); atualizar();
