{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (p, d = 0) => (p * 100).toFixed(d).replace(".", ",") + "%";
const br = (v, d = 2) => v.toFixed(d).replace(".", ",");
const anos = n => n === 1 ? "1 ano" : `${n} anos`;
const LIMIAR = 0.34, CASO = 480;

const CARGO = { "Sales Executive": "Executivo de vendas", "Research Scientist": "Cientista de pesquisa", "Laboratory Technician": "Técnico de laboratório", "Manufacturing Director": "Diretor de manufatura", "Healthcare Representative": "Representante de saúde", "Manager": "Gerente", "Sales Representative": "Representante de vendas", "Research Director": "Diretor de pesquisa", "Human Resources": "Analista de RH" };
const AREA = { "Life Sciences": "Ciências da vida", "Medical": "Medicina", "Marketing": "Marketing", "Technical Degree": "Formação técnica", "Human Resources": "Recursos humanos", "Other": "Outra" };
const DEPTO = { "Vendas": "Vendas", "Pesquisa_Desenvolvimento": "Pesquisa e Desenvolvimento", "Recursos_Humanos": "Recursos Humanos" };
const VIAGEM = { "Nao_Viaja": "Não viaja", "Viaja_Raramente": "Raramente", "Viaja_Frequentemente": "Frequentemente" };
const SIMNAO = { "Nao": "Não", "Sim": "Sim" };
const GENERO = { "Male": "Masculino", "Female": "Feminino" };
const CIVIL = { "Solteiro": "Solteiro", "Casado": "Casado", "Divorciado": "Divorciado" };

const NOMES = { Idade: "Idade", Distancia_Casa: "Distância de casa", Nivel_Educacao: "Nível de educação", Renda_Mensal: "Renda mensal", Num_Empresas_Trabalhadas: "Nº de empresas anteriores", Aumento_Salarial_Pct: "Último aumento salarial", Avaliacao_Performance: "Avaliação de desempenho", Total_Anos_Trabalho: "Anos de carreira", Treinamentos_Ano_Anterior: "Treinamentos no último ano", Anos_Na_Empresa: "Anos na empresa", Anos_Cargo_Atual: "Anos no cargo atual", Anos_Ultima_Promocao: "Anos sem promoção", Anos_Com_Gerente_Atual: "Anos com o gestor atual", Renda_Rel_Cargo: "Renda frente ao cargo", Renda_Rel_Nivel: "Renda frente ao nível", Satisfacao_Media: "Satisfação média", Satisfacao_Min: "Pior satisfação", Prop_Carreira_Empresa: "Parte da carreira nesta empresa", Indice_Estagnacao: "Estagnação na carreira", Anos_Medios_por_Empresa: "Anos médios por empresa", Estab_Gerente: "Estabilidade com o gestor", Idade_Inicio_Carreira: "Idade no início da carreira", Novato: "Até 2 anos de casa", HoraExtra_Insatisfeito: "Hora extra + insatisfação", Jovem_Solteiro: "Jovem e solteiro", Renda_Rel_Depto: "Renda frente ao departamento", Renda_Rel_Experiencia: "Renda frente à experiência", Sem_Opcoes_Acoes: "Sem participação acionária", Qtd_Satisf_Baixa: "Nº de satisfações baixas", Envolv_x_Satisf: "Envolvimento × satisfação", HoraExtra_Renda_Baixa: "Hora extra + renda baixa", Viaja_Freq_Solteiro: "Viaja muito e solteiro", Longe_HoraExtra: "Mora longe + hora extra", Pct_Tempo_Mesmo_Cargo: "Tempo no mesmo cargo", Treinamento_Baixo: "Pouco treinamento" };
const PREF = [["Horas_Extras", "Horas extras", SIMNAO], ["Viagens_Trabalho", "Viagens", VIAGEM], ["Departamento", "Departamento", DEPTO], ["Area_Formacao", "Formação", AREA], ["Cargo", "Cargo", CARGO], ["Genero", "Gênero", GENERO], ["Estado_Civil", "Estado civil", CIVIL], ["Satisfacao_Ambiente", "Satisfação com o ambiente", null], ["Satisfacao_Trabalho", "Satisfação com o trabalho", null], ["Satisfacao_Relacionamentos", "Satisfação com relacionamentos", null], ["Equilibrio_Vida_Trabalho", "Equilíbrio vida-trabalho", null], ["Envolvimento_Trabalho", "Envolvimento", null], ["Nivel_Opcoes_Acoes", "Participação acionária", null], ["Nivel_Cargo", "Nível do cargo", null]];

function grupo(n) {
  if (n.startsWith("Horas_Extras")) return "Horas extras";
  if (["HoraExtra_Insatisfeito", "HoraExtra_Renda_Baixa", "Longe_HoraExtra", "Viaja_Freq_Solteiro", "Jovem_Solteiro"].includes(n)) return "Combinações de fatores";
  if (n.startsWith("Equilibrio")) return "Equilíbrio vida-trabalho";
  if (n.startsWith("Envolv")) return "Envolvimento";
  if (n.startsWith("Satisfacao") || n.startsWith("Qtd_Satisf")) return "Satisfação";
  if (n.startsWith("Viagens")) return "Viagens a trabalho";
  if (n.startsWith("Renda") || n.startsWith("Aumento")) return "Renda";
  if (n.startsWith("Nivel_Opcoes") || n.startsWith("Sem_Opcoes")) return "Participação acionária";
  if (n.startsWith("Distancia")) return "Distância de casa";
  if (/^(Cargo|Nivel_Cargo|Departamento|Area_Formacao|Nivel_Educacao)/.test(n)) return "Cargo e formação";
  if (/^(Genero|Estado_Civil|Idade)/.test(n)) return "Perfil pessoal";
  return "Carreira e tempo de casa";
}

let M, D, PERFIS = {};
const sigm = Modelo.sigm;

fetch("modelo.json").then(r => r.json()).then(j => { M = j.modelo; D = j.dados; iniciar(); })
  .catch(() => { $("ficha").textContent = "Não foi possível carregar o modelo. Recarregue a página para tentar de novo."; });

/* ---------- utilidades do modelo ---------- */
function gruposDe(p) {
  const g = {};
  Modelo.contribuicoes(M, p).forEach(o => { const k = grupo(o.nome); g[k] = (g[k] || 0) + o.c; });
  return Object.entries(g).map(([k, v]) => ({ k, v })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
}
function fatores(p, n = 5, sinal = 1) {
  const agg = {};
  Modelo.contribuicoes(M, p).forEach(o => {
    let rot = NOMES[o.nome] || o.nome.replace(/_/g, " ");
    for (const [col, nome, mapa] of PREF) {
      if (o.nome.startsWith(col + "_") && M.cat_cols.includes(col)) { const v = String(p[col]); rot = `${nome}: ${mapa ? (mapa[v] || v) : v}`; break; }
    }
    agg[rot] = (agg[rot] || 0) + o.c;
  });
  return Object.entries(agg).filter(([, v]) => v * sinal > 0).sort((a, b) => sinal * (b[1] - a[1])).slice(0, n);
}
const faixa = p => p < .10 ? "baixo" : p < LIMIAR ? "moderado" : p < .60 ? "alto" : "muito alto";

/* ---------- SVG responsivo ---------- */
function svgFig(id, fn) {
  const box = $(id), s = box.querySelector("svg");
  const draw = () => { const W = s.clientWidth, H = s.clientHeight; if (W) s.innerHTML = fn(W, H); };
  new ResizeObserver(draw).observe(box);
  return draw;
}
const grade = (m, W, Y, vals, fmt) => vals.map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--fio)"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join("");
const barra = (nome, v, max, cor, extra = "") => `<div class="linha${extra}"><span>${nome}</span><div class="t"><i style="width:${Math.max(0, v / max * 100)}%;background:${cor}"></i></div><span class="v">${typeof v === "number" ? pct(v) : v}</span></div>`;

function iniciar() {
  D.teste_ids.forEach((id, i) => { PERFIS[id] = { p: D.teste_perfis[i], y: D.teste_y[i], prob: D.teste_p[i] }; });
  abertura(); unidades(); salarios(); validacao(); calculo(); alerta(); resultados(); plano(); simulador();
}

/* ---------- abertura: o único movimento automático da página ---------- */
function abertura() {
  const alvo = Math.round(PERFIS[CASO].prob * 100), n = $("revela-n"), b = $("revela-barra");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  b.style.transition = "none"; b.style.width = "0"; n.textContent = "0";
  requestAnimationFrame(() => requestAnimationFrame(() => {
    b.style.transition = ""; b.style.width = alvo + "%";
    const t0 = performance.now(), dur = 1400;
    const passo = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(alvo * e); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }));
}

/* ---------- dados ---------- */
function unidades() {
  const grupo = (titulo, sub, n, s) => { const t = Math.round(n / 10), k = Math.round(s / 10);
    return `<div><h3>${titulo}<span>${n.toLocaleString("pt-BR")} funcionários, ${s} saíram</span></h3><div class="pontos" style="--c:${sub}">${Array.from({ length: t }, (_, i) => `<i class="${i >= t - k ? "s" : ""}"></i>`).join("")}</div></div>`; };
  $("fig-unidades").innerHTML = grupo("Treino: o modelo aprende", 20, D.n_tr, D.s_tr) + grupo("Prova final: guardados", 9, D.n_te, D.s_te);
}

/* ---------- indicadores ---------- */
const IND = [["Renda frente ao cargo", "Salário comparado ao do meio do grupo com o mesmo cargo."], ["Renda frente ao nível", "A mesma comparação, pelo nível hierárquico."], ["Renda frente ao departamento", "Equidade dentro da área."], ["Renda frente à experiência", "Comparação com quem tem tempo de carreira parecido."], ["Satisfação média", "Média das quatro escalas de satisfação."], ["Pior satisfação", "Um único ponto muito ruim já pode motivar a saída."], ["Satisfações no nível mais baixo", "Insatisfação acumulada em várias frentes."], ["Envolvimento × satisfação", "Pouco envolvido e insatisfeito é o perfil mais propenso a sair."], ["Estagnação na carreira", "Anos sem promoção divididos pelo tempo de casa."], ["Tempo no mesmo cargo", "Parte do tempo de casa sem mudar de função."], ["Parte da carreira nesta empresa", "Quanto da trajetória foi construída ali."], ["Anos médios por empresa", "Histórico de trocas de emprego."], ["Estabilidade com o gestor", "Anos com o gestor atual divididos pelo tempo de casa."], ["Idade no início da carreira", "Contexto da trajetória profissional."], ["Até 2 anos de casa", "Os primeiros anos concentram as saídas."], ["Pouco treinamento", "No máximo um treinamento no último ano."], ["Sem participação acionária", "Sem vínculo financeiro de longo prazo."], ["Hora extra e insatisfação", "Sobrecarga somada a alguma satisfação no nível mais baixo."], ["Hora extra e salário baixo", "Sobrecarga ganhando menos de 90% do nível."], ["Mora longe e faz hora extra", "Deslocamento longo somado a horas extras."], ["Viaja muito e é solteiro", "Mais mobilidade, menos vínculo."], ["Jovem e solteiro", "Menos de 30 anos e solteiro."]];
function salarios() {
  const S = D.salarios_cargo, eu = PERFIS[CASO].p.Renda_Mensal, med = M.med_cargo["Sales Representative"];
  svgFig("fig-salarios", (W, H) => {
    const m = { l: 6, r: 6, b: 26 }, lo = 1000, hi = Math.ceil(Math.max(...S, eu) / 500) * 500, X = v => m.l + (v - lo) / (hi - lo) * (W - m.l - m.r);
    const r = W < 480 ? 4.5 : 6, passo = r * 2.3, base = H - m.b - r - 2, pil = {};
    const pts = S.map(v => { const k = Math.round(X(v) / passo); pil[k] = (pil[k] || 0) + 1; return `<circle cx="${k * passo}" cy="${base - (pil[k] - 1) * passo}" r="${r}" fill="var(--ficou)"/>`; }).join("");
    const ticks = []; for (let v = lo; v <= hi; v += (W < 480 ? 1000 : 500)) ticks.push(v);
    const ex = X(eu);
    return `${ticks.map(v => `<text x="${X(v)}" y="${H - 4}" text-anchor="middle">${(v / 1000).toLocaleString("pt-BR")} mil</text>`).join("")}
      <line x1="${X(med)}" x2="${X(med)}" y1="8" y2="${H - m.b}" stroke="var(--tinta)" stroke-width="1.5"/><text x="${X(med) + 6}" y="12" class="forte">meio do grupo</text>
      ${pts}<line x1="${ex}" x2="${ex}" y1="34" y2="${base}" stroke="var(--risco)" stroke-width="1.5"/><circle cx="${ex}" cy="${base}" r="${r + 2}" fill="var(--risco)"/>
      <text x="${ex - 8}" y="44" text-anchor="end" class="vermelho">${W < 520 ? "ele" : "ele, US$ " + eu.toLocaleString("pt-BR")}</text>`;
  });
  const mx = Math.max(...D.renda_bins.map(b => b[1]));
  $("fig-renda").innerHTML = D.renda_bins.map(([k, v], i) => barra(k, v, mx, i === 0 ? "var(--risco)" : "var(--ficou)", i === 0 ? " dest" : "")).join("");
  $("lista-ind").innerHTML = `<dl>${IND.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;
}

/* ---------- validação ---------- */
function validacao() {
  let h = "";
  for (let rep = 0; rep < 3; rep++) {
    h += `<h4>${rep + 1}ª repetição</h4>`;
    for (let r = 0; r < 5; r++) h += `<div><div class="r">${[0, 1, 2, 3, 4].map(c => `<i class="${c === r ? "on" : ""}"></i>`).join("")}</div><span>rodada ${rep * 5 + r + 1}</span></div>`;
  }
  $("fig-folds").innerHTML = `<div class="folds">${h}</div>`;
  const a = D.cv_auc, med = a.reduce((x, y) => x + y, 0) / a.length;
  $("cv-media").textContent = br(med, 3);
  svgFig("fig-cv", (W, H) => {
    const m = { l: 34, r: 8, t: 10, b: 26 }, X = i => m.l + (i + .5) * (W - m.l - m.r) / 15, Y = v => m.t + (1 - (v - .7) / .3) * (H - m.t - m.b);
    return grade(m, W, Y, [.7, .8, .9, 1], v => br(v, 1)) + `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(med)}" y2="${Y(med)}" stroke="var(--tinta)" stroke-width="1.5"/>
      ${a.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="${W < 400 ? 4.5 : 6}" fill="var(--risco)"/>`).join("")}
      <text x="${X(0)}" y="${H - 4}" text-anchor="middle">1</text><text x="${X(14)}" y="${H - 4}" text-anchor="middle">15</text><text x="${(m.l + W) / 2}" y="${H - 4}" text-anchor="middle">rodada</text>`;
  });
  const A = D.algoritmos.slice().sort((x, y) => y[1] - x[1]), lo = .80, hi = .87;
  $("fig-algo").innerHTML = A.map(([n, v]) => `<div class="linha${n.startsWith("Regress") ? " dest" : ""}"><span>${n}</span><div class="t"><i style="width:${(v - lo) / (hi - lo) * 100}%;background:${n.startsWith("Regress") ? "var(--risco)" : "var(--ficou)"}"></i></div><span class="v">${br(v, 3)}</span></div>`).join("");
}

