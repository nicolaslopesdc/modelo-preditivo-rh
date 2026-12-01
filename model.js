/* Regressão Logística do TCC reimplementada em JavaScript.
   Reproduz o pipeline do notebook: indicadores derivados -> log1p -> one-hot + padronização -> pesos.
   Os parâmetros vêm de modelo.json, exportado do scikit-learn. */
(function (root) {
  const SATISF = ["Satisfacao_Ambiente", "Satisfacao_Trabalho", "Satisfacao_Relacionamentos", "Equilibrio_Vida_Trabalho"];
  const LOG = ["Renda_Mensal", "Distancia_Casa", "Total_Anos_Trabalho", "Anos_Na_Empresa", "Anos_Cargo_Atual",
    "Anos_Ultima_Promocao", "Anos_Com_Gerente_Atual", "Num_Empresas_Trabalhadas", "Anos_Medios_por_Empresa"];

  function faixaExp(t) {
    if (t > -1 && t <= 2) return "0-2";
    if (t <= 5) return "3-5";
    if (t <= 10) return "6-10";
    if (t <= 20) return "11-20";
    if (t <= 50) return "20+";
    return null;
  }
  const look = (mapa, k, geral) => (k != null && mapa[k] != null ? mapa[k] : geral);

  /* indicadores derivados (sem log), iguais a EngenhariaFeatures */
  function indicadores(M, p) {
    const x = Object.assign({}, p), g = M.med_geral;
    const s = SATISF.map(c => +x[c]);
    x.Renda_Rel_Cargo = x.Renda_Mensal / look(M.med_cargo, x.Cargo, g);
    x.Renda_Rel_Nivel = x.Renda_Mensal / look(M.med_nivel, String(x.Nivel_Cargo), g);
    x.Satisfacao_Media = s.reduce((a, b) => a + b, 0) / 4;
    x.Satisfacao_Min = Math.min(...s);
    x.Prop_Carreira_Empresa = x.Anos_Na_Empresa / (x.Total_Anos_Trabalho + 1);
    x.Indice_Estagnacao = x.Anos_Ultima_Promocao / (x.Anos_Na_Empresa + 1);
    x.Anos_Medios_por_Empresa = x.Total_Anos_Trabalho / (x.Num_Empresas_Trabalhadas + 1);
    x.Estab_Gerente = x.Anos_Com_Gerente_Atual / (x.Anos_Na_Empresa + 1);
    x.Idade_Inicio_Carreira = x.Idade - x.Total_Anos_Trabalho;
    x.Novato = +(x.Anos_Na_Empresa <= 2);
    x.HoraExtra_Insatisfeito = +(x.Horas_Extras === "Sim" && x.Satisfacao_Min <= 1);
    x.Jovem_Solteiro = +(x.Idade < 30 && x.Estado_Civil === "Solteiro");
    x.Renda_Rel_Depto = x.Renda_Mensal / look(M.med_depto, x.Departamento, g);
    x.Renda_Rel_Experiencia = x.Renda_Mensal / look(M.med_exp, faixaExp(x.Total_Anos_Trabalho), g);
    x.Sem_Opcoes_Acoes = +(+x.Nivel_Opcoes_Acoes === 0);
    x.Qtd_Satisf_Baixa = s.filter(v => v <= 1).length;
    x.Envolv_x_Satisf = x.Envolvimento_Trabalho * x.Satisfacao_Trabalho;
    x.HoraExtra_Renda_Baixa = +(x.Horas_Extras === "Sim" && x.Renda_Rel_Nivel < 0.9);
    x.Viaja_Freq_Solteiro = +(x.Viagens_Trabalho === "Viaja_Frequentemente" && x.Estado_Civil === "Solteiro");
    x.Longe_HoraExtra = +(x.Distancia_Casa > 10 && x.Horas_Extras === "Sim");
    x.Pct_Tempo_Mesmo_Cargo = x.Anos_Cargo_Atual / (x.Anos_Na_Empresa + 1);
    x.Treinamento_Baixo = +(x.Treinamentos_Ano_Anterior <= 1);
    return x;
  }

  /* vetor de entrada do modelo, na mesma ordem dos pesos */
  function vetor(M, p) {
    const x = indicadores(M, p);
    LOG.forEach(c => { x[c] = Math.log1p(x[c]); });
    const z = [];
    M.cat_cols.forEach(c => {
      const v = String(x[c]);
      M.cats[c].forEach((cat, i) => { if (M.drop[c] !== i) z.push(v === cat ? 1 : 0); });
    });
    M.rem_cols.forEach((c, i) => z.push((x[c] - M.mean[i]) / M.scale[i]));
    return z;
  }

  const sigm = t => 1 / (1 + Math.exp(-t));

  function prever(M, p) {
    const z = vetor(M, p);
    let t = M.b;
    for (let i = 0; i < z.length; i++) t += M.w[i] * z[i];
    return sigm(t);
  }

  /* contribuição de cada coluna em relação ao perfil médio do treino (log-odds) */
  function contribuicoes(M, p) {
    const z = vetor(M, p);
    return M.nomes.map((n, i) => ({ nome: n, c: (z[i] - M.media[i]) * M.w[i] })).filter(o => o.c !== 0);
  }

  function logit(M, p) {
    return M.logit_base + contribuicoes(M, p).reduce((a, o) => a + o.c, 0);
  }

  const api = { indicadores, vetor, prever, contribuicoes, logit, sigm };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Modelo = api;
})(typeof window !== "undefined" ? window : globalThis);
