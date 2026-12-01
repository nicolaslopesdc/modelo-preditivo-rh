// Função serverless da Vercel: gera o plano de retenção com o GPT-OSS 120B (Groq).
// A chave fica na variável de ambiente GROQ_API_KEY (Vercel > Settings > Environment Variables).
// O prompt é montado aqui no servidor, a partir de campos validados, para a rota não virar um proxy aberto.

const CARGOS = ["Sales Executive", "Research Scientist", "Laboratory Technician", "Manufacturing Director",
  "Healthcare Representative", "Manager", "Sales Representative", "Research Director", "Human Resources"];
const VIAGENS = ["Nao_Viaja", "Viaja_Raramente", "Viaja_Frequentemente"];

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "use POST" });
  const chave = process.env.GROQ_API_KEY;
  if (!chave) return res.status(500).json({ erro: "chave da IA não configurada no servidor" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const { perfil: p = {}, prob, fatores = [] } = body || {};

  const ok = p && int(p.Idade, 18, 60) && CARGOS.includes(p.Cargo) && int(p.Anos_Na_Empresa, 0, 40) &&
    int(p.Renda_Mensal, 1000, 20000) && ["Sim", "Nao"].includes(p.Horas_Extras) && VIAGENS.includes(p.Viagens_Trabalho) &&
    int(p.Satisfacao_Trabalho, 1, 4) && typeof prob === "number" && prob >= 0 && prob <= 1 &&
    Array.isArray(fatores) && fatores.length <= 5 && fatores.every(f => typeof f === "string" && f.length <= 80);
  if (!ok) return res.status(400).json({ erro: "dados do perfil inválidos" });

  const limpa = s => s.replace(/[^\p{L}\p{N} .,:%×+\-()]/gu, "");
  const prompt =
    "Você é um consultor sênior de Recursos Humanos.\n" +
    "Nosso modelo de Machine Learning (regressão logística validada por validação cruzada) estima " +
    `${Math.round(prob * 100)}% de probabilidade de este funcionário pedir demissão.\n\n` +
    "Perfil:\n" +
    `- Idade: ${p.Idade} | Cargo: ${p.Cargo} | Anos na empresa: ${p.Anos_Na_Empresa}\n` +
    `- Renda mensal: US$ ${p.Renda_Mensal}\n` +
    `- Faz horas extras: ${p.Horas_Extras} | Viagens: ${p.Viagens_Trabalho}\n` +
    `- Satisfação com o trabalho (1 a 4): ${p.Satisfacao_Trabalho}\n\n` +
    `Fatores que mais elevaram o risco segundo o modelo, em ordem: ${fatores.map(limpa).join(", ")}.\n\n` +
    "Escreva um plano de ação com 3 medidas imediatas, cada uma ligada a um dos fatores acima. " +
    "Seja pragmático, sem jargões. Responda em português.";

  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
      body: JSON.stringify({ model: "openai/gpt-oss-120b", temperature: 0.3, max_tokens: 1500,
        messages: [{ role: "user", content: prompt }] }),
    });
    const j = await r.json();
    if (!r.ok) {
      const lim = r.status === 429;
      return res.status(lim ? 429 : 502).json({ erro: lim ? "limite da IA atingido, tente em instantes" : "a IA não respondeu" });
    }
    return res.status(200).json({ plano: j.choices?.[0]?.message?.content || "" });
  } catch {
    return res.status(502).json({ erro: "falha ao contatar a IA" });
  }
}