/* ---------- cálculo ---------- */
let calcId = CASO, desenhaSig;
function exemplos() {
  const ids = D.teste_ids, P = D.teste_p, Y = D.teste_y, idx = [...ids.keys()];
  const pega = (f, ord) => ids[idx.filter(f).sort(ord)[0]];
  return [[CASO, "O representante de vendas"], [pega(i => Y[i] && ids[i] !== CASO, (a, b) => P[b] - P[a]), "O maior risco"], [pega(i => !Y[i], (a, b) => P[a] - P[b]), "O menor risco"], [pega(i => !Y[i], (a, b) => P[b] - P[a]), "Um alarme falso"], [pega(i => Y[i], (a, b) => P[a] - P[b]), "Uma saída sem aviso"]];
}
function calculo() {
  $("sel-calc").innerHTML = exemplos().map(([id, n]) => `<button type="button" data-id="${id}" aria-pressed="${id === calcId}">${n}</button>`).join("");
  $("sel-calc").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; calcId = +b.dataset.id; [...$("sel-calc").children].forEach(x => x.setAttribute("aria-pressed", x === b)); calc(); });
  desenhaSig = svgFig("fig-sig", (W, H) => {
    const t = Modelo.logit(M, PERFIS[calcId].p), pr = sigm(t), m = { l: 38, r: 8, t: 10, b: 26 }, x0 = -8, x1 = 6;
    const X = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => m.t + (1 - v) * (H - m.t - m.b);
    let d = ""; for (let x = x0; x <= x1; x += .1) d += (d ? "L" : "M") + X(x).toFixed(1) + "," + Y(sigm(x)).toFixed(1);
    const tc = Math.max(x0, Math.min(x1, t));
    return grade(m, W, Y, [0, .34, 1], v => pct(v)) + `<path d="${d}" fill="none" stroke="var(--tinta)" stroke-width="2.5"/>
      <line x1="${X(tc)}" x2="${X(tc)}" y1="${Y(pr)}" y2="${Y(0)}" stroke="var(--risco)" stroke-dasharray="3 3"/><circle cx="${X(tc)}" cy="${Y(pr)}" r="7" fill="var(--risco)"/>
      <text x="${m.l}" y="${H - 4}">menos pontos</text><text x="${W - m.r}" y="${H - 4}" text-anchor="end">mais pontos</text>`;
  });
  calc();
}
function calc() {
  const P = PERFIS[calcId], g = gruposDe(P.p).filter(o => Math.abs(o.v) >= .05).sort((a, b) => b.v - a.v), base = M.logit_base;
  let pos = base; const pts = [base, 0]; g.forEach(o => { pos += o.v; pts.push(pos); });
  const lo = Math.min(...pts) - .2, hi = Math.max(...pts) + .2, S = v => (v - lo) / (hi - lo) * 100, z = S(0);
  const seg = (a, b, cor) => `<i style="left:${S(Math.min(a, b))}%;width:${Math.max(S(Math.max(a, b)) - S(Math.min(a, b)), .8)}%;background:${cor}"></i>`;
  let acc = base;
  const linhas = g.map(o => { const a = acc; acc += o.v; const x = Math.exp(o.v);
    return `<div class="linha"><span>${o.k}</span><div class="t" style="--z:${z}%">${seg(a, acc, o.v > 0 ? "var(--risco)" : "var(--cinza)")}</div><span class="v">×${x < 10 ? br(x, 1) : Math.round(x)}</span></div>`; }).join("");
  $("fig-cascata").innerHTML = `<div class="cascata"><div class="linha"><span>Funcionário médio</span><div class="t" style="--z:${z}%">${seg(0, base, "var(--ficou)")}</div><span class="v">${br(base, 1)}</span></div>${linhas}
    <div class="linha tot"><span>Pontuação final</span><div class="t" style="--z:${z}%">${seg(0, acc, "var(--tinta)")}</div><span class="v">${br(acc, 1)}</span></div></div>`;
  const pr = sigm(acc), alto = pr >= LIMIAR;
  $("res-calc").innerHTML = `<strong class="${alto ? "alto" : ""}">${pct(pr)}</strong>${esc(CARGO[P.p.Cargo])}, ${P.p.Idade} anos, ${anos(P.p.Anos_Na_Empresa)} de casa. ${alto ? "O RH receberia um alerta." : "Sem alerta."} Na vida real, ${P.y ? "pediu demissão" : "continuou na empresa"}.`;
  desenhaSig();
}

/* ---------- alerta ---------- */
function metricas(t) {
  let tp = 0, fp = 0, fn = 0;
  D.teste_p.forEach((p, i) => { const a = p >= t, y = D.teste_y[i]; if (a && y) tp++; else if (a) fp++; else if (y) fn++; });
  return { tp, fp, fn };
}
function alerta() {
  svgFig("fig-custo", (W, H) => {
    const L = D.custo_lim, C = D.custo, k = C.indexOf(Math.min(...C)), cmax = Math.ceil(Math.max(...C) / 100) * 100;
    const m = { l: 40, r: 8, t: 10, b: 26 }, X = v => m.l + (v - L[0]) / (L[L.length - 1] - L[0]) * (W - m.l - m.r), Y = v => m.t + (1 - v / cmax) * (H - m.t - m.b);
    const d = L.map((l, i) => (i ? "L" : "M") + X(l).toFixed(1) + "," + Y(C[i]).toFixed(1)).join("");
    return grade(m, W, Y, [0, cmax / 2, cmax], v => v) + `<path d="${d}" fill="none" stroke="var(--tinta)" stroke-width="2.5"/>
      <circle cx="${X(L[k])}" cy="${Y(C[k])}" r="6" fill="var(--risco)"/><text x="${X(L[k])}" y="${Y(C[k]) + 22}" text-anchor="middle" class="vermelho">menor custo, ${pct(L[k])}</text>
      ${[.1, .3, .5, .7].map(v => `<text x="${X(v)}" y="${H - 4}" text-anchor="middle">${pct(v)}</text>`).join("")}`;
  });
  const up = () => { const t = $("lim").value / 100, m = metricas(t), n = m.tp + m.fn;
    $("lim-v").textContent = pct(t);
    $("lim-txt").innerHTML = `Com esse corte, o modelo avisa antes em <b>${m.tp} das ${n}</b> saídas, deixa passar <b>${m.fn}</b> e gera <b>${m.fp}</b> ${m.fp === 1 ? "alarme falso" : "alarmes falsos"}.` + (m.tp + m.fp ? ` De cada 10 alertas, <b>${Math.round(m.tp / (m.tp + m.fp) * 10)}</b> seriam saídas reais.` : ""); };
  $("lim").addEventListener("input", up); up();
}

/* ---------- resultados ---------- */
function resultados() {
  const m = metricas(LIMIAR), n = m.tp + m.fn;
  $("fig-waffle").innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < m.tp ? "on" : ""}"></i>`).join("");
  const F = [["Risco baixo, até 10%", 0, .10, "var(--ficou)"], ["Moderado, 10 a 34%", .10, LIMIAR, "#e8a0a6"], ["Alto, 34 a 60%", LIMIAR, .60, "#de5f68"], ["Muito alto, acima de 60%", .60, 1.01, "var(--risco)"]];
  $("fig-faixas").innerHTML = F.map(([nome, a, b, cor]) => { let s = 0, c = 0; D.teste_p.forEach((p, i) => { if (p >= a && p < b) { c++; s += D.teste_y[i]; } });
    return barra(`${nome}<br><small style="color:var(--cinza)">${c} pessoas</small>`, s / c, .8, cor); }).join("");
  const o = D.teste_p.map((p, i) => i).sort((a, b) => D.teste_p[b] - D.teste_p[a]), tot = n, G = [0];
  let c = 0; o.forEach(i => { c += D.teste_y[i]; G.push(c / tot); });
  const desenha = svgFig("fig-ganho", (W, H) => {
    const f = $("parc").value / 100, gv = G[Math.round(f * (G.length - 1))], m = { l: 40, r: 8, t: 10, b: 26 };
    const X = v => m.l + v * (W - m.l - m.r), Y = v => m.t + (1 - v) * (H - m.t - m.b);
    const d = G.map((v, i) => (i ? "L" : "M") + X(i / (G.length - 1)).toFixed(1) + "," + Y(v).toFixed(1)).join(""), dir = f > .6;
    return grade(m, W, Y, [0, .5, 1], v => pct(v)) + `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--ficou)" stroke-dasharray="4 4"/><text x="${W - m.r}" y="${Y(.3)}" text-anchor="end">tracejado: ao acaso</text>
      <path d="${d}" fill="none" stroke="var(--risco)" stroke-width="2.5"/><line x1="${X(f)}" x2="${X(f)}" y1="${Y(gv)}" y2="${Y(0)}" stroke="var(--tinta)" stroke-dasharray="3 3"/>
      <circle cx="${X(f)}" cy="${Y(gv)}" r="7" fill="var(--risco)"/><text x="${X(f) + (dir ? -12 : 12)}" y="${Y(gv) + 5}" text-anchor="${dir ? "end" : "start"}" class="forte">${pct(gv)} das saídas</text>
      <text x="${m.l}" y="${H - 4}">0%</text><text x="${W - m.r}" y="${H - 4}" text-anchor="end">toda a equipe</text>`;
  });
  const up = () => { const f = $("parc").value / 100, gv = G[Math.round(f * (G.length - 1))]; $("parc-v").textContent = pct(f);
    $("t-ganho").textContent = `Revisando ${pct(f)} da equipe, o RH encontraria ${pct(gv)} de quem saiu. Escolhendo ao acaso, encontraria cerca de ${pct(f)}.`; desenha(); };
  $("parc").addEventListener("input", up); up();
}

/* ---------- plano ---------- */
function md(t) {
  const linhas = esc(t).split("\n"); let h = "", tab = [];
  const inl = s => s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/&lt;br\s*\/?&gt;/g, "<br>");
  const fecha = () => { if (!tab.length) return; const rows = tab.filter(r => !/^\|?\s*:?-{2,}/.test(r)); h += "<table>" + rows.map((r, i) => "<tr>" + r.replace(/^\||\|$/g, "").split("|").map(c => i ? `<td>${inl(c.trim())}</td>` : `<th>${inl(c.trim())}</th>`).join("") + "</tr>").join("") + "</table>"; tab = []; };
  linhas.forEach(l => { if (l.trim().startsWith("|")) { tab.push(l.trim()); return; } fecha();
    if (/^#{1,4}\s/.test(l)) h += `<h4>${inl(l.replace(/^#+\s/, ""))}</h4>`; else if (/^\s*([-*]|\d+\.)\s/.test(l)) h += `<p style="margin:.2em 0 .4em 1em">• ${inl(l.replace(/^\s*([-*]|\d+\.)\s/, ""))}</p>`; else if (l.trim()) h += `<p>${inl(l)}</p>`; });
  fecha(); return h;
}
async function gerarPlano(perfil, prob, alvo, botao) {
  const txt = botao.textContent; botao.disabled = true; botao.textContent = "Gerando o plano, pode levar até 30 segundos";
  $(alvo).innerHTML = "";
  try {
    const r = await fetch("/api/plano", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ perfil, prob, fatores: fatores(perfil).map(f => f[0]) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || "o serviço de IA não respondeu");
    $(alvo).innerHTML = md(j.plano) + `<p class="nota">Texto gerado pelo GPT-OSS 120B a partir do perfil e dos fatores do modelo. Deve ser revisado pelo RH.</p>`;
  } catch (e) {
    $(alvo).innerHTML = `<p class="erro">O plano não foi gerado: ${esc(e.message)}. Se muita gente estiver usando ao mesmo tempo, espere alguns segundos e toque de novo.</p>`;
  }
  botao.disabled = false; botao.textContent = txt;
}
function plano() { $("b-plano-caso").addEventListener("click", e => gerarPlano(PERFIS[CASO].p, PERFIS[CASO].prob, "plano-caso", e.currentTarget)); }

/* ---------- simulador ---------- */
const CHAVE = "turnover_perfil_v1";
let perfil;
const UM4 = { 1: "1", 2: "2", 3: "3", 4: "4" };
const CAMPOS = [
  ["Quem é", [["Idade", "Idade", "num", 18, 60], ["Distancia_Casa", "Distância de casa", "num", 1, 29], ["Estado_Civil", "Estado civil", "op", CIVIL], ["Genero", "Gênero", "op", GENERO]]],
  ["Cargo e salário", [["Cargo", "Cargo", "sel", CARGO], ["Departamento", "Departamento", "sel", DEPTO], ["Renda_Mensal", "Salário mensal (US$)", "num", 1000, 20000, 250], ["Nivel_Cargo", "Nível do cargo", "op", { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" }], ["Nivel_Opcoes_Acoes", "Participação acionária <small>(0 = nenhuma)</small>", "op", { 0: "0", 1: "1", 2: "2", 3: "3" }, "cheio"]]],
  ["Rotina", [["Horas_Extras", "Faz horas extras?", "op", SIMNAO], ["Viagens_Trabalho", "Viaja a trabalho", "op", VIAGEM, "cheio"]]],
  ["Como se sente <small>(1 = baixa, 4 = muito alta)</small>", [["Satisfacao_Trabalho", "Satisfação com o trabalho", "op", UM4], ["Satisfacao_Ambiente", "Satisfação com o ambiente", "op", UM4], ["Satisfacao_Relacionamentos", "Satisfação com os colegas", "op", UM4], ["Equilibrio_Vida_Trabalho", "Equilíbrio entre vida e trabalho", "op", UM4], ["Envolvimento_Trabalho", "Envolvimento com o trabalho", "op", UM4]]],
  ["Carreira", [["Total_Anos_Trabalho", "Anos de carreira", "num", 0, 40], ["Anos_Na_Empresa", "Anos na empresa", "num", 0, 40], ["Anos_Ultima_Promocao", "Anos sem promoção", "num", 0, 15], ["Anos_Cargo_Atual", "Anos no cargo atual", "num", 0, 18], ["Anos_Com_Gerente_Atual", "Anos com o gestor atual", "num", 0, 17], ["Num_Empresas_Trabalhadas", "Empresas anteriores", "num", 0, 9]]],
  ["Outros detalhes", [["Area_Formacao", "Área de formação", "sel", AREA], ["Nivel_Educacao", "Escolaridade <small>(1 a 5)</small>", "op", { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" }], ["Aumento_Salarial_Pct", "Último aumento (%)", "num", 11, 25], ["Treinamentos_Ano_Anterior", "Treinamentos no último ano", "num", 0, 6], ["Avaliacao_Performance", "Avaliação de desempenho", "op", { 3: "Excelente (3)", 4: "Excepcional (4)" }, "cheio"]]],
];
const TEXTO = new Set(["Estado_Civil", "Genero", "Horas_Extras", "Viagens_Trabalho", "Cargo", "Departamento", "Area_Formacao"]);
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(perfil)); } catch (e) { } }
function carregarSalvo() { try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && D.cols.every(c => c in s)) return s; } catch (e) { } return null; }

function simulador() {
  perfil = carregarSalvo() || Object.assign({}, PERFIS[CASO].p);
  const opts = D.teste_ids.map(id => [id, PERFIS[id].prob]).sort((a, b) => b[1] - a[1]);
  $("partida").innerHTML = `<button type="button" data-p="caso">O representante de vendas</button><button type="button" data-p="tipico">Um perfil típico</button>
    <select id="sel-func" aria-label="Começar por outro funcionário da prova final"><option value="">Outro funcionário da prova final</option>${opts.map(([id, p]) => `<option value="${id}">${esc(CARGO[PERFIS[id].p.Cargo])}, ${PERFIS[id].p.Idade} anos, risco de ${pct(p)}</option>`).join("")}</select>`;
  $("partida").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; perfil = Object.assign({}, b.dataset.p === "caso" ? PERFIS[CASO].p : D.tipico); montar(); atualizar(); });
  $("sel-func").addEventListener("change", e => { if (!e.target.value) return; perfil = Object.assign({}, PERFIS[+e.target.value].p); e.target.value = ""; montar(); atualizar(); });
  const f = $("form");
  f.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; e.preventDefault(); const k = b.dataset.k;
    if (b.dataset.v !== undefined) { perfil[k] = TEXTO.has(k) ? b.dataset.v : +b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    else if (b.dataset.d) { const inp = $("in-" + k), v = Math.min(+inp.max, Math.max(+inp.min, (+inp.value || 0) + (+b.dataset.d) * (+inp.step || 1))); inp.value = v; perfil[k] = v; }
    atualizar();
  });
  f.addEventListener("input", e => { const t = e.target, k = t.dataset.k; if (!k) return;
    if (t.tagName === "SELECT") { perfil[k] = t.value; if (k === "Cargo") depto(); }
    else { const v = parseInt(t.value, 10); if (!isNaN(v)) perfil[k] = Math.min(+t.max, Math.max(+t.min, v)); }
    atualizar(); });
  f.addEventListener("change", e => { if (e.target.type === "number") e.target.value = perfil[e.target.dataset.k]; });
  f.addEventListener("submit", e => e.preventDefault());
  $("b-plano-perfil").addEventListener("click", e => gerarPlano(perfil, Modelo.prever(M, perfil), "plano-perfil", e.currentTarget));
  new IntersectionObserver(([en]) => $("fixa").classList.toggle("on", en.isIntersecting), { rootMargin: "0px 0px -35% 0px" }).observe(f);
  montar(); atualizar();
}
function depto() {
  const ok = D.cargo_depto[perfil.Cargo] || [];
  if (!ok.includes(perfil.Departamento)) perfil.Departamento = ok[0];
  const s = $("in-Departamento");
  s.innerHTML = ok.map(d => `<option value="${d}"${d === perfil.Departamento ? " selected" : ""}>${DEPTO[d]}</option>`).join("");
  s.disabled = ok.length < 2;
}
function montar() {
  $("form").innerHTML = CAMPOS.map(([titulo, cs]) => `<fieldset><legend>${titulo}</legend><div class="campos">${cs.map(([k, rot, tipo, a, b, c]) => {
    if (tipo === "num") return `<label class="campo"><span>${rot}</span><div class="passo"><button type="button" data-k="${k}" data-d="-1" aria-label="Diminuir ${rot}">−</button><input id="in-${k}" data-k="${k}" type="number" inputmode="numeric" min="${a}" max="${b}" step="${c || 1}" value="${perfil[k]}"><button type="button" data-k="${k}" data-d="1" aria-label="Aumentar ${rot}">+</button></div></label>`;
    if (tipo === "sel") return `<label class="campo sel"><span>${rot}</span><select id="in-${k}" data-k="${k}">${Object.entries(a).map(([v, n]) => `<option value="${v}"${String(perfil[k]) === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
    return `<div class="campo op${b === "cheio" ? " cheio" : ""}"><span>${rot}</span><div class="opcoes" role="group">${Object.entries(a).map(([v, n]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(perfil[k]) === v}">${n}</button>`).join("")}</div></div>`;
  }).join("")}</div></fieldset>`).join("");
  depto();
}
function atualizar() {
  salvar();
  const r = perfil, p = Modelo.prever(M, r), alto = p >= LIMIAR, av = [];
  if (r.Anos_Na_Empresa > r.Total_Anos_Trabalho) av.push("mais anos na empresa do que de carreira");
  if (r.Anos_Cargo_Atual > r.Anos_Na_Empresa) av.push("mais anos no cargo do que na empresa");
  if (r.Anos_Ultima_Promocao > r.Anos_Na_Empresa) av.push("mais anos sem promoção do que na empresa");
  if (r.Anos_Com_Gerente_Atual > r.Anos_Na_Empresa) av.push("mais anos com o gestor do que na empresa");
  if (r.Total_Anos_Trabalho > r.Idade - 16) av.push("carreira longa demais para a idade");
  const sobe = fatores(r, 4), desce = fatores(r, 3, -1);
  const mud = [["Parar de fazer horas extras", { Horas_Extras: "Nao" }], ["Viajar raramente", { Viagens_Trabalho: "Viaja_Raramente" }], ["Aumento de 15% no salário", { Renda_Mensal: Math.round(r.Renda_Mensal * 1.15) }], ["Participação acionária nível 1", { Nivel_Opcoes_Acoes: 1 }], ["Equilíbrio vida-trabalho no nível 3", { Equilibrio_Vida_Trabalho: 3 }], ["Satisfação com o ambiente no nível 4", { Satisfacao_Ambiente: 4 }], ["Envolvimento no nível 3", { Envolvimento_Trabalho: 3 }], ["Ser promovido agora", { Anos_Ultima_Promocao: 0 }]]
    .filter(([, ch]) => Object.entries(ch).some(([k, v]) => r[k] !== v))
    .map(([n, ch]) => [n, Modelo.prever(M, Object.assign({}, r, ch)) - p]).filter(x => x[1] < -0.005).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const txt = p < .005 ? "<1%" : pct(p);
  const lista = (arr, f) => arr.map(([n, v]) => `<li><span>${esc(n)}</span><span>×${br(Math.exp(v), f)}</span></li>`).join("");
  $("leitura").innerHTML = `<div class="n${alto ? " alto" : ""}">${esc(txt)}</div>
    <div class="regua" aria-hidden="true"><i style="width:${Math.min(p, 1) * 100}%"></i><b style="left:34%"></b></div>
    <p class="status">Risco ${faixa(p)}. ${alto ? "O RH receberia um alerta." : "Abaixo do ponto de alerta, 34%."}</p>
    ${av.length ? `<p class="aviso">Perfil pouco realista: ${av.join("; ")}.</p>` : ""}
    <h3>Mais pesa a favor da saída</h3><ul>${lista(sobe, 1) || "<li><span>Nada relevante</span><span></span></li>"}</ul>
    <h3>Mais segura na empresa</h3><ul>${lista(desce, 2)}</ul>
    ${mud.length ? `<h3>O que mais reduziria o risco</h3><ul>${mud.map(([n, d]) => `<li class="bom"><span>${n}</span><span>−${Math.round(-d * 100)} p.p.</span></li>`).join("")}</ul><p class="nota">Uma mudança de cada vez. Os números mostram quantos pontos percentuais o risco cairia.</p>` : ""}
    <p class="nota">O valor ×N indica quantas vezes aquele fator multiplica a chance de saída, comparado a um funcionário médio.</p>
    <details><summary>Por que um fator parece ao contrário?</summary><p class="nota">O modelo olha todos os fatores juntos. Uma satisfação no nível mais baixo, por exemplo, já aumenta o risco pelos indicadores de insatisfação acumulada; a categoria isolada só corrige o que eles já somaram e por isso pode aparecer como protetora.</p></details>`;
  $("fixa-p").textContent = txt;
  $("fixa").classList.toggle("alto", alto);
}
}
